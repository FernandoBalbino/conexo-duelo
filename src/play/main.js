import '../styles/base.css';
import '../styles/play.css';
import { h, $, avatar, chipIcon, fmt, toast, countTo, floatDelta, initials } from '../shared/dom.js';
import { socket, onState, call, serverNow, playerById } from '../shared/net.js';
import { createBoard, playReveal } from '../shared/board.js';
import { confetti, sfx, unlockAudio } from '../shared/fx.js';
import { createBetTable } from '../three/chips.js';
import { TEAM, PICKS_PER_MEMBER, REVEAL_MS, SORTEIO_MS, LEVEL_STOP_AT, levelById } from '../../shared/constants.js';

const app = $('#app');
const STORE = 'conexo.player';
let me = JSON.parse(localStorage.getItem(STORE) || 'null');
let current = null;
let view = null;
let viewKey = '';

// ---------------------------------------------------------------------------
// carteira (fichas sempre bem visíveis no topo)
// ---------------------------------------------------------------------------
const walletNum = h('span.num', {}, '0');
const wallet = h('div.wallet', {}, chipIcon(40), walletNum);
const meAv = h('span.me-av');
const meName = h('span.me-name');
const levelChip = h('div.level-chip', { hidden: true });
const topbar = h('header.topbar', { hidden: true }, h('div.me', {}, meAv, meName), levelChip, wallet);
document.body.prepend(topbar);
let walletShown = null;

function walletValue(s) {
  const p = playerById(s, me?.playerId);
  if (!p) return 0;
  if (s.phase === 'resultado' && s.result && serverNow() < s.result.at + REVEAL_MS) {
    const bet = s.bets.find((b) => b.id === p.id);
    return (s.result.chipsBefore[p.id] ?? p.chips) - (bet?.amount || 0);
  }
  return p.chips;
}

function paintWallet(s, animate = true) {
  const v = walletValue(s);
  if (walletShown === null || !animate) walletNum.textContent = fmt(v);
  else if (v !== walletShown) {
    countTo(walletNum, walletShown, v, 900);
    floatDelta(wallet, v - walletShown);
    wallet.classList.remove('bump');
    void wallet.offsetWidth;
    wallet.classList.add('bump', v > walletShown ? 'up' : 'down');
    setTimeout(() => wallet.classList.remove('up', 'down'), 1200);
  }
  walletShown = v;
}

// Dificuldade da rodada no topo (aparece quando a roleta da TV para).
let levelTimer = null;
function paintLevel(s) {
  clearTimeout(levelTimer);
  const d = s?.duel;
  if (!d?.level || !['sorteio', 'duelo', 'resultado'].includes(s.phase)) {
    levelChip.hidden = true;
    return;
  }
  const wait = s.phase === 'sorteio' ? d.sorteioEndsAt - SORTEIO_MS + LEVEL_STOP_AT - serverNow() : 0;
  if (wait > 0) {
    levelChip.hidden = true;
    levelTimer = setTimeout(() => paintLevel(current), wait);
    return;
  }
  const l = levelById(d.level);
  const fresh = levelChip.hidden || levelChip.dataset.round !== String(s.round);
  levelChip.style.setProperty('--c', l.cor);
  levelChip.replaceChildren(h('span', {}, l.icone), h('b', {}, l.nome), h('small', {}, l.dica));
  levelChip.hidden = false;
  if (fresh) {
    levelChip.dataset.round = String(s.round);
    levelChip.classList.remove('pop-in');
    void levelChip.offsetWidth;
    levelChip.classList.add('pop-in');
  }
}

// ---------------------------------------------------------------------------
function myRole(s) {
  const d = s.duel;
  if (!d) return null;
  for (let pi = 0; pi < 2; pi++) {
    const slot = d.pairs[pi].members.indexOf(me?.playerId);
    if (slot >= 0) return { pi, slot };
  }
  return null;
}

function keyFor(s) {
  const role = myRole(s);
  switch (s.phase) {
    case 'lobby': return 'lobby';
    case 'sorteio': return role ? `chosen:${s.round}` : `bet:${s.round}`;
    case 'duelo': return role ? `duel:${s.round}` : `bet:${s.round}`;
    case 'resultado': return `result:${s.round}`;
    case 'fim': return 'fim';
    default: return s.phase;
  }
}

