import { AbsoluteFill, Easing } from 'remotion';
import { Avatar, Bg, Board, Btn, C, CasinoChip, ChipIco, Cursor, DISPLAY, EX, EX2, FONT, Fill, Label, Laptop, OWN_A, OWN_B, ScreenBg, Sfx, TEAM, VS, Delta, ease, fmt, lerp, useCue, type Kid } from '../kit';

const CHIPS = [1, 5, 10, 25, 50, 100];
const CHIP_X = [267, 433, 600, 766, 932, 1098], CHIP_Y = 585;
const TABLE: [number, number] = [683, 405];

// botão de uma dupla na tela de aposta
function PairBtn({ t, x, hot, off }: { t: 0 | 1; x: number; hot?: number; off?: boolean }) {
  const who: Kid[] = t ? ['Caio', 'Duda'] : ['Ana', 'Bia'];
  return (
    <div style={{ position: 'absolute', left: x, top: 102, width: 626, height: 92, borderRadius: 18, border: `4px solid ${TEAM[t].cor}`, background: `${TEAM[t].cor}${off ? '10' : '22'}`,
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: off ? 0.45 : 1,
      boxShadow: hot ? `0 0 ${50 * hot}px ${8 * hot}px ${TEAM[t].cor}` : `0 6px 0 ${TEAM[t].cor}55`, scale: 1 + (hot ?? 0) * 0.03 }}>
      <span style={{ font: `400 24px ${DISPLAY}`, color: TEAM[t].cor }}>{TEAM[t].nome}</span>
      <span style={{ display: 'flex', gap: 16, font: `800 20px ${FONT}`, color: C.text }}>{who.map((w) => <span key={w} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Avatar who={w} size={28} />{w}</span>)}</span>
    </div>
  );
}

