import type { ReactNode } from 'react';
import { AbsoluteFill, Easing } from 'remotion';
import { Avatar, Bg, Board, Btn, type KeyProps, C, ChipIco, Cursor, DISPLAY, EX, EX2, FONT, Fill, Key, Label, Laptop, MTag, OWN_A, OWN_B, Panel, Ring, ScreenBg, Sfx, Stamp, TEAM, VS, ease, fmt, useCue, type Kid } from '../kit';

// ---------- S4: o tabuleiro ----------
const KW = 300, KH = 208, GAP = 26, BX = 484, BY = 250;
const cell = (i: number) => [BX + (i % 3) * (KW + GAP), BY + Math.floor(i / 3) * (KH + GAP)] as const;

export const S4 = () => {
  const { frame, at, p } = useCue();
  const appear = (i: number) => at('nine', -0.4) + i * 3;
  const g1 = [at('g1'), at('g1b'), at('g1c')], g2 = [at('g2'), at('g2b'), at('g2c')];
  const jokerOn = at('jokers', 0.3);
  const wob = frame >= at('confuse') ? Math.sin((frame - at('confuse')) / 2.2) * 6 * ease(frame, [at('confuse'), at('confuse') + 6, at('confuse') + 30, at('confuse') + 40], [0, 1, 1, 0]) : 0;
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', top: 70, width: '100%', textAlign: 'center', font: `400 58px ${DISPLAY}` }}>🧩 O TABULEIRO</div>
      <div style={{ position: 'absolute', top: 150, width: '100%', textAlign: 'center', font: `700 32px ${FONT}`, color: C.muted, opacity: p('nine', 0.4) }}>9 palavras · cada dupla recebe um tabuleiro diferente</div>
      {EX.words.map((w, i) => {
        const [x, y] = cell(i);
        const g = EX.groupOf[i];
        const on = g === 0 ? frame >= g1[[0, 4, 7].indexOf(i)] : g === 1 ? frame >= g2[[1, 3, 8].indexOf(i)] : frame >= jokerOn;
        const t = g === 0 ? g1[[0, 4, 7].indexOf(i)] : g === 1 ? g2[[1, 3, 8].indexOf(i)] : jokerOn;
        const glow = on ? (g === 0 ? C.a : g === 1 ? C.b : C.joker) : undefined;
        return (
          <Key key={i} word={w} w={KW} h={KH} fs={44} glow={glow} lift={on ? ease(frame, [t, t + 6], [0, 10]) : 0}
            style={{ position: 'absolute', left: x, top: y, scale: ease(frame, [appear(i), appear(i) + 8], [0, 1], Easing.back(2)), rotate: g === -1 ? `${wob}deg` : undefined }}>
            {g === -1 && frame >= jokerOn && <div style={{ position: 'absolute', right: -14, top: -18, fontSize: 52, scale: ease(frame, [jokerOn, jokerOn + 8], [0, 1], Easing.back(2)) }}>🃏</div>}
          </Key>
        );
      })}
      {EX.words.map((_, i) => <Sfx key={i} at={appear(i)} src="click" volume={0.35} len={8} />)}
      {[...g1, ...g2].map((t, i) => <Sfx key={i} at={t} src="ok" volume={0.3} len={12} />)}
      <Sfx at={jokerOn} src="bad" volume={0.3} />
      <Label p={p('groups', 0.4)} color={C.gold} size={34} style={{ left: 960, top: 1000, translate: '-50% 0' }}>🙈 2 GRUPOS DE 3 ESCONDIDOS + 3 CORINGAS</Label>
      <Label p={p('g1name', 0.4)} color={C.a} size={32} style={{ left: 40, top: 330, color: '#fff' }}>🧩 PEÇAS DO PC</Label>
      <Label p={p('g2name', 0.4)} color={C.b} size={32} style={{ right: 40, top: 330 }}>🌐 NAVEGADORES</Label>
      <Label p={p('jokers', 0.4, 0.3)} color={C.joker} size={32} style={{ right: 40, top: 640, color: '#fff' }}>🃏 CORINGAS</Label>
      {frame >= at('confuse') && <div style={{ position: 'absolute', left: 40, top: 620, font: `400 120px ${DISPLAY}`, color: C.joker, rotate: `${wob * 2}deg`, opacity: ease(frame, [at('confuse'), at('confuse') + 6], [0, 1]) }}>???</div>}
    </Fill>
  );
};

