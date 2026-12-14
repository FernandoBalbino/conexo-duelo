import {
  WebGLRenderer, Scene, PerspectiveCamera, CylinderGeometry, CircleGeometry, RingGeometry, MeshStandardMaterial,
  MeshBasicMaterial, Mesh, Group, CanvasTexture, SRGBColorSpace, HemisphereLight, DirectionalLight, Raycaster,
  Vector2, Vector3, Color,
} from 'three';

// ---------------------------------------------------------------------------
// Fichas de cassino desenhadas na hora (canvas → textura), sem baixar imagens.
// ---------------------------------------------------------------------------
export const DENOMS = [
  { v: 1, base: '#F4EFE3', spot: '#3B3F8C', ink: '#1B1C33' },
  { v: 5, base: '#FF4058', spot: '#FFFFFF', ink: '#FFFFFF' },
  { v: 10, base: '#2D7BFF', spot: '#FFFFFF', ink: '#FFFFFF' },
  { v: 25, base: '#1FBF5C', spot: '#FFFFFF', ink: '#FFFFFF' },
  { v: 50, base: '#FF8A00', spot: '#1B1C33', ink: '#1B1C33' },
  { v: 100, base: '#1B1C33', spot: '#FFD23F', ink: '#FFD23F' },
  { v: 500, base: '#9D6BFF', spot: '#FFD23F', ink: '#FFFFFF' },
];
const BY_V = new Map(DENOMS.map((d) => [d.v, d]));
const CHIP_H = 0.2;

// Quebra um valor em fichas (maiores primeiro → embaixo da pilha).
export function decompose(amount, maxChips = 14) {
  const out = [];
  let rest = Math.floor(amount);
  for (const d of [...DENOMS].reverse()) {
    while (rest >= d.v && out.length < maxChips) {
      out.push(d.v);
      rest -= d.v;
    }
  }
  return out;
}

let geo = null;
const mats = new Map();
const fontsReady = (async () => {
  try {
    await document.fonts.load('48px Bungee');
  } catch { /* usa fonte padrão */ }
})();

