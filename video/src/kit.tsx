import React, { createContext, useContext } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, Easing, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Audio } from '@remotion/media';
import { loadFont } from '@remotion/fonts';

// Mesmas fontes, cores, teclas, fichas e sons do jogo, para o vídeo parecer o próprio Conexo Duelo.
loadFont({ family: 'Bungee', url: staticFile('fonts/bungee-latin-400-normal.woff2'), weight: '400' });
for (const w of ['500', '700', '800', '900']) loadFont({ family: 'Rubik', url: staticFile(`fonts/rubik-latin-${w}-normal.woff2`), weight: w });
export const DISPLAY = "'Bungee', 'Rubik', sans-serif";
export const FONT = "'Rubik', sans-serif";

export const C = {
  ink: '#0d0e1c', ink2: '#15172e', ink3: '#20234a', ink4: '#2c3063', line: 'rgba(255,255,255,0.08)',
  text: '#f7f5ff', muted: '#9a9cc8', a: '#FF8A00', a2: '#FF4DA6', b: '#00C2FF', b2: '#9D6BFF',
  ok: '#22D36B', bad: '#FF3B4E', gold: '#FFD23F', joker: '#8d8fb8',
};
// Lado A = Laranja (quente), lado B = Azul (frio). Cada integrante tem sua cor (shared/constants.js).
export const TEAM = [
  { nome: 'LARANJA', cor: C.a, membros: [C.a, C.a2] },
  { nome: 'AZUL', cor: C.b, membros: [C.b, C.b2] },
];
// Alunos de exemplo: os mesmos dos slides de "como jogar".
export const KIDS = { Ana: '#FF6B6B', Bia: '#FFD93D', Caio: '#6BCB77', Duda: '#4D96FF', Edu: '#C77DFF', Fer: '#00C2B8', Gabi: '#FF8FAB', Hugo: '#F9C74F' } as const;
export type Kid = keyof typeof KIDS;
export const initials = (n: string) => n.slice(0, 2).toUpperCase();

// Tabuleiros de exemplo (os mesmos dos slides): 0/1 = grupos, -1 = coringa.
export const EX = {
  words: ['Processador', 'Chrome', 'Pen drive', 'Firefox', 'Cooler', 'Windows', 'Enter', 'Placa-mãe', 'Safari'],
  groupOf: [0, 1, -1, 1, 0, -1, -1, 0, 1],
  groups: [{ nome: 'Peças do PC', icone: '🧩' }, { nome: 'Navegadores', icone: '🌐' }],
};
export const EX2 = {
  words: ['USB', 'Minecraft', 'Monitor', 'HDMI', 'Roblox', 'Xbox', 'Tetris', 'Bluetooth', '.mp3'],
  groupOf: [0, 1, -1, 0, 1, -1, 1, 0, -1],
  groups: [{ nome: 'Conexões', icone: '🔌' }, { nome: 'Jogos', icone: '🎮' }],
};
// Quem marcou o quê no exemplo: Laranja (Ana/Bia) acerta tudo; Azul (Caio/Duda) pega 2 coringas.
export const OWN_A = [0, 1, -1, 1, 0, -1, -1, 0, 1];
export const OWN_B = [0, 1, 0, 0, 1, 1, -1, -1, -1];
export const STATUS_A = ['ok', 'ok', 'joker', 'ok', 'ok', 'joker', 'joker', 'ok', 'ok'] as const;
export const STATUS_B = ['ok', 'ok', 'bad', 'ok', 'ok', 'bad', 'miss', 'miss', 'joker'] as const;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
export const OUT = Easing.bezier(0.16, 1, 0.3, 1);
export const POP = Easing.bezier(0.2, 0.9, 0.3, 1.4);
export const ease = (f: number, i: number[], o: number[], e = OUT) => interpolate(f, i, o, { ...clamp, easing: e });
export const lerp = (p: number, a: number, b: number) => a + (b - a) * p;
export const fmt = (n: number) => Math.round(n).toLocaleString('pt-BR');

