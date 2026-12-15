import type { ReactNode } from 'react';
import { Easing } from 'remotion';
import { Avatar, Bg, C, ChipIco, Confetti, DISPLAY, Delta, FONT, Fill, FlyingChip, Label, Sfx, TEAM, ease, fmt, lerp, useCue, type Kid } from '../kit';

// ---------- S10: como as fichas são pagas ----------
function Row({ y, k, who, title, sub, right, tone }: { y: number; k: number; who: Kid[]; title: string; sub: ReactNode; right: ReactNode; tone?: 'up' | 'down' }) {
  if (k <= 0) return null;
  const border = tone === 'up' ? C.ok : tone === 'down' ? C.bad : C.line;
  return (
    <div style={{ position: 'absolute', left: 210, top: y, width: 1500, height: 150, borderRadius: 30, display: 'flex', alignItems: 'center', gap: 28, padding: '0 36px',
      background: tone === 'up' ? 'rgba(34,211,107,.10)' : tone === 'down' ? 'rgba(255,59,78,.10)' : 'rgba(255,255,255,.04)', border: `3px solid ${border}`,
      opacity: Math.min(1, k * 2), translate: `${(1 - k) * -80}px 0` }}>
      <div style={{ display: 'flex', gap: 8 }}>{who.map((w) => <Avatar key={w} who={w} size={92} />)}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, minWidth: 0 }}>
        <b style={{ font: `400 40px ${DISPLAY}` }}>{title}</b>
        <span style={{ font: `700 30px ${FONT}`, color: C.muted, display: 'flex', alignItems: 'center', gap: 10, whiteSpace: 'nowrap' }}>{sub}</span>
      </div>
      <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 22 }}>{right}</div>
    </div>
  );
}

const Balance = ({ v }: { v: number }) => (
  <span style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 20px 8px 10px', borderRadius: 999, background: '#1a1c3a', border: `4px solid ${C.gold}`, font: `400 40px ${DISPLAY}` }}>
    <ChipIco size={44} /> {fmt(v)}
  </span>
);
const Result = ({ p, text, color }: { p: number; text: string; color: string }) => (
  <span style={{ font: `400 40px ${DISPLAY}`, color, scale: ease(p, [0, 1], [0.3, 1], Easing.back(2)), opacity: Math.min(1, p * 3), whiteSpace: 'nowrap' }}>{text}</span>
);

