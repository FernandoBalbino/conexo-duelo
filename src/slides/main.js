// Slides "como jogar" (rota /slide; /video abre no último, o vídeo). Tudo é demonstração local: nenhum
// socket, nenhum dado de sala. Cada slide tem uma animação que roda em loop
// enquanto ele está na tela.
import '../styles/base.css';
import '../styles/slides.css';
import { h, avatar, chipIcon, countTo } from '../shared/dom.js';
import { createBoard } from '../shared/board-ui.js';
import { confetti, sfx, unlockAudio, isMuted, setMuted } from '../shared/fx.js';
import { TEAM, LEVELS } from '../../shared/constants.js';
import { THEMES } from '../../server/bank.js';
import { FRASES } from '../../server/frases.js';

const W = 1600;
const H = 900;
const app = document.getElementById('app');

// ---------------------------------------------------------------------------
// Dados de exemplo
// ---------------------------------------------------------------------------
const KIDS = [
  ['Ana', '#FF6B6B'], ['Bia', '#FFD93D'], ['Caio', '#6BCB77'], ['Duda', '#4D96FF'],
  ['Edu', '#C77DFF'], ['Fer', '#00C2B8'], ['Gabi', '#FF8FAB'], ['Hugo', '#F9C74F'],
  ['Iris', '#5BC0EB'], ['João', '#A0E426'], ['Leo', '#F78C6B'], ['Malu', '#9D6BFF'],
].map(([name, color], i) => ({ id: `k${i}`, name, color, online: true }));
const K = Object.fromEntries(KIDS.map((k) => [k.name, k]));

// Tabuleiro de exemplo: 🧩 Peças do PC × 🌐 Navegadores + 3 coringas.
const EX = {
  words: ['Processador', 'Chrome', 'Pen drive', 'Firefox', 'Cooler', 'Windows', 'Enter', 'Placa-mãe', 'Safari'],
  groupOf: [0, 1, -1, 1, 0, -1, -1, 0, 1],
  groups: [
    { nome: 'Peças do PC', icone: '🧩' },
    { nome: 'Navegadores', icone: '🌐' },
  ],
};
// Segundo tabuleiro (a outra dupla): 🔌 Conexões × 🎮 Jogos.
const EX2 = {
  words: ['USB', 'Minecraft', 'Monitor', 'HDMI', 'Roblox', 'Xbox', 'Tetris', 'Bluetooth', '.mp3'],
  groupOf: [0, 1, -1, 0, 1, -1, 1, 0, -1],
};
const A = TEAM[0];
const B = TEAM[1];
const TOTAL_WORDS = THEMES.reduce((n, t) => n + t.palavras.length, 0);

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------
function timers() {
  const list = [];
  return {
    after(ms, fn) {
      list.push(setTimeout(fn, ms));
    },
    clear() {
      list.forEach(clearTimeout);
      list.length = 0;
    },
  };
}
// Roda `run(i)` agora e de novo a cada `period` ms enquanto o slide estiver ativo.
function loop(t, period, run) {
  let i = 0;
  const go = () => {
    run(i++);
    t.after(period, go);
  };
  go();
}
// Sequência: [[ms, fn], ...] com tempos absolutos a partir de agora.
const seq = (t, steps) => steps.forEach(([ms, fn]) => t.after(ms, fn));
const sound = (i, fn) => i === 0 && fn();

function logo(size = 40) {
  return h('div.logo', { style: { fontSize: `${size}px` } },
    ...'CONEXO'.split('').map((c, i) => h('span.lk', { class: i === 0 ? 'a' : i === 5 ? 'b' : '' }, c)));
}
const title = (emoji, text) => h('h1.s-title', {}, h('span.e', {}, emoji), h('span', {}, text));
const facts = (...rows) => h('ul.facts', {}, rows.map(([e, txt], i) => h('li', { '--i': i }, h('span.e', {}, e), h('span', {}, txt))));
const person = (k, size = 46) => h('div.person', {}, avatar(k, size), h('b', {}, k.name));