// ---------- marcas da narração (em quadros, relativas à cena) ----------
type Cues = { cues: Record<string, number>; dur: number };
export const CueCtx = createContext<Cues>({ cues: {}, dur: 0 });
export function useCue() {
  const { cues, dur } = useContext(CueCtx);
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame();
  const at = (name: string, delay = 0) => (cues[name] ?? 0) + delay * fps;
  const p = (name: string, len = 0.5, delay = 0) => ease(frame, [at(name, delay), at(name, delay) + len * fps], [0, 1]);
  const pop = (name: string, delay = 0, damping = 12) => spring({ frame: frame - at(name, delay), fps, config: { damping, stiffness: 170, mass: 0.8 } });
  const after = (name: string, delay = 0) => frame >= at(name, delay);
  return { frame, fps, dur, at, p, pop, after };
}
export const springAt = (frame: number, start: number, damping = 12) => spring({ frame: frame - start, fps: 30, config: { damping, stiffness: 170, mass: 0.8 } });

// ---------- sons: biblioteca do Remotion (sfx/*.wav) e os sons sintetizados do próprio jogo (sounds/*.wav) ----------
export type SfxName = 'whoosh' | 'mouse-click' | 'ding' | 'switch' | 'click' | 'tick' | 'reel' | 'land' | 'ok' | 'bad' | 'chip' | 'count' | 'go' | 'win' | 'lose';
const LIB = ['whoosh', 'mouse-click', 'ding', 'switch'];
export const Sfx = ({ at, src, volume = 0.5, len = 60 }: { at: number; src: SfxName; volume?: number; len?: number }) => (
  <Sequence from={Math.round(at)} durationInFrames={len} layout="none"><Audio src={staticFile(LIB.includes(src) ? `sfx/${src}.wav` : `sounds/${src}.wav`)} volume={volume} /></Sequence>
);

