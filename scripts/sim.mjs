// Alunos-robô para testar sem uma turma de verdade.
// Uso: node scripts/sim.mjs CODIGO [quantidade] [url]
import { io } from 'socket.io-client';

const [code, howMany = '8', url = 'http://localhost:3000'] = process.argv.slice(2);
if (!code) {
  console.log('uso: node scripts/sim.mjs ABCD 8 [http://localhost:3000]');
  process.exit(1);
}
const NAMES = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fer', 'Gabi', 'Hugo', 'Isa', 'João', 'Kauã', 'Lara', 'Malu', 'Nina', 'Otto', 'Pietra', 'Rafa', 'Sofia', 'Theo', 'Vivi'];
const rnd = (n) => Math.floor(Math.random() * n);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

for (let k = 0; k < Number(howMany); k++) {
  const s = io(url, { transports: ['websocket'] });
  const bot = { id: null, round: 0, acted: new Set() };
  s.on('connect', () => {
    s.emit('player:join', { code, name: NAMES[k % NAMES.length] + (k >= NAMES.length ? k : '') }, (res) => {
      if (res.error) console.log('erro', res.error);
      bot.id = res.playerId;
    });
  });
  s.on('state', async (st) => {
    if (!bot.id || !st.duel) return;
    const key = `${st.round}:${st.phase}`;
    if (bot.acted.has(key)) return;
    const pi = st.duel.pairs.findIndex((p) => p.members.includes(bot.id));
    if (pi === -1 && (st.phase === 'sorteio' || st.phase === 'duelo') && st.duel.betsOpen && !st.bets.some((b) => b.id === bot.id)) {
      bot.acted.add(key);
      await wait(800 + rnd(5000));
      const me = st.players.find((p) => p.id === bot.id);
      if (me?.chips > 0) s.emit('bet:place', { pair: rnd(2), amount: 1 + rnd(Math.min(me.chips, 40)) }, () => {});
    }
    if (pi >= 0 && st.phase === 'duelo') {
      bot.acted.add(key);
      const slot = st.duel.pairs[pi].members.indexOf(bot.id);
      await wait(slot * 1500 + 1200);
      const cells = [...Array(9).keys()].sort(() => Math.random() - 0.5);
      let picked = 0;
      for (const c of cells) {
        if (picked >= 3) break;
        await wait(700 + rnd(1800));
        s.emit('duel:toggle', c);
        picked++;
      }
      // tenta "feito" algumas vezes (espera o parceiro completar)
      for (let t = 0; t < 12; t++) {
        await wait(1500);
        s.emit('duel:ready', true);
      }
    }
  });
}
console.log(`${howMany} robôs entrando na sala ${code}…`);