function exampleBoard(ex = EX, base = 25) {
  const b = createBoard();
  b.setWords(ex.words);
  b.el.style.setProperty('--key-base', `${base}px`);
  return b;
}
// FLIP que respeita a escala do deck (as medidas da tela vêm em px escalados).
function flip(container, mutate, ms = 650) {
  const k = scale || 1;
  const before = new Map([...container.children].map((c) => [c, c.getBoundingClientRect()]));
  mutate();
  for (const c of container.children) {
    const a = before.get(c);
    if (!a) continue;
    const b = c.getBoundingClientRect();
    const dx = (a.left - b.left) / k;
    const dy = (a.top - b.top) / k;
    if (dx || dy) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.16,1,.3,1)' });
  }
}

// ---------------------------------------------------------------------------
// Slides
// ---------------------------------------------------------------------------

// 1) Capa
function sCapa() {
  const board = exampleBoard(EX, 24);
  const el = h('section.slide.capa', {},
    h('div.capa-left', {},
      logo(84),
      h('div.duelo', {}, 'DUELO'),
      h('p.lead', {}, 'Duplas contra duplas num tabuleiro 3×3.'),
      h('div.capa-stats', {},
        h('span.pill', {}, '🧩 ', h('b.num', {}, THEMES.length), ' categorias'),
        h('span.pill', {}, '🔤 ', h('b.num', {}, TOTAL_WORDS), ' palavras'),
        h('span.pill', {}, chipIcon(22), ' fichas 3D'))),
    h('div.capa-right', {}, board.el),
    h('div.next-hint', {}, 'aperte → para começar'));
  return {
    el,
    play(t) {
      const owner = Array(9).fill(-1);
      loop(t, 650, () => {
        const i = Math.floor(Math.random() * 9);
        owner[i] = owner[i] === -1 ? Math.floor(Math.random() * 2) : -1;
        board.setOwner(owner, [A.cor, B.cor], ['', '']);
      });
    },
  };
}

// 2) Sorteio das duplas
function sSorteio() {
  const cells = KIDS.map((k) => h('div.kid', {}, avatar(k, 64), h('span', {}, k.name), h('i.done', {}, '✓')));
  const roundTag = h('div.round-tag');
  const slotEls = [0, 1, 2, 3].map((i) => h('div.slot', { '--c': i < 2 ? A.membros[i] : B.membros[i - 2] }));
  const pairA = h('div.pair', { '--c': A.cor }, slotEls[0], slotEls[1]);
  const pairB = h('div.pair', { '--c': B.cor }, slotEls[2], slotEls[3]);
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('🎲', 'O sorteio'),
      facts(['👥', 'A cada rodada, 2 duplas se enfrentam'], ['🔁', 'Todo mundo joga antes de alguém repetir'], ['🚫', 'Evita repetir a mesma dupla'])),
    h('div.col.stage-sorteio', {},
      h('div.kids', {}, cells),
      h('div.duel-row', {}, pairA, h('div.vs', {}, 'VS'), pairB),
      roundTag));
  const ROUNDS = [[0, 4, 8, 1], [2, 6, 10, 5], [3, 9, 7, 11]];
  return {
    el,
    play(t) {
      loop(t, 6400, (i) => {
        const r = i % ROUNDS.length;
        if (r === 0) cells.forEach((c) => c.classList.remove('played'));
        cells.forEach((c) => c.classList.remove('scan', 'chosen'));
        slotEls.forEach((s) => s.replaceChildren());
        roundTag.textContent = `rodada ${r + 1}`;
        const pool = cells.map((_, k) => k).filter((k) => !cells[k].classList.contains('played'));
        for (let s = 0; s < 18; s++) {
          t.after(s * 85, () => {
            cells.forEach((c) => c.classList.remove('scan'));
            cells[pool[Math.floor(Math.random() * pool.length)]].classList.add('scan');
            sound(i, sfx.reel);
          });
        }
        ROUNDS[r].forEach((kid, n) => {
          t.after(1700 + n * 520, () => {
            cells.forEach((c) => c.classList.remove('scan'));
            const c = cells[kid];
            c.style.setProperty('--c', n < 2 ? A.membros[n] : B.membros[n - 2]);
            c.classList.add('chosen');
            slotEls[n].replaceChildren(h('div.pop-in', {}, person(KIDS[kid], 58)));
            sound(i, sfx.land);
          });
        });
        t.after(5200, () => ROUNDS[r].forEach((kid) => cells[kid].classList.add('played')));
      });
    },
  };
}

