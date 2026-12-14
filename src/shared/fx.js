import { h } from './dom.js';

// ---------- confete ----------
export function confetti({ duration = 2600, count = 160, colors = ['#FF8A00', '#FF4DA6', '#00C2FF', '#9D6BFF', '#FFD23F', '#22D36B'], origin = null } = {}) {
  const c = h('canvas.fx');
  document.body.append(c);
  const dpr = Math.min(devicePixelRatio || 1, 1.5);
  const W = (c.width = innerWidth * dpr);
  const H = (c.height = innerHeight * dpr);
  const ctx = c.getContext('2d');
  const ox = origin ? origin.x * dpr : W / 2;
  const oy = origin ? origin.y * dpr : H * 0.35;
  const parts = Array.from({ length: count }, () => {
    const a = Math.random() * Math.PI * 2;
    const v = (6 + Math.random() * 12) * dpr;
    return {
      x: origin ? ox : Math.random() * W,
      y: origin ? oy : -20 * dpr - Math.random() * H * 0.3,
      vx: origin ? Math.cos(a) * v : (Math.random() - 0.5) * 4 * dpr,
      vy: origin ? Math.sin(a) * v - 6 * dpr : (2 + Math.random() * 4) * dpr,
      w: (6 + Math.random() * 8) * dpr,
      hgt: (4 + Math.random() * 6) * dpr,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      col: colors[(Math.random() * colors.length) | 0],
    };
  });
  const t0 = performance.now();
  const frame = (t) => {
    const k = (t - t0) / duration;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = Math.max(0, Math.min(1, (1 - k) * 2.5));
    for (const p of parts) {
      p.vy += 0.32 * dpr;
      p.vx *= 0.985;
      p.x += p.vx;
      p.y += p.vy;
      p.r += p.vr;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.r);
      ctx.fillStyle = p.col;
      ctx.fillRect(-p.w / 2, -p.hgt / 2, p.w, p.hgt * Math.abs(Math.cos(p.r * 2)));
      ctx.restore();
    }
    if (k < 1) requestAnimationFrame(frame);
    else c.remove();
  };
  requestAnimationFrame(frame);
}

// ---------- sons sintetizados (sem baixar nenhum arquivo) ----------
let ac = null;
let muted = localStorage.getItem('conexo.mute') === '1';
export const isMuted = () => muted;
export function setMuted(v) {
  muted = v;
  localStorage.setItem('conexo.mute', v ? '1' : '0');
}
export function unlockAudio() {
  if (!ac) {
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ac = null;
    }
  }
  if (ac?.state === 'suspended') ac.resume();
}
addEventListener('pointerdown', unlockAudio, { once: true });
addEventListener('keydown', unlockAudio, { once: true });

function tone(freq, { dur = 0.12, type = 'sine', vol = 0.18, when = 0, slide = null } = {}) {
  if (muted || !ac || ac.state !== 'running') return;
  const t = ac.currentTime + when;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  click: () => tone(520, { dur: 0.06, type: 'triangle', vol: 0.12 }),
  tick: () => tone(1100, { dur: 0.04, type: 'square', vol: 0.05 }),
  reel: () => tone(300 + Math.random() * 300, { dur: 0.05, type: 'triangle', vol: 0.06 }),
  land: () => tone(180, { dur: 0.18, type: 'triangle', vol: 0.22, slide: 90 }),
  ok: () => {
    tone(660, { dur: 0.1, type: 'triangle' });
    tone(990, { dur: 0.16, type: 'triangle', when: 0.08 });
  },
  bad: () => tone(200, { dur: 0.25, type: 'sawtooth', vol: 0.09, slide: 110 }),
  chip: () => {
    tone(2200, { dur: 0.05, type: 'square', vol: 0.04 });
    tone(3100, { dur: 0.06, type: 'triangle', vol: 0.05, when: 0.03 });
  },
  count: () => tone(880, { dur: 0.05, type: 'triangle', vol: 0.06 }),
  go: () => {
    tone(523, { dur: 0.12, type: 'square', vol: 0.08 });
    tone(784, { dur: 0.25, type: 'square', vol: 0.08, when: 0.1 });
  },
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, { dur: 0.22, type: 'triangle', when: i * 0.11, vol: 0.16 })),
  lose: () => [392, 330, 262].forEach((f, i) => tone(f, { dur: 0.25, type: 'triangle', when: i * 0.14, vol: 0.12 })),
};