function mount(key, s) {
  view?.destroy?.();
  app.replaceChildren();
  viewKey = key;
  const name = key.split(':')[0];
  view = VIEWS[name](s) || {};
}

onState((s) => {
  current = s;
  const p = playerById(s, me?.playerId);
  if (!p) return;
  topbar.hidden = false;
  meAv.replaceChildren(avatar(p, 36));
  meName.textContent = p.name;
  const key = keyFor(s);
  if (key !== viewKey) mount(key, s);
  else view.update?.(s);
  paintWallet(s);
  paintLevel(s);
});

socket.on('connect', async () => {
  if (me) {
    const res = await call('player:resume', me);
    if (!res.error) return;
    me = null;
    localStorage.removeItem(STORE);
  }
  if (!viewKey.startsWith('join')) mount('join', null);
});

socket.on('kicked', () => {
  me = null;
  localStorage.removeItem(STORE);
  topbar.hidden = true;
  mount('kicked', null);
});

const teamName = (pi) => (pi === 0 ? 'LARANJA' : 'AZUL');

// ---------------------------------------------------------------------------
const VIEWS = {
  join() {
    const fromUrl = (location.pathname.match(/^\/([A-Za-z]{4})$/)?.[1] || new URLSearchParams(location.search).get('c') || me?.code || '').toUpperCase();
    const code = h('input.code-in', { maxlength: 4, placeholder: 'ABCD', value: fromUrl, autocomplete: 'off', spellcheck: 'false', 'aria-label': 'código da sala' });
    const name = h('input.name-in', { maxlength: 16, placeholder: 'seu nome', autocomplete: 'off', 'aria-label': 'seu nome', value: localStorage.getItem('conexo.lastName') || '' });
    const go = h('button.btn', { type: 'submit', '--c': '#22D36B' }, 'ENTRAR ▶');
    code.addEventListener('input', () => { code.value = code.value.toUpperCase().replace(/[^A-Z]/g, ''); });
    const form = h('form.join', {},
      h('div.logo', {}, ...'CONEXO'.split('').map((c, i) => h('span.lk', { class: i === 0 ? 'a' : i === 5 ? 'b' : '' }, c))),
      h('label.field', {}, h('span', {}, '🔑'), code),
      h('label.field', {}, h('span', {}, '🙂'), name),
      go);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      unlockAudio();
      if (code.value.length !== 4) return toast('Código tem 4 letras');
      if (name.value.trim().length < 2) return toast('Digite seu nome');
      go.disabled = true;
      const res = await call('player:join', { code: code.value, name: name.value });
      go.disabled = false;
      if (res.error) return toast(res.error);
      me = { code: res.code, playerId: res.playerId, token: res.token, name: res.name };
      localStorage.setItem(STORE, JSON.stringify(me));
      localStorage.setItem('conexo.lastName', name.value.trim());
      if (location.pathname !== '/') history.replaceState(null, '', '/');
    });
    app.append(h('div.center-screen', {}, form));
    (fromUrl.length === 4 ? name : code).focus();
  },

  kicked() {
    app.append(h('div.center-screen', {}, h('div.big-emoji', {}, '🚪'), h('button.btn', { type: 'button', onclick: () => mount('join', null) }, 'ENTRAR DE NOVO')));
  },

  lobby(s) {
    const p = playerById(s, me.playerId);
    app.append(h('div.center-screen.lobby-me', {},
      h('div.spin-chip', {}, h('span.chip-ico', { '--s': '150px' })),
      h('div.hello', {}, avatar(p, 64), h('b', {}, p.name)),
      h('div.tv-hint', {}, '📺 olhe a TV')));
  },

  // fui sorteado: mostra parceiro e adversários enquanto a roleta gira na TV
  chosen(s) {
    const role = myRole(s);
    const pair = s.duel.pairs[role.pi];
    const other = s.duel.pairs[1 - role.pi];
    const partner = playerById(s, pair.members[1 - role.slot]);
    const meP = playerById(s, me.playerId);
    const count = h('div.count-big');
    const t0 = s.duel.sorteioEndsAt;
    const timers = [];
    for (const n of [3, 2, 1]) {
      const wait = t0 - n * 900 - serverNow();
      if (wait > 0) timers.push(setTimeout(() => {
        count.textContent = n;
        count.classList.remove('beat');
        void count.offsetWidth;
        count.classList.add('beat');
        sfx.tick();
      }, wait));
    }
    const card = (pi, members) => h('div.team-card', { '--team': TEAM[pi].cor },
      h('div.tc-name', {}, teamName(pi)),
      h('div.tc-members', {}, members.map((id, slot) => {
        const p = playerById(s, id);
        return h('div.tc-m', { '--c': TEAM[pi].membros[slot] }, avatar(p, 54), h('span', {}, p?.name));
      })));
    // a dificuldade aparece quando a roleta da TV para
    const lvlLine = h('div.chosen-level', {}, '🎰 sorteando a dificuldade…');
    const showLevel = () => {
      const l = levelById(s.duel.level);
      lvlLine.style.setProperty('--c', l.cor);
      lvlLine.replaceChildren(h('b', {}, `${l.icone} ${l.nome}`), h('span', {}, l.id === 'medio' ? 'frases no lugar das palavras' : 'uma palavra em cada bloco'));
      lvlLine.classList.add('on', 'pop-in');
    };
    const lvlWait = t0 - SORTEIO_MS + LEVEL_STOP_AT - serverNow();
    if (lvlWait <= 0) showLevel();
    else timers.push(setTimeout(showLevel, lvlWait));
    app.append(h('div.center-screen.chosen', {},
      h('div.chosen-title.pop-in', {}, '⚔️ VOCÊ VAI DUELAR!'),
      h('div.chosen-cards', {}, card(role.pi, pair.members), h('div.vs', {}, 'VS'), card(1 - role.pi, other.members)),
      h('div.duo-tip', {}, avatar(meP, 34), ' + ', avatar(partner, 34), h('span', {}, ` 3 blocos cada · conversem! 🗣️`)),
      lvlLine,
      count));
    sfx.go();
    return { destroy: () => timers.forEach(clearTimeout) };
  },

  // ---------------- duelo: meu tabuleiro ----------------
  duel(s) {
    const role = myRole(s);
    const pi = role.pi;
    const mySlot = role.slot;
    const colors = TEAM[pi].membros;
    let owner = [...s.duel.pairs[pi].owner];
    let pair = s.duel.pairs[pi];

    const board = createBoard({
      onTap: (i, key) => {
        if (pair.doneAt || pair.ready[mySlot]) return shake(key);
        const o = owner[i];
        if (o !== -1 && o !== mySlot) {
          shake(key);
          sfx.bad();
          return;
        }
        if (o === -1 && owner.filter((x) => x === mySlot).length >= PICKS_PER_MEMBER) {
          shake(key);
          toast('Só 3 blocos! Desmarque um.');
          return;
        }
        owner[i] = o === mySlot ? -1 : mySlot; // otimista: muda já, servidor confirma
        sfx.click();
        paint();
        socket.emit('duel:toggle', i);
      },
    });
    const bar = h('div.timebar', {}, h('i'));
    const tags = [0, 1].map((slot) => h('div.mtag', { '--c': colors[slot], class: slot === mySlot ? 'me' : '' }, h('span.av-slot'), h('span.nm'), h('span.pips', {}, h('i'), h('i'), h('i')), h('span.ready', {}, '✓')));
    const done = h('button.btn.done', { type: 'button' }, 'FEITO ✓');
    done.onclick = () => {
      const ready = !pair.ready[mySlot];
      socket.emit('duel:ready', ready);
      sfx.click();
    };
    const wrap = h('div.duel', { '--team': TEAM[pi].cor },
      bar,
      h('div.duel-team', {}, h('span.team-name', {}, teamName(pi)), tags[mySlot], h('span.amp', {}, '+'), tags[1 - mySlot]),
      h('div.duel-board', {}, board.el),
      h('div.duel-foot', {}, done));
    app.append(wrap);

    function shake(k) {
      k.classList.remove('shake');
      void k.offsetWidth;
      k.classList.add('shake');
    }

    function paint() {
      const st = current;
      const members = pair.members.map((id) => playerById(st, id));
      board.setWords(pair.words, st.duel.level === 'medio');
      board.setOwner(owner, colors, members.map((m) => initials(m?.name)), mySlot);
      tags.forEach((t, slot) => {
        const m = members[slot];
        t.querySelector('.av-slot').replaceChildren(avatar(m, 30));
        t.querySelector('.nm').textContent = slot === mySlot ? 'você' : m?.name || '—';
        const n = owner.filter((o) => o === slot).length;
        [...t.querySelector('.pips').children].forEach((pip, k) => pip.classList.toggle('on', k < n));
        t.classList.toggle('is-ready', pair.ready[slot]);
      });
      const full = owner.filter((o) => o !== -1).length === PICKS_PER_MEMBER * 2;
      const iAmReady = pair.ready[mySlot];
      wrap.classList.toggle('locked', Boolean(pair.doneAt || iAmReady));
      if (pair.doneAt) {
        done.textContent = '✓ PRONTO!';
        done.disabled = true;
        done.style.setProperty('--c', '#22D36B');
      } else if (iAmReady) {
        done.textContent = '⏳ esperando parceiro…';
        done.disabled = false;
        done.style.setProperty('--c', '#9A9CC8');
      } else {
        done.textContent = full ? 'FEITO ✓' : `${owner.filter((o) => o === mySlot).length}/3 · ${owner.filter((o) => o === 1 - mySlot).length}/3`;
        done.disabled = !full;
        done.style.setProperty('--c', full ? '#22D36B' : '#FFD23F');
      }
    }

    const tick = setInterval(() => {
      const st = current;
      if (st?.phase !== 'duelo') return;
      const total = st.config.roundTime * 1000;
      const left = Math.max(0, st.duel.endsAt - serverNow());
      bar.firstChild.style.transform = `scaleX(${left / total})`;
      bar.classList.toggle('hurry', left < 10000);
    }, 200);

    const update = (st) => {
      pair = st.duel.pairs[pi];
      owner = [...pair.owner];
      paint();
    };
    update(s);
    return { update, destroy: () => clearInterval(tick) };
  },

  // ---------------- quem não duela: apostar ----------------
  bet(s) {
    let placed = s.bets.find((b) => b.id === me.playerId) || null;
    let table = null;
    let destroyed = false;
    const canvas = h('canvas.bet-canvas');
    const stakeNum = h('span.num', {}, '0');
    const clearBtn = h('button.btn.small.ghost', { type: 'button' }, '↺');
    const allBtn = h('button.btn.small', { type: 'button', '--c': '#FF4DA6' }, 'TUDO');
    const closeBar = h('div.closebar', {}, h('i'));
    const pairBtns = [0, 1].map((pi) => {
      const b = h('button.pair-btn', { type: 'button', '--team': TEAM[pi].cor });
      b.onclick = () => placeBet(pi);
      return b;
    });
    const betArea = h('div.bet-area', {},
      closeBar,
      h('div.pair-row', {}, pairBtns[0], h('div.vs', {}, 'VS'), pairBtns[1]),
      h('div.table-wrap', {}, canvas, h('div.tap-hint', {}, '👆 🪙')),
      h('div.stake-row', {}, clearBtn, h('div.stake', {}, chipIcon(30), stakeNum), allBtn));
    const watch = h('div.watch', { hidden: true });
    const placedTag = h('div.placed', { hidden: true });
    const minis = [0, 1].map(() => createBoard());
    const miniPanels = [0, 1].map((pi) => h('div.mini', { '--team': TEAM[pi].cor }, h('div.mini-name'), minis[pi].el));
    watch.append(placedTag, h('div.minis', {}, miniPanels));
    app.append(h('div.betview', {}, betArea, watch));

    createBetTable(canvas, {
      onStake: (v) => {
        stakeNum.textContent = fmt(v);
        canvas.parentElement.classList.toggle('has-stake', v > 0);
        refreshBtns();
      },
      onSound: (n) => sfx[n]?.(),
    }).then((t) => {
      if (destroyed) return t?.dispose();
      table = t;
      if (!t) fallbackChips();
      else table.setBudget(myChips());
    });

    // Sem WebGL: fichas em HTML mesmo.
    let fbStake = 0;
    function fallbackChips() {
      const row = h('div.fb-chips', {}, [1, 5, 10, 25, 50, 100].map((v) => h('button.fb-chip', { type: 'button', onclick: () => {
        if (fbStake + v > myChips()) return sfx.bad();
        fbStake += v;
        stakeNum.textContent = fmt(fbStake);
        sfx.chip();
        refreshBtns();
      } }, v)));
      canvas.replaceWith(row);
    }
    const stake = () => (table ? table.stake : fbStake);
    const myChips = () => playerById(current, me.playerId)?.chips || 0;

    clearBtn.onclick = () => {
      if (table) table.clear();
      fbStake = 0;
      stakeNum.textContent = '0';
      refreshBtns();
    };
    allBtn.onclick = () => {
      if (table) table.allIn();
      else {
        fbStake = myChips();
        stakeNum.textContent = fmt(fbStake);
        refreshBtns();
      }
    };

    async function placeBet(pi) {
      const amount = stake();
      if (!amount) return toast('Toque nas fichas primeiro 🪙');
      pairBtns.forEach((b) => { b.disabled = true; });
      const res = await call('bet:place', { pair: pi, amount });
      if (res.error) {
        toast(res.error);
        refreshBtns();
        return;
      }
      sfx.chip();
      table?.commit(pi === 0 ? -1 : 1);
      placed = { pair: pi, amount };
      setTimeout(() => !destroyed && paint(current), 900);
    }

    function refreshBtns() {
      const open = current?.duel?.betsOpen && !placed;
      pairBtns.forEach((b) => { b.disabled = !open || stake() <= 0; });
    }

    const tick = setInterval(() => {
      const d = current?.duel;
      if (!d) return;
      let k = 1;
      if (current.phase === 'duelo' && d.betsCloseAt) k = Math.max(0, (d.betsCloseAt - serverNow()) / (d.betsCloseAt - d.startedAt));
      closeBar.firstChild.style.transform = `scaleX(${k})`;
    }, 250);

    function paint(st) {
      const d = st.duel;
      pairBtns.forEach((b, pi) => {
        const ms = d.pairs[pi].members.map((id) => playerById(st, id));
        b.replaceChildren(h('span.pb-team', {}, teamName(pi)), h('span.pb-names', {}, ms.map((m, slot) => h('span.pb-m', { '--c': TEAM[pi].membros[slot] }, avatar(m, 30), h('span', {}, m?.name || '?')))));
      });
      table?.setBudget(myChips());
      const open = d.betsOpen && !placed;
      betArea.hidden = !open || myChips() <= 0 && !placed;
      watch.hidden = !betArea.hidden;
      if (!betArea.hidden) {
        refreshBtns();
        return;
      }
      placedTag.hidden = false;
      placedTag.replaceChildren(...(placed
        ? [h('span', {}, '✓'), chipIcon(26), h('b.num', {}, fmt(placed.amount)), h('span', {}, '→'), h('b', { style: { color: TEAM[placed.pair].cor } }, teamName(placed.pair))]
        : [h('span', {}, myChips() <= 0 ? '😬 sem fichas' : '🔒 apostas fechadas')]));
      d.pairs.forEach((pair, pi) => {
        const ms = pair.members.map((id) => playerById(st, id));
        miniPanels[pi].querySelector('.mini-name').replaceChildren(h('b', {}, teamName(pi)), ...ms.map((m) => h('span', {}, m?.name)));
        minis[pi].setWords(pair.words, st.duel.level === 'medio');
        minis[pi].setOwner(pair.owner, TEAM[pi].membros, ms.map((m) => initials(m?.name)));
      });
    }
    const update = (st) => {
      placed = placed || st.bets.find((b) => b.id === me.playerId) || null;
      paint(st);
    };
    update(s);
    return {
      update,
      destroy() {
        destroyed = true;
        clearInterval(tick);
        table?.dispose();
      },
    };
  },

  // ---------------- resultado: revelação sincronizada com a TV ----------------
  result(s) {
    const r = s.result;
    const role = myRole(s);
    const myBet = s.bets.find((b) => b.id === me.playerId);
    const minis = [0, 1].map(() => createBoard());
    const scores = [0, 1].map(() => h('span.num', {}, '0'));
    const panels = [0, 1].map((pi) => h('div.mini', { '--team': TEAM[pi].cor, class: role?.pi === pi ? 'mine' : '' },
      h('div.mini-name', {}, h('b', {}, teamName(pi)), ...s.duel.pairs[pi].members.map((id) => h('span', {}, playerById(s, id)?.name)), h('span.mini-score', {}, scores[pi], '/6')),
      minis[pi].el));
    s.duel.pairs.forEach((pair, pi) => {
      const ms = pair.members.map((id) => playerById(s, id));
      minis[pi].setWords(pair.words, s.duel.level === 'medio');
      minis[pi].setOwner(pair.owner, TEAM[pi].membros, ms.map((m) => initials(m?.name)));
      minis[pi].freeze();
    });
    const outcome = h('div.outcome', { hidden: true });
    app.append(h('div.resultview', {}, h('div.minis.big', {}, panels), outcome));
    const pts = [0, 0];
    const stop = playReveal({
      result: r,
      owners: s.duel.pairs.map((p) => p.owner),
      onStep: (st, anim) => {
        minis[st.pi].reveal(st.cell, st.status, anim);
        if (st.status === 'ok') scores[st.pi].textContent = ++pts[st.pi];
        if (anim && role?.pi === st.pi) (st.status === 'ok' ? sfx.ok : sfx.bad)();
      },
      onGroups: () => r.pairs.forEach((res, pi) => {
        res.decoys.forEach((i) => minis[pi].reveal(i, 'joker', false));
        res.status.forEach((x, i) => x === 'miss' && minis[pi].reveal(i, 'miss', false));
      }),
      onWinner: () => panels.forEach((p, pi) => {
        p.classList.toggle('winner', pi === r.winner);
        p.classList.toggle('loser', r.winner !== -1 && pi !== r.winner);
      }),
      onEnd: (anim) => {
        const d = r.deltas.find((x) => x.id === me.playerId);
        const delta = d?.delta || 0;
        let icon = '👀';
        let cls = 'neutral';
        if (role) {
          icon = r.winner === role.pi ? '🏆' : r.winner === -1 ? '🤝' : '😵';
          cls = r.winner === role.pi ? 'up' : r.winner === -1 ? 'neutral' : 'down';
        } else if (myBet) {
          icon = r.winner === -1 ? '🤝' : myBet.pair === r.winner ? '🎯' : '💸';
          cls = r.winner === -1 ? 'neutral' : myBet.pair === r.winner ? 'up' : 'down';
        }
        const ranked = current.players;
        const mine = playerById(current, me.playerId)?.chips ?? 0;
        const pos = 1 + ranked.filter((p) => p.chips > mine).length;
        outcome.className = `outcome ${cls}`;
        outcome.replaceChildren(
          h('div.oc-icon', {}, icon),
          h('div.oc-delta.num', {}, delta > 0 ? `+${fmt(delta)}` : delta < 0 ? `−${fmt(-delta)}` : '0'),
          h('div.oc-rank', {}, h('b.num', {}, `${pos}º`), h('span', {}, ` de ${ranked.length}`)));
        outcome.hidden = false;
        if (anim) {
          if (cls === 'up') {
            sfx.win();
            confetti({ count: 120 });
          } else if (cls === 'down') sfx.lose();
        }
        paintWallet(current);
      },
    });
    return { update: () => {}, destroy: stop };
  },

  fim(s) {
    const ranked = [...s.players].sort((a, b) => b.chips - a.chips || b.wins - a.wins);
    const meP = playerById(s, me.playerId);
    const pos = meP ? 1 + ranked.filter((p) => p.chips > meP.chips || (p.chips === meP.chips && p.wins > meP.wins)).length : ranked.length;
    const medal = ['🥇', '🥈', '🥉', '🏅', '🏅'][pos - 1] || '🎮';
    app.append(h('div.center-screen.fimview', {},
      h('div.big-emoji.pop-in', {}, medal),
      h('div.final-pos.num', {}, `${pos}º`),
      h('div.top5', {}, ranked.slice(0, 5).map((p, i) => h('div.t5', { class: p.id === me.playerId ? 'me' : '' }, h('span.num', {}, `${i + 1}º`), avatar(p, 34), h('span.nm', {}, p.name), chipIcon(22), h('b.num', {}, fmt(p.chips)))))));
    if (pos <= 5) setTimeout(() => confetti({ count: 200, duration: 3500 }), 400);
  },
};

// Mantém a tela do Chromebook acordada durante o jogo, se o navegador deixar.
async function keepAwake() {
  try {
    await navigator.wakeLock?.request('screen');
  } catch { /* sem suporte */ }
}
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && keepAwake());
keepAwake();
