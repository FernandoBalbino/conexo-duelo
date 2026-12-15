// Testes rápidos da lógica (sem rede): node scripts/test-logic.mjs
import assert from 'node:assert/strict';
import { Room } from '../server/game.js';
import { makeBoard, scoreBoard } from '../server/board.js';
import { drawDuel, recordDuel } from '../server/draw.js';
import { THEMES, DEFAULT_THEMES, conflict } from '../server/bank.js';
import { FRASES } from '../server/frases.js';

// 1) Banco: nenhuma palavra repetida entre temas.
const seen = new Map();
for (const t of THEMES) for (const w of t.palavras) {
  assert.ok(!seen.has(w.toLowerCase()), `palavra repetida: ${w} (${seen.get(w.toLowerCase())} e ${t.id})`);
  seen.set(w.toLowerCase(), t.id);
}

// 2) Tabuleiros: 9 palavras únicas, 2 grupos de 3, 3 coringas de temas distintos e sem conflito.
const usage = new Map();
const allIds = THEMES.map((t) => t.id);
for (let i = 0; i < 3000; i++) {
  const sel = i % 2 ? DEFAULT_THEMES : allIds;
  const b = makeBoard(sel, usage);
  assert.equal(new Set(b.words).size, 9);
  assert.equal(b.groupOf.filter((g) => g === 0).length, 3);
  assert.equal(b.groupOf.filter((g) => g === 1).length, 3);
  const decoyThemes = b.words.filter((_, k) => b.groupOf[k] === -1).map((w) => seen.get(w.toLowerCase()));
  assert.equal(new Set(decoyThemes).size, 3, 'coringas de temas diferentes');
  for (const d of decoyThemes) for (const g of b.themes) assert.ok(!conflict(d, g), `coringa em conflito ${d}/${g}`);
}
console.log('exemplo:', makeBoard(DEFAULT_THEMES, usage).words.join(', '));

// 2b) Palavras não repetem na partida: os 2 tabuleiros da rodada nunca dividem
// palavra, e só há repetição depois que os temas escolhidos se esgotam.
function firstRepeat(sel) {
  const use = new Map();
  const wordUse = new Map();
  for (let r = 1; r <= 30; r++) {
    const before = new Set(wordUse.keys());
    const a = makeBoard(sel, use, null, wordUse);
    const bb = makeBoard(sel, use, a.themes, wordUse, new Set(a.words));
    assert.equal(a.words.filter((w) => bb.words.includes(w)).length, 0, 'mesma palavra nos 2 tabuleiros');
    assert.equal(new Set(bb.words).size, 9);
    if ([...a.words, ...bb.words].some((w) => before.has(w))) return r;
  }
  return Infinity;
}
for (let t = 0; t < 60; t++) {
  assert.ok(firstRepeat(DEFAULT_THEMES) >= 6, 'temas padrão repetiram palavra antes da 6ª rodada');
  assert.ok(firstRepeat(allIds) >= 15, 'todos os temas repetiram palavra antes da 15ª rodada');
}
console.log(`palavras sem repetir: padrão ≈ ${firstRepeat(DEFAULT_THEMES) - 1} rodadas, todos os ${THEMES.length} temas ≈ ${firstRepeat(allIds) - 1} rodadas`);

// 3) Pontuação.
const b = makeBoard(DEFAULT_THEMES, new Map());
const perfect = b.groupOf.map((g) => (g === 0 ? 1 : g === 1 ? 0 : -1)); // grupos trocados entre integrantes = ok
assert.equal(scoreBoard(b, perfect).score, 6);
assert.equal(scoreBoard(b, perfect).complete, 2);
const jokers = b.groupOf.map((g) => (g === -1 ? 0 : -1));
assert.equal(scoreBoard(b, jokers).score, 0);
assert.ok(scoreBoard(b, jokers).status.filter((s) => s === 'bad').length === 3);

// 4) Sorteio: 13 alunos, 30 rodadas → todos jogando por igual; nas primeiras 15, nenhuma dupla repetida.
const players = Array.from({ length: 13 }, (_, i) => ({ id: `p${i}`, plays: 0 }));
const hist = { pairs: new Map(), opponents: new Map(), lastRound: new Set() };
for (let r = 0; r < 30; r++) {
  const d = drawDuel(players, hist);
  assert.equal(new Set(d.flat()).size, 4);
  recordDuel(hist, d);
  for (const id of d.flat()) players.find((p) => p.id === id).plays++;
  const plays = players.map((p) => p.plays);
  if (r === 14) assert.equal([...hist.pairs.values()].filter((v) => v > 1).length, 0, 'dupla repetida cedo demais');
  assert.ok(Math.max(...plays) - Math.min(...plays) <= 1, `desequilíbrio na rodada ${r}: ${plays}`);
}
const repeats = [...hist.pairs.values()].filter((v) => v > 1).length;
console.log('13 alunos / 30 rodadas → duplas repetidas:', repeats, 'de 60 | partidas:', players.map((p) => p.plays).join(','));
assert.ok(repeats <= 4);

