import { Easing } from 'remotion';
import { Avatar, Bg, C, Confetti, DISPLAY, EX, EX2, FONT, Fill, Key, OWN_A, OWN_B, Ring, Sfx, STATUS_A, STATUS_B, TEAM, VS, ease, useCue, type KeyState, type Kid } from '../kit';
import { Arena } from './Board';

// ---------- S8: a revelação ----------
export const S8 = () => {
  const { frame, at, p } = useCue();
  const step = (at('green') - at('grow')) / 6;
  const revA = [0, 4, 7, 1, 3, 8].map((i, k) => [i, Math.round(at('grow') + k * step)] as const);
  const revB: (readonly [number, number])[] = [[0, at('green', 0.5)], [3, at('green', 0.9)], [2, at('red', 0.1)], [1, at('red', 0.5)], [4, at('red', 0.8)], [5, at('joker', 0.1)], [7, at('outline', 0.3)], [6, at('outline', 0.6)]];
  const restAt = at('outline', 0.9);
  const when = (t: 0 | 1, i: number) => (t ? revB : revA).find(([c]) => c === i)?.[1];
  const keyOverride = (t: 0 | 1, i: number) => {
    const st = (t ? STATUS_B : STATUS_A)[i] as KeyState;
    const w = when(t, i) ?? (st === 'joker' ? restAt : undefined);
    if (w === undefined || frame < w) return undefined;
    const d = frame - w;
    const pulse = st === 'ok' || st === 'bad' ? (d < 8 ? ease(d, [0, 8], [1, 1.2]) : ease(d, [8, 19], [1.2, 1])) : 1;
    return { state: st, scale: pulse, lift: d < 8 ? ease(d, [0, 8], [0, 14]) : ease(d, [8, 19], [14, 0]) };
  };
  const scoreOf = (t: 0 | 1) => (t ? revB : revA).filter(([c, w]) => frame >= w && (t ? STATUS_B : STATUS_A)[c] === 'ok').length;
  const groupsIn = p('groups', 0.5);
  const extra = (t: 0 | 1) => (
    <>
      <div style={{ position: 'absolute', top: -30, right: 24, padding: '4px 18px', borderRadius: 16, background: C.ink, border: `3px solid ${TEAM[t].cor}`, font: `400 46px ${DISPLAY}`, opacity: p('grow', 0.3) }}>
        {scoreOf(t)}<span style={{ fontSize: 26, color: C.muted }}>/6</span>
      </div>
      {(t ? EX2 : EX).groups.map((g, n) => {
        const words = (t ? EX2 : EX).words.filter((_, k) => (t ? EX2 : EX).groupOf[k] === n);
        const c = TEAM[t].membros[n];
        return (
          <div key={n} style={{ position: 'absolute', left: 30, right: 30, top: 774 + n * 60, height: 52, borderRadius: 16, background: `${c}26`, border: `2px solid ${c}`, display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px',
            font: `800 24px ${FONT}`, whiteSpace: 'nowrap', opacity: ease(groupsIn, [n * 0.3, n * 0.3 + 0.5], [0, 1]), translate: `0 ${(1 - ease(groupsIn, [n * 0.3, n * 0.3 + 0.7], [0, 1])) * 30}px` }}>
            <b style={{ font: `400 24px ${DISPLAY}` }}>{g.icone} {g.nome.toUpperCase()}</b><span style={{ color: C.text, opacity: 0.85 }}>{words.join(' · ')}</span>
          </div>
        );
      })}
    </>
  );
  const banner = ease(frame, [at('reveal'), at('reveal') + 8, at('grow', -0.1), at('grow') + 4], [0, 1, 1, 0]);
  const legend: [string, string, string, string][] = [['green', '✓', 'ACERTO', C.ok], ['red', '✗', 'ERRO OU CORINGA', C.bad], ['outline', '', 'ERA DO GRUPO, NINGUÉM MARCOU', C.ok]];
  return (
    <Fill>
      <Arena frame={frame} ownerA={OWN_A} ownerB={OWN_B} ready={[true, true, true, true]} doneAt={[99999, 99999]} ring={<Ring k={0.3} label="🏁" size={128} />} betsClosed hidePots
        keyOverride={keyOverride} extra={extra} />
      {/* os carimbos FEITO somem na revelação (como no jogo) */}
      <div style={{ position: 'absolute', left: 960, top: 520, translate: '-50% -50%', padding: '24px 54px', borderRadius: 30, background: C.gold, color: '#17182f', font: `400 64px ${DISPLAY}`, whiteSpace: 'nowrap', zIndex: 40,
        boxShadow: '0 10px 0 #8a6d00, 0 30px 80px rgba(0,0,0,.6)', opacity: banner, scale: ease(frame, [at('reveal'), at('reveal') + 10], [0.3, 1], Easing.back(2)) }}>💥 REVELAÇÃO!</div>
      <Sfx at={at('reveal')} src="go" volume={0.5} />
      {[...revA, ...revB].map(([c, w], k) => {
        const st = (k < 6 ? STATUS_A : STATUS_B)[c];
        return <Sfx key={k} at={w} src={st === 'ok' ? 'ok' : st === 'bad' ? 'bad' : 'tick'} volume={st === 'miss' ? 0.4 : 0.45} len={14} />;
      })}
      {/* legenda */}
      <div style={{ position: 'absolute', left: 742, top: 300, width: 436, display: 'flex', flexDirection: 'column', gap: 18 }}>
        {legend.map(([cue, ic, txt, col]) => {
          const k = ease(frame, [at(cue), at(cue) + 10], [0, 1], Easing.back(2));
          return (
            <div key={cue} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '12px 16px', borderRadius: 18, background: 'rgba(13,14,28,.85)', border: `2px solid ${C.line}`, scale: k, opacity: Math.min(1, k * 2) }}>
              {cue === 'outline'
                ? <Key word="" w={62} h={50} state="miss" />
                : <span style={{ width: 62, height: 50, flex: 'none', borderRadius: 12, background: col, display: 'grid', placeItems: 'center', font: `900 30px ${FONT}`, color: '#fff' }}>{ic}</span>}
              <span style={{ font: `400 24px/1.2 ${DISPLAY}`, color: C.text }}>{txt}</span>
            </div>
          );
        })}
      </div>
    </Fill>
  );
};

