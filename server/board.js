import { THEMES, THEME_BY_ID, conflict } from './bank.js';

export function shuffle(arr) {
  const a = arr;
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Quantas vezes cada palavra já apareceu na partida (Map palavra → vezes).
// Palavras novas sempre têm prioridade; só repete quando o tema se esgota.
const uses = (wordUse, w) => wordUse.get(w) || 0;
const freshCount = (id, wordUse) => THEME_BY_ID.get(id).palavras.filter((w) => !uses(wordUse, w)).length;

// Pega k palavras do tema: primeiro as nunca vistas, depois as menos usadas.
// As do outro tabuleiro da rodada (exclude) só entram se não houver outro jeito.
function pickWords(id, k, wordUse, exclude) {
  const byUse = (list) => shuffle(list).sort((x, y) => uses(wordUse, x) - uses(wordUse, y));
  const all = THEME_BY_ID.get(id).palavras;
  return [...byUse(all.filter((w) => !exclude.has(w))), ...byUse(all.filter((w) => exclude.has(w)))].slice(0, k);
}

// Escolhe os 2 temas de grupo. O tema pode repetir entre rodadas; o que pesa
// é ter palavras ainda não vistas. Também prefere temas menos usados e evita
// repetir exatamente o par de temas do outro tabuleiro da mesma rodada.
function pickGroupThemes(selected, usage, avoid, wordUse) {
  let best = null;
  let bestCost = Infinity;
  const stale = (id) => Math.max(0, 3 - freshCount(id, wordUse)) * 4;
  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      const a = selected[i];
      const b = selected[j];
      if (conflict(a, b)) continue;
      let cost = (usage.get(a) || 0) + (usage.get(b) || 0) + stale(a) + stale(b) + Math.random() * 1.5;
      if (avoid) {
        const overlap = Number(avoid.includes(a)) + Number(avoid.includes(b));
        cost += overlap === 2 ? 50 : overlap * 0.8;
      }
      if (cost < bestCost) {
        bestCost = cost;
        best = Math.random() < 0.5 ? [a, b] : [b, a];
      }
    }
  }
  return best;
}

// 3 coringas, cada um de um tema diferente (assim nunca formam um 3º grupo),
// vindos de preferência dos temas "vizinhos" para confundir de verdade.
// Entre os candidatos, ganha o tema com palavra ainda não vista — e, se der,
// de um tema que o professor NÃO escolheu, para poupar palavras dos grupos.
function pickDecoys(groupThemes, wordUse, exclude, selected = new Set()) {
  const blocked = (id) => groupThemes.some((g) => conflict(g, id));
  const neighbors = new Set();
  for (const g of groupThemes) for (const v of THEME_BY_ID.get(g).vizinhos) if (!blocked(v)) neighbors.add(v);
  const rank = (ids) => shuffle(ids).sort((a, b) => Number(freshCount(b, wordUse) > 0) - Number(freshCount(a, wordUse) > 0));
  const pool = rank([...neighbors]);
  if (pool.filter((id) => freshCount(id, wordUse) > 0).length < 3) {
    pool.push(...rank(THEMES.map((t) => t.id).filter((id) => !blocked(id) && !neighbors.has(id))));
  }
  // palavra nova de tema fora da seleção → palavra nova de tema da seleção → repetidas
  const fresh = pool.filter((id) => freshCount(id, wordUse) > 0);
  const ordered = [
    ...fresh.filter((id) => !selected.has(id)),
    ...fresh.filter((id) => selected.has(id)),
    ...pool.filter((id) => freshCount(id, wordUse) === 0),
  ];
  const out = [];
  for (const id of ordered) {
    if (out.length === 3) break;
    const [word] = pickWords(id, 1, wordUse, exclude);
    if (word) out.push({ theme: id, word });
  }
  return out;
}

// wordUse é da sala (zera quando a partida recomeça); exclude evita repetir
// palavra entre os dois tabuleiros da mesma rodada.
export function makeBoard(selectedThemes, usage, avoid = null, wordUse = new Map(), exclude = new Set()) {
  const valid = selectedThemes.filter((id) => THEME_BY_ID.has(id));
  const themes = pickGroupThemes(valid, usage, avoid, wordUse);
  if (!themes) throw new Error('Temas insuficientes');
  for (const t of themes) usage.set(t, (usage.get(t) || 0) + 1);

  const cells = [];
  themes.forEach((t, g) => {
    for (const w of pickWords(t, 3, wordUse, exclude)) cells.push({ w, g });
  });
  for (const d of pickDecoys(themes, wordUse, exclude, new Set(valid))) cells.push({ w: d.word, g: -1 });
  shuffle(cells);
  for (const c of cells) wordUse.set(c.w, uses(wordUse, c.w) + 1);

  return {
    words: cells.map((c) => c.w),
    groupOf: cells.map((c) => c.g),
    themes,
  };
}

// owner[i] = -1 (livre) | 0 | 1 (integrante que marcou)
// Cada integrante é casado com o grupo que mais combina com o que marcou
// (testando as duas combinações possíveis). Bloco certo = verde.
export function scoreBoard(board, owner) {
  const sel = [[], []];
  owner.forEach((o, i) => {
    if (o === 0 || o === 1) sel[o].push(i);
  });
  const hits = (s, g) => s.filter((i) => board.groupOf[i] === g).length;
  const optA = hits(sel[0], 0) + hits(sel[1], 1);
  const optB = hits(sel[0], 1) + hits(sel[1], 0);
  const assign = optA >= optB ? [0, 1] : [1, 0];

  const status = owner.map((o, i) => {
    const g = board.groupOf[i];
    if (o === 0 || o === 1) return g === assign[o] ? 'ok' : 'bad';
    return g === -1 ? 'joker' : 'miss';
  });
  const score = status.filter((s) => s === 'ok').length;
  const complete = [0, 1].filter((slot) => hits(sel[slot], assign[slot]) === 3).length;

  const groups = board.themes.map((t, g) => {
    const theme = THEME_BY_ID.get(t);
    const cells = board.groupOf.map((gg, i) => (gg === g ? i : -1)).filter((i) => i >= 0);
    return {
      nome: theme.nome,
      icone: theme.icone,
      cells,
      words: cells.map((i) => board.words[i]), // a resposta (no MÉDIO o bloco mostrava a frase)
      slot: assign.indexOf(g),
    };
  });
  const decoys = board.groupOf.map((g, i) => (g === -1 ? i : -1)).filter((i) => i >= 0);
  return { status, score, complete, groups, decoys };
}
