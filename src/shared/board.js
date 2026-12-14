import { h, wordClass } from './dom.js';
import { REVEAL_STEP_MS, REVEAL_MS } from '../../shared/constants.js';
import { serverNow } from './net.js';

// Tabuleiro 3x3 de teclas. Usado na TV, no Chromebook de quem duela e na
// mini-visão de quem está apostando.
export function createBoard({ onTap } = {}) {
  const el = h('div.board');
  const keys = [];
  for (let i = 0; i < 9; i++) {
    const k = h('button.key', { type: 'button', tabindex: onTap ? 0 : -1 }, h('span.w'), h('span.tag'));
    if (onTap) k.addEventListener('click', () => onTap(i, k));
    else k.style.cursor = 'default';
    keys.push(k);
    el.append(k);
  }
  let words = null;
  let frozen = false;

  return {
    el,
    keys,
    setWords(ws) {
      const next = ws || Array(9).fill('');
      if (words && next.join('|') === words.join('|')) return;
      words = next;
      keys.forEach((k, i) => {
        k.querySelector('.w').textContent = next[i] || '';
        k.classList.remove('long', 'xlong');
        const c = next[i] ? wordClass(next[i]) : '';
        if (c) k.classList.add(c);
      });
    },
    // owner[i] = -1 | 0 | 1 ; colors/labels por integrante ; mySlot destaca o que é "meu"
    setOwner(owner, colors, labels, mySlot = null) {
      if (frozen) return;
      keys.forEach((k, i) => {
        const o = owner?.[i] ?? -1;
        k.classList.toggle('picked', o >= 0);
        k.classList.toggle('mine', mySlot != null && o === mySlot);
        k.classList.toggle('theirs', mySlot != null && o >= 0 && o !== mySlot);
        if (o >= 0) {
          k.style.setProperty('--c', colors[o]);
          k.querySelector('.tag').textContent = labels[o];
        }
      });
    },
    freeze() {
      frozen = true;
    },
    reset() {
      frozen = false;
      keys.forEach((k) => k.classList.remove('ok', 'bad', 'joker', 'miss', 'pulse', 'dim', 'picked', 'mine', 'theirs'));
    },
    reveal(i, status, animate = true) {
      const k = keys[i];
      if (animate) {
        k.classList.remove('pulse');
        void k.offsetWidth;
        k.classList.add('pulse');
      }
      k.classList.add(status);
      if (status === 'ok' || status === 'bad') {
        k.style.setProperty('--c', status === 'ok' ? '#22D36B' : '#FF3B4E');
        k.querySelector('.tag').textContent = status === 'ok' ? '✓' : '✗';
      }
    },
  };
}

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