// 2b) Fácil ou médio (a dificuldade também é sorteada)
function sNivel() {
  const ROW = 96;
  const seq = Array.from({ length: 14 }, (_, i) => LEVELS[i % 2]);
  const strip = h('div.lv-strip', {}, seq.map((l) => h('div.lv-row', { '--c': l.cor }, h('span', {}, l.icone), h('b', {}, l.nome), h('small', {}, l.dica))));
  const reel = h('div.lv-reel', {}, strip);
  const board = exampleBoard(EX, 25);
  const caption = h('div.lv-caption');
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('🎰', 'Fácil ou médio?'),
      facts(['🎰', 'Depois das duplas, sorteia a dificuldade'], ['🟢', 'Fácil: uma palavra em cada bloco'], ['🟡', 'Médio: uma frase que explica a palavra'], ['🔁', 'Vai alternando: 1 de cada a cada 2 rodadas'])),
    h('div.col.center', {}, reel, h('div.board-wrap', {}, board.el), caption));
  return {
    el,
    play(t) {
      loop(t, 6400, (i) => {
        const lv = i % 2 ? 0 : 1; // começa mostrando o MÉDIO (a novidade)
        const target = 12 + lv; // seq[12] = FÁCIL, seq[13] = MÉDIO
        reel.style.setProperty('--c', '#3a3d6b');
        reel.classList.remove('landed');
        strip.style.transition = 'none';
        strip.style.transform = 'translateY(0)';
        void strip.offsetWidth;
        strip.style.transition = 'transform 1.8s cubic-bezier(.12,.75,.2,1)';
        strip.style.transform = `translateY(${-target * ROW}px)`;
        for (let k = 0; k < 12; k++) t.after(k * 110, () => sound(i, sfx.reel));
        t.after(1800, () => {
          const l = LEVELS[lv];
          reel.style.setProperty('--c', l.cor);
          reel.classList.add('landed');
          board.setWords(lv ? EX.words.map((w) => FRASES[w]) : EX.words, lv === 1);
          caption.replaceChildren(lv ? h('span', {}, '“serve pra digitar” = ', h('b', {}, 'Teclado')) : h('span', {}, 'uma palavra em cada bloco'));
          sound(i, sfx.land);
        });
      });
    },
  };
}

// 3) O tabuleiro
function sTabuleiro() {
  const board = exampleBoard(EX, 26);
  const legend = [
    h('div.leg', { '--c': A.cor }, EX.groups[0].icone, ' ', EX.groups[0].nome),
    h('div.leg', { '--c': B.cor }, EX.groups[1].icone, ' ', EX.groups[1].nome),
    h('div.leg', { '--c': '#8d8fb8' }, '🃏 Coringas'),
  ];
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('🧩', 'O tabuleiro'),
      facts(['🔢', '9 blocos para cada dupla'], ['🙈', '2 grupos de 3 escondidos'], ['🃏', '3 coringas para confundir'], ['✨', 'As palavras não se repetem na partida'])),
    h('div.col.center', {}, h('div.board-wrap.hl-board', {}, board.el), h('div.legend', {}, legend)));
  const mark = (g, color) => board.keys.forEach((k, i) => {
    if (EX.groupOf[i] === g) {
      k.style.setProperty('--hl', color);
      k.classList.add('hl');
    }
  });
  return {
    el,
    play(t) {
      loop(t, 8200, () => {
        board.keys.forEach((k) => k.classList.remove('hl'));
        legend.forEach((l) => l.classList.remove('on'));
        seq(t, [
          [900, () => { mark(0, A.cor); legend[0].classList.add('on'); }],
          [2500, () => { mark(1, B.cor); legend[1].classList.add('on'); }],
          [4100, () => { mark(-1, '#8d8fb8'); legend[2].classList.add('on'); }],
        ]);
      });
    },
  };
}

