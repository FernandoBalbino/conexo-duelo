import { THEMES, THEME_BY_ID, conflict } from './bank.js';

export function shuffle(arr) {
  const a = arr;
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const sample = (arr, k) => shuffle([...arr]).slice(0, k);

// Escolhe os 2 temas de grupo. Prefere temas menos usados na partida e evita
// repetir exatamente o par de temas do outro tabuleiro da mesma rodada.
function pickGroupThemes(selected, usage, avoid) {
  let best = null;
  let bestCost = Infinity;
  for (let i = 0; i < selected.length; i++) {
    for (let j = i + 1; j < selected.length; j++) {
      const a = selected[i];
      const b = selected[j];
      if (conflict(a, b)) continue;
      let cost = (usage.get(a) || 0) + (usage.get(b) || 0) + Math.random() * 1.5;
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
function pickDecoys(groupThemes) {
  const blocked = (id) => groupThemes.some((g) => conflict(g, id));
  const neighbors = new Set();
  for (const g of groupThemes) for (const v of THEME_BY_ID.get(g).vizinhos) if (!blocked(v)) neighbors.add(v);
  const pool = shuffle([...neighbors]);
  if (pool.length < 3) {
    const extra = shuffle(THEMES.map((t) => t.id).filter((id) => !blocked(id) && !neighbors.has(id)));
    pool.push(...extra);
  }
  return pool.slice(0, 3).map((id) => ({ theme: id, word: sample(THEME_BY_ID.get(id).palavras, 1)[0] }));
}

export function makeBoard(selectedThemes, usage, avoid = null) {
  const valid = selectedThemes.filter((id) => THEME_BY_ID.has(id));
  const themes = pickGroupThemes(valid, usage, avoid);
  if (!themes) throw new Error('Temas insuficientes');
  for (const t of themes) usage.set(t, (usage.get(t) || 0) + 1);

  const cells = [];
  themes.forEach((t, g) => {
    for (const w of sample(THEME_BY_ID.get(t).palavras, 3)) cells.push({ w, g });
  });
  for (const d of pickDecoys(themes)) cells.push({ w: d.word, g: -1 });
  shuffle(cells);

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
    return {
      nome: theme.nome,
      icone: theme.icone,
      cells: board.groupOf.map((gg, i) => (gg === g ? i : -1)).filter((i) => i >= 0),
      slot: assign.indexOf(g),
    };
  });
  const decoys = board.groupOf.map((g, i) => (g === -1 ? i : -1)).filter((i) => i >= 0);
  return { status, score, complete, groups, decoys };
}
