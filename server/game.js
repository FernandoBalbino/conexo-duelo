import crypto from 'node:crypto';
import { THEME_BY_ID, DEFAULT_THEMES, conflict } from './bank.js';
import { makeBoard, scoreBoard } from './board.js';
import { frase } from './frases.js';
import { drawDuel, recordDuel } from './draw.js';
import {
  SORTEIO_MS, MIN_PLAYERS, PICKS_PER_MEMBER, BOARD_SIZE, AVATAR_COLORS, ROUND_TIMES,
} from '../shared/constants.js';

const token = () => crypto.randomBytes(12).toString('base64url');
const clampInt = (v, min, max, def) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : def;
};

export function sanitizeConfig(raw, prev = null) {
  if (!raw || typeof raw !== 'object') raw = {};
  const base = prev || { themes: DEFAULT_THEMES, roundTime: 60, rounds: 8, chips: 100 };
  let themes = Array.isArray(raw.themes) ? [...new Set(raw.themes)].filter((id) => THEME_BY_ID.has(id)) : base.themes;
  const hasPair = themes.some((a) => themes.some((b) => !conflict(a, b)));
  if (!hasPair) themes = base.themes;
  return {
    themes,
    roundTime: raw.roundTime != null ? clampInt(raw.roundTime, 20, 300, base.roundTime) : base.roundTime,
    rounds: raw.rounds != null ? clampInt(raw.rounds, 1, 60, base.rounds) : base.rounds,
    chips: raw.chips != null ? clampInt(raw.chips, 10, 100000, base.chips) : base.chips,
  };
}

export const ROUND_TIME_OPTIONS = ROUND_TIMES;

export class Room {
  constructor(code, config, onChange) {
    this.code = code;
    this.hostToken = token();
    this.config = sanitizeConfig(config);
    this.onChange = onChange;
    this.phase = 'lobby';
    this.round = 0;
    this.players = new Map();
    this.colorSeq = 0;
    this.history = { pairs: new Map(), opponents: new Map(), lastRound: new Set() };
    this.themeUsage = new Map();
    this.wordUse = new Map(); // palavras já vistas na partida (não repetir)
    this.levelUse = { facil: 0, medio: 0 }; // quantas rodadas de cada dificuldade
    this.duel = null;
    this.bets = new Map();
    this.result = null;
    this.timers = [];
    this.lastActivity = Date.now();
    this.hostSockets = new Set();
    this.version = 0;
  }

  // ---------- util ----------
  touch() {
    this.lastActivity = Date.now();
    this.version++;
    this.onChange(this);
  }

  clearTimers() {
    for (const t of this.timers) clearTimeout(t);
    this.timers = [];
  }

  later(ms, fn) {
    const t = setTimeout(() => {
      this.timers = this.timers.filter((x) => x !== t);
      fn();
    }, ms);
    this.timers.push(t);
  }

  onlinePlayers() {
    return [...this.players.values()].filter((p) => p.online);
  }

  get socketCount() {
    let n = this.hostSockets.size;
    for (const p of this.players.values()) n += p.sockets.size;
    return n;
  }

  duelSlot(playerId) {
    if (!this.duel) return null;
    for (let pi = 0; pi < 2; pi++) {
      const slot = this.duel.pairs[pi].members.indexOf(playerId);
      if (slot >= 0) return { pi, slot };
    }
    return null;
  }

  // ---------- jogadores ----------
  join(name, socketId) {
    const clean = String(name || '').replace(/\s+/g, ' ').trim().slice(0, 16);
    if (clean.length < 2) return { error: 'Nome muito curto' };
    // Voltar como o mesmo jogador só com o token salvo no aparelho (player:resume).
    // Nome repetido vira "Ana 2": ninguém assume as fichas de outro só digitando o nome.
    if (this.players.size >= 80) return { error: 'Sala cheia' };
    let finalName = clean;
    let n = 2;
    const taken = (nm) => [...this.players.values()].some((p) => p.name.toLowerCase() === nm.toLowerCase());
    while (taken(finalName)) finalName = `${clean.slice(0, 13)} ${n++}`;

    const plays = this.players.size ? Math.min(...[...this.players.values()].map((p) => p.plays)) : 0;
    const p = {
      id: token().slice(0, 8),
      token: token(),
      name: finalName,
      chips: this.config.chips,
      color: AVATAR_COLORS[this.colorSeq++ % AVATAR_COLORS.length],
      online: true,
      sockets: new Set([socketId]),
      plays,
      wins: 0,
    };
    this.players.set(p.id, p);
    if (this.chipsBefore) this.chipsBefore[p.id] = p.chips;
    if (this.result) this.result.chipsBefore[p.id] = p.chips;
    this.touch();
    return { player: p };
  }

