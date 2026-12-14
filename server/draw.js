import { shuffle } from './board.js';

export const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);

// Sorteia 2 duplas (4 alunos) para a próxima rodada.
// Prioridades, da mais forte para a mais fraca:
//  1. quem jogou menos vai primeiro (todo mundo joga 1x por "volta" antes de repetir);
//  2. nunca repetir uma dupla que já jogou junta;
//  3. não colocar de novo quem acabou de jogar na rodada anterior;
//  4. variar os adversários.
export function drawDuel(players, history) {
  if (players.length < 4) return null;
  const { pairs, opponents, lastRound } = history;
  const minPlays = Math.min(...players.map((p) => p.plays));

  // Embaralha e ordena por partidas jogadas; só os 18 mais "atrasados" entram
  // na busca (C(18,4) * 3 = 9180 combinações, instantâneo).
  const pool = shuffle([...players]).sort((a, b) => a.plays - b.plays).slice(0, 18);
  const n = pool.length;
  const count = (map, a, b) => map.get(pairKey(a.id, b.id)) || 0;

  let best = null;
  let bestCost = Infinity;
  for (let i = 0; i < n; i++)
    for (let j = i + 1; j < n; j++)
      for (let k = j + 1; k < n; k++)
        for (let l = k + 1; l < n; l++) {
          const q = [pool[i], pool[j], pool[k], pool[l]];
          let base = 0;
          for (const p of q) {
            base += (p.plays - minPlays) * 5000;
            if (lastRound.has(p.id)) base += 45;
          }
          const options = [
            [[q[0], q[1]], [q[2], q[3]]],
            [[q[0], q[2]], [q[1], q[3]]],
            [[q[0], q[3]], [q[1], q[2]]],
          ];
          for (const [x, y] of options) {
            let cost = base;
            cost += 1000 * (count(pairs, x[0], x[1]) + count(pairs, y[0], y[1]));
            for (const a of x) for (const b of y) cost += 12 * count(opponents, a, b);
            cost += Math.random() * 8;
            if (cost < bestCost) {
              bestCost = cost;
              best = [x.map((p) => p.id), y.map((p) => p.id)];
            }
          }
        }
  return shuffle(best).map((pair) => shuffle(pair));
}

export function recordDuel(history, duelPairs) {
  const [x, y] = duelPairs;
  const bump = (map, a, b) => map.set(pairKey(a, b), (map.get(pairKey(a, b)) || 0) + 1);
  bump(history.pairs, x[0], x[1]);
  bump(history.pairs, y[0], y[1]);
  for (const a of x) for (const b of y) bump(history.opponents, a, b);
  history.lastRound = new Set([...x, ...y]);
}