// ---------- S9: quem vence a rodada ----------
const RULES: [string, string, string][] = [['most', '1', 'MAIS BLOCOS CERTOS'], ['tie1', '2', 'EMPATOU? MAIS GRUPOS COMPLETOS'], ['tie2', '3', 'EMPATOU DE NOVO? QUEM APERTOU FEITO PRIMEIRO']];

export const S9 = () => {
  const { frame, at, p } = useCue();
  const win = p('win', 0.5);
  const tile = (t: 0 | 1, n: number, who: Kid[], cue: string) => {
    const k = ease(frame, [at(cue), at(cue) + 18], [0, n], Easing.out(Easing.cubic));
    return (
      <div style={{ position: 'relative', width: 340, padding: '30px 0', borderRadius: 32, border: `4px solid ${TEAM[t].cor}`, background: `linear-gradient(180deg, ${TEAM[t].cor}33, rgba(255,255,255,.03))`,
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, boxShadow: t === 0 && win ? `0 0 ${120 * win}px ${-10 + 20 * win}px ${TEAM[0].cor}` : 'none',
        scale: t === 0 ? 1 + win * 0.06 : 1 - win * 0.05, opacity: t === 1 ? 1 - win * 0.45 : 1, filter: t === 1 && win ? `saturate(${1 - win * 0.5})` : undefined }}>
        {t === 0 && <div style={{ position: 'absolute', top: -96, fontSize: 96, scale: ease(frame, [at('win'), at('win') + 10], [0, 1], Easing.back(3)) }}>👑</div>}
        <span style={{ font: `400 34px ${DISPLAY}`, color: TEAM[t].cor }}>{TEAM[t].nome}</span>
        <div style={{ display: 'flex', gap: 10 }}>{who.map((w) => <Avatar key={w} who={w} size={64} />)}</div>
        <span style={{ font: `400 150px/1 ${DISPLAY}`, color: C.text }}>{Math.round(k)}</span>
        <span style={{ font: `800 28px ${FONT}`, color: C.muted }}>blocos certos</span>
      </div>
    );
  };
  return (
    <Fill>
      <Bg warm={0.16 + win * 0.12} />
      <div style={{ position: 'absolute', top: 70, width: '100%', textAlign: 'center', font: `400 58px ${DISPLAY}` }}>🏆 QUEM VENCE A RODADA?</div>
      <div style={{ position: 'absolute', left: 90, top: 250, width: 800, display: 'flex', flexDirection: 'column', gap: 26 }}>
        {RULES.map(([cue, n, txt], i) => {
          const k = ease(frame, [at(cue), at(cue) + 10], [0, 1], Easing.back(1.6));
          const hot = i === 0 ? Math.max(p('most', 0.3) * (1 - p('tie1', 0.3)), p('here', 0.3)) : i === 1 ? p('tie1', 0.3) * (1 - p('tie2', 0.3)) : p('tie2', 0.3) * (1 - p('here', 0.3));
          return (
            <div key={cue} style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '22px 26px', borderRadius: 26, background: hot > 0.5 ? 'rgba(255,210,63,.14)' : 'rgba(255,255,255,.04)', border: `3px solid ${hot > 0.5 ? C.gold : C.line}`,
              scale: k, opacity: Math.min(1, k * 2) * (1 - (1 - hot) * 0.35 * p('here', 0.3)) }}>
              <Key word={n} w={84} h={76} fs={46} style={{ fontFamily: DISPLAY, flex: 'none' }} />
              <span style={{ font: `400 34px/1.2 ${DISPLAY}`, color: C.text }}>{txt}</span>
            </div>
          );
        })}
      </div>
      <div style={{ position: 'absolute', left: 1000, top: 290, display: 'flex', alignItems: 'center', gap: 30, opacity: p('here', 0.4), translate: `${(1 - p('here', 0.5)) * 120}px 0` }}>
        {tile(0, 6, ['Ana', 'Bia'], 'orange')}
        <VS size={70} />
        {tile(1, 4, ['Caio', 'Duda'], 'blue')}
      </div>
      {[...Array(6)].map((_, i) => <Sfx key={`a${i}`} at={at('orange') + i * 3} src="count" volume={0.35} len={6} />)}
      {[...Array(4)].map((_, i) => <Sfx key={`b${i}`} at={at('blue') + i * 4} src="count" volume={0.35} len={6} />)}
      {RULES.map(([cue]) => <Sfx key={cue} at={at(cue)} src="click" volume={0.4} len={8} />)}
      <div style={{ position: 'absolute', left: 960, top: 930, translate: '-50% -50%', font: `400 110px ${DISPLAY}`, color: TEAM[0].cor, whiteSpace: 'nowrap',
        textShadow: '0 8px 0 #a35600, 0 30px 60px rgba(0,0,0,.6)', scale: ease(frame, [at('win'), at('win') + 12], [2.4, 1], Easing.bezier(0.2, 1.4, 0.4, 1)), opacity: ease(frame, [at('win'), at('win') + 4], [0, 1]) }}>LARANJA VENCE!</div>
      <Sfx at={at('win')} src="win" volume={0.7} />
      <Confetti at={at('win')} x0={600} y0={400} />
    </Fill>
  );
};
