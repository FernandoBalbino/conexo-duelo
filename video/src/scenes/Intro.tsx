import { Easing } from 'remotion';
import { Avatar, Bg, Board, Btn, C, ChipIco, Confetti, DISPLAY, EX, EX2, FONT, Fill, FlyingChip, Key, Label, Logo, MTag, Panel, Sfx, TEAM, VS, ease, fmt, lerp, useCue, type Kid } from '../kit';

const DUELO = ({ p, size = 170 }: { p: number; size?: number }) => (
  <div style={{ font: `400 ${size}px ${DISPLAY}`, color: C.gold, textShadow: `0 ${size / 16}px 0 #8a6d00, 0 20px 50px rgba(0,0,0,.5)`, letterSpacing: '0.04em',
    scale: ease(p, [0, 1], [2.2, 1], Easing.bezier(0.2, 1.4, 0.4, 1)), opacity: ease(p, [0, 0.25], [0, 1]), rotate: '-3deg' }}>DUELO</div>
);

const CROWD: [Kid, 0 | 1, number][] = [['Edu', 0, 20], ['Fer', 1, 40], ['Gabi', 0, 30], ['Hugo', 1, 10]];
const KW = 196, KH = 132, GAP = 20, BW = KW * 3 + GAP * 2;
const PANEL = [{ x: 120, y: 236 }, { x: 1080, y: 236 }];
const CX = [900, 1040, 1180, 1320]; // centro de cada aluno da plateia

export const S1 = () => {
  const { frame, at, p } = useCue();
  const head = p('known', 0.7);
  const split = p('pairs', 0.8);
  const crowd = p('crowd', 0.6);
  // tabuleiro único (o Conexo de sempre) que vira o da Laranja; o da Azul chega pela direita
  const single = ease(frame, [at('known', 0.2), at('known', 0.7)], [0, 1]);
  const bx = lerp(split, 960 - BW / 2, PANEL[0].x + 44), by = lerp(split, 330, PANEL[0].y + 104);
  const pot = (team: 0 | 1) => CROWD.filter(([, t], i) => t === team && frame >= at('bet', 0.2 + i * 0.25) + 18).reduce((s, [, , v]) => s + v, 0);
  return (
    <Fill>
      <Bg />
      {Array.from({ length: 6 }, (_, i) => <Sfx key={i} at={4 + i * 5} src="land" volume={0.35} />)}
      <Sfx at={at('logo')} src="go" volume={0.5} />
      {/* marca: grande no centro, depois sobe */}
      <div style={{ position: 'absolute', left: 960, top: lerp(head, 400, 112), translate: '-50% -50%', scale: lerp(head, 1, 0.46), display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26, zIndex: 10 }}>
        <Logo size={128} p={ease(frame, [2, 36], [0, 1], Easing.linear)} />
        <DUELO p={p('logo', 0.5)} />
      </div>
      {/* painéis das duplas */}
      {[0, 1].map((t) => (
        <Panel key={t} team={t as 0 | 1} style={{ left: PANEL[t].x, top: PANEL[t].y, width: 720, height: 568, opacity: split, translate: `${(1 - split) * (t ? 160 : -160)}px 0` }}>
          <div style={{ position: 'absolute', top: 22, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 14 }}>
            <MTag who={t ? 'Caio' : 'Ana'} color={TEAM[t].membros[0]} size={0.82} />
            <span style={{ font: `400 26px ${DISPLAY}`, color: C.muted }}>+</span>
            <MTag who={t ? 'Duda' : 'Bia'} color={TEAM[t].membros[1]} size={0.82} />
          </div>
          <div style={{ position: 'absolute', top: -34, left: 30, font: `400 40px ${DISPLAY}`, color: TEAM[t].cor, textShadow: '0 4px 0 rgba(0,0,0,.4)' }}>{TEAM[t].nome}</div>
          <div style={{ position: 'absolute', top: -22, right: 26, display: 'flex', alignItems: 'center', gap: 10, padding: '6px 16px', borderRadius: 999, background: C.ink3, font: `400 28px ${DISPLAY}`, opacity: p('bet', 0.4) }}>
            <ChipIco size={30} /> {fmt(pot(t as 0 | 1))}
          </div>
        </Panel>
      ))}
      <Board words={EX.words} kw={KW} kh={KH} gap={GAP} fs={30} style={{ position: 'absolute', left: bx, top: by, opacity: single, scale: lerp(single, 0.8, 1), zIndex: 5 }} />
      <Board words={EX2.words} kw={KW} kh={KH} gap={GAP} fs={30} style={{ position: 'absolute', left: PANEL[1].x + 44 + (1 - split) * 600, top: PANEL[1].y + 104, opacity: split, zIndex: 5 }} />
      <div style={{ position: 'absolute', left: 960, top: 500, translate: '-50% -50%', scale: ease(frame, [at('versus'), at('versus') + 10], [0, 1], Easing.back(2.5)), zIndex: 12 }}><VS size={110} /></div>
      <Sfx at={at('versus')} src="land" volume={0.6} />
      {/* plateia: quem não duela aposta fichas */}
      <div style={{ position: 'absolute', left: 500, top: 936, translate: `0 ${(1 - crowd) * 60}px`, opacity: crowd, font: `400 40px ${DISPLAY}`, color: C.muted }}>🎉 PLATEIA</div>
      {CROWD.map(([who], i) => (
        <div key={who} style={{ position: 'absolute', left: CX[i] - 60, top: 890, width: 120, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
          scale: ease(frame, [at('crowd', i * 0.12), at('crowd', i * 0.12) + 10], [0, 1], Easing.back(2)) }}>
          <Avatar who={who} size={84} />
          <span style={{ font: `800 26px ${FONT}` }}>{who}</span>
        </div>
      ))}
      {CROWD.map(([who, t], i) => {
        const start = at('bet', 0.2 + i * 0.25);
        return (
          <div key={who}>
            <FlyingChip from={[CX[i], 930]} to={[PANEL[t].x + 636, PANEL[t].y + 4]} start={start} len={18} size={46} />
            <Sfx at={start} src="chip" volume={0.5} />
          </div>
        );
      })}
    </Fill>
  );
};