// 4) Cada um marca 3
function sMarcar() {
  const board = exampleBoard(EX, 25);
  const pips = [0, 1].map(() => [0, 1, 2].map(() => h('i')));
  const tag = (k, color, n) => h('div.member', { '--c': color }, avatar(k, 44), h('b', {}, k.name), h('span.pips', {}, pips[n]));
  const done = h('button.btn.feito', { type: 'button', disabled: true }, 'FEITO ✓');
  const lock = h('div.lock', {}, '🔒 é da Ana!');
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('☝️', 'Cada um marca 3'),
      facts(['🟧', 'Ana marca 3 blocos'], ['🩷', 'Bia marca outros 3'], ['🔒', 'Bloco do parceiro fica travado'], ['🗣️', 'Conversem: um grupo para cada!'])),
    h('div.col.center', {},
      h('div.members', {}, tag(K.Ana, A.membros[0], 0), h('span.plus', {}, '+'), tag(K.Bia, A.membros[1], 1)),
      h('div.board-wrap', {}, board.el, lock),
      done));
  return {
    el,
    play(t) {
      loop(t, 9000, (i) => {
        const owner = Array(9).fill(-1);
        const paint = () => {
          board.setOwner(owner, A.membros, ['AN', 'BI']);
          [0, 1].forEach((m) => pips[m].forEach((p, n) => p.classList.toggle('on', owner.filter((o) => o === m).length > n)));
          done.disabled = owner.filter((o) => o >= 0).length < 6;
        };
        board.reset();
        lock.classList.remove('show');
        paint();
        const pick = (cell, m) => () => {
          owner[cell] = m;
          paint();
          sound(i, sfx.click);
        };
        seq(t, [
          [700, pick(0, 0)], [1300, pick(4, 0)], [1900, pick(7, 0)],
          [2900, () => {
            const k = board.keys[4];
            k.classList.remove('shake');
            void k.offsetWidth;
            k.classList.add('shake');
            lock.classList.add('show');
            sound(i, sfx.bad);
          }],
          [4000, () => lock.classList.remove('show')],
          [4300, pick(1, 1)], [4900, pick(3, 1)], [5500, pick(8, 1)],
          [6100, () => sound(i, sfx.go)],
        ]);
      });
    },
  };
}

// 5) FEITO!
function sFeito() {
  const mk = (ex, team, names) => {
    const b = exampleBoard(ex, 15);
    const stamp = h('div.stamp-s', {}, 'FEITO!');
    const panel = h('div.mini-panel', { '--c': team.cor },
      h('div.mini-head', {}, avatar(K[names[0]], 34), avatar(K[names[1]], 34)),
      h('div.board-wrap', {}, b.el, stamp));
    return { b, stamp, panel, team };
  };
  const pa = mk(EX, A, ['Ana', 'Bia']);
  const pb = mk(EX2, B, ['Caio', 'Duda']);
  const clock = h('b.num', {}, '1:00');
  const bar = h('i');
  const banner = h('div.banner-s', {}, '⚡ Rodada encerrada!');
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('✅', 'FEITO!'),
      facts(['6️⃣', '6 blocos marcados liberam o FEITO'], ['⚡', 'As 2 duplas prontas? Acaba na hora'], ['⏱️', 'Senão, acaba quando o tempo zerar'])),
    h('div.col.center', {},
      h('div.clock', {}, '⏱ ', clock, h('div.timebar', {}, bar)),
      h('div.minis', {}, pa.panel, h('div.vs.small', {}, 'VS'), pb.panel),
      banner));
  const ORDER = {
    a: [[0, 0], [4, 0], [7, 0], [1, 1], [3, 1], [8, 1]],
    b: [[0, 0], [3, 0], [7, 0], [1, 1], [4, 1], [6, 1]],
  };
  return {
    el,
    play(t) {
      loop(t, 9500, (i) => {
        banner.classList.remove('show');
        const owners = [Array(9).fill(-1), Array(9).fill(-1)];
        [pa, pb].forEach((p, n) => {
          p.b.reset();
          p.b.setOwner(owners[n], p.team.membros, ['', '']);
          p.stamp.classList.remove('show');
        });
        let secs = 60;
        clock.textContent = '1:00';
        bar.style.transition = 'none';
        bar.style.transform = 'scaleX(1)';
        void bar.offsetWidth;
        bar.style.transition = 'transform 6s linear';
        bar.style.transform = 'scaleX(0.55)';
        for (let s = 1; s <= 27; s++) t.after(s * 222, () => { secs--; clock.textContent = `0:${String(secs).padStart(2, '0')}`; });
        ORDER.a.forEach(([cell, m], n) => t.after(500 + n * 520, () => { owners[0][cell] = m; pa.b.setOwner(owners[0], A.membros, ['', '']); }));
        ORDER.b.forEach(([cell, m], n) => t.after(800 + n * 760, () => { owners[1][cell] = m; pb.b.setOwner(owners[1], B.membros, ['', '']); }));
        seq(t, [
          [3400, () => { pa.stamp.classList.add('show'); sound(i, sfx.ok); }],
          [5600, () => { pb.stamp.classList.add('show'); sound(i, sfx.ok); }],
          [6000, () => { bar.style.transition = 'none'; }],
          [6500, () => { banner.classList.add('show'); sound(i, sfx.go); }],
        ]);
      });
    },
  };
}