  resume(playerId, tok, socketId) {
    const p = this.players.get(playerId);
    if (!p || p.token !== tok) return null;
    p.sockets.add(socketId);
    p.online = true;
    this.touch();
    return p;
  }

  leave(playerId, socketId) {
    const p = this.players.get(playerId);
    if (!p) return;
    p.sockets.delete(socketId);
    if (p.sockets.size === 0) {
      p.online = false;
      this.touch();
    }
  }

  kick(playerId) {
    const p = this.players.get(playerId);
    if (!p) return null;
    this.players.delete(playerId);
    const bet = this.bets.get(playerId);
    if (bet) this.bets.delete(playerId);
    this.touch();
    return p;
  }

  // ---------- configuração ----------
  setConfig(raw) {
    if (this.phase !== 'lobby') {
      // Depois de começar, só dá para mudar o nº de rodadas e o tempo.
      const next = sanitizeConfig({ rounds: raw.rounds, roundTime: raw.roundTime }, this.config);
      this.config.rounds = Math.max(next.rounds, this.round);
      this.config.roundTime = next.roundTime;
    } else {
      const before = this.config.chips;
      this.config = sanitizeConfig(raw, this.config);
      if (this.config.chips !== before) for (const p of this.players.values()) p.chips = this.config.chips;
    }
    this.touch();
  }

  // ---------- rodada ----------
  start() {
    if (this.phase !== 'lobby') return 'Já começou';
    if (this.onlinePlayers().length < MIN_PLAYERS) return `Precisa de ${MIN_PLAYERS} alunos`;
    this.startRound();
    return null;
  }

  next() {
    if (this.phase !== 'resultado') return 'Ainda não acabou a rodada';
    if (this.round >= this.config.rounds) {
      this.finish();
      return null;
    }
    if (this.onlinePlayers().length < MIN_PLAYERS) return `Precisa de ${MIN_PLAYERS} alunos online`;
    this.startRound();
    return null;
  }

  startRound() {
    this.clearTimers();
    const online = this.onlinePlayers();
    const pairs = drawDuel(online, this.history);
    if (!pairs) return;
    recordDuel(this.history, pairs);
    for (const id of pairs.flat()) this.players.get(id).plays++;

    const boardA = makeBoard(this.config.themes, this.themeUsage, null, this.wordUse);
    const boardB = makeBoard(this.config.themes, this.themeUsage, boardA.themes, this.wordUse, new Set(boardA.words));
    // Dificuldade: no MÉDIO os blocos mostram a frase que explica cada palavra.
    const level = this.pickLevel();
    for (const board of [boardA, boardB]) board.labels = level === 'medio' ? board.words.map(frase) : board.words;

    this.round++;
    this.phase = 'sorteio';
    this.bets = new Map();
    this.result = null;
    this.chipsBefore = Object.fromEntries([...this.players.values()].map((p) => [p.id, p.chips]));
    const now = Date.now();
    this.duel = {
      level,
      pairs: [boardA, boardB].map((board, i) => ({
        members: pairs[i],
        board,
        owner: Array(BOARD_SIZE).fill(-1),
        ready: [false, false],
        doneAt: null,
      })),
      sorteioEndsAt: now + SORTEIO_MS,
      startedAt: null,
      endsAt: null,
      betsOpen: true,
      betsCloseAt: null,
    };
    this.later(SORTEIO_MS, () => this.startDuel());
    this.touch();
  }