function BetScreen({ frame, stake, taps, placedAt, closeK, balance }: { frame: number; stake: number; taps: number[]; placedAt: number; closeK: number; balance: number }) {
  const placed = frame >= placedAt;
  const slide = ease(frame, [placedAt, placedAt + 14], [0, 1]);
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <ScreenBg />
      <div style={{ position: 'absolute', left: 18, top: 16, display: 'flex', alignItems: 'center', gap: 12, font: `800 22px ${FONT}` }}><Avatar who="Edu" size={40} /> Edu</div>
      <div style={{ position: 'absolute', right: 18, top: 8, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 18px 6px 8px', borderRadius: 999, background: '#1a1c3a', border: `4px solid ${C.gold}`, font: `400 32px ${DISPLAY}` }}><ChipIco size={40} /> {fmt(balance)}</div>
      <div style={{ position: 'absolute', left: 16, right: 16, top: 76, height: 10, borderRadius: 99, background: C.ink3 }}><i style={{ display: 'block', height: '100%', width: `${closeK * 100}%`, borderRadius: 99, background: C.gold }} /></div>
      <PairBtn t={0} x={16} hot={placed ? 0 : ease(frame, [placedAt - 18, placedAt - 4], [0, 1])} off={placed && false} />
      <div style={{ position: 'absolute', left: 683, top: 148, translate: '-50% -50%' }}><VS size={46} /></div>
      <PairBtn t={1} x={724} off={placed} />
      {/* mesa */}
      <div style={{ position: 'absolute', left: TABLE[0] - 140, top: TABLE[1] - 100, width: 280, height: 200, borderRadius: '50%', border: `6px solid ${placed ? TEAM[0].cor : '#6b5a1d'}`, background: placed ? `${TEAM[0].cor}22` : '#1a1b2c', boxShadow: 'inset 0 10px 30px rgba(0,0,0,.6)' }} />
      {taps.map((t, k) => {
        const kk = ease(frame, [t, t + 12], [0, 1], Easing.inOut(Easing.cubic));
        if (frame < t) return null;
        const x = lerp(kk, CHIP_X[2], TABLE[0]) + lerp(slide, 0, -160), y = lerp(kk, CHIP_Y, TABLE[1] - k * 16) - Math.sin(kk * Math.PI) * 120 + lerp(slide, 0, -230);
        return <CasinoChip key={k} value={10} size={110} style={{ position: 'absolute', left: x - 55, top: y - 50, scale: lerp(slide, 1, 0.5), opacity: 1 - ease(frame, [placedAt + 10, placedAt + 16], [0, 1]) }} />;
      })}
      {CHIPS.map((v, i) => {
        const pressed = taps.some((t) => i === 2 && frame >= t - 2 && frame < t + 4);
        return <CasinoChip key={v} value={v} size={150} style={{ position: 'absolute', left: CHIP_X[i] - 75, top: CHIP_Y - 70, translate: `0 ${pressed ? 8 : 0}px`, opacity: placed ? 0.35 : 1 }} />;
      })}
      <div style={{ position: 'absolute', left: 683, top: 660, translate: '-50% -50%', fontSize: 28 }}>👆 🪙</div>
      <div style={{ position: 'absolute', left: 556, top: 696, display: 'flex', alignItems: 'center', gap: 16 }}>
        <Btn color={C.ink4} size={18} style={{ color: C.text }}>↺</Btn>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 18px', borderRadius: 999, background: C.ink2, border: `2px solid ${C.line}`, font: `400 32px ${DISPLAY}`, scale: 1 + (stake ? ease(frame, [taps[taps.length - 1] ?? 0, (taps[taps.length - 1] ?? 0) + 10], [0.3, 0]) : 0) }}><ChipIco size={34} /> {stake}</div>
        <Btn color={C.a2} size={18}>TUDO</Btn>
      </div>
      {placed && (
        <div style={{ position: 'absolute', left: 683, top: 300, translate: '-50% -50%', display: 'flex', alignItems: 'center', gap: 14, padding: '14px 30px', borderRadius: 999, background: C.ink2, border: `3px solid ${TEAM[0].cor}`,
          font: `400 40px ${DISPLAY}`, whiteSpace: 'nowrap', scale: ease(frame, [placedAt + 8, placedAt + 18], [0.3, 1], Easing.back(2)), zIndex: 5 }}>
          <span style={{ color: C.ok }}>✓</span><ChipIco size={40} /> 20 <span style={{ color: C.muted }}>→</span><span style={{ color: TEAM[0].cor }}>LARANJA</span>
        </div>
      )}
    </AbsoluteFill>
  );
}

function WatchScreen({ frame, liveAt }: { frame: number; liveAt: number }) {
  const ownA = OWN_A.map((o) => o), ownB = OWN_B.map((o, i) => (o >= 0 && [2, 5].includes(i) && frame < liveAt + [10, 26][[2, 5].indexOf(i)] ? -1 : o));
  const mini = (t: 0 | 1, x: number) => {
    const ex = t ? EX2 : EX, own = t ? ownB : ownA, who: Kid[] = t ? ['Caio', 'Duda'] : ['Ana', 'Bia'];
    return (
      <div style={{ position: 'absolute', left: x, top: 170, width: 640, height: 560, borderRadius: 26, border: `3px solid ${TEAM[t].cor}${t ? '66' : ''}`, background: `${TEAM[t].cor}14`, boxShadow: t ? 'none' : `0 0 40px -12px ${TEAM[t].cor}` }}>
        <div style={{ position: 'absolute', top: 16, left: 24, display: 'flex', gap: 14, alignItems: 'baseline', font: `800 22px ${FONT}` }}>
          <b style={{ font: `400 26px ${DISPLAY}`, color: TEAM[t].cor }}>{TEAM[t].nome}</b>{who.join(' ')}
        </div>
        <Board words={ex.words} kw={182} kh={128} gap={18} fs={22} style={{ position: 'absolute', left: (640 - 582) / 2, top: 76 }}
          keyOf={(i) => ({ state: own[i] >= 0 ? 'picked' : 'idle', color: own[i] >= 0 ? TEAM[t].membros[own[i]] : undefined, tag: own[i] >= 0 ? who[own[i]].slice(0, 2).toUpperCase() : undefined })} />
      </div>
    );
  };
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <ScreenBg />
      <div style={{ position: 'absolute', left: 18, top: 16, display: 'flex', alignItems: 'center', gap: 12, font: `800 22px ${FONT}` }}><Avatar who="Edu" size={40} /> Edu</div>
      <div style={{ position: 'absolute', right: 18, top: 8, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 18px 6px 8px', borderRadius: 999, background: '#1a1c3a', border: `4px solid ${C.gold}`, font: `400 32px ${DISPLAY}` }}><ChipIco size={40} /> 80</div>
      <div style={{ position: 'absolute', left: 683, top: 112, translate: '-50% -50%', display: 'flex', alignItems: 'center', gap: 12, padding: '10px 26px', borderRadius: 999, background: C.ink2, border: `2px solid ${C.line}`, font: `400 30px ${DISPLAY}`, whiteSpace: 'nowrap' }}>
        <span style={{ color: C.ok }}>✓</span><ChipIco size={32} /> 20 <span style={{ color: C.muted }}>→</span><span style={{ color: TEAM[0].cor }}>LARANJA</span>
      </div>
      {mini(0, 28)}
      {mini(1, 698)}
    </AbsoluteFill>
  );
}

const LX = 40, LY = 190, LW = 1150, LK = LW / 1366, LB = Math.max(8, LW * 0.02);
const cb = (x: number, y: number): [number, number] => [LX + LB + x * LK, LY + LB * 1.3 + y * LK];
const OTHERS: [Kid, 0 | 1, number][] = [['Gabi', 0, 30], ['Fer', 1, 40], ['Hugo', 1, 10]];

export const S7 = () => {
  const { frame, at, p } = useCue();
  const taps = [Math.round(at('ten1', 0.1)), Math.round(at('ten2', 0.1))].filter((t) => frame >= t);
  const tapTimes = [Math.round(at('ten1', 0.1)), Math.round(at('ten2', 0.1))];
  const stake = taps.length * 10;
  const placedAt = Math.round(at('pick', 0.7));
  const placed = frame >= placedAt;
  const watching = frame >= at('watch');
  // barra de "apostas fecham": vai esvaziando; na metade do tempo, ou no 1º FEITO, fecha
  const closeK = ease(frame, [0, at('half', 0.6)], [0.95, 0.5], Easing.linear) * (1 - ease(frame, [at('feito', 0.3), at('feito', 0.8)], [0, 1]));
  const closed = frame >= at('feito', 0.6);
  const othersAt = OTHERS.map((_, i) => Math.round(at('pick', 1.6 + i * 0.5)));
  const pot = (t: 0 | 1) => (placed && t === 0 ? 20 : 0) + OTHERS.reduce((s, [, pt, v], i) => s + (pt === t && frame >= othersAt[i] ? v : 0), 0);
  const rows = (t: 0 | 1) => [...(placed && t === 0 ? [['Edu', 20, placedAt] as const] : []), ...OTHERS.map(([w, , v], i) => [w, v, othersAt[i]] as const).filter(([, , ft], i) => OTHERS[i][1] === t && frame >= ft)];
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', top: 60, left: 60, font: `400 54px ${DISPLAY}` }}>🎉 A PLATEIA APOSTA</div>
      <Laptop x={LX} y={LY} w={LW}>
        {!watching ? <BetScreen frame={frame} stake={stake} taps={taps} placedAt={placedAt} closeK={closeK} balance={placed ? 80 : 100} /> : <WatchScreen frame={frame} liveAt={at('live', -0.6)} />}
        {!watching && closed && (
          <AbsoluteFill style={{ background: 'rgba(13,14,28,.55)', display: 'grid', placeItems: 'center' }}>
            <div style={{ font: `400 46px ${DISPLAY}`, color: C.text, scale: ease(frame, [at('feito', 0.6), at('feito', 0.9)], [0.4, 1], Easing.back(2)) }}>🔒 APOSTAS FECHADAS</div>
          </AbsoluteFill>
        )}
      </Laptop>
      <Delta p={ease(frame, [placedAt, placedAt + 40], [0, 1])} value={-20} x={cb(1240, 40)[0]} y={cb(1240, 40)[1] + 40} size={54} />
      {/* a TV mostra os potes de cada dupla */}
      <div style={{ position: 'absolute', left: 1290, top: 190, width: 590, height: 700, borderRadius: 32, background: 'rgba(255,255,255,.04)', border: `2px solid ${C.line}`, padding: 28 }}>
        <div style={{ font: `400 34px ${DISPLAY}`, color: C.muted, marginBottom: 22 }}>📺 NA TV</div>
        <div style={{ display: 'flex', gap: 20 }}>
          {[0, 1].map((t) => (
            <div key={t} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ font: `400 26px ${DISPLAY}`, color: TEAM[t].cor, textAlign: 'center' }}>{TEAM[t].nome}</div>
              <div style={{ height: 84, borderRadius: 18, border: `3px solid ${TEAM[t].cor}`, background: `${TEAM[t].cor}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, font: `400 46px ${DISPLAY}` }}>
                <ChipIco size={42} /> {pot(t as 0 | 1)}
              </div>
              {rows(t as 0 | 1).map(([w, v, ft]) => (
                <div key={w} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 12px', borderRadius: 14, background: C.ink2, font: `800 26px ${FONT}`, scale: ease(frame, [ft, ft + 8], [0.4, 1], Easing.back(2)) }}>
                  <Avatar who={w} size={40} /> {w}<span style={{ marginLeft: 'auto', font: `400 26px ${DISPLAY}` }}>{v}</span>
                </div>
              ))}
            </div>
          ))}
        </div>
        <div style={{ position: 'absolute', left: 28, right: 28, bottom: 28, padding: '14px 0', borderRadius: 999, textAlign: 'center', background: closed ? C.ink3 : C.gold, color: closed ? C.muted : '#17182f', font: `800 28px ${FONT}` }}>
          {closed ? '🔒 apostas fechadas' : '🪙 apostas abertas ⏳'}
        </div>
      </div>
      {[...tapTimes].map((t, i) => <Sfx key={i} at={t} src="chip" volume={0.6} len={10} />)}
      <Sfx at={placedAt} src="chip" volume={0.7} />
      {othersAt.map((t, i) => <Sfx key={i} at={t} src="chip" volume={0.4} len={10} />)}
      <Sfx at={at('feito', 0.6)} src="switch" volume={0.5} />
      <Cursor color={C.b2}
        path={[[at('tap', -0.3), ...cb(1000, 700)], [at('tap', 0.6), ...cb(700, 640)], [tapTimes[0] - 4, ...cb(CHIP_X[2], CHIP_Y)], [tapTimes[1] - 4, ...cb(CHIP_X[2] + 4, CHIP_Y + 4)], [at('pick', 0.1), ...cb(500, 300)], [placedAt - 4, ...cb(330, 148)], [placedAt + 30, ...cb(620, 520)]]}
        clicks={[tapTimes[0] - 2, tapTimes[1] - 2, placedAt - 2]} />
      <Label p={p('crowd', 0.4) * (1 - p('tap', 0.3))} color={C.b2} size={30} style={{ left: 380, top: 130, color: '#fff' }}>QUEM NÃO FOI SORTEADO</Label>
      <Label p={p('twenty', 0.4) * (1 - p('pick', 0.3))} color={C.gold} size={34} style={{ left: cb(683, 650)[0] - 140, top: cb(683, 650)[1] - 140 }}>10 + 10 = 20 FICHAS</Label>
      <Label p={p('once', 0.4)} color={C.b2} size={28} style={{ left: 60, top: 940, color: '#fff' }}>☝️ 1 APOSTA POR RODADA</Label>
      <Label p={p('half', 0.4)} color={C.gold} size={28} style={{ left: 560, top: 940 }}>⏳ FECHAM NA METADE DO TEMPO</Label>
      <Label p={p('feito', 0.4)} color={C.ok} size={28} style={{ left: 1200, top: 940, color: '#fff' }}>…OU NO 1º FEITO</Label>
      <Label p={p('watch', 0.4)} color={C.a} size={30} style={{ left: 380, top: 130, color: '#fff' }}>📺 TORÇA VENDO OS 2 TABULEIROS AO VIVO</Label>
      <Sfx at={at('live', -0.6) + 10} src="click" volume={0.4} len={8} />
      <Sfx at={at('live', -0.6) + 26} src="click" volume={0.4} len={8} />
    </Fill>
  );
};