// 6) Apostas (fichas 3D)
function sApostas() {
  const canvas = h('canvas.pots-s');
  const lists = [h('div.blist', { '--c': A.cor }), h('div.blist', { '--c': B.cor })];
  const totals = [h('b.num', {}, '0'), h('b.num', {}, '0')];
  const closed = h('div.closed', {}, '🔒 apostas fechadas');
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('🪙', 'Quem não duela, aposta'),
      facts(['👉', 'Escolha a dupla que vai ganhar'], ['🪙', 'Aposte quantas fichas quiser'], ['⏳', 'Fecham na metade do tempo ou no 1º FEITO'])),
    h('div.col.center', {},
      h('div.bet-stage', {},
        h('div.bside', {}, h('div.btotal', { '--c': A.cor }, chipIcon(30), totals[0]), lists[0]),
        h('div.canvas-wrap', {}, canvas),
        h('div.bside', {}, h('div.btotal', { '--c': B.cor }, chipIcon(30), totals[1]), lists[1])),
      closed));
  const BETS = [
    { who: 'Edu', pair: 0, amount: 20 }, { who: 'Fer', pair: 1, amount: 40 }, { who: 'Gabi', pair: 0, amount: 30 },
    { who: 'Hugo', pair: 1, amount: 15 }, { who: 'Iris', pair: 0, amount: 25 }, { who: 'João', pair: 1, amount: 10 },
  ];
  let pots = null;
  let loading = null;
  return {
    el,
    async play(t) {
      if (!loading) loading = import('../three/chips.js').then((m) => m.createPots(canvas, [A.cor, B.cor])).then((p) => { pots = p; }).catch(() => {});
      loop(t, 8500, (i) => {
        pots?.reset();
        lists.forEach((l) => l.replaceChildren());
        totals.forEach((x) => { x.textContent = '0'; });
        closed.classList.remove('show');
        const sum = [0, 0];
        BETS.forEach((b, n) => t.after(700 + n * 800, async () => {
          await loading;
          const from = sum[b.pair];
          sum[b.pair] += b.amount;
          countTo(totals[b.pair], from, sum[b.pair], 500);
          lists[b.pair].append(h('div.brow.pop-in', {}, avatar(K[b.who], 34), h('span', {}, K[b.who].name), h('b.num', {}, b.amount)));
          pots?.sync(BETS.slice(0, n + 1).map((x, k) => ({ id: `${i}-${k}`, pair: x.pair, amount: x.amount })));
          sound(i, sfx.chip);
        }));
        t.after(700 + BETS.length * 800 + 400, () => closed.classList.add('show'));
      });
    },
  };
}

// 7) Revelação
const OWNER = [0, 1, -1, 1, 0, 1, -1, 0, -1]; // Ana: 0,4,7 | Bia: 1,3,5
const STATUS = ['ok', 'ok', 'joker', 'ok', 'ok', 'bad', 'joker', 'ok', 'miss'];
function sRevela() {
  const board = exampleBoard(EX, 25);
  const score = h('b.num', {}, '0');
  const groups = h('div.groups');
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('💥', 'A revelação'),
      facts(['💥', 'Cada bloco cresce e diminui'], ['🟩', 'Verde: acertou o grupo'], ['🟥', 'Vermelho: errou ou pegou coringa'], ['🟢', 'Contorno: era do grupo e ninguém marcou'])),
    h('div.col.center', {},
      h('div.score-big', { '--c': A.cor }, score, h('span', {}, '/6')),
      h('div.board-wrap', {}, board.el),
      groups));
  const ORDER = [0, 1, 4, 3, 7, 5];
  return {
    el,
    play(t) {
      loop(t, 10500, (i) => {
        board.reset();
        board.setOwner(OWNER, A.membros, ['AN', 'BI']);
        board.freeze();
        score.textContent = '0';
        groups.replaceChildren();
        let pts = 0;
        ORDER.forEach((cell, n) => t.after(900 + n * 620, () => {
          board.reveal(cell, STATUS[cell]);
          if (STATUS[cell] === 'ok') {
            countTo(score, pts, pts + 1, 300);
            pts++;
          }
          sound(i, STATUS[cell] === 'ok' ? sfx.ok : sfx.bad);
        }));
        seq(t, [
          [900 + 6 * 620 + 300, () => {
            board.keys.forEach((k, cell) => STATUS[cell] === 'joker' && k.classList.add('joker'));
            board.keys[8].classList.add('miss');
          }],
          [900 + 6 * 620 + 1100, () => {
            groups.replaceChildren(...EX.groups.map((g, n) => h('div.group-chip.pop-in', { '--c': n ? B.cor : A.cor, style: { animationDelay: `${n * 0.25}s` } },
              h('b', {}, `${g.icone} ${g.nome}`),
              h('span', {}, EX.words.filter((_, k) => EX.groupOf[k] === n).join(' · ')))));
          }],
        ]);
      });
    },
  };
}