// ---------- fundo: o mesmo do jogo (brilho laranja à esquerda, azul à direita e trilhas de circuito) ----------
const CIRCUIT = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cg fill='none' stroke='%23fff' stroke-opacity='.05' stroke-width='2'%3E%3Cpath d='M0 40h52l20 20h44l20-20h44'/%3E%3Cpath d='M40 180v-44l22-22V84'/%3E%3Cpath d='M130 0v30l-22 22'/%3E%3Cpath d='M180 120h-44l-16 16v44'/%3E%3C/g%3E%3Cg fill='%23fff' fill-opacity='.08'%3E%3Ccircle cx='52' cy='40' r='4'/%3E%3Ccircle cx='62' cy='84' r='4'/%3E%3Ccircle cx='108' cy='52' r='4'/%3E%3Ccircle cx='120' cy='136' r='4'/%3E%3C/g%3E%3C/svg%3E\")";
export function Bg({ warm = 0.16, cold = 0.16, drift = true }: { warm?: number; cold?: number; drift?: boolean }) {
  const f = useCurrentFrame();
  const dx = drift ? Math.sin(f / 90) * 4 : 0;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(1100px 760px at ${-12 + dx}% 55%, rgba(255,138,0,${warm}), transparent 62%), radial-gradient(1100px 760px at ${112 - dx}% 45%, rgba(0,194,255,${cold}), transparent 62%), ${C.ink}` }}>
      <AbsoluteFill style={{ backgroundImage: CIRCUIT, backgroundPosition: `${f * 0.15}px 0` }} />
    </AbsoluteFill>
  );
}

export const Fill = ({ children, style }: { children: ReactNode; style?: CSSProperties }) => (
  <AbsoluteFill style={{ fontFamily: FONT, color: C.text, ...style }}>{children}</AbsoluteFill>
);

// ---------- marca CONEXO (teclas) ----------
export function Logo({ size = 60, p = 1, style }: { size?: number; p?: number; style?: CSSProperties }) {
  return (
    <div style={{ display: 'flex', gap: size * 0.12, font: `400 ${size}px ${DISPLAY}`, ...style }}>
      {'CONEXO'.split('').map((ch, i) => {
        const k = ease(p * 6 - i * 0.7, [0, 1], [0, 1], POP);
        const a = i === 0, b = i === 5;
        return (
          <span key={i} style={{ display: 'grid', placeItems: 'center', width: '1.25em', height: '1.25em', borderRadius: '0.22em',
            background: a ? 'linear-gradient(#ffb45c, #FF8A00)' : b ? 'linear-gradient(#7fe1ff, #00C2FF)' : 'linear-gradient(#fffdf7, #efe7d5)',
            color: a || b ? '#fff' : '#1a1b35', boxShadow: `0 0.12em 0 ${a ? '#a35600' : b ? '#006f94' : '#b8ad94'}, 0 0.2em 0.3em rgba(0,0,0,.4)`,
            rotate: `${i % 2 ? -4 : 3}deg`, translate: `0 ${i % 2 ? 0 : 2}px`, scale: k, opacity: Math.min(1, k * 2) }}>{ch}</span>
        );
      })}
    </div>
  );
}

// ---------- tecla (o bloco do conexo) ----------
export type KeyState = 'idle' | 'picked' | 'ok' | 'bad' | 'joker' | 'miss';
const lighten = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) + (255 - ((n >> s) & 255)) * k);
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};
const darken = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (s: number) => Math.round(((n >> s) & 255) * (1 - k));
  return `rgb(${ch(16)},${ch(8)},${ch(0)})`;
};
const fitWord = (w: string) => {
  const longest = Math.max(...w.split(' ').map((x) => x.length));
  if (w.length > 20 || longest > 11) return 0.56;
  if (w.length > 13 || longest > 9) return 0.66;
  if (w.length > 9 || longest > 7) return 0.8;
  return 1;
};
export type KeyProps = { word?: string; w: number; h: number; fs?: number; state?: KeyState; color?: string; tag?: string; lock?: boolean; dim?: number; lift?: number; scale?: number; glow?: string; style?: CSSProperties; children?: ReactNode };
export function Key({ word = '', w, h, fs = 30, state = 'idle', color = C.a, tag, lock, dim = 0, lift = 0, scale = 1, glow, style, children }: KeyProps) {
  const c = state === 'ok' ? C.ok : state === 'bad' ? C.bad : color;
  const picked = state === 'picked' || state === 'ok' || state === 'bad';
  const shade = '#b8ad94';
  const r = Math.min(w, h) * 0.1 + 6;
  const tagText = state === 'ok' ? '✓' : state === 'bad' ? '✗' : tag;
  return (
    <div style={{ position: 'relative', width: w, height: h, translate: `0 ${(picked ? 6 : 0) - lift}px`, scale, opacity: (state === 'joker' ? 0.42 : 1) * (1 - dim * 0.65), filter: state === 'joker' ? 'grayscale(0.6)' : undefined, ...style }}>
      <div style={{ position: 'absolute', inset: 0, borderRadius: r, display: 'grid', placeItems: 'center', padding: `4px ${w * 0.05}px 8px`, textAlign: 'center',
        background: picked ? `linear-gradient(180deg, ${lighten(c, 0.22)} 0%, ${c} 100%)` : 'linear-gradient(180deg, #fffdf7 0%, #efe7d5 100%)',
        color: picked ? '#fff' : '#1a1b35', textShadow: picked ? '0 2px 0 rgba(0,0,0,.22)' : undefined,
        font: `800 ${fs * fitWord(word)}px/1.04 ${FONT}`, textTransform: 'uppercase', letterSpacing: '0.01em',
        boxShadow: picked
          ? `inset 0 -6px 0 rgba(0,0,0,.16), inset 0 2px 0 rgba(255,255,255,.4), 0 1px 0 ${darken(c, 0.45)}, 0 5px 10px rgba(0,0,0,.4)${glow ? `, 0 0 0 6px ${glow}, 0 0 40px ${glow}` : ''}`
          : `${state === 'miss' ? `inset 0 0 0 ${Math.max(4, w * 0.025)}px ${C.ok}, ` : ''}inset 0 -7px 0 rgba(0,0,0,.07), inset 0 2px 0 #fff, 0 7px 0 ${shade}, 0 13px 20px rgba(0,0,0,.45)${glow ? `, 0 0 0 6px ${glow}, 0 0 40px ${glow}` : ''}` }}>
        <span style={{ maxWidth: '100%', overflowWrap: 'break-word' }}>{word}</span>
      </div>
      {tagText && picked && (
        <div style={{ position: 'absolute', top: -h * 0.07, right: -h * 0.07, width: h * 0.24, height: h * 0.24, borderRadius: '50%', display: 'grid', placeItems: 'center',
          font: `400 ${h * (state === 'ok' || state === 'bad' ? 0.13 : 0.1)}px ${DISPLAY}`, color: '#fff', background: c, border: `${Math.max(2, h * 0.025)}px solid ${C.ink}` }}>{tagText}</div>
      )}
      {lock && <div style={{ position: 'absolute', left: w * 0.05, top: h * 0.04, fontSize: h * 0.16 }}>🔒</div>}
      {children}
    </div>
  );
}

