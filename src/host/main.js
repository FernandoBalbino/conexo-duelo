import '../styles/base.css';
import '../styles/host.css';
import { h, $, avatar, chipIcon, fmt, toast, countTo, floatDelta, flip, initials } from '../shared/dom.js';
import { socket, onState, call, serverNow, playerById } from '../shared/net.js';
import { createBoard, playReveal } from '../shared/board.js';
import { confetti, sfx, isMuted, setMuted, unlockAudio } from '../shared/fx.js';
import { createPots, createChipRain } from '../three/chips.js';
import { publicThemes, DEFAULT_THEMES } from '../../server/bank.js';
import { TEAM, ROUND_TIMES, CHIP_OPTIONS, MIN_PLAYERS, SORTEIO_MS, LEVELS, LEVEL_SPIN_AT, LEVEL_STOP_AT, levelById } from '../../shared/constants.js';

const app = $('#app');
const STORE = 'conexo.host';
let session = JSON.parse(localStorage.getItem(STORE) || 'null');
let view = null;
let current = null;
let primaryAction = null; // Espaço / Enter na TV

const viewFor = (s) => (s.phase === 'duelo' || s.phase === 'resultado' ? 'arena' : s.phase);

function mount(name, s) {
  view?.destroy?.();
  app.replaceChildren();
  primaryAction = null;
  view = VIEWS[name](s);
  view.name = name;
  view.round = s?.round;
  refreshControls(s);
}

onState((s, prev) => {
  current = s;
  const name = viewFor(s);
  if (!view || view.name !== name || (name === 'arena' && view.round !== s.round)) mount(name, s);
  else view.update?.(s, prev);
  refreshControls(s);
});

socket.on('connect', async () => {
  if (session) {
    const res = await call('host:resume', session);
    if (!res.error) return;
    session = null;
    localStorage.removeItem(STORE);
    current = null;
    if (view) toast('A sala anterior foi encerrada');
    return mount('setup', null);
  }
  if (!view) mount('setup', null);
});

addEventListener('keydown', (e) => {
  if (e.target.closest('input')) return;
  if ((e.code === 'Space' || e.code === 'Enter') && primaryAction) {
    e.preventDefault();
    primaryAction();
  }
  if (e.key === 'f' || e.key === 'F') toggleFullscreen();
  if (e.key === 'm' || e.key === 'M') muteBtn.click();
});

function toggleFullscreen() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}

// ---------------------------------------------------------------------------
// Controles discretos no canto (professor)
// ---------------------------------------------------------------------------
const muteBtn = h('button.ctl', { title: 'Som (M)', onclick: () => { setMuted(!isMuted()); muteBtn.textContent = isMuted() ? '🔇' : '🔊'; } }, isMuted() ? '🔇' : '🔊');
const menu = h('div.ctl-menu', { hidden: true });
const controls = h('div.controls', {},
  muteBtn,
  h('button.ctl', { title: 'Tela cheia (F)', onclick: toggleFullscreen }, '⛶'),
  h('button.ctl', { title: 'Menu', onclick: () => { menu.hidden = !menu.hidden; } }, '⋯'),
  menu);
document.body.append(controls);

function refreshControls(s) {
  controls.hidden = !s;
  if (!s) return;
  const items = [];
  if (s.phase === 'sorteio' || s.phase === 'duelo') items.push(['⏹ Encerrar rodada agora', () => call('host:endRound')]);
  if (['resultado', 'sorteio', 'duelo'].includes(s.phase)) items.push(['🏁 Encerrar jogo (pódio)', () => confirm('Encerrar o jogo e mostrar o pódio?') && call('host:finish')]);
  if (s.phase === 'fim') items.push(['🔁 Jogar de novo (mesma turma)', () => call('host:restart')]);
  items.push(['➕ Nova sala', () => {
    if (!confirm('Sair desta sala e criar outra?')) return;
    localStorage.removeItem(STORE);
    location.reload();
  }]);
  menu.replaceChildren(...items.map(([label, fn]) => h('button', { onclick: () => { menu.hidden = true; fn(); } }, label)));
}

const teamName = (pi) => (pi === 0 ? 'LARANJA' : 'AZUL');