// 8) Quem vence a rodada
function sVence() {
  const tile = (team, n, names) => h('div.score-tile', { '--c': team.cor },
    h('div.who', {}, avatar(K[names[0]], 40), avatar(K[names[1]], 40)),
    h('b.num', {}, n), h('span', {}, 'acertos'));
  const ta = tile(A, 5, ['Ana', 'Bia']);
  const tb = tile(B, 4, ['Caio', 'Duda']);
  const crown = h('div.crown-s', {}, '👑');
  const rules = [
    ['1', 'Mais blocos certos'],
    ['2', 'Empatou? Mais grupos completos'],
    ['3', 'Ainda empatou? Quem apertou FEITO primeiro'],
  ].map(([n, txt]) => h('div.rule', {}, h('span.key.rk', {}, n), h('span', {}, txt)));
  const el = h('section.slide.stack', {},
    title('🏆', 'Quem vence a rodada?'),
    h('div.versus', {}, h('div.tile-wrap', {}, crown, ta), h('div.vs', {}, 'VS'), tb),
    h('div.rules', {}, rules));
  return {
    el,
    play(t) {
      loop(t, 7000, (i) => {
        crown.classList.remove('show');
        ta.classList.remove('win');
        tb.classList.remove('lose');
        rules.forEach((r) => r.classList.remove('on'));
        seq(t, [
          [900, () => { crown.classList.add('show'); ta.classList.add('win'); tb.classList.add('lose'); sound(i, sfx.win); }],
          [1900, () => rules[0].classList.add('on')],
          [2600, () => rules[1].classList.add('on')],
          [3300, () => rules[2].classList.add('on')],
        ]);
      });
    },
  };
}

// 9) As fichas
function sFichas() {
  const ROWS = [
    { who: ['Edu'], txt: 'apostou 20 na laranja', delta: +20, note: 'recebe 40' },
    { who: ['Gabi'], txt: 'apostou 30 na laranja', delta: +30, note: 'recebe 60' },
    { who: ['Fer'], txt: 'apostou 40 na azul', delta: -40, note: 'perde a aposta' },
    { who: ['Ana', 'Bia'], txt: 'dupla vencedora', delta: +25, note: '50 ÷ 2 = 25 cada' },
  ];
  const rows = ROWS.map((r) => h('div.pay-row', { class: r.delta > 0 ? 'up' : 'down' },
    h('div.who', {}, r.who.map((n) => avatar(K[n], 46))),
    h('div.what', {}, h('b', {}, r.who.join(' e ')), h('span', {}, r.txt)),
    h('div.note', {}, r.note),
    h('div.delta.num', {}, `${r.delta > 0 ? '+' : '−'}${Math.abs(r.delta)}`)));
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('🪙', 'As fichas'),
      h('div.pot', { '--c': A.cor }, h('span', {}, '🟧 Laranja venceu!'), h('span.pot-sum', {}, 'apostas nela: ', chipIcon(24), h('b.num', {}, '50'))),
      facts(['🎯', 'Acertou a aposta: recebe o dobro'], ['💸', 'Errou: perde o que apostou'], ['🤝', 'A dupla vencedora divide o que apostaram nela'], ['⚖️', 'Empate: todo mundo recebe de volta'])),
    h('div.col.center', {}, h('div.pay', {}, rows)));
  return {
    el,
    play(t) {
      loop(t, 7600, (i) => {
        rows.forEach((r) => r.classList.remove('on'));
        rows.forEach((r, n) => t.after(700 + n * 950, () => {
          r.classList.add('on');
          sound(i, ROWS[n].delta > 0 ? sfx.ok : sfx.lose);
        }));
      });
    },
  };
}