// Tabuleiro 3x3. `keyOf(i)` devolve o estado de cada tecla neste quadro.
export function Board({ words, kw, kh, gap, fs, keyOf, style }: { words: string[]; kw: number; kh: number; gap: number; fs: number; keyOf?: (i: number) => Partial<KeyProps>; style?: CSSProperties }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(3, ${kw}px)`, gap, ...style }}>
      {words.map((w, i) => <Key key={i} word={w} w={kw} h={kh} fs={fs} {...(keyOf?.(i) ?? {})} />)}
    </div>
  );
}

// ---------- avatar, ficha e outros pedaços da interface ----------
export const Avatar = ({ who, size = 40, off, style }: { who: Kid; size?: number; off?: boolean; style?: CSSProperties }) => (
  <div style={{ width: size, height: size, flex: 'none', borderRadius: '50%', display: 'grid', placeItems: 'center', font: `400 ${size * 0.42}px ${DISPLAY}`, color: '#15162b',
    background: KIDS[who], boxShadow: 'inset 0 -3px 0 rgba(0,0,0,.18)', filter: off ? 'grayscale(1) brightness(0.6)' : undefined, ...style }}>{initials(who)}</div>
);

export const ChipIco = ({ size = 28, spin = 0, style }: { size?: number; spin?: number; style?: CSSProperties }) => (
  <span style={{ display: 'inline-block', verticalAlign: 'middle', width: size, height: size, flex: 'none', borderRadius: '50%', rotate: `${spin}deg`,
    background: 'radial-gradient(circle at 50% 50%, #ffe27a 0 34%, transparent 35%), repeating-conic-gradient(#ffd23f 0 22.5deg, #fff6d6 22.5deg 45deg)',
    boxShadow: `inset 0 0 0 ${size * 0.08}px #d9a400, 0 ${Math.max(2, size * 0.1)}px 0 #a87d00`, ...style }} />
);

// Fichas de cassino da mesa de apostas (1, 5, 10, 25, 50, 100), vistas um pouco de cima.
const CHIP_LOOK: Record<number, [base: string, edge: string, text: string]> = {
  1: ['#f2eee4', '#2f3a8f', '#1a1b35'], 5: ['#ef3e4f', '#ffffff', '#ffffff'], 10: ['#2f7cf0', '#ffffff', '#ffffff'],
  25: ['#1fb55e', '#ffffff', '#ffffff'], 50: ['#ff8a00', '#1d1e33', '#1d1e33'], 100: ['#1f2033', '#FFD23F', '#FFD23F'],
};
export function CasinoChip({ value, size = 140, style }: { value: number; size?: number; style?: CSSProperties }) {
  const [base, edge, text] = CHIP_LOOK[value];
  return (
    <svg width={size} height={size * 0.92} viewBox="0 0 100 92" style={{ overflow: 'visible', filter: 'drop-shadow(0 8px 10px rgba(0,0,0,.45))', ...style }}>
      <ellipse cx="50" cy="50" rx="48" ry="42" fill={darken(base.length === 7 ? base : '#888888', 0.35)} />
      <ellipse cx="50" cy="46" rx="48" ry="42" fill={base} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return <rect key={i} x={50 + Math.cos(a) * 41 - 5} y={46 + Math.sin(a) * 35.5 - 4} width="10" height="8" rx="1.5" fill={edge} transform={`rotate(${(a * 180) / Math.PI + 90} ${50 + Math.cos(a) * 41} ${46 + Math.sin(a) * 35.5})`} />;
      })}
      <ellipse cx="50" cy="46" rx="31" ry="27" fill={lighten(base.length === 7 ? base : '#888888', 0.08)} />
      <ellipse cx="50" cy="46" rx="27" ry="23.5" fill="none" stroke={edge} strokeOpacity=".55" strokeWidth="1.4" strokeDasharray="3 3" />
      <text x="50" y="55" textAnchor="middle" fontFamily="Bungee" fontSize={value >= 100 ? 21 : 25} fill={text}>{value}</text>
    </svg>
  );
}