// ---------------------------------------------------------------------------
// Views
// ---------------------------------------------------------------------------
const VIEWS = {
  // ---------------- criação da sala ----------------
  setup() {
    const themes = publicThemes();
    const cfg = { themes: new Set(DEFAULT_THEMES), roundTime: 60, rounds: 8, chips: 100 };
    const keys = themes.map((t) => {
      const k = h('button.key.theme', { type: 'button', title: t.exemplo.join(', ') }, h('span.ico', {}, t.icone), h('span.w', {}, t.nome));
      const paint = () => {
        k.classList.toggle('picked', cfg.themes.has(t.id));
        k.style.setProperty('--c', '#FFB020');
      };
      k.onclick = () => {
        if (cfg.themes.has(t.id)) cfg.themes.delete(t.id);
        else cfg.themes.add(t.id);
        sfx.click();
        paint();
        refresh();
      };
      k.paint = paint;
      paint();
      return k;
    });
    // Estimativa de quantas rodadas dá para jogar sem repetir palavra:
    // cada rodada usa 12 palavras de grupo + 6 coringas (que vêm de fora da
    // seleção sempre que possível).
    const ALL_WORDS = themes.reduce((n, t) => n + t.total, 0);
    const freshTag = h('span.fresh');
    const allBtn = h('button.all', { type: 'button' });
    const refresh = () => {
      const words = themes.filter((t) => cfg.themes.has(t.id)).reduce((n, t) => n + t.total, 0);
      const est = Math.floor(words / (12 + (6 * words) / ALL_WORDS));
      freshTag.replaceChildren('✨ ', h('b.num', {}, `~${est}`), ` rodada${est === 1 ? '' : 's'} sem repetir palavra`);
      allBtn.textContent = cfg.themes.size === themes.length ? '✕ limpar' : '✓ todos';
      go.disabled = cfg.themes.size < 2;
    };
    allBtn.onclick = () => {
      const fill = cfg.themes.size !== themes.length;
      cfg.themes = new Set(fill ? themes.map((t) => t.id) : []);
      sfx.click();
      keys.forEach((k) => k.paint());
      refresh();
    };
    const seg = (opts, key, suffix = '') => {
      const wrap = h('div.seg');
      const btns = opts.map((v) => h('button', { type: 'button', onclick: () => { cfg[key] = v; sfx.click(); paint(); } }, `${v}${suffix}`));
      const paint = () => btns.forEach((b, i) => b.classList.toggle('on', opts[i] === cfg[key]));
      paint();
      wrap.append(...btns);
      return wrap;
    };
    const roundsNum = h('span.num', {}, cfg.rounds);
    const stepper = h('div.stepper', {},
      h('button', { type: 'button', onclick: () => { cfg.rounds = Math.max(1, cfg.rounds - 1); roundsNum.textContent = cfg.rounds; sfx.click(); } }, '−'),
      roundsNum,
      h('button', { type: 'button', onclick: () => { cfg.rounds = Math.min(60, cfg.rounds + 1); roundsNum.textContent = cfg.rounds; sfx.click(); } }, '+'));
    const go = h('button.btn', { type: 'button', '--c': '#FFD23F' }, 'CRIAR SALA ▶');
    go.onclick = async () => {
      unlockAudio();
      go.disabled = true;
      const res = await call('host:create', { ...cfg, themes: [...cfg.themes] });
      go.disabled = false;
      if (res.error) return toast(res.error);
      session = { code: res.code, hostToken: res.hostToken };
      localStorage.setItem(STORE, JSON.stringify(session));
    };
    app.append(h('div.setup', {},
      h('div.setup-head', {}, logo(), h('p.sub', {}, 'escolha os temas'), h('div.setup-tools', {}, freshTag, allBtn)),
      h('div.themes', {}, keys),
      h('div.opts', {},
        h('div.opt', {}, h('span.lbl', {}, '⏱ tempo'), seg(ROUND_TIMES, 'roundTime', 's')),
        h('div.opt', {}, h('span.lbl', {}, '🔁 rodadas'), stepper),
        h('div.opt', {}, h('span.lbl', {}, h('span.chip-ico', { '--s': '18px' }), ' fichas'), seg(CHIP_OPTIONS, 'chips'))),
      h('div.setup-go', {}, go)));
    refresh();
    primaryAction = () => !go.disabled && go.click();
    return {};
  },

  // ---------------- sala de espera ----------------
  lobby(s) {
    const cloud = h('div.cloud');
    const count = h('span.num', {}, '0');
    const roundsNum = h('span.num');
    const hint = h('span.hint');
    const start = h('button.btn', { type: 'button', '--c': '#22D36B' }, 'COMEÇAR ▶');
    start.onclick = async () => {
      unlockAudio();
      const res = await call('host:start');
      if (res.error) toast(res.error);
    };
    primaryAction = () => !start.disabled && start.click();
    const setRounds = (d) => call('host:config', { rounds: (current?.config.rounds || 8) + d });
    const url = `${location.host}`;
    app.append(h('div.lobby', {},
      h('div.lobby-left', {},
        logo(),
        h('div.join-at', {}, h('span', {}, 'entre em'), h('b', {}, url)),
        h('div.code', {}, [...s.code].map((c, i) => h('span.key.big', { style: { animationDelay: `${i * 90}ms` } }, c))),
        h('div.lobby-cfg', {},
          h('span.pill', {}, `⏱ ${s.config.roundTime}s`),
          h('span.pill', {}, chipIcon(18), ` ${s.config.chips}`),
          h('span.pill', {}, `🧩 ${s.config.themes.length} temas`))),
      h('div.lobby-right', {},
        h('div.lobby-count', {}, h('span', {}, '👥'), count),
        cloud,
        h('div.lobby-foot', {},
          h('div.stepper', {}, h('button', { type: 'button', onclick: () => setRounds(-1) }, '−'), h('span', {}, '🔁 ', roundsNum), h('button', { type: 'button', onclick: () => setRounds(1) }, '+')),
          hint,
          start))));

    const bubbles = new Map();
    const update = (st) => {
      const online = st.players.filter((p) => p.online);
      count.textContent = online.length;
      roundsNum.textContent = st.config.rounds;
      const cycle = Math.ceil(online.length / 4);
      hint.textContent = online.length >= MIN_PLAYERS ? `todos jogam em ${cycle} rodada${cycle > 1 ? 's' : ''}` : `mínimo ${MIN_PLAYERS} alunos`;
      start.disabled = online.length < MIN_PLAYERS;
      const ids = new Set(st.players.map((p) => p.id));
      for (const [id, el] of bubbles) if (!ids.has(id)) { el.remove(); bubbles.delete(id); }
      for (const p of st.players) {
        let el = bubbles.get(p.id);
        if (!el) {
          el = h('div.bubble.pop-in', { title: 'clique para remover' });
          el.onclick = () => {
            if (confirm(`Remover ${p.name} da sala?`)) call('host:kick', { id: p.id });
          };
          bubbles.set(p.id, el);
          cloud.append(el);
          sfx.chip();
        }
        el.replaceChildren(avatar(p, 44), h('span', {}, p.name));
        el.classList.toggle('off', !p.online);
      }
    };
    update(s);
    return { update };
  },

  // ---------------- sorteio das duplas (roleta) ----------------
  sorteio(s) {
    const t0 = s.duel.sorteioEndsAt - SORTEIO_MS;
    const elapsed = () => serverNow() - t0;
    const pool = s.players.filter((p) => p.online);
    const ITEM = 92;
    const timers = [];
    const slots = s.duel.pairs.flatMap((pair, pi) => pair.members.map((id, slot) => ({ id, pi, slot, color: TEAM[pi].membros[slot] })));
    const stopAt = [1700, 2500, 3300, 4100];
    const reels = slots.map((sl, i) => {
      const target = playerById(s, sl.id);
      const names = Array.from({ length: 26 }, () => pool[Math.floor(Math.random() * pool.length)]);
      names.push(target);
      const strip = h('div.strip', {}, names.map((p) => h('div.item', {}, avatar(p, 54), h('span', {}, p?.name || '?'))));
      const reel = h('div.reel', { '--c': sl.color }, strip);
      const left = stopAt[i] - elapsed();
      const final = -(names.length - 1) * ITEM;
      if (left <= 0) {
        strip.style.transform = `translateY(${final}px)`;
        reel.classList.add('landed');
      } else {
        requestAnimationFrame(() => {
          strip.style.transition = `transform ${left}ms cubic-bezier(.1,.7,.15,1)`;
          strip.style.transform = `translateY(${final}px)`;
        });
        timers.push(setTimeout(() => {
          reel.classList.add('landed');
          sfx.land();
        }, left));
      }
      return reel;
    });
    // Caça-níquel da dificuldade: gira depois que as duplas param.
    const lvl = levelById(s.duel.level);
    const LITEM = 110;
    const seq = Array.from({ length: 21 }, (_, i) => LEVELS[i % 2]);
    seq.push(lvl);
    const lstrip = h('div.strip', {}, seq.map((l) => h('div.item.lv-item', { '--c': l.cor }, h('span.lv-ico', {}, l.icone), h('b', {}, l.nome), h('small', {}, l.dica))));
    const lreel = h('div.reel.level-reel', { '--c': lvl.cor }, lstrip);
    const levelBox = h('div.level-draw', {}, h('div.level-label', {}, '🎰 DIFICULDADE'), lreel);
    const lfinal = -(seq.length - 1) * LITEM;
    const spinLeft = LEVEL_SPIN_AT - elapsed();
    const landLeft = LEVEL_STOP_AT - elapsed();
    const land = () => {
      lreel.classList.add('landed');
      levelBox.classList.add('landed');
      sfx.land();
      sfx.go();
    };
    if (landLeft <= 0) {
      levelBox.classList.add('on');
      lstrip.style.transform = `translateY(${lfinal}px)`;
      lreel.classList.add('landed');
      levelBox.classList.add('landed');
    } else {
      const spin = () => {
        levelBox.classList.add('on');
        const ms = LEVEL_STOP_AT - elapsed();
        requestAnimationFrame(() => {
          lstrip.style.transition = `transform ${Math.max(0, ms)}ms cubic-bezier(.12,.75,.2,1)`;
          lstrip.style.transform = `translateY(${lfinal}px)`;
        });
      };
      if (spinLeft <= 0) spin();
      else timers.push(setTimeout(spin, spinLeft));
      timers.push(setTimeout(land, landLeft));
    }
    const spinSound = setInterval(() => {
      const e = elapsed();
      if (e < stopAt[3] || (e >= LEVEL_SPIN_AT && e < LEVEL_STOP_AT)) sfx.reel();
      else if (e >= LEVEL_STOP_AT) clearInterval(spinSound);
    }, 110);
    const big = h('div.countdown');
    for (const [n, at] of [['3', SORTEIO_MS - 2700], ['2', SORTEIO_MS - 1800], ['1', SORTEIO_MS - 900]]) {
      const left = at - elapsed();
      if (left > 0) timers.push(setTimeout(() => {
        big.textContent = n;
        big.classList.remove('beat');
        void big.offsetWidth;
        big.classList.add('beat');
        sfx.tick();
      }, left));
    }
    const side = (pi) => h('div.draw-side', { '--team': TEAM[pi].cor }, h('div.draw-team', {}, teamName(pi)), h('div.draw-reels', {}, reels.slice(pi * 2, pi * 2 + 2)));
    app.append(h('div.sorteio', {},
      h('div.round-tag', {}, `RODADA ${s.round}`, h('small', {}, ` / ${s.config.rounds}`)),
      h('div.draw', {}, side(0), h('div.vs', {}, 'VS'), side(1)),
      levelBox,
      big));
    return { destroy: () => { timers.forEach(clearTimeout); clearInterval(spinSound); } };
  },

  // ---------------- duelo ao vivo + revelação + placar ----------------
  arena(s) {
    const timers = [];
    let stopReveal = null;
    let pots = null;
    let destroyed = false;

    const ring = timerRing();
    const betsTag = h('div.bets-tag');
    const lvl = levelById(s.duel.level);
    const head = h('div.arena-head', {},
      h('div.round-tag', {}, `RODADA ${s.round}`, h('small', {}, ` / ${s.config.rounds}`),
        h('span.level-tag', { '--c': lvl.cor }, `${lvl.icone} ${lvl.nome}`, h('small', {}, ` · ${lvl.dica}`))),
      ring.el,
      betsTag);

    const panels = [0, 1].map((pi) => makePanel(pi));
    const potCanvas = h('canvas.pots');
    const totals = [0, 1].map((pi) => h('div.total', { '--team': TEAM[pi].cor }, chipIcon(26), h('span.num', {}, '0')));
    const bettorCols = [0, 1].map((pi) => h('div.bettors', { '--team': TEAM[pi].cor }));
    const center = h('div.center', {},
      h('div.vs-big', {}, 'VS'),
      h('div.pot-wrap', {}, potCanvas),
      h('div.totals', {}, totals),
      h('div.bettor-cols', {}, bettorCols));
    const banner = h('div.banner', { hidden: true });
    const arena = h('div.arena', {}, head, h('div.arena-main', {}, panels[0].el, center, panels[1].el), banner);
    app.append(arena);

    createPots(potCanvas, [TEAM[0].cor, TEAM[1].cor]).then((p) => {
      if (destroyed) return p?.dispose();
      pots = p;
      pots?.sync(current?.bets || [], false);
    });

    let lastTick = -1;
    const tick = setInterval(() => {
      const st = current;
      if (!st?.duel) return;
      if (st.phase === 'duelo') {
        const total = st.config.roundTime * 1000;
        const left = Math.max(0, st.duel.endsAt - serverNow());
        ring.set(left, total);
        const sec = Math.ceil(left / 1000);
        if (sec <= 5 && sec > 0 && sec !== lastTick) sfx.tick();
        lastTick = sec;
      }
      paintBetsTag(st);
    }, 200);

    function paintBetsTag(st) {
      const d = st.duel;
      if (st.phase === 'duelo' && d.betsOpen) {
        const left = Math.max(0, Math.ceil((d.betsCloseAt - serverNow()) / 1000));
        betsTag.replaceChildren(chipIcon(22), h('span', {}, 'apostas'), h('span.secs', {}, '⏳', h('b.num', {}, left)));
        betsTag.className = 'bets-tag open';
      } else {
        betsTag.replaceChildren(h('span', {}, '🔒 apostas fechadas'));
        betsTag.className = 'bets-tag';
      }
    }

    function makePanel(pi) {
      const board = createBoard();
      const tags = [0, 1].map((slot) => {
        const pips = h('span.pips', {}, h('i'), h('i'), h('i'));
        const el = h('div.mtag', { '--c': TEAM[pi].membros[slot] }, h('span.av-slot'), h('span.nm'), pips, h('span.ready', {}, '✓'));
        return { el, pips };
      });
      const score = h('div.score', { hidden: true }, h('span.num', {}, '0'), h('small', {}, '/6'));
      const groups = h('div.groups');
      const stamp = h('div.stamp', { hidden: true }, 'FEITO!');
      const crown = h('div.crown', { hidden: true }, '👑');
      const el = h('div.panel', { '--team': TEAM[pi].cor }, crown,
        h('div.mtags', {}, tags[0].el, h('span.amp', {}, '+'), tags[1].el),
        h('div.board-wrap', {}, board.el, stamp),
        groups, score);
      return { el, board, tags, score, groups, stamp, crown, pts: 0 };
    }

    function paintPanels(st) {
      st.duel.pairs.forEach((pair, pi) => {
        const P = panels[pi];
        const members = pair.members.map((id) => playerById(st, id));
        P.board.setWords(pair.words, st.duel.level === 'medio');
        P.board.setOwner(pair.owner, TEAM[pi].membros, members.map((m) => initials(m?.name)));
        P.tags.forEach((t, slot) => {
          const m = members[slot];
          t.el.querySelector('.av-slot').replaceChildren(avatar(m, 38));
          t.el.querySelector('.nm').textContent = m?.name || '—';
          const n = pair.owner.filter((o) => o === slot).length;
          [...t.pips.children].forEach((pip, k) => pip.classList.toggle('on', k < n));
          t.el.classList.toggle('is-ready', pair.ready[slot]);
          t.el.classList.toggle('off', !m?.online);
        });
        P.stamp.hidden = !pair.doneAt;
      });
    }

    function paintBets(st) {
      pots?.sync(st.bets);
      [0, 1].forEach((pi) => {
        const list = st.bets.filter((b) => b.pair === pi).sort((a, b) => b.amount - a.amount);
        const sum = list.reduce((a, b) => a + b.amount, 0);
        const num = totals[pi].querySelector('.num');
        const prev = Number(num.dataset.v || 0);
        if (prev !== sum) {
          countTo(num, prev, sum, 500);
          num.dataset.v = sum;
          totals[pi].classList.remove('bump');
          void totals[pi].offsetWidth;
          totals[pi].classList.add('bump');
          if (sum > prev) sfx.chip();
        }
        bettorCols[pi].replaceChildren(...list.map((b) => {
          const p = playerById(st, b.id);
          return h('div.bettor', {}, avatar(p, 26), h('span.nm', {}, p?.name || '?'), h('b.num', {}, fmt(b.amount)));
        }));
      });
    }

    function startReveal(st) {
      const r = st.result;
      ring.set(0, 1);
      panels.forEach((P) => {
        P.board.freeze();
        P.score.hidden = false;
      });
      arena.classList.add('revealing');
      stopReveal = playReveal({
        result: r,
        owners: st.duel.pairs.map((p) => p.owner),
        onStep: (step, anim) => {
          const P = panels[step.pi];
          P.board.reveal(step.cell, step.status, anim);
          if (step.status === 'ok') {
            P.pts++;
            const n = P.score.querySelector('.num');
            n.textContent = P.pts;
            if (anim) {
              P.score.classList.remove('bump');
              void P.score.offsetWidth;
              P.score.classList.add('bump');
            }
          }
          if (anim) (step.status === 'ok' ? sfx.ok : sfx.bad)();
        },
        onGroups: () => {
          r.pairs.forEach((res, pi) => {
            const P = panels[pi];
            res.decoys.forEach((i) => P.board.reveal(i, 'joker', false));
            res.status.forEach((stt, i) => stt === 'miss' && P.board.reveal(i, 'miss', false));
            const words = st.duel.pairs[pi].words;
            // g.words = as palavras (no MÉDIO os blocos mostravam as frases: aqui aparece a resposta)
            P.groups.replaceChildren(...res.groups.map((g) => h('div.group.rise', { '--c': TEAM[pi].membros[g.slot] },
              h('span.gi', {}, g.icone), h('b', {}, g.nome), h('span.gw', {}, (g.words || g.cells.map((c) => words[c])).join(' · ')))));
          });
        },
        onWinner: (anim) => {
          const w = r.winner;
          panels.forEach((P, pi) => {
            P.el.classList.toggle('winner', pi === w);
            P.el.classList.toggle('loser', w !== -1 && pi !== w);
            P.crown.hidden = pi !== w;
          });
          const why = { pontos: '', grupos: 'desempate: grupos completos', tempo: 'desempate: terminou antes', empate: 'apostas devolvidas' }[r.reason];
          banner.replaceChildren(
            h('div.b-main', { '--team': w === -1 ? '#FFD23F' : TEAM[w].cor }, w === -1 ? 'EMPATE!' : `${teamName(w)} VENCE!`),
            r.prize > 0 ? h('div.b-sub', {}, chipIcon(24), ` ${fmt(r.prize)} para a dupla`) : why ? h('div.b-sub', {}, why) : '');
          banner.hidden = false;
          banner.classList.add('pop-in');
          if (anim) {
            pots?.celebrate(w);
            if (w !== -1) {
              const rect = panels[w].el.getBoundingClientRect();
              confetti({ origin: { x: rect.left + rect.width / 2, y: rect.top + rect.height / 3 }, colors: TEAM[w].membros.concat(['#FFD23F', '#fff']) });
              sfx.win();
            } else sfx.lose();
          }
        },
        onEnd: () => {
          timers.push(setTimeout(() => showScoreboard(current), 900));
        },
      });
    }

    function showScoreboard(st) {
      if (destroyed || !st?.result) return;
      pots?.dispose();
      pots = null;
      arena.replaceWith(scoreboard(st, timers, (fn) => { primaryAction = fn; }));
    }

    let revealing = false;
    const update = (st) => {
      if (st.phase === 'resultado') {
        if (!revealing) {
          revealing = true;
          paintPanels(st);
          paintBets(st);
          paintBetsTag(st);
          startReveal(st);
        }
        return;
      }
      paintPanels(st);
      paintBets(st);
    };
    update(s);
    if (s.phase === 'duelo' && serverNow() - s.duel.startedAt < 1500) {
      sfx.go();
      arena.classList.add('go');
    }
    return {
      update,
      destroy() {
        destroyed = true;
        clearInterval(tick);
        timers.forEach(clearTimeout);
        stopReveal?.();
        pots?.dispose();
      },
    };
  },

  // ---------------- fim: pódio top 5 ----------------
  fim(s) {
    const rain = h('canvas.rain');
    const ranked = [...s.players].sort((a, b) => b.chips - a.chips || b.wins - a.wins);
    const top = ranked.slice(0, 5);
    const order = [3, 1, 0, 2, 4].filter((i) => top[i]);
    const heights = [100, 78, 62, 46, 36];
    const medals = ['🥇', '🥈', '🥉', '4º', '5º'];
    const cols = order.map((i) => {
      const p = top[i];
      return h('div.pod', { '--hgt': `${heights[i]}%`, '--d': `${(top.length - 1 - i) * 900}ms`, class: `p${i + 1}` },
        h('div.pod-top', {}, avatar(p, i === 0 ? 110 : 80), h('div.pod-name', {}, p.name), h('div.pod-chips', {}, chipIcon(i === 0 ? 34 : 24), h('span.num', {}, fmt(p.chips)))),
        h('div.pod-col', {}, h('span', {}, medals[i])));
    });
    const rest = ranked.slice(5).map((p, i) => h('span.rest', {}, `${i + 6}º ${p.name} · ${fmt(p.chips)}`));
    const timers = [];
    app.append(h('div.fim', {},
      rain,
      h('div.fim-title', {}, logo(), h('div.trophy', {}, '🏆 TOP 5')),
      h('div.podium', {}, cols),
      rest.length ? h('div.rest-list', {}, rest) : '',
      h('div.fim-actions', {},
        h('button.btn.small', { type: 'button', onclick: () => call('host:restart') }, '🔁 JOGAR DE NOVO'))));
    let chipRain = null;
    timers.push(setTimeout(() => {
      confetti({ duration: 4200, count: 260 });
      sfx.win();
      createChipRain(rain).then((r) => { chipRain = r; });
    }, (top.length - 1) * 900 + 700));
    for (let i = 0; i < top.length; i++) timers.push(setTimeout(() => sfx.land(), (top.length - 1 - i) * 900 + 300));
    return {
      destroy() {
        timers.forEach(clearTimeout);
        chipRain?.dispose();
      },
    };
  },
};