// 10) Placar
function sPlacar() {
  const START = { Ana: 100, Bia: 100, Caio: 100, Duda: 100, Edu: 100, Fer: 100, Gabi: 100, Hugo: 100 };
  const CHANGES = [['Ana', 25], ['Bia', 25], ['Edu', 20], ['Gabi', 30], ['Fer', -40], ['Hugo', -15]];
  const grid = h('div.sb');
  const cards = Object.keys(START).map((n) => {
    const val = h('b.num', {}, '100');
    const delta = h('span.d');
    const card = h('div.sb-card', {}, h('span.pos.num'), avatar(K[n], 46), h('span.nm', {}, n), chipIcon(26), val, delta);
    return { n, card, val, delta, chips: START[n] };
  });
  const order = () => {
    const sorted = [...cards].sort((a, b) => b.chips - a.chips || a.n.localeCompare(b.n));
    flip(grid, () => grid.replaceChildren(...sorted.map((c, k) => {
      c.card.querySelector('.pos').textContent = `${k + 1}º`;
      return c.card;
    })));
  };
  const el = h('section.slide.two', {},
    h('div.col', {},
      title('📊', 'Placar'),
      facts(['📈', 'Depois de cada rodada, todo mundo vê suas fichas'], ['🎞️', 'Quem ganhou ou perdeu sobe e desce, um de cada vez'], ['🏆', 'No fim, quem tiver mais fichas vence: TOP 5'])),
    h('div.col.center', {}, grid));
  return {
    el,
    play(t) {
      loop(t, 9000, (i) => {
        cards.forEach((c) => {
          c.chips = START[c.n];
          c.val.textContent = '100';
          c.delta.textContent = '';
          c.card.classList.remove('up', 'down', 'now');
        });
        order();
        CHANGES.forEach(([n, d], k) => t.after(900 + k * 900, () => {
          const c = cards.find((x) => x.n === n);
          c.card.classList.remove('up', 'down', 'now');
          void c.card.offsetWidth;
          c.card.classList.add(d > 0 ? 'up' : 'down', 'now');
          c.delta.textContent = `${d > 0 ? '+' : '−'}${Math.abs(d)}`;
          countTo(c.val, c.chips, c.chips + d, 600);
          c.chips += d;
          sound(i, sfx.count);
          t.after(650, order);
        }));
        t.after(900 + CHANGES.length * 900 + 300, () => i === 0 && confetti({ count: 90, duration: 1800 }));
      });
    },
  };
}

// 11) Bora jogar
function sJogar() {
  const host = location.host || 'conexo-duelo.onrender.com';
  const code = 'ABCD'.split('').map((c, i) => h('span.key.code-k', { style: { animationDelay: `${0.4 + i * 0.12}s` } }, c));
  const icons = h('div.icons', {}, THEMES.map((th, i) => h('span.ico-k', { title: th.nome, style: { animationDelay: `${0.5 + i * 0.04}s` } }, th.icone)));
  const el = h('section.slide.stack.jogar', {},
    title('🚀', 'Bora jogar!'),
    h('div.join', {},
      h('div.join-card', { '--c': A.cor }, h('div.big-e', {}, '📺'), h('b', {}, 'Professor (TV)'), h('code', {}, `${host}/professor`), h('span', {}, 'escolhe os temas, o tempo, as rodadas e as fichas')),
      h('div.join-card', { '--c': B.cor }, h('div.big-e', {}, '💻'), h('b', {}, 'Alunos (Chromebook)'), h('code', {}, host), h('div.code-row', {}, code), h('span', {}, 'digita o código da sala e o nome'))),
    icons);
  return { el, play() {} };
}