export const S10 = () => {
  const { frame, at, p } = useCue();
  const eduV = Math.round(ease(frame, [at('double', 0.3), at('double', 1.0)], [80, 120]));
  const pairV = Math.round(ease(frame, [at('split', 0.3), at('split', 1.0)], [100, 125]));
  const tie = p('tie', 0.5);
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', top: 64, left: 210, font: `400 56px ${DISPLAY}` }}>🪙 AS FICHAS</div>
      <div style={{ position: 'absolute', top: 70, right: 210, padding: '12px 28px', borderRadius: 999, background: TEAM[0].cor, color: '#fff', font: `400 34px ${DISPLAY}`, boxShadow: '0 6px 0 #a35600', opacity: p('chips', 0.4) }}>🟧 LARANJA VENCEU</div>
      <Row y={210} k={p('edu', 0.4)} who={['Edu']} title="EDU" tone={frame >= at('double') ? 'up' : undefined}
        sub={<>apostou <ChipIco size={30} /> 20 na <b style={{ color: TEAM[0].cor }}>LARANJA</b> ✓</>}
        right={<><Result p={p('double', 0.4)} text="20 × 2 = 40" color={C.ok} /><Balance v={eduV} /></>} />
      <Row y={390} k={p('fer', 0.4)} who={['Fer']} title="FER" tone={frame >= at('lost') ? 'down' : undefined}
        sub={<>apostou <ChipIco size={30} /> 40 na <b style={{ color: TEAM[1].cor }}>AZUL</b> ✗</>}
        right={<><Result p={p('lost', 0.4)} text="PERDEU A APOSTA" color={C.bad} /><Balance v={60} /></>} />
      <Row y={570} k={p('pair', 0.4)} who={['Ana', 'Bia']} title="ANA E BIA" tone={frame >= at('split') ? 'up' : undefined}
        sub={frame >= at('fifty') ? <>apostaram nelas: <ChipIco size={30} /> 50 <span style={{ opacity: 0.7 }}>(Edu 20 + Gabi 30)</span></> : <>dupla vencedora 🏆</>}
        right={<><Result p={p('split', 0.4)} text="50 ÷ 2 = 25 CADA" color={C.ok} /><Balance v={pairV} /></>} />
      <Delta p={ease(frame, [at('double', 0.3), at('double', 0.3) + 40], [0, 1])} value={40} x={1640} y={250} />
      <Delta p={ease(frame, [at('lost', 0.2), at('lost', 0.2) + 40], [0, 1])} value={-40} x={1640} y={430} />
      <Delta p={ease(frame, [at('split', 0.3), at('split', 0.3) + 40], [0, 1])} value={25} x={1640} y={610} />
      {[0, 1, 2].map((i) => <FlyingChip key={i} from={[960, 120]} to={[1520, 285]} start={at('double', 0.1 + i * 0.12)} len={16} size={40} />)}
      {[0, 1].map((i) => <FlyingChip key={i} from={[960, 120]} to={[1520, 645]} start={at('split', 0.1 + i * 0.15)} len={16} size={40} />)}
      <Sfx at={at('double', 0.2)} src="win" volume={0.45} />
      <Sfx at={at('lost', 0.1)} src="lose" volume={0.5} />
      <Sfx at={at('split', 0.2)} src="chip" volume={0.6} />
      <Sfx at={at('fifty')} src="count" volume={0.4} len={8} />
      {/* empate */}
      <div style={{ position: 'absolute', left: 210, top: 780, width: 1500, height: 170, borderRadius: 30, display: 'flex', alignItems: 'center', gap: 30, padding: '0 40px', background: 'rgba(255,210,63,.10)', border: `3px solid ${C.gold}`,
        opacity: tie, scale: lerp(tie, 0.9, 1) }}>
        <span style={{ fontSize: 90 }}>⚖️</span>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <b style={{ font: `400 42px ${DISPLAY}` }}>DEU EMPATE?</b>
          <span style={{ font: `700 32px ${FONT}`, color: C.muted }}>todo mundo recebe a aposta de volta</span>
        </div>
        <span style={{ marginLeft: 'auto', font: `400 40px ${DISPLAY}`, color: C.gold, opacity: p('back', 0.3) }}>↩ <ChipIco size={44} /> DEVOLVIDA</span>
      </div>
      <Sfx at={at('tie')} src="switch" volume={0.4} />
      <Sfx at={at('back')} src="chip" volume={0.5} />
    </Fill>
  );
};

// ---------- S11: placar e pódio ----------
const START: Record<Kid, number> = { Ana: 100, Bia: 100, Caio: 100, Duda: 100, Edu: 100, Fer: 100, Gabi: 100, Hugo: 100 };
const CHANGES: [Kid, number][] = [['Gabi', 30], ['Ana', 25], ['Bia', 25], ['Edu', 20], ['Fer', -40], ['Hugo', -10]];
const ORDER = Object.keys(START) as Kid[];