  // Vai alternando: quem saiu menos vem agora; empatou, sorteia. Assim, a cada
  // duas rodadas sai um FÁCIL e um MÉDIO, mas a ordem continua sendo surpresa.
  pickLevel() {
    const { facil, medio } = this.levelUse;
    const level = facil === medio ? (Math.random() < 0.5 ? 'facil' : 'medio') : facil < medio ? 'facil' : 'medio';
    this.levelUse[level]++;
    return level;
  }

  startDuel() {
    if (this.phase !== 'sorteio') return;
    const now = Date.now();
    const ms = this.config.roundTime * 1000;
    this.phase = 'duelo';
    this.duel.startedAt = now;
    this.duel.endsAt = now + ms;
    // Apostas fecham na metade do tempo (ou quando a 1ª dupla aperta "feito").
    this.duel.betsCloseAt = now + Math.round(ms / 2);
    this.later(ms / 2, () => this.closeBets());
    this.later(ms, () => this.endRound());
    this.touch();
  }

  closeBets() {
    if (!this.duel || !this.duel.betsOpen) return;
    this.duel.betsOpen = false;
    this.touch();
  }

  toggle(playerId, idx) {
    if (this.phase !== 'duelo') return;
    const at = this.duelSlot(playerId);
    if (!at) return;
    const pair = this.duel.pairs[at.pi];
    if (pair.doneAt || pair.ready[at.slot]) return;
    const i = Number(idx);
    if (!Number.isInteger(i) || i < 0 || i >= BOARD_SIZE) return;
    if (pair.owner[i] === at.slot) {
      pair.owner[i] = -1;
    } else if (pair.owner[i] === -1) {
      const mine = pair.owner.filter((o) => o === at.slot).length;
      if (mine >= PICKS_PER_MEMBER) return;
      pair.owner[i] = at.slot;
    } else {
      return; // bloco do parceiro: não pode
    }
    this.touch();
  }

  setReady(playerId, ready) {
    if (this.phase !== 'duelo') return;
    const at = this.duelSlot(playerId);
    if (!at) return;
    const pair = this.duel.pairs[at.pi];
    if (pair.doneAt) return;
    const full = pair.owner.filter((o) => o !== -1).length === PICKS_PER_MEMBER * 2;
    if (ready && !full) return;
    pair.ready[at.slot] = Boolean(ready);
    if (pair.ready[0] && pair.ready[1]) {
      pair.doneAt = Date.now();
      this.duel.betsOpen = false;
      if (this.duel.pairs.every((p) => p.doneAt)) this.later(900, () => this.endRound());
    }
    this.touch();
  }

  bet(playerId, pairIdx, amount) {
    if (!['sorteio', 'duelo'].includes(this.phase) || !this.duel?.betsOpen) return 'Apostas fechadas';
    const p = this.players.get(playerId);
    if (!p) return 'Jogador não encontrado';
    if (this.duelSlot(playerId)) return 'Quem duela não aposta';
    if (this.bets.has(playerId)) return 'Você já apostou';
    const pi = Number(pairIdx);
    if (pi !== 0 && pi !== 1) return 'Dupla inválida';
    const value = Math.floor(Number(amount));
    if (!Number.isFinite(value) || value < 1) return 'Aposta inválida';
    if (value > p.chips) return 'Fichas insuficientes';
    p.chips -= value;
    this.bets.set(playerId, { pair: pi, amount: value, at: Date.now() });
    this.touch();
    return null;
  }