// 12) Vídeo de como jogar (projeto Remotion em video/, narração do ElevenLabs)
function sVideo() {
  const video = h('video', { src: '/video/conexo-duelo.mp4', poster: '/video/poster.jpg', controls: true, playsinline: true, preload: 'metadata' });
  const el = h('section.slide.stack.vid', {}, title('🎬', 'Como funciona o duelo'), h('div.vid-wrap', {}, video));
  return { el, play() {}, leave: () => video.pause() };
}

const SLIDES = [sCapa, sSorteio, sNivel, sTabuleiro, sMarcar, sFeito, sApostas, sRevela, sVence, sFichas, sPlacar, sJogar, sVideo].map((f) => f());

// ---------------------------------------------------------------------------
// Deck: escala 1600×900, navegação por teclado, clique e pontinhos
// ---------------------------------------------------------------------------
const deck = h('div.deck', {}, SLIDES.map((s) => s.el));
const dots = h('div.dots', {}, SLIDES.map((_, i) => h('button', { type: 'button', 'aria-label': `slide ${i + 1}`, onclick: (e) => { e.stopPropagation(); go(i); } })));
const counter = h('span.counter.num');
const prevBtn = h('button.nav', { type: 'button', 'aria-label': 'anterior', onclick: (e) => { e.stopPropagation(); go(cur - 1); } }, '‹');
const nextBtn = h('button.nav', { type: 'button', 'aria-label': 'próximo', onclick: (e) => { e.stopPropagation(); go(cur + 1); } }, '›');
const muteBtn = h('button.corner', { type: 'button', title: 'som (M)', onclick: (e) => { e.stopPropagation(); toggleMute(); } });
const fsBtn = h('button.corner', { type: 'button', title: 'tela cheia (F)', onclick: (e) => { e.stopPropagation(); toggleFs(); } }, '⛶');
app.append(h('div.viewport', {}, deck), h('div.hud', {}, prevBtn, dots, counter, nextBtn), h('div.corners', {}, muteBtn, fsBtn));

let scale = 1;
function fit() {
  scale = Math.min(innerWidth / W, innerHeight / H);
  deck.style.setProperty('--k', scale);
}
addEventListener('resize', fit);
fit();

let cur = -1;
let t = null;
function go(i) {
  const next = Math.max(0, Math.min(SLIDES.length - 1, i));
  if (next === cur) return;
  t?.clear();
  if (cur >= 0) SLIDES[cur].leave?.(); // saiu do slide do vídeo: pausa
  SLIDES.forEach((s, k) => {
    s.el.classList.toggle('on', k === next);
    s.el.classList.toggle('past', k < next);
  });
  cur = next;
  t = timers();
  SLIDES[cur].play(t);
  [...dots.children].forEach((d, k) => d.classList.toggle('on', k === cur));
  counter.textContent = `${cur + 1}/${SLIDES.length}`;
  prevBtn.disabled = cur === 0;
  nextBtn.disabled = cur === SLIDES.length - 1;
  history.replaceState(null, '', `#${cur + 1}`);
}

function toggleMute() {
  setMuted(!isMuted());
  muteBtn.textContent = isMuted() ? '🔇' : '🔊';
}
function toggleFs() {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
muteBtn.textContent = isMuted() ? '🔇' : '🔊';

addEventListener('keydown', (e) => {
  unlockAudio();
  if (e.target instanceof HTMLVideoElement) return; // vídeo em foco: espaço e setas controlam o vídeo
  if (['ArrowRight', 'PageDown', ' ', 'Enter'].includes(e.key)) go(cur + 1);
  else if (['ArrowLeft', 'PageUp', 'Backspace'].includes(e.key)) go(cur - 1);
  else if (e.key === 'Home') go(0);
  else if (e.key === 'End') go(SLIDES.length - 1);
  else if (e.key === 'f' || e.key === 'F') toggleFs();
  else if (e.key === 'm' || e.key === 'M') toggleMute();
  else return;
  e.preventDefault();
});
// Clique/toque: 2/3 da direita avança, 1/3 da esquerda volta.
document.addEventListener('click', (e) => {
  unlockAudio();
  if (e.target.closest('button, a, code, video')) return;
  if (e.clientX > innerWidth / 3) go(cur + 1);
  else go(cur - 1);
});

// /video abre direto no vídeo (último slide)
go(location.pathname.replace(/\/$/, '') === '/video' ? SLIDES.length - 1 : (parseInt(location.hash.slice(1), 10) || 1) - 1);
