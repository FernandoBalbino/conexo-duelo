import type { ReactNode } from 'react';
import { AbsoluteFill, Easing, interpolate } from 'remotion';
import { Avatar, Bg, Btn, C, ChipIco, Cursor, DISPLAY, FONT, Fill, Key, Label, Laptop, Logo, ScreenBg, Sfx, TEAM, TV, VS, ease, lerp, springAt, useCue, type Kid } from '../kit';

const CODE = 'WHEK';
const URL = 'conexo-duelo.onrender.com';
const ALL: Kid[] = ['Ana', 'Bia', 'Caio', 'Duda', 'Edu', 'Fer', 'Gabi', 'Hugo'];
const typed = (text: string, frame: number, start: number, perChar = 3) => text.slice(0, Math.max(0, Math.min(text.length, Math.floor((frame - start) / perChar) + 1)));

// ---------- tela da TV: sala de espera (igual ao jogo) ----------
function TvLobby({ frame, joinedAt, startAt }: { frame: number; joinedAt: number[]; startAt: number }) {
  const n = joinedAt.filter((t) => frame >= t).length;
  const press = frame >= startAt && frame < startAt + 6 ? 1 : 0;
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <ScreenBg />
      <div style={{ position: 'absolute', left: 78, top: 296 }}><Logo size={66} /></div>
      <div style={{ position: 'absolute', left: 78, top: 420, font: `800 18px ${FONT}`, letterSpacing: '0.14em', color: C.muted }}>ENTRE EM</div>
      <div style={{ position: 'absolute', left: 78, top: 448, font: `400 42px ${DISPLAY}`, color: C.b }}>{URL.toUpperCase()}</div>
      <div style={{ position: 'absolute', left: 78, top: 544, display: 'flex', gap: 38 }}>
        {CODE.split('').map((ch, i) => <Key key={i} word={ch} w={166} h={172} fs={110} style={{ fontFamily: DISPLAY }} />)}
      </div>
      <div style={{ position: 'absolute', left: 78, top: 754, display: 'flex', gap: 12, font: `700 18px ${FONT}` }}>
        {['⏱ 60s', '🪙 100', '🧩 12 temas'].map((t) => <span key={t} style={{ padding: '6px 12px', borderRadius: 999, background: C.ink3 }}>{t}</span>)}
      </div>
      <div style={{ position: 'absolute', left: 932, top: 56, width: 910, height: 968, borderRadius: 36, border: `2px solid ${C.line}`, background: 'rgba(255,255,255,.02)' }}>
        <div style={{ position: 'absolute', left: 40, top: 40, display: 'flex', alignItems: 'center', gap: 16, font: `400 76px ${DISPLAY}` }}><span style={{ fontSize: 56 }}>👥</span>{n}</div>
        <div style={{ position: 'absolute', left: 40, top: 150, width: 830, display: 'flex', flexWrap: 'wrap', gap: 14 }}>
          {ALL.map((who, i) => {
            const k = springAt(frame, joinedAt[i]);
            if (frame < joinedAt[i]) return null;
            return (
              <div key={who} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 16px 6px 6px', borderRadius: 999, background: C.ink3, font: `800 22px ${FONT}`, scale: k }}>
                <Avatar who={who} size={44} /> {who}
              </div>
            );
          })}
        </div>
        <div style={{ position: 'absolute', left: 230, top: 886, font: `700 18px ${FONT}`, color: C.muted }}>{n >= 4 ? 'todos jogam em 2 rodadas' : 'mínimo 4 alunos'}</div>
        <div style={{ position: 'absolute', right: 40, top: 866 }}><Btn color={C.ok} size={30} pressed={press} disabled={n < 4}>COMEÇAR ▶</Btn></div>
      </div>
    </AbsoluteFill>
  );
}