function faceTexture(d) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  g.translate(128, 128);
  g.fillStyle = d.base;
  g.beginPath();
  g.arc(0, 0, 128, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = d.spot;
  for (let k = 0; k < 8; k++) {
    g.save();
    g.rotate((k * Math.PI) / 4);
    g.fillRect(-15, -128, 30, 30);
    g.restore();
  }
  g.strokeStyle = d.spot;
  g.globalAlpha = 0.55;
  g.lineWidth = 5;
  g.setLineDash([10, 9]);
  g.beginPath();
  g.arc(0, 0, 86, 0, Math.PI * 2);
  g.stroke();
  g.setLineDash([]);
  g.globalAlpha = 1;
  g.fillStyle = 'rgba(255,255,255,0.14)';
  g.beginPath();
  g.arc(0, 0, 70, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = d.ink;
  const txt = String(d.v);
  g.font = `${txt.length >= 3 ? 50 : 64}px Bungee, Rubik, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.rotate(-Math.PI / 2); // a UV da tampa do cilindro vem girada 90°
  g.fillText(txt, 0, 6);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function sideTexture(d) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 32;
  const g = c.getContext('2d');
  g.fillStyle = d.base;
  g.fillRect(0, 0, 512, 32);
  g.fillStyle = d.spot;
  for (let k = 0; k < 8; k++) g.fillRect(k * 64 + 20, 0, 24, 32);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

function chipMaterials(v) {
  if (!mats.has(v)) {
    const d = BY_V.get(v) || DENOMS[0];
    const side = new MeshStandardMaterial({ map: sideTexture(d), roughness: 0.5, metalness: 0.05 });
    const face = new MeshStandardMaterial({ map: faceTexture(d), roughness: 0.42, metalness: 0.05 });
    mats.set(v, [side, face, face]);
  }
  return mats.get(v);
}

function makeChip(v, own = false) {
  if (!geo) geo = new CylinderGeometry(1, 1, CHIP_H, 40, 1);
  let m = chipMaterials(v);
  if (own) m = m.map((x) => x.clone());
  const mesh = new Mesh(geo, m);
  mesh.userData.v = v;
  return mesh;
}

// ---------------------------------------------------------------------------
// Palco: renderiza só quando tem animação rodando (poupa bateria/GPU).
// ---------------------------------------------------------------------------
const easeOutBack = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const easeOut = (k) => 1 - (1 - k) ** 3;
const easeInOut = (k) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

class Stage {
  constructor(canvas, { target = new Vector3(0, 0.8, 0), dir = new Vector3(0, 0.6, 0.8), fit = { w: 10, h: 6 }, fov = 32 } = {}) {
    this.canvas = canvas;
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'low-power' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    this.scene = new Scene();
    this.camera = new PerspectiveCamera(fov, 1, 0.1, 200);
    this.target = target;
    this.dir = dir.normalize();
    this.fit = fit;
    this.scene.add(new HemisphereLight('#ffffff', '#30335e', 1.7));
    const sun = new DirectionalLight('#ffffff', 2.1);
    sun.position.set(3, 9, 6);
    this.scene.add(sun);
    this.tweens = [];
    this.running = false;
    this.awakeUntil = 0;
    this.onFrame = null;
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  resize() {
    const w = this.canvas.clientWidth || 1;
    const hgt = this.canvas.clientHeight || 1;
    this.renderer.setSize(w, hgt, false);
    const aspect = w / hgt;
    this.camera.aspect = aspect;
    const vf = (this.camera.fov * Math.PI) / 360;
    const hf = Math.atan(Math.tan(vf) * aspect);
    const dist = Math.max(this.fit.w / 2 / Math.tan(hf), this.fit.h / 2 / Math.tan(vf));
    this.camera.position.copy(this.target).addScaledVector(this.dir, dist);
    this.camera.lookAt(this.target);
    this.camera.updateProjectionMatrix();
    this.wake(50);
  }

  tween({ dur = 500, delay = 0, update, done, ease = easeOut }) {
    this.tweens.push({ t0: performance.now() + delay, dur, update, done, ease });
    this.wake();
  }

  wake(ms = 0) {
    this.awakeUntil = Math.max(this.awakeUntil, performance.now() + ms);
    if (this.running) return;
    this.running = true;
    const loop = (t) => {
      const now = performance.now();
      this.tweens = this.tweens.filter((tw) => {
        if (now < tw.t0) return true;
        const k = Math.min(1, (now - tw.t0) / tw.dur);
        tw.update(tw.ease(k), k);
        if (k >= 1) {
          tw.done?.();
          return false;
        }
        return true;
      });
      this.onFrame?.(t);
      this.renderer.render(this.scene, this.camera);
      if (this.tweens.length || now < this.awakeUntil) requestAnimationFrame(loop);
      else this.running = false;
    };
    requestAnimationFrame(loop);
  }

  dispose() {
    this.ro.disconnect();
    this.tweens = [];
    this.renderer.dispose();
  }
}

function tryStage(canvas, opts) {
  try {
    return new Stage(canvas, opts);
  } catch (e) {
    console.warn('WebGL indisponível', e);
    return null;
  }
}

// Joga uma ficha de A até B num arco, girando, com quiquinho no final.
function flyChip(stage, mesh, to, { delay = 0, dur = 520, arc = 2.2, spin = Math.PI * 2, done } = {}) {
  const from = mesh.position.clone();
  const r0 = mesh.rotation.clone();
  stage.tween({
    delay,
    dur,
    ease: (k) => k,
    update: (_, k) => {
      const e = easeInOut(k);
      mesh.position.lerpVectors(from, to, e);
      mesh.position.y += Math.sin(Math.PI * e) * arc;
      mesh.rotation.x = r0.x * (1 - e);
      mesh.rotation.z = r0.z * (1 - e);
      mesh.rotation.y = r0.y + spin * e;
    },
    done: () => {
      stage.tween({
        dur: 220,
        ease: (k) => k,
        update: (_, k) => {
          mesh.position.y = to.y + Math.sin(Math.PI * k) * 0.12;
        },
        done,
      });
    },
  });
}

// ---------------------------------------------------------------------------
// MESA DE APOSTA (Chromebook de quem está assistindo)
// ---------------------------------------------------------------------------
export async function createBetTable(canvas, { onStake, onSound } = {}) {
  await fontsReady;
  const stage = tryStage(canvas, { target: new Vector3(0, 0.7, 1.3), dir: new Vector3(0, 0.75, 0.66), fit: { w: 13.6, h: 7.2 } });
  if (!stage) return null;
  const { scene } = stage;

  const pad = new Mesh(new CircleGeometry(2.3, 48), new MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07 }));
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, -0.01, -0.3);
  scene.add(pad);
  const ring = new Mesh(new RingGeometry(2.25, 2.4, 64), new MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.35 }));
  ring.rotation.x = -Math.PI / 2;
  ring.position.copy(pad.position);
  scene.add(ring);

  const values = [1, 5, 10, 25, 50, 100];
  const tray = values.map((v, i) => {
    const m = makeChip(v, true);
    m.position.set((i - (values.length - 1) / 2) * 2.25, 0.35, 3.6);
    m.rotation.x = 1.05;
    m.userData.home = m.position.clone();
    scene.add(m);
    return m;
  });

  const stack = [];
  let stake = 0;
  let budget = 0;
  let locked = false;
  const COL = 10;
  const colPos = [[0, 0], [1.6, 0.5], [-1.6, 0.5], [0.9, -1.2], [-0.9, -1.2]];
  const slot = (i) => {
    const c = colPos[Math.floor(i / COL) % colPos.length];
    return new Vector3(c[0], CHIP_H / 2 + (i % COL) * CHIP_H, c[1] - 0.3);
  };

  function refreshTray() {
    const left = budget - stake;
    for (const m of tray) {
      const ok = !locked && m.userData.v <= left;
      for (const mat of m.material) mat.color.set(ok ? '#ffffff' : '#3a3b55');
      m.userData.ok = ok;
    }
    stage.wake(30);
  }

  function add(v, fromMesh) {
    if (locked || stake + v > budget) return false;
    stake += v;
    const chip = makeChip(v);
    chip.position.copy(fromMesh ? fromMesh.position : new Vector3(0, 6, 3));
    chip.rotation.set(fromMesh ? fromMesh.rotation.x : 0.6, Math.random() * 6, 0);
    scene.add(chip);
    const to = slot(stack.length);
    to.x += (Math.random() - 0.5) * 0.08;
    to.z += (Math.random() - 0.5) * 0.08;
    stack.push(chip);
    flyChip(stage, chip, to, { done: () => onSound?.('chip') });
    onStake?.(stake);
    refreshTray();
    return true;
  }

  // toque nas fichas da bandeja
  const ray = new Raycaster();
  const ptr = new Vector2();
  let hovered = null;
  const pick = (e) => {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, stage.camera);
    return ray.intersectObjects(tray, false)[0]?.object || null;
  };
  const lift = (m, up) => {
    const y0 = m.position.y;
    const y1 = m.userData.home.y + (up ? 0.35 : 0);
    stage.tween({ dur: 160, update: (k) => { m.position.y = y0 + (y1 - y0) * k; } });
  };
  canvas.addEventListener('pointermove', (e) => {
    const m = pick(e);
    const target = m?.userData.ok ? m : null;
    if (target === hovered) return;
    if (hovered) lift(hovered, false);
    if (target) lift(target, true);
    hovered = target;
    canvas.style.cursor = target ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerdown', (e) => {
    const m = pick(e);
    if (!m) return;
    if (!m.userData.ok) {
      // sem saldo: ficha balança "não"
      const x0 = m.userData.home.x;
      stage.tween({ dur: 380, ease: (k) => k, update: (_, k) => { m.position.x = x0 + Math.sin(k * Math.PI * 6) * 0.15 * (1 - k); } });
      onSound?.('bad');
      return;
    }
    add(m.userData.v, m);
    const r0 = m.userData.home.y;
    stage.tween({ dur: 200, update: (k) => { m.position.y = r0 - 0.25 * Math.sin(Math.PI * k); } });
  });

  stage.wake(100);
  return {
    get stake() {
      return stake;
    },
    setBudget(b) {
      budget = b;
      refreshTray();
    },
    allIn() {
      const parts = decompose(budget - stake, 40);
      parts.forEach((v, i) => setTimeout(() => add(v, tray.find((t) => t.userData.v === v) || null), i * 70));
    },
    clear() {
      stake = 0;
      onStake?.(0);
      const chips = stack.splice(0);
      chips.forEach((c, i) => {
        const home = tray.find((t) => t.userData.v === c.userData.v)?.userData.home || new Vector3(0, 0, 4);
        flyChip(stage, c, home.clone(), { delay: i * 25, dur: 380, arc: 1.2, done: () => scene.remove(c) });
      });
      refreshTray();
    },
    // aposta feita: a pilha desliza para o lado da dupla escolhida
    commit(side) {
      locked = true;
      refreshTray();
      const dx = side < 0 ? -4.2 : 4.2;
      [...stack].forEach((c) => {
        const to = c.position.clone();
        to.x = to.x * 0.6 + dx;
        to.z -= 0.6;
        const from = c.position.clone();
        stage.tween({ dur: 650, delay: Math.random() * 120, ease: easeOutBack, update: (k) => c.position.lerpVectors(from, to, k) });
      });
      for (const m of tray) stage.tween({ dur: 400, update: (k) => { m.position.y = m.userData.home.y - 3 * k; } });
    },
    unlock() {
      locked = false;
      refreshTray();
    },
    dispose() {
      stage.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// TORRES DE FICHAS (TV): cada aposta cai na torre da dupla escolhida
// ---------------------------------------------------------------------------
export async function createPots(canvas, colors = ['#FF8A00', '#00C2FF']) {
  await fontsReady;
  const stage = tryStage(canvas, { target: new Vector3(0, 1.3, 0), dir: new Vector3(0, 0.42, 0.9), fit: { w: 9.8, h: 6.4 } });
  if (!stage) return null;
  const { scene } = stage;
  const X = [-2.5, 2.5];
  const groups = X.map((x, side) => {
    const g = new Group();
    g.position.x = x;
    const glow = new Mesh(new CircleGeometry(2, 48), new MeshBasicMaterial({ color: new Color(colors[side]), transparent: true, opacity: 0.16 }));
    glow.rotation.x = -Math.PI / 2;
    const ring = new Mesh(new RingGeometry(1.92, 2.05, 64), new MeshBasicMaterial({ color: new Color(colors[side]), transparent: true, opacity: 0.7 }));
    ring.rotation.x = -Math.PI / 2;
    g.add(glow, ring);
    scene.add(g);
    return { g, chips: [] };
  });
  const COL = 12;
  const cols = [[0, 0], [0.95, 0.55], [-0.95, 0.55], [0.95, -0.55], [-0.95, -0.55], [0, 1.1], [0, -1.1]];
  const seen = new Set();

  function drop(side, v, delay, animate) {
    const s = groups[side];
    const i = s.chips.length;
    if (i >= COL * cols.length) return;
    const c = cols[Math.floor(i / COL)];
    const chip = makeChip(v);
    const to = new Vector3(c[0] + (Math.random() - 0.5) * 0.06, CHIP_H / 2 + (i % COL) * CHIP_H, c[1] + (Math.random() - 0.5) * 0.06);
    chip.rotation.y = Math.random() * 6;
    s.g.add(chip);
    s.chips.push(chip);
    if (!animate) {
      chip.position.copy(to);
      return;
    }
    chip.position.set(to.x, 9, to.z);
    chip.visible = false;
    stage.tween({
      delay,
      dur: 520,
      ease: (k) => k,
      update: (_, k) => {
        chip.visible = true;
        // queda acelerando + quique no final
        if (k < 0.72) chip.position.y = 9 + (to.y - 9) * (k / 0.72) ** 2;
        else {
          const b = (k - 0.72) / 0.28;
          chip.position.y = to.y + Math.sin(b * Math.PI) * 0.25 * (1 - b * 0.3);
        }
      },
    });
  }

  stage.wake(100);
  return {
    // bets: [{id, pair, amount}] — só anima as novas
    sync(bets, animate = true) {
      for (const b of bets) {
        if (seen.has(b.id)) continue;
        seen.add(b.id);
        decompose(b.amount, 8).forEach((v, k) => drop(b.pair, v, k * 90, animate));
      }
      stage.wake(50);
    },
    reset() {
      seen.clear();
      for (const s of groups) {
        for (const c of s.chips) s.g.remove(c);
        s.chips = [];
      }
      for (const s of groups) s.g.scale.setScalar(1);
      stage.wake(50);
    },
    // fim da rodada: torre vencedora pula, a perdedora afunda
    celebrate(winner) {
      groups.forEach((s, side) => {
        if (winner === -1) return;
        if (side === winner) {
          stage.tween({ dur: 900, ease: (k) => k, update: (_, k) => s.g.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.18) });
          s.chips.forEach((c, i) => {
            const y0 = c.position.y;
            stage.tween({ dur: 500, delay: i * 12, ease: (k) => k, update: (_, k) => { c.position.y = y0 + Math.sin(k * Math.PI) * 0.6; } });
          });
        } else {
          stage.tween({ dur: 900, update: (k) => s.g.scale.setScalar(1 - 0.75 * k) });
        }
      });
    },
    dispose() {
      stage.dispose();
    },
  };
}

// ---------------------------------------------------------------------------
// CHUVA DE FICHAS (pódio final)
// ---------------------------------------------------------------------------
export async function createChipRain(canvas, { seconds = 14, count = 70 } = {}) {
  await fontsReady;
  const stage = tryStage(canvas, { target: new Vector3(0, 0, 0), dir: new Vector3(0, 0, 1), fit: { w: 22, h: 12 }, fov: 40 });
  if (!stage) return null;
  const chips = Array.from({ length: count }, () => {
    const c = makeChip(DENOMS[Math.floor(Math.random() * DENOMS.length)].v);
    c.position.set((Math.random() - 0.5) * 24, 8 + Math.random() * 16, (Math.random() - 0.5) * 6);
    c.userData.vy = 0.04 + Math.random() * 0.06;
    c.userData.spin = new Vector3(Math.random() * 0.08, Math.random() * 0.08, Math.random() * 0.08);
    stage.scene.add(c);
    return c;
  });
  const end = performance.now() + seconds * 1000;
  stage.onFrame = () => {
    const stopping = performance.now() > end;
    for (const c of chips) {
      c.position.y -= c.userData.vy;
      c.rotation.x += c.userData.spin.x;
      c.rotation.y += c.userData.spin.y;
      c.rotation.z += c.userData.spin.z;
      if (c.position.y < -8 && !stopping) c.position.y = 8 + Math.random() * 4;
    }
  };
  stage.wake(seconds * 1000 + 6000);
  return { dispose: () => stage.dispose() };
}