  endRound() {
    if (this.phase !== 'duelo') return;
    this.clearTimers();
    const now = Date.now();
    const scored = this.duel.pairs.map((pair) => scoreBoard(pair.board, pair.owner));

    // Vencedor: mais blocos certos → mais grupos completos → quem apertou "feito" antes.
    let winner = -1;
    let reason = 'empate';
    const [a, b] = scored;
    if (a.score !== b.score) {
      winner = a.score > b.score ? 0 : 1;
      reason = 'pontos';
    } else if (a.complete !== b.complete) {
      winner = a.complete > b.complete ? 0 : 1;
      reason = 'grupos';
    } else {
      const da = this.duel.pairs[0].doneAt ?? Infinity;
      const db = this.duel.pairs[1].doneAt ?? Infinity;
      if (da !== db) {
        winner = da < db ? 0 : 1;
        reason = 'tempo';
      }
    }

    const pot = [0, 0];
    for (const bt of this.bets.values()) pot[bt.pair] += bt.amount;

    const deltas = new Map();
    const add = (id, v, kind) => {
      const d = deltas.get(id) || { delta: 0, kind };
      d.delta += v;
      deltas.set(id, d);
    };

    for (const [id, bt] of this.bets) {
      const p = this.players.get(id);
      if (!p) continue;
      if (winner === -1) {
        p.chips += bt.amount; // empate: devolve
        add(id, 0, 'aposta');
      } else if (bt.pair === winner) {
        p.chips += bt.amount * 2; // ganha o dobro do que apostou
        add(id, bt.amount, 'aposta');
      } else {
        add(id, -bt.amount, 'aposta'); // já foi descontado na hora da aposta
      }
    }
    if (winner !== -1) {
      const members = this.duel.pairs[winner].members;
      const prize = pot[winner];
      const half = Math.floor(prize / 2);
      members.forEach((id, i) => {
        const p = this.players.get(id);
        if (!p) return;
        const share = i === 0 ? prize - half : half;
        p.chips += share;
        p.wins++;
        add(id, share, 'duelo');
      });
    }

    this.phase = 'resultado';
    this.result = {
      at: now,
      winner,
      reason,
      pot,
      prize: winner === -1 ? 0 : pot[winner],
      pairs: scored.map((s, i) => ({ ...s, doneAt: this.duel.pairs[i].doneAt })),
      chipsBefore: { ...this.chipsBefore },
      deltas: [...deltas].map(([id, d]) => ({ id, ...d })),
    };
    this.touch();
  }

  finish() {
    this.clearTimers();
    this.phase = 'fim';
    this.touch();
  }

  restart() {
    this.clearTimers();
    this.phase = 'lobby';
    this.round = 0;
    this.duel = null;
    this.result = null;
    this.bets = new Map();
    this.history = { pairs: new Map(), opponents: new Map(), lastRound: new Set() };
    this.themeUsage = new Map();
    this.wordUse = new Map();
    this.levelUse = { facil: 0, medio: 0 };
    for (const p of this.players.values()) {
      p.chips = this.config.chips;
      p.plays = 0;
      p.wins = 0;
    }
    this.touch();
  }

  forceEnd() {
    if (this.phase === 'sorteio') {
      this.clearTimers();
      this.startDuel();
    }
    if (this.phase === 'duelo') this.endRound();
  }

  // ---------- estado público (sem a resposta dos tabuleiros!) ----------
  snapshot() {
    const d = this.duel;
    const showBoards = d && this.phase !== 'sorteio';
    return {
      code: this.code,
      phase: this.phase,
      round: this.round,
      config: this.config,
      serverNow: Date.now(),
      players: [...this.players.values()].map((p) => ({
        id: p.id, name: p.name, chips: p.chips, color: p.color, online: p.online, plays: p.plays, wins: p.wins,
      })),
      duel: d && ['sorteio', 'duelo', 'resultado'].includes(this.phase) ? {
        level: d.level,
        sorteioEndsAt: d.sorteioEndsAt,
        startedAt: d.startedAt,
        endsAt: d.endsAt,
        betsOpen: d.betsOpen,
        betsCloseAt: d.betsCloseAt,
        pairs: d.pairs.map((pair) => ({
          members: pair.members,
          words: showBoards ? pair.board.labels : null, // palavras (FÁCIL) ou frases (MÉDIO)
          owner: pair.owner,
          ready: pair.ready,
          doneAt: pair.doneAt,
        })),
      } : null,
      bets: [...this.bets].map(([id, b]) => ({ id, pair: b.pair, amount: b.amount, at: b.at })),
      result: this.phase === 'resultado' ? this.result : null,
    };
  }
}
