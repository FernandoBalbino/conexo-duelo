import { io } from 'socket.io-client';
import { h, $ } from './dom.js';

export const socket = io({ reconnectionDelay: 600, reconnectionDelayMax: 4000 });

let offset = 0;
export const serverNow = () => Date.now() + offset;

const listeners = new Set();
export let state = null;
export function onState(fn) {
  listeners.add(fn);
  if (state) fn(state, null);
}

socket.on('state', (s) => {
  offset = s.serverNow - Date.now();
  const prev = state;
  state = s;
  for (const fn of listeners) fn(s, prev);
});

export function call(event, payload) {
  return new Promise((resolve) => {
    const t = setTimeout(() => resolve({ error: 'Sem resposta do servidor' }), 8000);
    socket.emit(event, payload, (res) => {
      clearTimeout(t);
      resolve(res || {});
    });
  });
}

// Faixa "reconectando..." quando a internet cai.
function banner(show) {
  let el = $('.conn');
  if (show && !el) document.body.append(h('div.conn', {}, 'reconectando…'));
  if (!show && el) el.remove();
}
let wasConnected = false;
socket.on('connect', () => {
  wasConnected = true;
  banner(false);
});
socket.on('disconnect', () => wasConnected && banner(true));

export const playerById = (s, id) => s?.players.find((p) => p.id === id);
