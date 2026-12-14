import { REVEAL_STEP_MS, REVEAL_MS } from '../../shared/constants.js';
import { serverNow } from './net.js';

export { createBoard } from './board-ui.js';

// Ordem da revelação: alterna dupla A e dupla B, bloco a bloco
// (primeiro os 3 do integrante 1, depois os 3 do integrante 2).
export function revealPlan(result, owners) {
  const seqs = owners.map((o) => {
    const s = [[], []];
    o.forEach((x, i) => (x === 0 || x === 1) && s[x].push(i));
    return [...s[0], ...s[1]];
  });
  const steps = [];
  for (let k = 0; k < 6; k++)
    for (const pi of [0, 1]) {
      const cell = seqs[pi][k];
      if (cell != null) steps.push({ at: 800 + (k * 2 + pi) * REVEAL_STEP_MS, pi, cell, status: result.pairs[pi].status[cell] });
    }
  const groupsAt = 800 + 12 * REVEAL_STEP_MS;
  return { steps, groupsAt, winnerAt: groupsAt + 1600, endAt: REVEAL_MS };
}

// Agenda a revelação no relógio do servidor. Se a tela entrar atrasada
// (recarregou), aplica na hora o que já passou, sem animação.
export function playReveal({ result, owners, onStep, onGroups, onWinner, onEnd }) {
  const plan = revealPlan(result, owners);
  const timers = [];
  const at = (ms, fn) => {
    const wait = result.at + ms - serverNow();
    if (wait <= 0) fn(false);
    else timers.push(setTimeout(() => fn(true), wait));
  };
  for (const s of plan.steps) at(s.at, (anim) => onStep?.(s, anim));
  at(plan.groupsAt, (anim) => onGroups?.(anim));
  at(plan.winnerAt, (anim) => onWinner?.(anim));
  at(plan.endAt, (anim) => onEnd?.(anim));
  return () => timers.forEach(clearTimeout);
}