// ---------- S5: cada um marca 3 (tela do Chromebook de quem duela) ----------
const DKW = 214, DKH = 138, DGAP = 22, DBX = 340, DBY = 150;
const dcell = (i: number): [number, number] => [DBX + (i % 3) * (DKW + DGAP) + DKW / 2, DBY + Math.floor(i / 3) * (DKH + DGAP) + DKH / 2];

function DuelScreen({ me, owner, frame, shakeAt, lockAt, glowBtn }: { me: 0 | 1; owner: number[]; frame: number; shakeAt?: number; lockAt?: number; glowBtn?: number }) {
  const who: Kid[] = ['Ana', 'Bia'];
  const colors = TEAM[0].membros;
  const mine = owner.filter((o) => o === me).length, theirs = owner.filter((o) => o === 1 - me).length;
  const full = mine + theirs === 6;
  const sh = shakeAt !== undefined && frame >= shakeAt && frame < shakeAt + 12 ? Math.sin((frame - shakeAt) * 1.8) * 10 * (1 - (frame - shakeAt) / 12) : 0;
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <ScreenBg />
      <div style={{ position: 'absolute', left: 18, top: 16, display: 'flex', alignItems: 'center', gap: 12, font: `800 22px ${FONT}` }}><Avatar who={who[me]} size={40} /> {who[me]}</div>
      <div style={{ position: 'absolute', right: 18, top: 10, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 18px 6px 8px', borderRadius: 999, background: '#1a1c3a', border: `4px solid ${C.gold}`, font: `400 30px ${DISPLAY}` }}><ChipIco size={38} /> 100</div>
      <div style={{ position: 'absolute', left: 18, right: 18, top: 72, height: 12, borderRadius: 99, background: C.ink3 }}><i style={{ display: 'block', height: '100%', width: `${88 - frame * 0.05}%`, borderRadius: 99, background: TEAM[0].cor }} /></div>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 98, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
        <span style={{ font: `400 22px ${DISPLAY}`, color: TEAM[0].cor }}>LARANJA</span>
        <MTag who={who[me]} color={colors[me]} n={mine} label="você" size={0.62} style={{ boxShadow: `0 0 20px -4px ${colors[me]}` }} />
        <span style={{ font: `400 18px ${DISPLAY}`, color: C.muted }}>+</span>
        <MTag who={who[1 - me]} color={colors[1 - me]} n={theirs} size={0.62} />
      </div>
      <div style={{ position: 'absolute', left: DBX, top: DBY + 10, display: 'grid', gridTemplateColumns: `repeat(3, ${DKW}px)`, gap: DGAP }}>
        {EX.words.map((w, i) => {
          const o = owner[i];
          return (
            <Key key={i} word={w} w={DKW} h={DKH} fs={27} state={o >= 0 ? 'picked' : 'idle'} color={o >= 0 ? colors[o] : undefined} tag={o >= 0 ? ['AN', 'BI'][o] : undefined}
              lock={o === 1 - me} style={{ outline: o === me ? '4px solid #fff' : undefined, outlineOffset: 3, borderRadius: 18, translate: i === 1 && me === 0 ? `${sh}px 0` : undefined }} />
          );
        })}
      </div>
      {lockAt !== undefined && frame >= lockAt && frame < lockAt + 50 && (
        <div style={{ position: 'absolute', left: 683, top: 590, translate: '-50% 0', padding: '14px 30px', borderRadius: 18, background: '#fff', color: '#15162b', font: `800 40px ${FONT}`, whiteSpace: 'nowrap',
          scale: ease(frame, [lockAt, lockAt + 8], [0.4, 1], Easing.back(2)), boxShadow: '0 10px 30px rgba(0,0,0,.5)' }}>🔒 é da Bia!</div>
      )}
      <div style={{ position: 'absolute', left: 683, top: 690, translate: '-50% -50%' }}>
        <Btn color={full ? C.ok : C.gold} size={26} disabled={!full} style={{ minWidth: 420, boxShadow: glowBtn ? `0 0 ${40 * glowBtn}px ${10 * glowBtn}px rgba(34,211,107,.6), 0 7px 0 #136f39` : undefined }}>
          {full ? 'FEITO ✓' : `${mine}/3 · ${theirs}/3`}
        </Btn>
      </div>
    </AbsoluteFill>
  );
}

const LW = 850, LK = LW / 1366, LB = Math.max(8, LW * 0.02), LXS = [56, 1000], LY = 250;
const onLaptop = (side: 0 | 1, [x, y]: [number, number]): [number, number] => [LXS[side] + LB + x * LK, LY + LB * 1.3 + y * LK];

export const S5 = () => {
  const { frame, at, p } = useCue();
  const anaPicks = [0, 4, 7].map((idx, k) => [idx, Math.round(at('ana', 0.35 + k * 0.4))] as const);
  const biaPicks = [1, 3, 8].map((idx, k) => [idx, Math.round(at('bia', 0.3 + k * 0.35))] as const);
  const ownerAt = (lag: number) => {
    const o = Array(9).fill(-1);
    for (const [i, t] of anaPicks) if (frame >= t + lag) o[i] = 0;
    for (const [i, t] of biaPicks) if (frame >= t + lag) o[i] = 1;
    return o;
  };
  const lockAt = Math.round(at('lock', 0.1));
  const glow = ease(frame, [at('plan'), at('plan') + 8, at('plan') + 30], [0, 1, 0.4]);
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', top: 64, width: '100%', textAlign: 'center', font: `400 54px ${DISPLAY}` }}>☝️ CADA UM MARCA 3</div>
      <div style={{ position: 'absolute', top: 136, width: '100%', textAlign: 'center', font: `700 30px ${FONT}`, color: C.muted, opacity: p('three', 0.4) }}>cada um no seu Chromebook, no mesmo tabuleiro da dupla</div>
      {[0, 1].map((side) => (
        <Laptop key={side} x={LXS[side]} y={LY} w={LW} label={<span style={{ display: 'flex', alignItems: 'center', gap: 12, font: `400 30px ${DISPLAY}`, color: TEAM[0].membros[side] }}><Avatar who={side ? 'Bia' : 'Ana'} size={46} />{side ? 'BIA' : 'ANA'}</span>}>
          <DuelScreen me={side as 0 | 1} owner={ownerAt(0)} frame={frame} shakeAt={side === 0 ? lockAt : undefined} lockAt={side === 0 ? lockAt : undefined} glowBtn={glow} />
        </Laptop>
      ))}
      {[...anaPicks, ...biaPicks].map(([, t], k) => <Sfx key={k} at={t} src="click" volume={0.5} len={8} />)}
      <Sfx at={lockAt} src="bad" volume={0.5} />
      <Label p={ease(frame, [lockAt, lockAt + 8, lockAt + 45, lockAt + 52], [0, 1, 1, 0])} color={C.bad} size={34} style={{ left: 300, top: 170, color: '#fff' }}>🔒 TRAVADO: ESSE A BIA JÁ MARCOU!</Label>
      <Cursor color={C.a} path={[[at('ana', -0.2), ...onLaptop(0, [900, 650])], ...anaPicks.map(([i, t]) => [t - 3, ...onLaptop(0, dcell(i))] as [number, number, number]), [at('bia'), ...onLaptop(0, [1100, 600])], [lockAt - 4, ...onLaptop(0, dcell(1))], [lockAt + 30, ...onLaptop(0, [1150, 620])]]}
        clicks={[...anaPicks.map(([, t]) => t - 2), lockAt - 2]} sound={false} />
      <Cursor color={C.a2} path={[[at('bia', -0.2), ...onLaptop(1, [300, 650])], ...biaPicks.map(([i, t]) => [t - 3, ...onLaptop(1, dcell(i))] as [number, number, number]), [at('lock'), ...onLaptop(1, [250, 620])]]}
        clicks={biaPicks.map(([, t]) => t - 2)} sound={false} />
      {/* conversem! */}
      {[0, 1].map((side) => {
        const k = ease(frame, [at('talk', side * 0.4), at('talk', side * 0.4) + 10], [0, 1], Easing.back(2));
        return (
          <div key={side} style={{ position: 'absolute', left: side ? 1180 : 240, top: 860, padding: '18px 30px', borderRadius: 28, background: '#fff', color: '#15162b', font: `800 34px ${FONT}`, scale: k, opacity: Math.min(1, k * 2), whiteSpace: 'nowrap', boxShadow: '0 14px 40px rgba(0,0,0,.5)' }}>
            {side ? '🗣️ Eu fico com os navegadores!' : '🗣️ Eu pego as peças do PC!'}
          </div>
        );
      })}
    </Fill>
  );
};