// 5) Rodada completa com apostas.
const room = new Room('TEST', { chips: 100 }, () => {});
const ids = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fer'].map((n, i) => room.join(n, `s${i}`).player.id);
assert.equal(room.start(), null);
const [A, B] = room.duel.pairs;
const bettors = ids.filter((id) => !room.duelSlot(id));
assert.equal(room.bet(bettors[0], 0, 30), null);
assert.equal(room.bet(bettors[1], 1, 20), null);
assert.equal(room.bet(bettors[1], 1, 20), 'Você já apostou');
assert.equal(room.bet(A.members[0], 1, 5), 'Quem duela não aposta');
room.startDuel();
A.board.groupOf.forEach((g, i) => { if (g >= 0) room.toggle(A.members[g], i); });
// integrante não pode marcar bloco do parceiro nem passar de 3
const taken = A.owner.findIndex((o) => o === 0);
room.toggle(A.members[1], taken);
assert.equal(A.owner[taken], 0);
[0, 1, 2, 3].forEach((i) => room.toggle(B.members[0], i));
assert.equal(B.owner.filter((o) => o === 0).length, 3);
[4, 5, 6].forEach((i) => room.toggle(B.members[1], i));
A.members.forEach((id) => room.setReady(id, true));
B.members.forEach((id) => room.setReady(id, true));
room.endRound();
room.clearTimers();
const r = room.result;
console.log('vencedor', r.winner, r.reason, 'pontos', r.pairs.map((p) => p.score), 'pote', r.pot, JSON.stringify(r.deltas));
assert.equal(r.winner, 0);
const chips = (id) => room.players.get(id).chips;
assert.equal(chips(bettors[0]), 130); // apostou 30 e ganhou o dobro
assert.equal(chips(bettors[1]), 80); // perdeu 20
assert.equal(chips(A.members[0]) + chips(A.members[1]), 230); // 100+100 + pote de 30 dividido
assert.deepEqual(r.pairs[0].groups.map((g) => g.words.length), [3, 3]); // a resposta vai junto no resultado

// 6) Modo MÉDIO: toda palavra tem frase curta, sem dizer a própria palavra.
const norm = (x) => x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
for (const t of THEMES) for (const w of t.palavras) {
  const f = FRASES[w];
  assert.ok(f, `palavra sem frase: ${w}`);
  assert.ok(f.length <= 34, `frase longa demais: ${f}`);
  assert.ok(!norm(f).includes(norm(w)), `a frase entrega a palavra: ${w} → ${f}`);
}
assert.equal(new Set(Object.values(FRASES)).size, Object.keys(FRASES).length, 'frase repetida');
assert.equal(Object.keys(FRASES).length, seen.size, 'frase de palavra que não está no banco');

// 7) Dificuldade: a cada 2 rodadas sai um FÁCIL e um MÉDIO; no MÉDIO os blocos mostram as frases.
const lv = new Room('NIVL', {}, () => {});
['Ana', 'Bia', 'Caio', 'Duda', 'Edu'].forEach((n, i) => lv.join(n, `l${i}`));
lv.config.rounds = 20;
const levels = [];
for (let k = 0; k < 20; k++) {
  if (k === 0) lv.start();
  else { lv.forceEnd(); lv.next(); }
  lv.clearTimers();
  const d = lv.duel;
  levels.push(d.level);
  for (const pair of d.pairs) {
    const shown = pair.board.labels;
    assert.deepEqual(shown, d.level === 'medio' ? pair.board.words.map((w) => FRASES[w]) : pair.board.words);
  }
  lv.startDuel();
  assert.deepEqual(lv.snapshot().duel.pairs[0].words, d.pairs[0].board.labels);
  assert.equal(lv.snapshot().duel.level, d.level);
}
for (let k = 0; k < 20; k += 2) assert.notEqual(levels[k], levels[k + 1], `rodadas ${k + 1} e ${k + 2} com a mesma dificuldade`);
console.log('dificuldades:', levels.map((x) => (x === 'medio' ? 'M' : 'F')).join(''));
console.log('✔ tudo certo');