export const S11 = () => {
  const { frame, at, p } = useCue();
  const changeAt = CHANGES.map((_, i) => at('move', -0.6 + i * 0.32));
  // fichas de cada um neste quadro e a posição (animada) no ranking
  const chipsAt = (f: number) => {
    const v = { ...START };
    CHANGES.forEach(([w, d], i) => { v[w] += d * ease(f, [changeAt[i], changeAt[i] + 12], [0, 1]); });
    return v;
  };
  // ranking depois de cada mudança; a posição desliza de um ranking para o outro
  const ranks = CHANGES.map((_, k) => k).concat(CHANGES.length).map((k) => {
    const val = { ...START };
    CHANGES.slice(0, k).forEach(([w, d]) => { val[w] += d; });
    return Object.fromEntries([...ORDER].sort((a, b) => val[b] - val[a] || ORDER.indexOf(a) - ORDER.indexOf(b)).map((w, i) => [w, i])) as Record<Kid, number>;
  });
  const posOf = (w: Kid) => CHANGES.reduce((y, _, i) => y + (ranks[i + 1][w] - ranks[i][w]) * ease(frame, [changeAt[i] + 4, changeAt[i] + 18], [0, 1]), ranks[0][w]);
  const v = chipsAt(frame);
  const toPodium = p('last', 0.5);
  const podium: [Kid, number, number, number][] = [['Edu', 4, 120, 210], ['Ana', 2, 125, 330], ['Gabi', 1, 130, 430], ['Bia', 3, 125, 280], ['Caio', 5, 100, 170]];
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', top: 64, width: '100%', textAlign: 'center', font: `400 56px ${DISPLAY}`, opacity: 1 - toPodium }}>📊 PLACAR · RODADA 1</div>
      {ORDER.map((w) => {
        const i = CHANGES.findIndex(([x]) => x === w);
        const t = i >= 0 ? changeAt[i] : -1;
        const y = 180 + posOf(w) * 100;
        const hot = i >= 0 ? ease(frame, [t, t + 4, t + 24, t + 34], [0, 1, 1, 0]) : 0;
        const d = i >= 0 ? CHANGES[i][1] : 0;
        return (
          <div key={w} style={{ position: 'absolute', left: 510, top: y, width: 900, height: 84, borderRadius: 22, display: 'flex', alignItems: 'center', gap: 20, padding: '0 26px',
            background: hot ? (d > 0 ? 'rgba(34,211,107,.18)' : 'rgba(255,59,78,.18)') : 'rgba(255,255,255,.05)', border: `3px solid ${hot ? (d > 0 ? C.ok : C.bad) : C.line}`,
            opacity: (1 - toPodium) * ease(frame, [at('board', -1.2) + ORDER.indexOf(w) * 2, at('board', -1.2) + ORDER.indexOf(w) * 2 + 8], [0, 1]), translate: `${toPodium * -200}px 0` }}>
            <span style={{ width: 54, font: `400 30px ${DISPLAY}`, color: C.muted }}>{Math.round(posOf(w)) + 1}º</span>
            <Avatar who={w} size={56} />
            <span style={{ font: `800 32px ${FONT}` }}>{w}</span>
            {hot > 0 && <span style={{ font: `400 30px ${DISPLAY}`, color: d > 0 ? C.ok : C.bad, opacity: hot }}>{d > 0 ? '+' : '−'}{Math.abs(d)}</span>}
            <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 12, font: `400 38px ${DISPLAY}` }}><ChipIco size={38} /> {fmt(v[w])}</span>
          </div>
        );
      })}
      {changeAt.map((t, i) => <Sfx key={i} at={t} src="count" volume={0.4} len={8} />)}
      {/* pódio */}
      <div style={{ position: 'absolute', top: 80, width: '100%', textAlign: 'center', font: `400 64px ${DISPLAY}`, opacity: toPodium, color: C.gold }}>🏆 TOP 5</div>
      {podium.map(([w, place, chips, hgt], i) => {
        const k = ease(frame, [at('podium', place * 0.12), at('podium', place * 0.12) + 16], [0, 1], Easing.out(Easing.back(1.4)));
        const x = 260 + i * 290;
        return (
          <div key={w} style={{ position: 'absolute', left: x, top: 1000 - hgt * k, width: 250, display: 'flex', flexDirection: 'column', alignItems: 'center', opacity: toPodium }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginTop: -170, height: 170, justifyContent: 'flex-end', position: 'relative' }}>
              {place === 1 && <span style={{ position: 'absolute', top: -60, fontSize: 70, scale: ease(frame, [at('win'), at('win') + 10], [0, 1], Easing.back(3)) }}>👑</span>}
              <Avatar who={w} size={place === 1 ? 100 : 80} />
              <span style={{ font: `800 30px ${FONT}` }}>{w}</span>
              <span style={{ display: 'flex', alignItems: 'center', gap: 8, font: `400 28px ${DISPLAY}` }}><ChipIco size={28} /> {chips}</span>
            </div>
            <div style={{ width: 250, height: hgt, borderRadius: '22px 22px 0 0', background: place === 1 ? 'linear-gradient(180deg, #ffe680, #FFD23F)' : 'linear-gradient(180deg, #fffdf7, #efe7d5)',
              boxShadow: 'inset 0 -10px 0 rgba(0,0,0,.08), 0 20px 40px rgba(0,0,0,.5)', display: 'grid', placeItems: 'start center', paddingTop: 22, font: `400 64px ${DISPLAY}`, color: '#1a1b35' }}>{place}º</div>
          </div>
        );
      })}
      <Sfx at={at('podium')} src="land" volume={0.5} />
      <Sfx at={at('win')} src="win" volume={0.6} />
      <Confetti at={at('win')} y0={260} />
      <Label p={p('win', 0.4)} color={C.gold} size={34} style={{ left: 960, top: 180, translate: '-50% 0' }}>VENCE QUEM TIVER MAIS FICHAS!</Label>
    </Fill>
  );
};
