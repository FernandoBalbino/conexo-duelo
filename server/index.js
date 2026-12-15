import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Server } from 'socket.io';
import { Room } from './game.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'public');
const PORT = Number(process.env.PORT) || 3000;

// ---------- arquivos estáticos ----------
// Tudo já vem minificado e pré-comprimido (.br/.gz) do build local, então o
// servidor só carrega na memória e entrega: quase zero CPU no Render.
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp4': 'video/mp4',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
};
const files = new Map();
function load(dir, prefix = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const url = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      load(full, url);
      continue;
    }
    if (/\.(br|gz)$/.test(entry.name)) continue;
    const ext = path.extname(entry.name);
    const f = {
      body: fs.readFileSync(full),
      type: TYPES[ext] || 'application/octet-stream',
      cache: url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : url.startsWith('/video/') ? 'public, max-age=86400' : 'no-cache',
    };
    if (fs.existsSync(`${full}.br`)) f.br = fs.readFileSync(`${full}.br`);
    if (fs.existsSync(`${full}.gz`)) f.gz = fs.readFileSync(`${full}.gz`);
    files.set(url, f);
  }
}
load(ROOT);

const ROUTES = {
  '/': '/index.html',
  '/professor': '/professor.html',
  '/tv': '/professor.html',
  '/slide': '/slides.html',
  '/slides': '/slides.html',
  '/como-jogar': '/slides.html',
  '/video': '/slides.html', // abre os slides já no vídeo
};

const server = http.createServer((req, res) => {
  let p;
  try {
    p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  } catch {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('requisição inválida');
    return;
  }
  if (p === '/healthz') {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('ok');
    return;
  }
  if (/^\/[A-Za-z]{4}$/.test(p)) p = '/index.html'; // atalho: site.com/ABCD
  p = ROUTES[p] || p;
  const f = files.get(p);
  if (!f || req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('não encontrado');
    return;
  }
  const accept = String(req.headers['accept-encoding'] || '');
  const headers = { 'content-type': f.type, 'cache-control': f.cache, vary: 'accept-encoding' };
  let body = f.body;
  if (f.br && accept.includes('br')) {
    body = f.br;
    headers['content-encoding'] = 'br';
  } else if (f.gz && accept.includes('gzip')) {
    body = f.gz;
    headers['content-encoding'] = 'gzip';
  }
  // Vídeo: pedidos por partes (Range), para o player poder pular e começar a tocar antes de baixar tudo.
  if (!headers['content-encoding']) {
    headers['accept-ranges'] = 'bytes';
    const m = /^bytes=(\d*)-(\d*)$/.exec(String(req.headers.range || ''));
    if (m && (m[1] || m[2])) {
      const size = body.length;
      const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
      const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
      if (start >= size || start > end) {
        res.writeHead(416, { 'content-range': `bytes */${size}` });
        res.end();
        return;
      }
      headers['content-range'] = `bytes ${start}-${end}/${size}`;
      headers['content-length'] = end - start + 1;
      res.writeHead(206, headers);
      res.end(req.method === 'HEAD' ? undefined : body.subarray(start, end + 1));
      return;
    }
  }
  headers['content-length'] = body.length;
  res.writeHead(200, headers);
  res.end(req.method === 'HEAD' ? undefined : body);
});

// ---------- tempo real ----------
const io = new Server(server, {
  serveClient: false,
  pingInterval: 20000,
  pingTimeout: 25000,
  maxHttpBufferSize: 1e4,
  cors: { origin: false },
});

const rooms = new Map();
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';

function newCode() {
  for (let tries = 0; tries < 1000; tries++) {
    let c = '';
    for (let i = 0; i < 4; i++) c += LETTERS[Math.floor(Math.random() * LETTERS.length)];
    if (!rooms.has(c)) return c;
  }
  throw new Error('sem códigos livres');
}

// Junta várias mudanças seguidas num único envio (economiza rede e CPU).
const pending = new Set();
function scheduleEmit(room) {
  if (pending.has(room)) return;
  pending.add(room);
  setTimeout(() => {
    pending.delete(room);
    if (rooms.get(room.code) === room) io.to(room.code).emit('state', room.snapshot());
  }, 40);
}