export const VS = ({ size = 90, style }: { size?: number; style?: CSSProperties }) => (
  <div style={{ font: `400 ${size}px ${DISPLAY}`, color: C.gold, textShadow: `0 ${size / 15}px 0 #8a6d00`, rotate: '-6deg', ...style }}>VS</div>
);

/** pílula do integrante: avatar + nome + 3 bolinhas (como na TV e no Chromebook) */
export function MTag({ who, color, n = 0, ready, label, size = 1, style }: { who: Kid; color: string; n?: number; ready?: boolean; label?: string; size?: number; style?: CSSProperties }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 * size, padding: `${5 * size}px ${16 * size}px ${5 * size}px ${5 * size}px`, borderRadius: 999,
      background: `${color}33`, border: `${3 * size}px solid ${color}`, font: `800 ${28 * size}px ${FONT}`, color: C.text, whiteSpace: 'nowrap', ...style }}>
      <Avatar who={who} size={42 * size} />
      <span>{label ?? who}</span>
      <span style={{ display: 'flex', gap: 5 * size }}>
        {[0, 1, 2].map((k) => <i key={k} style={{ width: 12 * size, height: 12 * size, borderRadius: '50%', background: k < n ? color : 'rgba(255,255,255,.2)', scale: k < n ? 1.25 : 1 }} />)}
      </span>
      {ready && <span style={{ width: 28 * size, height: 28 * size, borderRadius: '50%', background: C.ok, color: '#fff', display: 'grid', placeItems: 'center', font: `900 ${18 * size}px ${FONT}` }}>✓</span>}
    </div>
  );
}

/** botão-tecla do jogo */
export function Btn({ children, color = C.gold, size = 30, pressed = 0, disabled, style }: { children: ReactNode; color?: string; size?: number; pressed?: number; disabled?: boolean; style?: CSSProperties }) {
  const d = darken(color, 0.45);
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: size * 0.3, borderRadius: size * 0.6, padding: `${size * 0.5}px ${size}px ${size * 0.65}px`,
      font: `400 ${size}px ${DISPLAY}`, letterSpacing: '0.02em', color: '#17182f', background: `linear-gradient(180deg, ${lighten(color, 0.25)}, ${color})`,
      boxShadow: `inset 0 -6px 0 rgba(0,0,0,.15), inset 0 2px 0 rgba(255,255,255,.5), 0 ${7 - pressed * 6}px 0 ${d}, 0 12px 22px rgba(0,0,0,.4)`,
      translate: `0 ${pressed * 6}px`, filter: disabled ? 'grayscale(1) brightness(0.6)' : undefined, whiteSpace: 'nowrap', ...style }}>{children}</div>
  );
}

/** anel do cronômetro da TV */
export function Ring({ k, label, size = 150, hurry, style }: { k: number; label: ReactNode; size?: number; hurry?: boolean; style?: CSSProperties }) {
  const r = 44, c = 2 * Math.PI * r;
  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'grid', placeItems: 'center', ...style }}>
      <svg viewBox="0 0 100 100" style={{ position: 'absolute', inset: 0, rotate: '-90deg' }}>
        <circle cx="50" cy="50" r={r} fill="none" stroke={C.ink3} strokeWidth="9" />
        <circle cx="50" cy="50" r={r} fill="none" stroke={hurry ? C.bad : C.gold} strokeWidth="9" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - k)} />
      </svg>
      <span style={{ font: `400 ${size * 0.33}px ${DISPLAY}`, color: hurry ? C.bad : C.text }}>{label}</span>
    </div>
  );
}

