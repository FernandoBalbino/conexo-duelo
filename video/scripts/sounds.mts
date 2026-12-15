// Gera em public/sounds/*.wav os mesmos sons sintetizados do jogo (src/shared/fx.js),
// com as mesmas notas, formas de onda e envelopes. Uso (dentro de video/): npm run sounds
import { mkdirSync, writeFileSync } from 'node:fs';

const RATE = 44100;
type Tone = [freq: number, o?: { dur?: number; type?: 'sine' | 'triangle' | 'square' | 'sawtooth'; vol?: number; when?: number; slide?: number }];

const wave = (type: string, ph: number) => {
  const x = ph % 1;
  if (type === 'square') return x < 0.5 ? 1 : -1;
  if (type === 'triangle') return 1 - 4 * Math.abs(x - 0.5);
  if (type === 'sawtooth') return 2 * x - 1;
  return Math.sin(2 * Math.PI * x);
};

function render(tones: Tone[]) {
  const len = Math.max(...tones.map(([, o = {}]) => (o.when ?? 0) + (o.dur ?? 0.12) + 0.05));
  const out = new Float32Array(Math.ceil(len * RATE));
  for (const [freq, o = {}] of tones) {
    const { dur = 0.12, type = 'sine', vol = 0.18, when = 0, slide } = o;
    let ph = 0;
    const n = Math.ceil((dur + 0.02) * RATE);
    for (let i = 0; i < n; i++) {
      const t = i / RATE;
      const f = slide ? freq * Math.pow(slide / freq, Math.min(1, t / dur)) : freq;
      ph += f / RATE;
      // mesmo envelope do jogo: sobe em 12 ms e cai exponencialmente até o fim
      const g = t < 0.012 ? 0.0001 * Math.pow(vol / 0.0001, t / 0.012) : t < dur ? vol * Math.pow(0.0001 / vol, (t - 0.012) / (dur - 0.012)) : 0;
      const k = Math.round((when + t) * RATE);
      if (k < out.length) out[k] += wave(type, ph) * g;
    }
  }
  return out;
}

function wav(samples: Float32Array) {
  const buf = Buffer.alloc(44 + samples.length * 2);
  buf.write('RIFF', 0); buf.writeUInt32LE(36 + samples.length * 2, 4); buf.write('WAVE', 8);
  buf.write('fmt ', 12); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(RATE, 24); buf.writeUInt32LE(RATE * 2, 28); buf.writeUInt16LE(2, 32); buf.writeUInt16LE(16, 34);
  buf.write('data', 36); buf.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => buf.writeInt16LE(Math.max(-1, Math.min(1, s * 2.2)) * 32767, 44 + i * 2));
  return buf;
}

const SFX: Record<string, Tone[]> = {
  click: [[520, { dur: 0.06, type: 'triangle', vol: 0.12 }]],
  tick: [[1100, { dur: 0.04, type: 'square', vol: 0.05 }]],
  reel: [[420, { dur: 0.05, type: 'triangle', vol: 0.06 }]],
  land: [[180, { dur: 0.18, type: 'triangle', vol: 0.22, slide: 90 }]],
  ok: [[660, { dur: 0.1, type: 'triangle' }], [990, { dur: 0.16, type: 'triangle', when: 0.08 }]],
  bad: [[200, { dur: 0.25, type: 'sawtooth', vol: 0.09, slide: 110 }]],
  chip: [[2200, { dur: 0.05, type: 'square', vol: 0.04 }], [3100, { dur: 0.06, type: 'triangle', vol: 0.05, when: 0.03 }]],
  count: [[880, { dur: 0.05, type: 'triangle', vol: 0.06 }]],
  go: [[523, { dur: 0.12, type: 'square', vol: 0.08 }], [784, { dur: 0.25, type: 'square', vol: 0.08, when: 0.1 }]],
  win: [523, 659, 784, 1047].map((f, i): Tone => [f, { dur: 0.22, type: 'triangle', when: i * 0.11, vol: 0.16 }]),
  lose: [392, 330, 262].map((f, i): Tone => [f, { dur: 0.25, type: 'triangle', when: i * 0.14, vol: 0.12 }]),
};

mkdirSync('public/sounds', { recursive: true });
for (const [name, tones] of Object.entries(SFX)) writeFileSync(`public/sounds/${name}.wav`, wav(render(tones)));
console.log(`${Object.keys(SFX).length} sons em public/sounds/`);