const ack = (fn, data) => {
  if (typeof fn === 'function') fn(data);
};
// Payload vindo do cliente pode ser qualquer coisa (null, número…): normaliza.
const obj = (v) => (v && typeof v === 'object' ? v : {});

const MAX_ROOMS = 300;
const MAX_ROOMS_PER_IP = 20; // uma escola inteira atrás do mesmo IP ainda cabe
// IP do cliente. Só confiamos no X-Forwarded-For atrás de um proxy conhecido:
// no Render (que define RENDER=true sozinho) ou com TRUST_PROXY=1. Aí usamos o
// último salto, que é o que o proxy acrescentou e o cliente não controla.
const TRUST_PROXY = process.env.TRUST_PROXY ? process.env.TRUST_PROXY === '1' : Boolean(process.env.RENDER);
const clientIp = (socket) => {
  if (TRUST_PROXY) {
    const hops = String(socket.handshake.headers['x-forwarded-for'] || '')
      .split(',')
      .map((h) => h.trim())
      .filter(Boolean);
    if (hops.length) return hops.at(-1);
  }
  return socket.handshake.address || '';
};
// Criações de sala por IP no minuto atual (reconectar não zera).
const createsByIp = new Map();
setInterval(() => createsByIp.clear(), 60e3).unref();
const dropRoom = (room) => {
  room.clearTimers();
  rooms.delete(room.code);
};

