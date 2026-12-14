// Mini helpers de DOM (sem framework, para ficar leve nos Chromebooks).
export function h(tag, attrs = {}, ...children) {
  const [name, ...classes] = tag.split('.');
  const el = document.createElement(name || 'div');
  if (classes.length) el.className = classes.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k.startsWith('--')) el.style.setProperty(k, v);
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'text') el.textContent = v;
    else if (k === 'class') el.className += ` ${v}`;
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) {
    if (c == null || c === false) continue;
    el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);

export function initials(name = '?') {
  const parts = name.trim().split(/\s+/);
  return (parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2)).toUpperCase();
}

export function avatar(p, size = 40) {
  return h('div.av', { '--av': p?.color || '#666', '--s': `${size}px`, class: p && !p.online ? 'off' : '' }, initials(p?.name || '?'));
}

export function chipIcon(size = 28) {
  return h('span.chip-ico', { '--s': `${size}px` });
}

export const fmt = (n) => Math.round(n).toLocaleString('pt-BR');

let toastTimer;
export function toast(msg) {
  let el = $('.toast');
  if (!el) {
    el = h('div.toast');
    document.body.append(el);
  }
  el.textContent = msg;
  requestAnimationFrame(() => el.classList.add('show'));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

export function wordClass(word) {
  const longest = Math.max(...word.split(' ').map((w) => w.length));
  if (word.length > 20 || longest > 11) return 'xxlong';
  if (word.length > 13 || longest > 9) return 'xlong';
  if (word.length > 9 || longest > 7) return 'long';
  return '';
}

// Anima um número de A até B.
export function countTo(el, from, to, ms = 700) {
  const t0 = performance.now();
  const step = (t) => {
    const k = Math.min(1, (t - t0) / ms);
    const e = 1 - (1 - k) ** 3;
    el.textContent = fmt(from + (to - from) * e);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function floatDelta(anchor, delta) {
  if (!delta) return;
  const r = anchor.getBoundingClientRect();
  const el = h('div.float-delta', { class: delta > 0 ? 'up' : 'down' }, `${delta > 0 ? '+' : '−'}${fmt(Math.abs(delta))}`);
  el.style.left = `${r.left + r.width / 2 - 30}px`;
  el.style.top = `${r.top - 10}px`;
  el.style.position = 'fixed';
  document.body.append(el);
  setTimeout(() => el.remove(), 1400);
}

// FLIP: anima elementos de onde estavam para onde ficaram depois de reordenar.
export function flip(container, mutate, ms = 600) {
  const kids = [...container.children];
  const before = new Map(kids.map((k) => [k, k.getBoundingClientRect()]));
  mutate();
  for (const k of container.children) {
    const a = before.get(k);
    if (!a) continue;
    const b = k.getBoundingClientRect();
    const dx = a.left - b.left;
    const dy = a.top - b.top;
    if (!dx && !dy) continue;
    k.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