/** painel de uma dupla (a moldura colorida da TV) */
export function Panel({ team, children, win = 0, lose = 0, style }: { team: 0 | 1; children: ReactNode; win?: number; lose?: number; style?: CSSProperties }) {
  const c = TEAM[team].cor;
  return (
    <div style={{ position: 'absolute', borderRadius: 30, background: `linear-gradient(180deg, ${c}1f, rgba(255,255,255,.02))`, border: `3px solid ${lerp(win, 0, 1) > 0.5 ? c : `${c}8c`}`,
      boxShadow: `0 0 ${80 + win * 40}px ${-30 + win * 20}px ${c}`, scale: 1 + win * 0.03 - lose * 0.03, opacity: 1 - lose * 0.45, filter: lose ? `saturate(${1 - lose * 0.5})` : undefined, ...style }}>{children}</div>
  );
}

/** carimbo "FEITO!" verde */
export function Stamp({ p, text = 'FEITO!', size = 76, color = C.ok, style }: { p: number; text?: string; size?: number; color?: string; style?: CSSProperties }) {
  if (p <= 0) return null;
  return (
    <div style={{ position: 'absolute', font: `400 ${size}px ${DISPLAY}`, color, border: `${size / 12}px solid ${color}`, borderRadius: size / 4, padding: `${size * 0.05}px ${size / 3}px`, background: 'rgba(13,14,28,.78)',
      rotate: '-12deg', scale: ease(p, [0, 1], [2.4, 1], POP), opacity: ease(p, [0, 0.3], [0, 1]), whiteSpace: 'nowrap', zIndex: 20, ...style }}>{text}</div>
  );
}

/** etiqueta de explicação (aparece apontando para algo) */
export function Label({ children, p = 1, color = C.gold, size = 34, style }: { children: ReactNode; p?: number; color?: string; size?: number; style?: CSSProperties }) {
  if (p <= 0) return null;
  return (
    <div style={{ position: 'absolute', display: 'inline-flex', alignItems: 'center', gap: size * 0.35, padding: `${size * 0.32}px ${size * 0.7}px`, borderRadius: 999, background: color, color: '#17182f',
      font: `400 ${size}px ${DISPLAY}`, whiteSpace: 'nowrap', boxShadow: `0 ${size * 0.18}px 0 ${darken(color, 0.4)}, 0 14px 30px rgba(0,0,0,.45)`,
      scale: ease(p, [0, 1], [0.4, 1], POP), opacity: ease(p, [0, 0.3], [0, 1]), zIndex: 40, ...style }}>{children}</div>
  );
}

// ---------- aparelhos: TV da sala e Chromebook (o conteúdo é desenhado no tamanho real e reduzido) ----------
export function TV({ x, y, w, children, style }: { x: number; y: number; w: number; children: ReactNode; style?: CSSProperties }) {
  const k = w / 1920, h = 1080 * k, b = Math.max(10, w * 0.018);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w + b * 2, ...style }}>
      <div style={{ padding: b, borderRadius: b * 1.4, background: 'linear-gradient(180deg, #2a2c44, #141526)', boxShadow: '0 40px 90px -30px rgba(0,0,0,.9), inset 0 1px 0 rgba(255,255,255,.12)' }}>
        <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', borderRadius: b * 0.4, background: C.ink }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 1920, height: 1080, scale: k, transformOrigin: '0 0' }}>{children}</div>
        </div>
      </div>
      <div style={{ margin: '0 auto', width: w * 0.16, height: b * 2.2, background: 'linear-gradient(180deg, #1b1c30, #2a2c44)' }} />
      <div style={{ margin: '0 auto', width: w * 0.36, height: b * 0.9, borderRadius: b, background: '#2a2c44' }} />
    </div>
  );
}