io.on('connection', (socket) => {
  // Limite simples de eventos por socket (evita clique-metralhadora).
  let budget = 25;
  const refill = setInterval(() => {
    budget = 25;
  }, 1000);
  const allowed = () => budget-- > 0;
  // Um erro num evento nunca derruba o servidor (todas as salas vivem na memória).
  const on = (event, fn) =>
    socket.on(event, (...args) => {
      try {
        fn(...args);
      } catch (err) {
        console.error(`[${event}]`, err);
      }
    });
  const ip = clientIp(socket);

  const roomOf = () => rooms.get(socket.data.code);
  // Se o mesmo socket entra em outra sala, sai da anterior direito.
  const detach = () => {
    const room = roomOf();
    if (!room) return;
    socket.leave(room.code);
    if (socket.data.host) room.hostSockets.delete(socket.id);
    if (socket.data.playerId) room.leave(socket.data.playerId, socket.id);
    socket.data = {};
  };
  const asHost = () => {
    const room = roomOf();
    return room && socket.data.host ? room : null;
  };
  const asPlayer = () => {
    const room = roomOf();
    return room && socket.data.playerId && room.players.has(socket.data.playerId) ? room : null;
  };

  on('host:create', (config, cb) => {
    if (!allowed()) return;
    const creates = (createsByIp.get(ip) || 0) + 1;
    createsByIp.set(ip, creates);
    if (creates > 10) return ack(cb, { error: 'Calma! Espere um minuto para criar outra sala' });
    // A sala anterior deste mesmo professor, se ninguém entrou nela, é descartada.
    const prev = asHost();
    detach();
    if (prev && prev.players.size === 0 && prev.hostSockets.size === 0) dropRoom(prev);
    let mine = 0;
    for (const r of rooms.values()) if (r.creatorIp === ip) mine++;
    if (rooms.size >= MAX_ROOMS || mine >= MAX_ROOMS_PER_IP) {
      return ack(cb, { error: 'Muitas salas abertas, tente de novo em instantes' });
    }
    const room = new Room(newCode(), obj(config), scheduleEmit);
    room.creatorIp = ip;
    rooms.set(room.code, room);
    socket.data = { code: room.code, host: true };
    room.hostSockets.add(socket.id);
    socket.join(room.code);
    ack(cb, { code: room.code, hostToken: room.hostToken });
    scheduleEmit(room);
  });

  on('host:resume', (payload, cb) => {
    if (!allowed()) return;
    const { code, hostToken } = obj(payload);
    const room = rooms.get(String(code || '').toUpperCase());
    if (!room || room.hostToken !== hostToken) return ack(cb, { error: 'Sala não existe mais' });
    detach();
    socket.data = { code: room.code, host: true };
    room.hostSockets.add(socket.id);
    socket.join(room.code);
    ack(cb, { ok: true });
    scheduleEmit(room);
  });

  const hostAction = (event, fn) => {
    on(event, (payload, cb) => {
      if (!allowed()) return;
      const room = asHost();
      if (!room) return ack(cb, { error: 'Sem permissão' });
      const error = fn(room, obj(payload));
      ack(cb, error ? { error } : { ok: true });
    });
  };
  hostAction('host:config', (room, cfg) => room.setConfig(cfg));
  hostAction('host:start', (room) => room.start());
  hostAction('host:next', (room) => room.next());
  hostAction('host:endRound', (room) => room.forceEnd());
  hostAction('host:finish', (room) => room.finish());
  hostAction('host:restart', (room) => room.restart());
  hostAction('host:kick', (room, { id }) => {
    const p = room.kick(id);
    if (!p) return;
    for (const sid of p.sockets) {
      const s = io.sockets.sockets.get(sid);
      if (!s) continue;
      s.emit('kicked');
      s.leave(room.code);
      s.data = {};
    }
  });

  on('player:join', (payload, cb) => {
    if (!allowed()) return;
    const { code, name } = obj(payload);
    const room = rooms.get(String(code || '').trim().toUpperCase());
    if (!room) return ack(cb, { error: 'Sala não encontrada' });
    detach();
    const { player, error } = room.join(name, socket.id);
    if (error) return ack(cb, { error });
    socket.data = { code: room.code, playerId: player.id };
    socket.join(room.code);
    ack(cb, { code: room.code, playerId: player.id, token: player.token, name: player.name });
  });

  on('player:resume', (payload, cb) => {
    if (!allowed()) return;
    const { code, playerId, token } = obj(payload);
    const room = rooms.get(String(code || '').toUpperCase());
    const player = room?.resume(playerId, token, socket.id);
    if (!player) return ack(cb, { error: 'Sessão expirada' });
    socket.data = { code: room.code, playerId: player.id };
    socket.join(room.code);
    ack(cb, { code: room.code, playerId: player.id, name: player.name });
  });

  on('duel:toggle', (idx) => {
    if (!allowed()) return;
    asPlayer()?.toggle(socket.data.playerId, idx);
  });

  on('duel:ready', (ready) => {
    if (!allowed()) return;
    asPlayer()?.setReady(socket.data.playerId, ready);
  });

  on('bet:place', (payload, cb) => {
    if (!allowed()) return;
    const { pair, amount } = obj(payload);
    const room = asPlayer();
    if (!room) return ack(cb, { error: 'Sem sala' });
    const error = room.bet(socket.data.playerId, pair, amount);
    ack(cb, error ? { error } : { ok: true });
  });

  on('disconnect', () => {
    clearInterval(refill);
    const room = roomOf();
    if (!room) return;
    if (socket.data.host) room.hostSockets.delete(socket.id);
    if (socket.data.playerId) room.leave(socket.data.playerId, socket.id);
  });
});

// Faxina: sala vazia e sem conexões some em 15 min; sem conexões, em 1h;
// parada há 5h, apagada de qualquer jeito.
setInterval(() => {
  const now = Date.now();
  for (const room of [...rooms.values()]) {
    const idle = now - room.lastActivity;
    const offline = room.socketCount === 0;
    if ((offline && room.players.size === 0 && idle > 15 * 60e3) || (offline && idle > 60 * 60e3) || idle > 5 * 60 * 60e3) {
      dropRoom(room);
    }
  }
}, 5 * 60e3).unref();

// Última rede de proteção: registra e segue (reiniciar apagaria todas as salas).
process.on('uncaughtException', (err) => console.error('uncaught', err));

server.listen(PORT, () => {
  console.log(`Conexo Duelo em http://localhost:${PORT}  (${files.size} arquivos em memória)`);
});