// ---------- Chromebook: barra do navegador + tela de entrar / tela de espera ----------
function Browser({ url, children }: { url: string; children: ReactNode }) {
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: 0, top: 0, right: 0, height: 52, background: '#2b2d3a', display: 'flex', alignItems: 'center', gap: 14, padding: '0 18px', zIndex: 3 }}>
        <span style={{ display: 'flex', gap: 8 }}>{['#ff5f57', '#febc2e', '#28c840'].map((c) => <i key={c} style={{ width: 13, height: 13, borderRadius: '50%', background: c }} />)}</span>
        <div style={{ flex: 1, height: 34, borderRadius: 17, background: '#1b1c26', display: 'flex', alignItems: 'center', padding: '0 18px', font: `500 19px ${FONT}`, color: '#e8e8f0' }}>
          <span style={{ marginRight: 10, opacity: 0.6 }}>🔒</span>{url}<span style={{ width: 2, height: 22, background: url.length < URL.length ? '#fff' : 'transparent', marginLeft: 2 }} />
        </div>
      </div>
      <div style={{ position: 'absolute', left: 0, top: 52, width: 1366, height: 716, overflow: 'hidden' }}>{children}</div>
    </AbsoluteFill>
  );
}

function CbJoin({ code, name, focus, press }: { code: string; name: string; focus: 'code' | 'name' | null; press: number }) {
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <ScreenBg />
      <div style={{ position: 'absolute', left: 683, top: 190, translate: '-50% -50%' }}><Logo size={46} /></div>
      <div style={{ position: 'absolute', left: 464, top: 248, width: 438, height: 84, borderRadius: 16, background: '#15172e', border: `3px solid ${focus === 'code' ? C.gold : '#3a3d6b'}`, display: 'flex', alignItems: 'center', gap: 16, padding: '0 18px' }}>
        <span style={{ fontSize: 30 }}>🔑</span>
        <span style={{ font: `400 34px ${DISPLAY}`, letterSpacing: '0.35em', color: code ? C.text : '#555a8c' }}>{code || 'ABCD'}</span>
      </div>
      <div style={{ position: 'absolute', left: 464, top: 353, width: 438, height: 67, borderRadius: 16, background: '#15172e', border: `3px solid ${focus === 'name' ? C.gold : '#3a3d6b'}`, display: 'flex', alignItems: 'center', gap: 16, padding: '0 18px' }}>
        <span style={{ fontSize: 30 }}>🙂</span>
        <span style={{ font: `800 26px ${FONT}`, color: name ? C.text : '#555a8c' }}>{name || 'seu nome'}</span>
      </div>
      <div style={{ position: 'absolute', left: 464, top: 449 }}><Btn color={C.ok} size={28} pressed={press} style={{ width: 438 }}>ENTRAR ▶</Btn></div>
    </AbsoluteFill>
  );
}

function CbWaiting({ frame, chipsGlow }: { frame: number; chipsGlow: number }) {
  return (
    <AbsoluteFill style={{ fontFamily: FONT, color: C.text }}>
      <ScreenBg />
      <div style={{ position: 'absolute', left: 18, top: 20, display: 'flex', alignItems: 'center', gap: 12, font: `800 22px ${FONT}` }}><Avatar who="Ana" size={40} /> Ana</div>
      <div style={{ position: 'absolute', right: 18, top: 12, display: 'flex', alignItems: 'center', gap: 12, padding: '8px 22px 8px 10px', borderRadius: 999, background: '#1a1c3a', border: `4px solid ${C.gold}`,
        font: `400 36px ${DISPLAY}`, boxShadow: `0 0 ${20 + chipsGlow * 50}px ${chipsGlow * 10}px rgba(255,210,63,${0.25 + chipsGlow * 0.4})`, scale: 1 + chipsGlow * 0.12 }}>
        <ChipIco size={44} /> 100
      </div>
      <div style={{ position: 'absolute', left: 683, top: 300, translate: '-50% -50%', scale: `${Math.cos(frame / 9)} 1` }}><ChipIco size={150} /></div>
      <div style={{ position: 'absolute', left: 683, top: 450, translate: '-50% -50%', display: 'flex', alignItems: 'center', gap: 14, font: `800 34px ${FONT}` }}><Avatar who="Ana" size={64} /> Ana</div>
      <div style={{ position: 'absolute', left: 683, top: 520, translate: '-50% -50%', font: `700 22px ${FONT}`, color: C.muted }}>📺 olhe a TV</div>
    </AbsoluteFill>
  );
}