// ---------------------------------------------------------------------------
// Placar animado entre rodadas: mostra todos e anima, um de cada vez,
// quem ganhou/perdeu fichas (o número sobe/desce e a carta muda de lugar).
// ---------------------------------------------------------------------------
function scoreboard(st, timers, setPrimary) {
  const r = st.result;
  const before = r.chipsBefore;
  const players = st.players;
  const shown = new Map(players.map((p) => [p.id, before[p.id] ?? p.chips]));
  const grid = h('div.sb-grid');
  const cards = new Map();
  for (const p of players) {
    const num = h('span.num', {}, fmt(shown.get(p.id)));
    const card = h('div.sb-card', {}, h('span.rank'), avatar(p, 40), h('span.nm', {}, p.name), h('span.sb-chips', {}, chipIcon(22), num));
    cards.set(p.id, { card, num });
  }
  const sortAndRank = () => {
    const ordered = [...players].sort((a, b) => shown.get(b.id) - shown.get(a.id) || a.name.localeCompare(b.name));
    grid.replaceChildren(...ordered.map((p) => cards.get(p.id).card));
    ordered.forEach((p, i) => {
      const c = cards.get(p.id).card;
      c.querySelector('.rank').textContent = `${i + 1}º`;
      c.classList.toggle('top', i < 5);
    });
  };
  sortAndRank();

  const isLast = st.round >= st.config.rounds;
  const nextBtn = h('button.btn', { type: 'button', '--c': isLast ? '#FFD23F' : '#22D36B', hidden: true }, isLast ? 'PÓDIO 🏆' : 'PRÓXIMA RODADA ▶');
  nextBtn.onclick = async () => {
    nextBtn.disabled = true;
    const res = await call('host:next');
    nextBtn.disabled = false;
    if (res.error) toast(res.error);
  };
  const skip = h('button.btn.small.ghost', { type: 'button' }, '⏩');
  const el = h('div.scoreboard', {},
    h('div.sb-head', {}, h('div.round-tag', {}, `PLACAR · RODADA ${st.round}`, h('small', {}, ` / ${st.config.rounds}`)), h('div.sb-actions', {}, skip, nextBtn)),
    grid);

  // Ordem: dupla vencedora → quem acertou a aposta → quem errou.
  const winners = r.winner === -1 ? [] : st.duel.pairs[r.winner].members;
  const deltas = r.deltas.filter((d) => d.delta !== 0 && cards.has(d.id)).sort((a, b) => {
    const wa = winners.includes(a.id) ? 0 : a.delta > 0 ? 1 : 2;
    const wb = winners.includes(b.id) ? 0 : b.delta > 0 ? 1 : 2;
    return wa - wb || Math.abs(b.delta) - Math.abs(a.delta);
  });
  const step = Math.max(420, Math.min(1100, 11000 / Math.max(1, deltas.length)));
  let i = 0;
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    timers.forEach(clearTimeout);
    for (const d of deltas) {
      const p = st.players.find((x) => x.id === d.id);
      shown.set(d.id, p ? p.chips : (before[d.id] ?? 0) + d.delta);
      cards.get(d.id).num.textContent = fmt(shown.get(d.id));
    }
    flip(grid, sortAndRank);
    skip.hidden = true;
    nextBtn.hidden = false;
    nextBtn.classList.add('pop-in');
    setPrimary(() => nextBtn.click());
  };
  const run = () => {
    if (done) return;
    if (i >= deltas.length) return timers.push(setTimeout(finish, 500));
    const d = deltas[i++];
    const { card, num } = cards.get(d.id);
    const from = shown.get(d.id);
    const p = st.players.find((x) => x.id === d.id);
    const to = p ? p.chips : from + d.delta;
    card.classList.remove('focus', 'up', 'down');
    void card.offsetWidth;
    card.classList.add('focus', d.delta > 0 ? 'up' : 'down');
    card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    floatDelta(num, d.delta);
    countTo(num, from, to, step * 0.6);
    d.delta > 0 ? sfx.count() : sfx.bad();
    shown.set(d.id, to);
    timers.push(setTimeout(() => {
      flip(grid, sortAndRank, Math.min(600, step));
      card.classList.remove('focus');
      run();
    }, step * 0.75));
  };
  skip.onclick = finish;
  setPrimary(finish);
  timers.push(setTimeout(run, 700));
  if (!deltas.length) timers.push(setTimeout(finish, 900));
  return el;
}

// ---------------------------------------------------------------------------
function logo() {
  return h('div.logo', {},
    ...'CONEXO'.split('').map((c, i) => h('span.lk', { class: i === 0 ? 'a' : i === 5 ? 'b' : '' }, c)));
}

function timerRing() {
  const R = 44;
  const C = 2 * Math.PI * R;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 100 100');
  const bg = document.createElementNS(ns, 'circle');
  const fg = document.createElementNS(ns, 'circle');
  for (const c of [bg, fg]) {
    c.setAttribute('cx', 50);
    c.setAttribute('cy', 50);
    c.setAttribute('r', R);
  }
  bg.setAttribute('class', 'bg');
  fg.setAttribute('class', 'fg');
  fg.setAttribute('stroke-dasharray', C);
  svg.append(bg, fg);
  const txt = h('span.num');
  const el = h('div.ring', {}, svg, txt);
  return {
    el,
    set(left, total) {
      const k = total ? left / total : 0;
      fg.setAttribute('stroke-dashoffset', C * (1 - k));
      const sec = Math.ceil(left / 1000);
      txt.textContent = total === 1 ? '🏁' : sec;
      el.classList.toggle('hurry', sec <= 10 && sec > 0);
    },
  };
}