export function Laptop({ x, y, w, children, label, style }: { x: number; y: number; w: number; children: ReactNode; label?: ReactNode; style?: CSSProperties }) {
  const k = w / 1366, h = 768 * k, b = Math.max(8, w * 0.02);
  return (
    <div style={{ position: 'absolute', left: x, top: y, width: w + b * 2, ...style }}>
      {label && <div style={{ position: 'absolute', left: '50%', top: -58, translate: '-50% 0', zIndex: 5 }}>{label}</div>}
      <div style={{ padding: b, paddingTop: b * 1.3, borderRadius: `${b * 1.4}px ${b * 1.4}px ${b * 0.4}px ${b * 0.4}px`, background: 'linear-gradient(180deg, #33354f, #1b1c2e)', boxShadow: '0 30px 70px -25px rgba(0,0,0,.95), inset 0 1px 0 rgba(255,255,255,.14)' }}>
        <div style={{ position: 'relative', width: w, height: h, overflow: 'hidden', borderRadius: b * 0.3, background: C.ink }}>
          <div style={{ position: 'absolute', left: 0, top: 0, width: 1366, height: 768, scale: k, transformOrigin: '0 0' }}>{children}</div>
        </div>
      </div>
      <div style={{ marginLeft: -b * 2.2, width: w + b * 6.4, height: b * 1.5, borderRadius: `0 0 ${b * 1.6}px ${b * 1.6}px`, background: 'linear-gradient(180deg, #d9dbe8, #8e90a6)', boxShadow: '0 18px 30px -10px rgba(0,0,0,.8)' }}>
        <div style={{ margin: '0 auto', width: w * 0.16, height: b * 0.5, borderRadius: `0 0 ${b}px ${b}px`, background: '#7a7c92' }} />
      </div>
    </div>
  );
}

/** fundo da tela do jogo dentro de um aparelho */
export const ScreenBg = () => (
  <AbsoluteFill style={{ background: `radial-gradient(1100px 760px at -12% 55%, rgba(255,138,0,.16), transparent 62%), radial-gradient(1100px 760px at 112% 45%, rgba(0,194,255,.16), transparent 62%), ${C.ink}` }}>
    <AbsoluteFill style={{ backgroundImage: CIRCUIT }} />
  </AbsoluteFill>
);

// ---------- efeitos ----------
/** ponteiro do mouse que anda entre pontos e clica (com som e onda) */
export type CKey = [frame: number, x: number, y: number];
export function Cursor({ path: raw, clicks = [], color = C.b, sound = true }: { path: CKey[]; clicks?: number[]; color?: string; sound?: boolean }) {
  const f = useCurrentFrame();
  const path = [...raw].sort((a, b) => a[0] - b[0]).map((k) => [...k] as CKey);
  for (let i = 1; i < path.length; i++) if (path[i][0] <= path[i - 1][0]) path[i][0] = path[i - 1][0] + 1;
  if (!path.length || f < path[0][0]) return null;
  const fr = path.map((k) => k[0]);
  const e = { ...clamp, easing: Easing.bezier(0.65, 0, 0.35, 1) };
  const x = fr.length > 1 ? interpolate(f, fr, path.map((k) => k[1]), e) : path[0][1];
  const y = fr.length > 1 ? interpolate(f, fr, path.map((k) => k[2]), e) : path[0][2];
  const c = clicks.map((k) => f - k).find((d) => d >= 0 && d < 14);
  return (
    <div style={{ position: 'absolute', left: x, top: y, zIndex: 60, pointerEvents: 'none', opacity: ease(f, [path[0][0], path[0][0] + 6], [0, 1]) }}>
      {sound && clicks.map((k) => <Sfx key={k} at={k} src="mouse-click" volume={0.6} />)}
      {c !== undefined && <div style={{ position: 'absolute', left: -38, top: -38, width: 76, height: 76, borderRadius: '50%', border: `5px solid ${color}`, opacity: 1 - c / 14, scale: 0.3 + c / 10 }} />}
      <svg width="58" height="58" viewBox="0 0 24 24" style={{ scale: c !== undefined && c < 5 ? 0.85 : 1, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.6))' }}>
        <path d="M4 2l15 9.5-6.6 1.4L16 21l-3 1.3-3.6-8L4 18z" fill="#fff" stroke={C.ink} strokeWidth="1.2" />
      </svg>
    </div>
  );
}