// ---------- S6: FEITO! (a TV durante o duelo) ----------
const AKW = 200, AKH = 196, AGAP = 24;
const BETS: [Kid, 0 | 1, number][] = [['Edu', 0, 20], ['Gabi', 0, 30], ['Fer', 1, 40], ['Hugo', 1, 10]];

export function Arena({ frame, ownerA, ownerB, ready, doneAt, ring, betsClosed, children, keyOverride, extra, hidePots, win }: {
  frame: number; ownerA: number[]; ownerB: number[]; ready: [boolean, boolean, boolean, boolean]; doneAt: [number, number]; ring: ReactNode; betsClosed: boolean; children?: ReactNode;
  keyOverride?: (t: 0 | 1, i: number) => Partial<KeyProps> | undefined; extra?: (t: 0 | 1) => ReactNode; hidePots?: boolean; win?: [number, number];
}) {
  const panel = (t: 0 | 1) => {
    const owner = t ? ownerB : ownerA, ex = t ? EX2 : EX, who: Kid[] = t ? ['Caio', 'Duda'] : ['Ana', 'Bia'];
    return (
      <Panel team={t} win={win?.[t] ?? 0} lose={win ? win[1 - t] : 0} style={{ left: t ? 1190 : 36, top: 150, width: 694, height: 900 }}>
        <div style={{ position: 'absolute', top: 24, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 12 }}>
          {[0, 1].map((m) => <MTag key={m} who={who[m]} color={TEAM[t].membros[m]} n={owner.filter((o) => o === m).length} ready={ready[t * 2 + m]} size={0.72} />)}
        </div>
        <Board words={ex.words} kw={AKW} kh={AKH} gap={AGAP} fs={26} style={{ position: 'absolute', left: (694 - (AKW * 3 + AGAP * 2)) / 2, top: 120 }}
          keyOf={(i) => ({ state: owner[i] >= 0 ? 'picked' : 'idle', color: owner[i] >= 0 ? TEAM[t].membros[owner[i]] : undefined, tag: owner[i] >= 0 ? (who[owner[i]].slice(0, 2).toUpperCase()) : undefined, ...(keyOverride?.(t, i) ?? {}) })} />
        {extra?.(t)}
        <Stamp p={ease(frame, [doneAt[t], doneAt[t] + 12], [0, 1])} style={{ left: 347, top: 440, translate: '-50% -50%' }} />
      </Panel>
    );
  };
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <Bg />
      <div style={{ position: 'absolute', left: 36, top: 56, font: `400 38px ${DISPLAY}` }}>RODADA 1<span style={{ color: C.muted, fontSize: 24 }}> / 8</span></div>
      <div style={{ position: 'absolute', left: 960, top: 80, translate: '-50% -50%' }}>{ring}</div>
      <div style={{ position: 'absolute', left: 960, top: 196, translate: '-50% -50%' }}><VS size={72} /></div>
      <div style={{ position: 'absolute', right: 120, top: 52, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 18px', borderRadius: 999, background: betsClosed ? C.ink3 : C.gold, color: betsClosed ? C.muted : '#17182f', font: `800 22px ${FONT}` }}>
        {betsClosed ? '🔒 apostas fechadas' : <><ChipIco size={26} /> apostas ⏳</>}
      </div>
      {panel(0)}
      {panel(1)}
      {/* potes de apostas no meio */}
      {!hidePots && [0, 1].map((t) => {
        const list = BETS.filter(([, pt]) => pt === t);
        return (
          <div key={t} style={{ position: 'absolute', left: t ? 966 : 758, top: 560, width: 196, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ height: 62, borderRadius: 14, border: `3px solid ${TEAM[t].cor}`, background: `${TEAM[t].cor}22`, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, font: `400 34px ${DISPLAY}` }}>
              <ChipIco size={34} /> {fmt(list.reduce((s, [, , v]) => s + v, 0))}
            </div>
            {list.map(([who, , v]) => (
              <div key={who} style={{ display: 'flex', alignItems: 'center', gap: 8, font: `800 20px ${FONT}` }}><Avatar who={who} size={28} /> {who}<span style={{ marginLeft: 'auto', color: C.muted }}>{v}</span></div>
            ))}
          </div>
        );
      })}
      {children}
    </AbsoluteFill>
  );
}

export const S6 = () => {
  const { frame, at, p } = useCue();
  const sixAt = at('six', 0.25);
  const ownerA = OWN_A.map((o, i) => (i === 8 && frame < sixAt ? -1 : o));
  const bOrder = [0, 1, 4, 3, 2, 5];
  const bTimes = [-30, -20, at('six', 0.8), at('both', 0.4), at('pairs', -0.6), at('pairs', -0.2)];
  const ownerB = OWN_B.map((o, i) => (o >= 0 && frame >= bTimes[bOrder.indexOf(i)] ? o : -1));
  const ready: [boolean, boolean, boolean, boolean] = [frame >= at('both', 0.2), frame >= at('both', 0.7), frame >= at('pairs', 0.4), frame >= at('pairs', 0.7)];
  const doneA = at('both', 0.8), doneB = at('pairs', 0.9);
  const ended = frame >= at('now');
  const secs = Math.max(0, 41 - frame / 30);
  const timeUp = frame >= at('time');
  const fast = ease(frame, [at('time'), at('time') + 14], [secs, 0], Easing.linear);
  const ring = timeUp ? <Ring k={0} label="0" hurry size={128} /> : ended ? <Ring k={secs / 60} label="🏁" size={128} /> : <Ring k={secs / 60} label={Math.ceil(secs)} size={128} />;
  const btn = ease(frame, [at('button'), at('button') + 10], [0, 1], Easing.back(2)) * ease(frame, [at('both', 1.2), at('both', 1.6)], [1, 0]);
  const press = (t: number) => (frame >= t && frame < t + 5 ? 1 : 0);
  return (
    <Fill>
      <Arena frame={frame} ownerA={ownerA} ownerB={ownerB} ready={ready} doneAt={[doneA, doneB]} ring={timeUp && frame < at('time') + 14 ? <Ring k={fast / 60} label={Math.ceil(fast)} hurry size={128} /> : ring} betsClosed={frame >= doneA} />
      <Sfx at={sixAt} src="click" volume={0.5} len={8} />
      {bTimes.slice(2).map((t, i) => <Sfx key={i} at={t} src="click" volume={0.35} len={8} />)}
      {/* o botão FEITO no Chromebook da dupla */}
      {btn > 0 && (
        <div style={{ position: 'absolute', left: 383, top: 935, translate: '-50% -50%', scale: btn, display: 'flex', alignItems: 'center', gap: 22, padding: '14px 26px', borderRadius: 26, background: 'rgba(13,14,28,.92)', border: `2px solid ${C.line}`, zIndex: 30 }}>
          <span style={{ font: `700 26px ${FONT}`, color: C.muted }}>💻 no Chromebook:</span>
          <Btn color={C.ok} size={34} pressed={Math.max(press(at('both', 0.15)), press(at('both', 0.65)))}>FEITO ✓</Btn>
        </div>
      )}
      <Sfx at={at('both', 0.15)} src="mouse-click" volume={0.6} />
      <Sfx at={at('both', 0.65)} src="mouse-click" volume={0.6} />
      <Sfx at={doneA} src="ok" volume={0.6} />
      <Sfx at={doneB} src="ok" volume={0.6} />
      <Label p={p('pairs', 0.4) * (1 - p('now', 0.3))} color={C.ok} size={30} style={{ left: 960, top: 300, translate: '-50% 0', color: '#fff' }}>AS DUAS DUPLAS PRONTAS?</Label>
      {ended && (
        <div style={{ position: 'absolute', left: 960, top: 470, translate: '-50% -50%', padding: '22px 48px', borderRadius: 30, background: C.gold, color: '#17182f', font: `400 56px ${DISPLAY}`, whiteSpace: 'nowrap', zIndex: 40,
          boxShadow: '0 10px 0 #8a6d00, 0 30px 80px rgba(0,0,0,.6)', scale: ease(frame, [at('now'), at('now') + 10], [0.3, 1], Easing.back(2)) }}>
          {timeUp ? '⏱ OU QUANDO O TEMPO ZERA' : '⚡ RODADA ENCERRADA!'}
        </div>
      )}
      <Sfx at={at('now')} src="go" volume={0.5} />
      <Sfx at={at('time')} src="tick" volume={0.5} len={8} />
    </Fill>
  );
};