const TIPS = [
  { cue: 'talk', e: '🗣️', t: 'CONVERSEM COM A DUPLA', c: C.a },
  { cue: 'jokers', e: '🃏', t: 'FUJAM DOS CORINGAS', c: C.b2 },
  { cue: 'bet', e: '🪙', t: 'APOSTE COM CUIDADO', c: C.gold },
];

export const S12 = () => {
  const { frame, at, p } = useCue();
  const out = p('ready', 0.5);
  const fin = p('ready', 0.6, 0.2);
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', top: 70, width: '100%', textAlign: 'center', font: `400 64px ${DISPLAY}`, opacity: ease(frame, [0, 10], [0, 1]) * (1 - out) }}>RESUMINDO</div>
      {TIPS.map((tip, i) => {
        const k = ease(frame, [at(tip.cue), at(tip.cue) + 12], [0, 1], Easing.back(1.8));
        return (
          <div key={tip.cue} style={{ position: 'absolute', left: 120 + i * 580, top: 250, width: 520, height: 470, borderRadius: 36, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 34,
            background: `linear-gradient(180deg, ${tip.c}2a, rgba(255,255,255,.03))`, border: `3px solid ${tip.c}99`, boxShadow: `0 0 80px -30px ${tip.c}`,
            scale: k * (1 - out * 0.3), opacity: Math.min(1, k * 2) * (1 - out), translate: `0 ${-out * 200}px` }}>
            {tip.cue === 'jokers' ? <Key word="Windows" w={260} h={180} fs={40} state="joker" style={{ rotate: `${Math.sin(frame / 4) * 4}deg` }} /> : <div style={{ fontSize: 150, lineHeight: 1 }}>{tip.e}</div>}
            <div style={{ font: `400 40px/1.15 ${DISPLAY}`, textAlign: 'center', padding: '0 30px', color: C.text }}>{tip.t}</div>
            <Sfx at={at(tip.cue)} src="ok" volume={0.4} />
          </div>
        );
      })}
      <Label p={p('lost', 0.4) * (1 - out)} color={C.bad} size={36} style={{ left: 1540, top: 760, translate: '-50% 0', color: '#fff' }}>💸 FICHA PERDIDA NÃO VOLTA!</Label>
      <Sfx at={at('lost')} src="lose" volume={0.35} />
      {/* encerramento */}
      <div style={{ position: 'absolute', left: 960, top: 400, translate: '-50% -50%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, opacity: fin }}>
        <Logo size={120} p={ease(frame, [at('ready', 0.2), at('ready', 1.0)], [0, 1], Easing.linear)} />
        <DUELO p={p('ready', 0.5, 0.5)} size={150} />
      </div>
      <div style={{ position: 'absolute', left: 960, top: 800, translate: '-50% -50%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30,
        scale: ease(frame, [at('go'), at('go') + 12], [0.3, 1], Easing.back(2)), opacity: p('go', 0.2) }}>
        <Btn color={C.ok} size={64}>BORA JOGAR! ▶</Btn>
        <div style={{ font: `400 36px ${DISPLAY}`, color: C.b }}>CONEXO-DUELO.ONRENDER.COM</div>
      </div>
      <Sfx at={at('go')} src="win" volume={0.6} />
      <Confetti at={at('go')} y0={700} />
    </Fill>
  );
};