/** explosão de partículas guiada pelo quadro */
export function Burst({ p, color = C.gold, n = 16, r = 260, x = 0, y = 0 }: { p: number; color?: string; n?: number; r?: number; x?: number; y?: number }) {
  if (p <= 0 || p >= 1) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, pointerEvents: 'none', zIndex: 40 }}>
      <div style={{ position: 'absolute', width: r * 2 * p, height: r * 2 * p, left: -r * p, top: -r * p, borderRadius: '50%', border: `${10 * (1 - p)}px solid ${color}`, opacity: 1 - p }} />
      {Array.from({ length: n }, (_, i) => {
        const a = (i / n) * Math.PI * 2, d = r * (0.3 + 0.9 * p);
        return <div key={i} style={{ position: 'absolute', width: 18 * (1 - p) + 6, height: 18 * (1 - p) + 6, borderRadius: '50%', background: i % 2 ? color : C.b, left: Math.cos(a) * d, top: Math.sin(a) * d, opacity: 1 - p }} />;
      })}
    </div>
  );
}

/** número que sobe e some ("+20", "−40"), como o float-delta do jogo */
export function Delta({ p, value, x, y, size = 64 }: { p: number; value: number; x: number; y: number; size?: number }) {
  if (p <= 0 || p >= 1) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y - p * 110, translate: '-50% -50%', scale: ease(p, [0, 0.2], [0.6, 1.15]) * ease(p, [0.2, 0.35], [1, 0.87]),
      font: `400 ${size}px ${DISPLAY}`, color: value >= 0 ? C.ok : C.bad, opacity: ease(p, [0, 0.15, 0.75, 1], [0, 1, 1, 0]), textShadow: '0 4px 0 rgba(0,0,0,.35)', whiteSpace: 'nowrap', zIndex: 45 }}>
      {value >= 0 ? '+' : '−'}{fmt(Math.abs(value))}
    </div>
  );
}

/** confete guiado pelo quadro, nas cores do jogo */
export function Confetti({ at, n = 150, x0 = 960, y0 = 300 }: { at: number; n?: number; x0?: number; y0?: number }) {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > 150) return null;
  const cols = ['#FF8A00', '#FF4DA6', '#00C2FF', '#9D6BFF', '#FFD23F', '#22D36B'];
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 70 }}>
      {Array.from({ length: n }, (_, i) => {
        const a = random(`a${i}`) * Math.PI * 2, v = 14 + random(`v${i}`) * 24;
        const vx = Math.cos(a) * v, vy = Math.sin(a) * v - 16;
        const t = f, x = x0 + vx * t * 0.985 ** t * 1.0, y = y0 + vy * t + 0.7 * t * t;
        return <div key={i} style={{ position: 'absolute', left: x, top: y, width: 18, height: 11, background: cols[i % cols.length], rotate: `${t * (random(`r${i}`) * 24 - 12)}deg`, opacity: ease(f, [100, 150], [1, 0]) }} />;
      })}
    </AbsoluteFill>
  );
}

/** ficha que voa de um ponto a outro (arco) */
export function FlyingChip({ from, to, start, len = 18, size = 40 }: { from: [number, number]; to: [number, number]; start: number; len?: number; size?: number }) {
  const f = useCurrentFrame();
  const k = ease(f, [start, start + len], [0, 1], Easing.inOut(Easing.cubic));
  if (f < start || k >= 1) return null;
  const x = lerp(k, from[0], to[0]), y = lerp(k, from[1], to[1]) - Math.sin(k * Math.PI) * 140;
  return <ChipIco size={size} spin={k * 540} style={{ position: 'absolute', left: x - size / 2, top: y - size / 2, zIndex: 50 }} />;
}

export { React };
