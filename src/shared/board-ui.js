import { h, wordClass } from './dom.js';

// Tamanho da letra de uma frase (modo MÉDIO): quanto mais comprida, menor.
const phraseClass = (t) => (t.length > 26 ? 'p3' : t.length > 18 ? 'p2' : 'p1');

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
    // phrase = true no modo MÉDIO (cada bloco é uma frase curta, não uma palavra)
    setWords(ws, phrase = false) {
      const next = ws || Array(9).fill('');
      const sig = `${phrase ? 'f' : 'p'}|${next.join('|')}`;
      if (words === sig) return;
      words = sig;
      el.classList.toggle('phrases', phrase);
      keys.forEach((k, i) => {
        k.querySelector('.w').textContent = next[i] || '';
        k.classList.remove('long', 'xlong', 'xxlong', 'phrase', 'p1', 'p2', 'p3');
        const c = !next[i] ? '' : phrase ? `phrase ${phraseClass(next[i])}` : wordClass(next[i]);
        if (c) k.classList.add(...c.split(' '));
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