// posições dos aparelhos na cena e conversão de coordenadas da tela para a cena
const TVX = 50, TVY = 200, TVW = 1000, TVK = TVW / 1920, TVB = Math.max(10, TVW * 0.018);
const LX = 1110, LY = 300, LW = 740, LK = LW / 1366, LB = Math.max(8, LW * 0.02);
const tvAt = (x: number, y: number): [number, number] => [TVX + TVB + x * TVK, TVY + TVB + y * TVK];
const cbAt = (x: number, y: number): [number, number] => [LX + LB + x * LK, LY + LB * 1.3 + (y + 52) * LK];

export const S2 = () => {
  const { frame, at, p } = useCue();
  const urlStart = at('site', 0.2);
  const url = typed(URL, frame, urlStart, 1);
  const pageIn = ease(frame, [urlStart + URL.length + 2, urlStart + URL.length + 10], [0, 1]);
  const codeStart = at('code', 1.4), nameStart = at('name', 0.35);
  const code = frame >= codeStart ? typed(CODE, frame, codeStart, 5) : '';
  const name = frame >= nameStart ? typed('Ana', frame, nameStart, 4) : '';
  const enterAt = Math.round(nameStart + 22);
  const joined = frame >= enterAt + 4;
  const joinedAt = [enterAt + 6, ...ALL.slice(1).map((_, i) => at('room', 0.1 + i * 0.13))];
  const startAt = at('start', 0.55);
  const focus = frame >= nameStart - 4 ? 'name' : frame >= codeStart - 4 ? 'code' : null;
  // câmera: visão geral → Chromebook (endereço) → código na TV → Chromebook (digitando) → lista da TV
  const laptopC = [LX + LB + LW / 2, LY + 230, 1.55], tvCode = [330, 560, 1.5], tvList = [790, 500, 1.5];
  const cam = camera(frame, [
    [0, 960, 540, 1], [at('site', -0.2), 960, 540, 1], [at('site', 0.5), ...laptopC], [at('code', -0.1), ...laptopC], [at('code', 0.4), ...tvCode],
    [at('code', 1.0), ...tvCode], [at('code', 1.4), ...laptopC], [at('room', -0.4), ...laptopC], [at('room', 0.2), ...tvList],
  ]);
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${960 - cam[0] * cam[2]}px, ${540 - cam[1] * cam[2]}px) scale(${cam[2]})` }}>
      <Label p={p('code', 0.4)} color={C.gold} size={28} style={{ left: TVX + 60, top: TVY + 600 }}>🔑 CÓDIGO DA SALA</Label>
      <TV x={TVX} y={TVY} w={TVW}><TvLobby frame={frame} joinedAt={joinedAt} startAt={startAt} /></TV>
      <Laptop x={LX} y={LY} w={LW} label={<span style={{ font: `400 30px ${DISPLAY}`, color: C.muted }}>💻 CHROMEBOOK</span>}>
        <Browser url={url}>
          <AbsoluteFill style={{ background: '#202124' }} />
          <AbsoluteFill style={{ opacity: pageIn }}>
            {!joined ? <CbJoin code={code} name={name} focus={focus} press={frame >= enterAt && frame < enterAt + 5 ? 1 : 0} /> : <CbWaiting frame={frame} chipsGlow={ease(frame, [at('chips'), at('chips') + 8, at('chips') + 40, at('chips') + 60], [0, 1, 1, 0])} />}
          </AbsoluteFill>
        </Browser>
      </Laptop>
      <Label p={p('chips', 0.4)} color={C.gold} size={28} style={{ left: LX + 380, top: LY + 470 }}>🪙 TODO MUNDO COMEÇA IGUAL</Label>
      {/* digitação e cliques */}
      {CODE.split('').map((_, i) => <Sfx key={i} at={codeStart + i * 5} src="click" volume={0.4} len={10} />)}
      {[0, 1, 2].map((i) => <Sfx key={i} at={nameStart + i * 4} src="click" volume={0.4} len={10} />)}
      <Sfx at={enterAt + 6} src="ok" volume={0.5} />
      {ALL.slice(1).map((_, i) => <Sfx key={i} at={joinedAt[i + 1]} src="land" volume={0.3} len={12} />)}
      <Cursor
        path={[[at('code', -0.6), ...cbAt(900, 700)], [codeStart - 6, ...cbAt(700, 290)], [nameStart - 8, ...cbAt(700, 386)], [nameStart + 12, ...cbAt(704, 388)], [enterAt - 4, ...cbAt(683, 487)], [enterAt + 20, ...cbAt(900, 640)], [at('start', -0.4), ...tvAt(1500, 960)], [startAt - 3, ...tvAt(1700, 908)]]}
        clicks={[codeStart - 4, nameStart - 6, enterAt - 2, startAt - 2]}
      />
      <Sfx at={startAt + 2} src="go" volume={0.5} />
      </div>
      <div style={{ position: 'absolute', top: 40, left: 50, padding: '10px 26px', borderRadius: 20, background: 'rgba(13,14,28,.85)', font: `400 50px ${DISPLAY}` }}>COMO ENTRAR</div>
    </Fill>
  );
};

/** câmera: [quadro, centro x, centro y, zoom] entre marcas, com transição suave */
function camera(frame: number, keys: number[][]) {
  const ks = [...keys].sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < ks.length; i++) if (ks[i][0] <= ks[i - 1][0]) ks[i][0] = ks[i - 1][0] + 1;
  const pick = (j: number) => ks.map((k) => k[j]);
  return [1, 2, 3].map((j) => interpolate(frame, pick(0), pick(j), { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic) }));
}

// ---------- sorteio das duplas ----------
const ROUND: Kid[] = ['Ana', 'Bia', 'Caio', 'Duda'];
const SLOT_X = [250, 590, 1030, 1370];

export const S3 = () => {
  const { frame, at, p } = useCue();
  const landAt = [at('orange'), at('orange', 0.35), at('blue'), at('blue', 0.35)];
  const scanning = frame >= at('spin') && frame < landAt[3];
  const scanIdx = Math.floor((frame - at('spin')) / 3);
  const lit = scanning ? ALL[(scanIdx * 5 + 3) % ALL.length] : null;
  const fair = p('fair', 0.5);
  const phone = p('you', 0.7);
  const t0 = at('duel', 0.25);
  const count = frame >= t0 ? Math.max(1, 3 - Math.floor((frame - t0) / 12)) : null;
  return (
    <Fill>
      <Bg />
      <div style={{ position: 'absolute', top: 60, width: '100%', textAlign: 'center', font: `400 46px ${DISPLAY}` }}>RODADA 1<span style={{ color: C.muted, fontSize: 30 }}> / 8</span></div>
      <div style={{ position: 'absolute', top: 120, width: '100%', textAlign: 'center', font: `400 36px ${DISPLAY}`, color: C.gold, opacity: p('spin', 0.3) }}>🎲 SORTEIO</div>
      {/* turma */}
      {ALL.map((who, i) => {
        const chosen = ROUND.indexOf(who);
        const landed = chosen >= 0 && frame >= landAt[chosen];
        const played = landed && fair > 0;
        return (
          <div key={who} style={{ position: 'absolute', left: 200 + i * 195, top: 210, width: 160, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
            scale: lit === who ? 1.18 : 1, opacity: landed && !played ? 0.35 : 1 }}>
            <div style={{ position: 'relative', borderRadius: '50%', boxShadow: lit === who ? `0 0 0 6px ${C.gold}, 0 0 40px ${C.gold}` : 'none' }}>
              <Avatar who={who} size={104} off={played} />
              {played && <span style={{ position: 'absolute', right: -8, bottom: -4, width: 40, height: 40, borderRadius: '50%', background: C.ok, display: 'grid', placeItems: 'center', font: `900 24px ${FONT}`, scale: fair }}>✓</span>}
            </div>
            <span style={{ font: `800 28px ${FONT}` }}>{who}</span>
          </div>
        );
      })}
      {scanning && frame % 3 === 0 && <Sfx at={frame} src="reel" volume={0.25} len={4} />}
      {/* as duas duplas */}
      {[0, 1].map((t) => (
        <div key={t} style={{ position: 'absolute', left: t ? 1030 : 250, top: 480, width: 640, textAlign: 'center', font: `400 56px ${DISPLAY}`, color: TEAM[t].cor, textShadow: `0 0 40px ${TEAM[t].cor}88`, opacity: p(t ? 'blue' : 'orange', 0.3, -0.3) }}>{TEAM[t].nome}</div>
      ))}
      {ROUND.map((who, i) => {
        const t = i < 2 ? 0 : 1, c = TEAM[t].membros[i % 2];
        const k = springAt(frame, landAt[i], 10);
        return (
          <div key={who} style={{ position: 'absolute', left: SLOT_X[i], top: 570, width: 300, height: 96, borderRadius: 22, border: `4px solid ${c}`, background: `${c}22`, boxShadow: frame >= landAt[i] ? `0 0 34px -6px ${c}` : 'none' }}>
            {frame >= landAt[i] && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 16, height: '100%', padding: '0 16px', font: `800 34px ${FONT}`, scale: k }}>
                <Avatar who={who} size={62} /> {who}
              </div>
            )}
            <Sfx at={landAt[i]} src="land" volume={0.5} />
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: 960, top: 618, translate: '-50% -50%', scale: ease(frame, [at('blue', 0.4), at('blue', 0.7)], [0, 1], Easing.back(2.5)) }}><VS size={100} /></div>
      <Label p={fair * (1 - phone)} color={C.ok} size={34} style={{ left: 560, top: 370, color: '#fff' }}>✓ NINGUÉM REPETE ANTES DE TODOS JOGAREM</Label>
      <Label p={p('change', 0.4) * (1 - phone)} color={C.b2} size={34} style={{ left: 640, top: 760, color: '#fff' }}>🔀 AS DUPLAS SEMPRE MUDAM</Label>
      {/* tela de quem foi sorteado */}
      <AbsoluteFill style={{ background: `rgba(13,14,28,${0.7 * phone})` }} />
      <Laptop x={460} y={lerp(phone, 1150, 160)} w={1000}>
        <ScreenBg />
        <div style={{ position: 'absolute', left: 18, top: 20, display: 'flex', alignItems: 'center', gap: 12, font: `800 22px ${FONT}`, color: C.text }}><Avatar who="Ana" size={40} /> Ana</div>
        <div style={{ position: 'absolute', left: 683, top: 220, translate: '-50% -50%', font: `400 52px ${DISPLAY}`, color: C.gold, whiteSpace: 'nowrap', scale: ease(frame, [at('duel'), at('duel') + 8], [0.6, 1], Easing.back(2)) }}>⚔️ VOCÊ VAI DUELAR!</div>
        <div style={{ position: 'absolute', left: 683, top: 380, translate: '-50% -50%', display: 'flex', alignItems: 'center', gap: 40 }}>
          {[0, 1].map((t) => (
            <div key={t} style={{ order: t * 2, padding: '18px 28px', borderRadius: 24, border: `4px solid ${TEAM[t].cor}`, background: `${TEAM[t].cor}1a`, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
              <span style={{ font: `400 28px ${DISPLAY}`, color: TEAM[t].cor }}>{TEAM[t].nome}</span>
              <div style={{ display: 'flex', gap: 18 }}>
                {ROUND.slice(t * 2, t * 2 + 2).map((who) => <div key={who} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, font: `800 22px ${FONT}`, color: C.text }}><Avatar who={who} size={70} />{who}</div>)}
              </div>
            </div>
          ))}
          <div style={{ order: 1 }}><VS size={56} /></div>
        </div>
        <div style={{ position: 'absolute', left: 683, top: 540, translate: '-50% -50%', display: 'flex', alignItems: 'center', gap: 10, font: `700 24px ${FONT}`, color: C.muted, whiteSpace: 'nowrap' }}>
          <Avatar who="Ana" size={36} /> + <Avatar who="Bia" size={36} /> 3 blocos cada · conversem! 🗣️
        </div>
        {count && <div key={count} style={{ position: 'absolute', left: 683, top: 660, translate: '-50% -50%', font: `400 110px ${DISPLAY}`, color: C.text, scale: ease(frame - t0 - (3 - count) * 12, [0, 8], [1.6, 1]) }}>{count}</div>}
      </Laptop>
      {phone > 0 && <Sfx at={at('you')} src="whoosh" volume={0.4} />}
      <Sfx at={at('duel')} src="go" volume={0.5} />
      {[0, 1, 2].map((i) => <Sfx key={i} at={t0 + i * 12} src="tick" volume={0.4} len={6} />)}
    </Fill>
  );
};
