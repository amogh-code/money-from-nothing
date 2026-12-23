// Everything you see: the tap, the glass, the ink, the town.
// The machine is drawn after Bill Phillips' water computer (1949); the people after Isotype.
import { TAPS } from './economy.js';

const TAU = Math.PI * 2, { sin, cos, abs, min, max, round, floor, exp, sqrt } = Math;
const clamp = (x, a, b) => max(a, min(b, x)), mix = (a, b, t) => a + (b - a) * t;
export const LINE = '#16302f', PANEL = '#cfe0d9', PALE = '#eef5f1', STONE = '#e9e4d3';

// The colour of money is what people expect prices to do.
const DYE = [[-8, 214, 236, 244], [-2, 150, 204, 232], [0.5, 47, 92, 214], [2, 32, 52, 200], [5, 92, 36, 200], [11, 164, 28, 170], [28, 206, 22, 96], [90, 214, 14, 40], [900, 128, 0, 16]];
export function dye(pe, a = 1, dark = 0) {
  let i = 1; while (i < DYE.length - 1 && pe > DYE[i][0]) i++;
  const p = DYE[i - 1], q = DYE[i], t = clamp((pe - p[0]) / (q[0] - p[0]), 0, 1);
  return `rgba(${[1, 2, 3].map(k => round(mix(p[k], q[k], t) * (1 - dark))).join()},${a})`;
}
// Where the ink stands in the town, from 0 (dry) to 1 (over the rim). The quay is at 0.5.
export const heightOf = pi => 0.45 + 0.155 * Math.asinh((pi - 2) / 2.2);

export function makeScene(canvas) {
  const g = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let W = 0, H = 0, D = 1, L = null, back = null, clock = 0;
  const V = {                                            // what is on screen now, always chasing the economy
    tapX: 0, tapAt: 1, flow: 0, handle: 0, wheel: 0, lv: { banks: 0.4, people: 0.5, state: 0.3, abroad: 0.5 }, town: 0.46, pe: 2, spill: 0,
    shake: 0, plank: 0, tilt: 0, fall: 0, out: 5, queue: 0, boom: 0, glass: 8, crack: 0, ice: 0, paper: 0, k: 8, trust: 80, dim: 0, drop: 0, hover: null, chain: 8,
  };
  const wave = {}, drops = [], bubbles = [], notes = [], shards = [];
  for (const k of [...TAPS, 'town']) wave[k] = { h: new Float32Array(48), v: new Float32Array(48) };
  const crowd = Array.from({ length: 100 }, (_, i) => ({ home: (i * 61.803) % 100 / 100, pace: 0.4 + (i * 37 % 100) / 140, phase: i * 2.4, rank: (i * 41 + 13) % 100, x: null, y: 0, row: 2 - i % 3, tone: 2 - i % 3 })).sort((a, b) => b.tone - a.tone);
  const fish = Array.from({ length: 7 }, (_, i) => ({ x: (i * 0.37) % 1, y: 0.2 + (i * 0.29) % 0.62, s: 0.7 + (i * 0.4) % 0.7, d: i % 2 ? 1 : -1 }));

  // ---------------------------------------------------------------- where things go
  function resize() {
    W = innerWidth; H = innerHeight; D = min(2, devicePixelRatio || 1);
    canvas.width = W * D; canvas.height = H * D; canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    const tall = W < H * 0.95, u = tall ? min(W / 430, H / 860) : min(W / 1440, H / 900), l = { tall, u, W, H };
    if (tall) {
      const x0 = 12, x1 = W - 12, gap = 8, tw = (x1 - x0 - 3 * gap) / 4;
      l.rail = H * 0.2; l.tap = 0.62 * u * 1.25; l.tanks = TAPS.map((k, i) => ({ k, x: x0 + i * (tw + gap), y: H * 0.362, w: tw, h: H * 0.118 }));
      l.town = { x: x0, y: H * 0.525, w: x1 - x0, h: H * 0.258 }; l.wheel = { x: W * 0.72, y: H * 0.876, r: min(50 * u, H * 0.058) };
      l.plank = { x: 0, y: H * 0.888, w: W * 0.32 }; l.x0 = x0; l.x1 = x1;
    } else {
      const left = max(232, 236 * u), right = 236 * u, x0 = left, x1 = W - right, gap = 30 * u, tw = (x1 - x0 - 3 * gap) / 4;
      l.rail = H * 0.205; l.tap = u; l.tanks = TAPS.map((k, i) => ({ k, x: x0 + i * (tw + gap), y: H * 0.395, w: tw, h: H * 0.165 }));
      l.town = { x: x0 - 26 * u, y: H * 0.635, w: x1 - x0 + 52 * u, h: H * 0.32 }; l.wheel = { x: W - right / 2 + 8 * u, y: H * 0.45, r: 74 * u };
      l.plank = { x: 0, y: H * 0.43, w: 168 * u }; l.x0 = x0; l.x1 = x1;
    }
    l.tapXs = l.tanks.map(t => t.x + t.w / 2); l.spout = l.rail + 98 * l.tap; l.fs = tall ? max(11.5, 12.5 * u) : max(12, 15 * u);
    L = l; V.tapX = l.tapXs[V.tapAt]; paintBack(); return l;
  }

  // ---------------------------------------------------------------- the panel, painted once
  function paintBack() {
    back = document.createElement('canvas'); back.width = W * D; back.height = H * D; const b = back.getContext('2d'); b.scale(D, D);
    b.fillStyle = PANEL; b.fillRect(0, 0, W, H);
    const lg = b.createLinearGradient(0, 0, W * 0.4, H); lg.addColorStop(0, 'rgba(255,255,255,.34)'); lg.addColorStop(0.55, 'rgba(255,255,255,0)'); lg.addColorStop(1, 'rgba(20,60,55,.10)'); b.fillStyle = lg; b.fillRect(0, 0, W, H);
    b.strokeStyle = LINE; b.fillStyle = LINE; b.lineCap = 'round'; b.lineJoin = 'round';
    // enamel chips and screws
    for (const [x, y] of L.tall ? [[14, 14], [W - 14, 14]] : H < 480 ? [[W - 20, H - 20]] : [[20, 20], [W - 20, 20], [W - 20, H - 20]]) { b.lineWidth = 1.5; b.fillStyle = PALE; circle(b, x, y, 6); b.fill(); b.stroke(); b.beginPath(); b.moveTo(x - 4, y - 3); b.lineTo(x + 4, y + 3); b.stroke(); }
    // rail
    b.lineWidth = max(3, 5 * L.u); b.beginPath(); b.moveTo(L.x0 - 14 * L.u, L.rail); b.lineTo(L.x1 + 14 * L.u, L.rail); b.stroke();
    b.fillStyle = LINE; for (const x of L.tapXs) { circle(b, x, L.rail, 4.5 * L.u); b.fill(); }
    // coil from the wheel to the banks: the long wait
    L.coil = coil(); b.lineWidth = max(7, 11 * L.u); b.strokeStyle = LINE; trace(b, L.coil); b.stroke(); b.lineWidth = max(4, 7 * L.u); b.strokeStyle = PALE; trace(b, L.coil); b.stroke();
    // names under the tanks
    b.fillStyle = LINE; b.textAlign = 'left'; b.font = `${round(L.fs * 1.12)}px "Hammersmith One"`;
    L.tanks.forEach((t, i) => b.fillText(['Banks', 'People', 'State', 'Abroad'][i], t.x + 1, t.y - 9 * L.u - 2));
  }
  function coil() {
    const w = L.wheel, t = L.tanks[0], p = [];
    if (L.tall) { const y = L.town.y + L.town.h + 12 * L.u, x = w.x, n = 26; for (let i = 0; i <= n; i++) p.push([mix(x, L.x1 - 6, i / n * 0.0) + sin(i / n * TAU * 3) * 0 + i / n * (L.x1 - 8 - x), y - 0]); return [[w.x, w.y - w.r], [w.x, y]].concat([[L.x0 + 4, y]]); }
    const y = L.tanks[0].y + L.tanks[0].h + 27 * L.u, x1 = w.x; p.push([w.x, w.y + w.r]);
    const n = 60, a = w.y + w.r + 6 * L.u, z = y; for (let i = 0; i <= n; i++) p.push([x1 + sin(i / n * TAU * 3.5) * 22 * L.u * min(1, i / 5, (n - i) / 5), mix(a, z, i / n)]);
    p.push([x1, y], [t.x + t.w * 0.28, y], [t.x + t.w * 0.28, t.y + t.h]); return p;
  }
  const trace = (c, p) => { c.beginPath(); p.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); };
  function along(p, t) {
    if (!p.len) { p.len = [0]; for (let i = 1; i < p.length; i++) p.len.push(p.len[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); }
    const d = clamp(t, 0, 1) * p.len[p.len.length - 1]; let i = 1; while (i < p.length - 1 && p.len[i] < d) i++;
    const f = (d - p.len[i - 1]) / max(1e-6, p.len[i] - p.len[i - 1]); return [mix(p[i - 1][0], p[i][0], f), mix(p[i - 1][1], p[i][1], f)];
  }
  const circle = (c, x, y, r) => { c.beginPath(); c.arc(x, y, max(0, r), 0, TAU); };
  const box = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  // ---------------------------------------------------------------- ink
  function ripple(k, at, push) { const w = wave[k], i = clamp(round(at * 47), 1, 46); w.v[i] += push; w.v[i - 1] += push * 0.6; w.v[i + 1] += push * 0.6; }
  function settle(w) { for (let n = 0; n < 2; n++) { for (let i = 0; i < 48; i++) { const a = w.h[max(0, i - 1)], b = w.h[min(47, i + 1)]; w.v[i] += (a + b - 2 * w.h[i]) * 0.22 - w.h[i] * 0.012; w.v[i] *= 0.972; } for (let i = 0; i < 48; i++) w.h[i] += w.v[i]; } }
  function surface(k, x, y, w, amp) { const o = wave[k].h; return i => y + clamp(o[i], -26, 26) * L.u + (still ? 0 : sin(clock * 1.7 + i * 0.42) * amp + sin(clock * 1.1 - i * 0.23) * amp * 0.7); }
  function ink(k, x, y0, w, y1, pe, amp, r = 0) {
    const f = surface(k, x, y0, w, amp);
    g.beginPath(); g.moveTo(x, f(0)); for (let i = 1; i < 48; i++) g.lineTo(x + w * i / 47, f(i));
    g.lineTo(x + w, y1 - r); g.quadraticCurveTo(x + w, y1, x + w - r, y1); g.lineTo(x + r, y1); g.quadraticCurveTo(x, y1, x, y1 - r); g.closePath();
    const c = g.createLinearGradient(0, y0, 0, y1); c.addColorStop(0, dye(pe, 0.9)); c.addColorStop(1, dye(pe, 0.97, 0.42)); g.fillStyle = c; g.fill();
    g.beginPath(); g.moveTo(x, f(0)); for (let i = 1; i < 48; i++) g.lineTo(x + w * i / 47, f(i)); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = max(1.2, 2 * L.u); g.stroke();
    return f;
  }
  function glass(x, y, w, h, r, thick, crack) {
    const t = max(1.6, thick * L.u);
    g.strokeStyle = LINE; g.lineWidth = max(1.8, 2.6 * L.u);
    g.beginPath(); g.moveTo(x - t, y - 3 * L.u); g.lineTo(x - t, y + h - r); g.quadraticCurveTo(x - t, y + h + t, x + r, y + h + t); g.lineTo(x + w - r, y + h + t); g.quadraticCurveTo(x + w + t, y + h + t, x + w + t, y + h - r); g.lineTo(x + w + t, y - 3 * L.u); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(x - t + 1.5, y, max(0, t - 1.5), h - r); g.fillRect(x + w, y, max(0, t - 1.5), h - r);
    g.fillStyle = 'rgba(255,255,255,.34)'; box(g, x + w * 0.05, y + h * 0.08, max(4, 9 * L.u), h * 0.72, 5); g.fill();
    if (crack > 0.02) {
      g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 1.6; g.beginPath(); const cx = x + w * 0.72, cy = y + h * 0.55;
      for (let i = 0; i < 9; i++) { const a = i * 0.7 + 0.3, n = 4; let px = cx, py = cy; g.moveTo(px, py); for (let j = 1; j <= n; j++) { const d = crack * h * 0.62 * j / n, b = a + sin(i * 9.1 + j * 3.7) * 0.28; px = clamp(cx + cos(b) * d, x, x + w); py = clamp(cy + sin(b) * d, y, y + h); g.lineTo(px, py); } }
      g.stroke(); g.strokeStyle = LINE; g.lineWidth = 0.7; g.stroke();
    }
  }

  // ---------------------------------------------------------------- tap
  function tap(x, y, s, flow, handle, col) {
    g.save(); g.translate(x, y); g.scale(s, s); g.strokeStyle = LINE; g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = 3.4;
    g.beginPath(); g.moveTo(-34, 0); g.lineTo(-34, 32); g.moveTo(-40, 6); g.arc(-34, 0, 6, Math.PI, TAU); g.stroke();   // hook
    const e = g.createLinearGradient(0, 24, 0, 78); e.addColorStop(0, '#fff'); e.addColorStop(0.5, '#e3ece8'); e.addColorStop(1, '#a9bdb6'); g.fillStyle = e;
    g.beginPath(); g.moveTo(-88, 34); g.lineTo(-16, 34); g.bezierCurveTo(12, 34, 17, 48, 17, 72); g.lineTo(17, 84); g.lineTo(-17, 84); g.lineTo(-17, 74); g.bezierCurveTo(-17, 66, -22, 64, -30, 64); g.lineTo(-88, 64); g.closePath(); g.fill(); g.stroke();
    box(g, -21, 82, 42, 13, 3); g.fill(); g.stroke();
    g.fillStyle = LINE; g.beginPath(); g.ellipse(-88, 49, 7, 15, 0, 0, TAU); g.fillStyle = PANEL; g.fill(); g.stroke(); g.beginPath(); g.ellipse(-86, 49, 3.5, 10, 0, 0, TAU); g.fillStyle = 'rgba(22,48,47,.28)'; g.fill(); // the inlet, joined to nothing
    g.fillStyle = e; box(g, -47, 26, 26, 10, 3); g.fill(); g.stroke();
    g.translate(-34, 16); const c = cos(handle); g.lineWidth = 9; g.strokeStyle = LINE; g.beginPath(); g.moveTo(-34 * c - 2, 0); g.lineTo(34 * c + 2, 0); g.stroke(); g.lineWidth = 3.4; g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(-30 * c, -1); g.lineTo(30 * c, -1); g.stroke();
    g.strokeStyle = LINE; g.fillStyle = '#fff'; for (const q of [-1, 1]) { circle(g, q * 34 * c, 0, 7); g.fill(); g.stroke(); } circle(g, 0, 0, 7); g.fillStyle = flow ? col : '#fff'; g.fill(); g.stroke();
    g.restore();
  }
  function stream(x, y0, y1, flow, pe) {
    const w = (5 + 13 * Math.sqrt(abs(flow))) * L.tap, up = flow < 0; if (y1 <= y0) return;
    g.fillStyle = dye(pe, 0.95); g.beginPath(); const n = 14;
    for (let i = 0; i <= n; i++) { const t = i / n, yy = mix(y0, y1, t), k = up ? mix(1, 1.9, t * t) : mix(1, 0.72, t); g.lineTo(x - w / 2 * k + (still ? 0 : sin(clock * (up ? -13 : 13) - i * 1.1) * 1.4), yy); }
    for (let i = n; i >= 0; i--) { const t = i / n, yy = mix(y0, y1, t), k = up ? mix(1, 1.9, t * t) : mix(1, 0.72, t); g.lineTo(x + w / 2 * k + (still ? 0 : sin(clock * (up ? -11 : 11) - i * 1.3 + 2) * 1.4), yy); }
    g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = max(1, w * 0.12); g.setLineDash([16 * L.u, 12 * L.u]); g.lineDashOffset = (up ? 1 : -1) * clock * 240 * L.u; g.beginPath(); g.moveTo(x - w * 0.22, y0); g.lineTo(x - w * 0.18, y1); g.stroke(); g.setLineDash([]);
  }

  // ---------------------------------------------------------------- people, after Isotype
  const TONE = [LINE, '#456763', '#7b958f'];
  function person(x, y, s, pose, t, solid, tone = 0) {
    const LINE = TONE[tone];
    g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = solid ? LINE : PALE; g.strokeStyle = LINE; g.lineWidth = solid ? 0 : 1.3; g.lineCap = 'round';
    const P = () => { g.fill(); if (!solid) g.stroke(); };
    if (pose === 'sit') { circle(g, 0, -15.5, 3.3); P(); box(g, -3, -11.5, 6, 9.5, 2.6); P(); box(g, -2.6, -3.4, 8.6, 3.1, 1.4); P(); box(g, 3.4, -2, 2.6, 8, 1.2); P(); }
    else if (pose === 'swim') { circle(g, 0, -4, 3.3); P(); g.strokeStyle = solid ? LINE : LINE; g.lineWidth = 2.6; const a = sin(t * 6) * 3; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-7, -7 - a); g.moveTo(3, 0); g.lineTo(7, -7 + a); g.stroke(); }
    else {
      const k = pose === 'walk' ? sin(t * 7) * 2.6 : 0; g.lineWidth = 3; g.strokeStyle = LINE;
      g.beginPath(); g.moveTo(-1.4, -8); g.lineTo(-1.6 + k, -0.8); g.moveTo(1.4, -8); g.lineTo(1.6 - k, -0.8); g.stroke();
      g.lineWidth = solid ? 0 : 1.3; box(g, -3.6, -18, 7.2, 11, 2.8); P(); circle(g, 0, -21.6, 3.3); P();
      if (pose === 'wave') { g.lineWidth = 2.4; g.strokeStyle = LINE; g.beginPath(); g.moveTo(-3, -16); g.lineTo(-6, -23 + sin(t * 9) * 2); g.moveTo(3, -16); g.lineTo(6, -23 - sin(t * 9) * 2); g.stroke(); }
    }
    g.restore();
  }

  // ---------------------------------------------------------------- the town
  const STREET = [['house', 0.055, 62], ['house', 0.115, 78], ['bakery', 0.205, 88], ['house', 0.29, 70], ['works', 0.385, 118], ['bank', 0.52, 126], ['shop', 0.645, 92], ['house', 0.725, 84], ['hall', 0.815, 104], ['house', 0.895, 66], ['house', 0.95, 78]];
  const SHORT = [['house', 0.07, 60], ['bakery', 0.21, 84], ['works', 0.375, 104], ['bank', 0.56, 112], ['house', 0.72, 74], ['hall', 0.87, 92]];
  function building(kind, cx, base, w, s, S) {
    const lit = clamp(1 - (S.u - 3) / 20, 0.1, 1) * (1 - V.dim), up = kind === 'house' ? clamp(1 + V.boom / 55, 0.62, 2) : 1, h = ({ house: 58, bakery: 58, works: 62, bank: 66, shop: 54, hall: 74 })[kind] * s * up, x = cx - w / 2, y = base - h;
    g.lineWidth = max(1.4, 2 * L.u); g.strokeStyle = LINE; g.fillStyle = kind === 'bank' ? '#fff' : STONE;
    const win = (a, b, c, d, i) => { g.fillStyle = (i * 0.37 + 0.13) % 1 < lit ? '#fff7c9' : '#5d716d'; g.fillRect(a, b, c, d); g.strokeRect(a, b, c, d); };
    if (kind === 'house') { box(g, x, y, w, h, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - 4 * s, y); g.lineTo(cx, y - 22 * s * sqrt(up)); g.lineTo(x + w + 4 * s, y); g.closePath(); g.fillStyle = '#9fb5ae'; g.fill(); g.stroke(); const n = max(1, floor(h / (24 * s))); for (let r = 0; r < n; r++) for (let c = 0; c < 2; c++) win(x + w * (0.18 + c * 0.4), y + 8 * s + r * 23 * s, w * 0.24, 12 * s, r * 2 + c + cx * 0.01); }
    if (kind === 'bakery' || kind === 'shop') { box(g, x, y, w, h, 0); g.fill(); g.stroke(); win(x + w * 0.1, y + h * 0.45, w * 0.52, h * 0.38, 1); win(x + w * 0.72, y + h * 0.45, w * 0.18, h * 0.55, 2); const n = 6; for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? '#fff' : '#7f9a92'; g.beginPath(); g.moveTo(x + w * i / n, y + h * 0.22); g.lineTo(x + w * (i + 1) / n, y + h * 0.22); g.lineTo(x + w * (i + 1) / n + 0, y + h * 0.42); g.arc(x + w * (i + 0.5) / n, y + h * 0.42, w / n / 2, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); } if (kind === 'bakery') { g.fillStyle = '#d8c08a'; g.beginPath(); g.ellipse(x + w * 0.36, y + h * 0.7, w * 0.17, h * 0.11, 0, 0, TAU); g.fill(); g.stroke(); } }
    if (kind === 'works') { for (let i = 0; i < 2; i++) { g.fillStyle = '#b9c9c3'; const X = x + w * (0.12 + i * 0.2); g.beginPath(); g.moveTo(X, y); g.lineTo(X + 3 * s, y - 44 * s); g.lineTo(X + 13 * s, y - 44 * s); g.lineTo(X + 16 * s, y); g.fill(); g.stroke(); } g.fillStyle = STONE; g.beginPath(); g.moveTo(x, base); g.lineTo(x, y); for (let i = 0; i < 3; i++) { g.lineTo(x + w * (i + 1) / 3, y - 0); g.lineTo(x + w * i / 3 + 1, y); g.lineTo(x + w * i / 3 + 1, y - 16 * s); g.lineTo(x + w * (i + 1) / 3, y); } g.lineTo(x + w, base); g.closePath(); g.fill(); g.stroke(); for (let i = 0; i < 5; i++) win(x + w * (0.06 + i * 0.185), y + h * 0.3, w * 0.12, h * 0.26, i * 3); }
    if (kind === 'bank') { g.beginPath(); g.moveTo(x - 6 * s, y + 6 * s); g.lineTo(cx, y - 24 * s); g.lineTo(x + w + 6 * s, y + 6 * s); g.closePath(); g.fill(); g.stroke(); box(g, x - 4 * s, y + 6 * s, w + 8 * s, 8 * s, 0); g.fill(); g.stroke(); g.fillStyle = V.queue > 0.5 ? '#5d716d' : '#c9d8d2'; g.fillRect(x + 4 * s, y + 14 * s, w - 8 * s, h - 20 * s); g.strokeRect(x + 4 * s, y + 14 * s, w - 8 * s, h - 20 * s); g.fillStyle = '#fff'; for (let i = 0; i < 5; i++) { const X = x + 4 * s + (w - 18 * s) * i / 4; g.fillRect(X, y + 14 * s, 10 * s, h - 20 * s); g.strokeRect(X, y + 14 * s, 10 * s, h - 20 * s); } g.fillRect(x - 6 * s, base - 6 * s, w + 12 * s, 6 * s); g.strokeRect(x - 6 * s, base - 6 * s, w + 12 * s, 6 * s); g.fillStyle = LINE; g.font = `${round(15 * s)}px "Hammersmith One"`; g.textAlign = 'center'; g.fillText('¤', cx, y + 1 * s); }
    if (kind === 'hall') { box(g, x, y, w, h, 0); g.fill(); g.stroke(); g.fillStyle = '#9fb5ae'; g.beginPath(); g.arc(cx, y, w * 0.24, Math.PI, 0); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cx, y - w * 0.24); g.lineTo(cx, y - w * 0.24 - 24 * s); g.stroke(); g.fillStyle = V.plankMood > 0.5 ? '#5d716d' : LINE; const f = still ? 0 : sin(clock * 3) * 2 * s; g.beginPath(); g.moveTo(cx, y - w * 0.24 - 24 * s); g.quadraticCurveTo(cx + 9 * s, y - w * 0.24 - 24 * s + f, cx + 19 * s, y - w * 0.24 - 21 * s); g.lineTo(cx + 19 * s, y - w * 0.24 - 12 * s); g.quadraticCurveTo(cx + 9 * s, y - w * 0.24 - 14 * s + f, cx, y - w * 0.24 - 12 * s); g.fill(); for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) win(x + w * (0.08 + c * 0.23), y + h * (0.16 + r * 0.38), w * 0.14, h * 0.24, r * 4 + c); }
    return y;
  }
  let smoke = [];
  function town(S, dt) {
    const T = L.town, quay = T.y + T.h * 0.5, s = L.tall ? T.w / 520 * 1.02 : T.h / 288, yInk = T.y + T.h * (1 - V.town);
    g.fillStyle = 'rgba(255,255,255,.42)'; g.fillRect(T.x, T.y, T.w, T.h);
    pipes(S, true);
    // street
    const list = L.tall ? SHORT : STREET;
    for (const [k, at, w] of list) {
      const bw = w * (L.tall ? T.w / 620 : T.w / 1040), y = building(k, T.x + T.w * at, quay, bw, s, S);
      if (k === 'bakery') L.bakery = { x: T.x + T.w * at, y };
      if (k === 'bank') L.bankDoor = { x: T.x + T.w * at, w: bw };
      if (k === 'works' && !still && Math.random() < dt * clamp(3 + S.y * 0.5, 0, 6)) smoke.push({ x: T.x + T.w * at - bw / 2 + bw * (Math.random() < 0.5 ? 0.12 : 0.32) + 8 * s, y: y - 46 * s, r: 3 * s, a: 0.5 });
    }
    g.fillStyle = '#fff'; smoke = smoke.filter(p => p.a > 0); for (const p of smoke) { p.y -= dt * 16 * s; p.x += dt * 9 * s; p.r += dt * 5 * s; p.a -= dt * 0.28; g.globalAlpha = max(0, p.a) * (p.y < T.y ? 0.4 : 1); circle(g, p.x, p.y, p.r); g.fill(); } g.globalAlpha = 1;
    // quay
    g.fillStyle = '#b4c6bf'; g.fillRect(T.x, quay, T.w, T.h * 0.055); g.strokeStyle = LINE; g.lineWidth = max(1.4, 2 * L.u); g.beginPath(); g.moveTo(T.x, quay); g.lineTo(T.x + T.w, quay); g.moveTo(T.x, quay + T.h * 0.055); g.lineTo(T.x + T.w, quay + T.h * 0.055); g.stroke();
    g.fillStyle = '#8ea59d'; const legs = L.tall ? 5 : 9; for (let i = 0; i < legs; i++) { const x = T.x + T.w * (i + 0.5) / legs; g.fillRect(x - 5 * s, quay + T.h * 0.055, 10 * s, T.h * 0.45); }
    // people: 100 of them, one for each in a hundred
    const door = L.bankDoor, ps = s * (L.tall ? 0.95 : 1); let q = 0;
    for (const p of crowd) {
      const idle = p.rank < V.out, queueing = !idle && (p.rank * 7 % 100) / 100 < V.queue; let tx, pose = 'walk';
      if (queueing) { tx = door.x - (q % 2 ? -1 : 1) * (door.w * 0.12 + floor(q / 2) * 7.6 * ps); q++; pose = V.queue > 0.6 ? 'wave' : 'stand'; }
      else if (idle) { tx = T.x + T.w * (0.02 + 0.96 * p.home); pose = 'sit'; }
      else tx = T.x + T.w * (0.02 + 0.96 * p.home) + (still ? 0 : sin(clock * 0.22 * p.pace + p.phase) * 34 * s);
      tx = clamp(tx, T.x + 8, T.x + T.w - 8); if (p.x === null) p.x = tx; const v = tx - p.x; p.x += v * min(1, dt * (queueing ? 3 : 1.6)); p.idle = idle; p.pose = pose === 'walk' && still ? 'stand' : pose;
      const ground = quay + (idle ? 3 * s : p.row * 1.6 * s), swim = yInk < ground - 11 * ps; p.y += ((swim ? yInk + 5 * ps : ground) - p.y) * (p.y ? min(1, dt * 5) : 1); if (swim) p.pose = 'swim'; p.swim = swim;
      if (!swim) person(p.x, p.y, ps, p.pose, clock * p.pace + p.phase, !idle, idle ? 0 : p.tone);
    }
    // ink
    const amp = (0.8 + clamp(V.pe / 14, 0, 5)) * L.u, top = max(T.y - 2, yInk), f = ink('town', T.x, top, T.w, T.y + T.h, V.pe, amp, 6);
    school(T, top, s, dt);
    for (const p of crowd) if (p.swim) person(p.x, clamp(p.y, T.y + 6, 1e9), ps, 'swim', clock * p.pace + p.phase, !p.idle);
    if (V.pe > 6 && bubbles.length < 90 && Math.random() < dt * clamp(V.pe, 0, 60)) bubbles.push({ x: T.x + Math.random() * T.w, y: T.y + T.h, r: (1.5 + Math.random() * 4) * L.u });
    g.strokeStyle = 'rgba(255,255,255,.65)'; g.lineWidth = 1.3; for (let i = bubbles.length; i--;) { const b = bubbles[i]; b.y -= dt * (50 + b.r * 12); if (b.y < top + 4) { ripple('town', (b.x - T.x) / T.w, -1.2); bubbles.splice(i, 1); continue; } circle(g, b.x + sin(b.y * 0.06) * 3, b.y, b.r); g.stroke(); }
    if (V.ice > 0.02) { g.globalAlpha = clamp(V.ice * 1.3, 0, 1); g.fillStyle = '#f4fbfd'; g.strokeStyle = 'rgba(22,48,47,.5)'; g.lineWidth = 1.4; const n = L.tall ? 7 : 15; for (let i = 0; i < n; i++) if ((i * 0.618) % 1 < V.ice * 1.2) { const x = T.x + T.w * i / n, w = T.w / n - 3, d = (10 + (i * 5 % 9)) * L.u * (0.6 + V.ice); g.beginPath(); g.moveTo(x + 2, top - 3 * L.u); g.lineTo(x + w, top - 4 * L.u); g.lineTo(x + w * 0.86, top + d * 0.6); g.lineTo(x + w * 0.5, top + d); g.lineTo(x + w * 0.14, top + d * 0.7); g.closePath(); g.fill(); g.stroke(); } g.globalAlpha = 1; }
    buoy(T, quay, top, s); glass(T.x, T.y, T.w, T.h, 8 * L.u, 7, 0); scale(T);
    // loaf price
    if (L.bakery && S.t >= 0) { const P = exp(S.lnP), t = '¤' + money(P), x = L.bakery.x, y = L.bakery.y - 14 * s; g.font = `${round(max(12, 15 * s))}px "Hammersmith One"`; const w = g.measureText(t).width + 16 * s; g.fillStyle = '#fff'; g.strokeStyle = LINE; g.lineWidth = max(1.4, 2 * L.u); g.save(); g.translate(x, y); g.rotate(still ? 0 : sin(clock * 1.4) * 0.03); box(g, -w / 2, -18 * s, w, 23 * s, 4); g.fill(); g.stroke(); g.fillStyle = LINE; g.textAlign = 'center'; g.fillText(t, 0, -1.5 * s); g.restore(); }
  }
  function school(T, top, s, dt) {                            // the only ones who like a flood
    const depth = T.y + T.h - top - 34 * s; if (depth < 20) return; g.fillStyle = 'rgba(255,255,255,.34)';
    for (const f of fish) { f.x += f.d * dt * 0.018 * (1 - V.ice) / f.s; if (f.x > 0.9) f.d = -1; if (f.x < 0.04) f.d = 1; const x = T.x + T.w * f.x, y = top + 22 * s + depth * f.y + (still ? 0 : sin(clock * 0.9 + f.y * 20) * 3), k = f.s * s * f.d, w = still ? 0 : sin(clock * 7 + f.x * 90) * 3 * (1 - V.ice); g.beginPath(); g.ellipse(x, y, 12 * abs(k), 5.5 * abs(k), 0, 0, TAU); g.fill(); g.beginPath(); g.moveTo(x - 9 * k, y); g.lineTo(x - 19 * k, y - 6 * abs(k) + w); g.lineTo(x - 19 * k, y + 6 * abs(k) + w); g.fill(); }
  }
  // The target is a buoy on an anchor chain. Trust is the chain.
  function buoy(T, quay, top, s) {
    const x = T.x + T.w * (L.tall ? 0.94 : 0.955), aim = T.y + T.h * (1 - heightOf(V.target)), loose = 1 - clamp(V.trust / 45, 0, 1), y = mix(aim, clamp(top, T.y + 6, T.y + T.h * 0.8), loose), bed = T.y + T.h - 7 * L.u, n = 10, have = V.trust / 10;
    g.lineWidth = max(1.6, 2.4 * L.u); for (let i = 0; i < n; i++) { const a = mix(bed - 10 * s, y + 9 * s, (i + 0.5) / n), on = i < have, xx = x + (on ? 0 : sin(i * 2 + clock) * 0); if (!on && loose > 0.02 && i > have + 1) continue; g.globalAlpha = on ? 1 : 0.28; g.strokeStyle = '#fff'; g.beginPath(); g.ellipse(xx, a, (i % 2 ? 2 : 4.2) * s, (bed - y) / n * 0.55, 0, 0, TAU); g.stroke(); } g.globalAlpha = 1;
    g.strokeStyle = '#fff'; g.beginPath(); g.arc(x, bed - 13 * s, 12 * s, 0.25, Math.PI - 0.25); g.moveTo(x, bed); g.lineTo(x, bed - 13 * s); g.stroke();
    g.fillStyle = '#fff'; g.strokeStyle = LINE; circle(g, x, y, 11 * s); g.fill(); g.stroke(); g.fillStyle = LINE; g.beginPath(); g.arc(x, y, 11 * s, 0, Math.PI); g.fill(); g.fillStyle = LINE; g.textAlign = 'center'; g.font = `${round(9.5 * s)}px "Hammersmith One"`; g.fillText(V.target + '%', x, y - 1.6 * s);
  }
  function scale(T) {
    g.textAlign = 'right'; g.fillStyle = LINE; g.strokeStyle = LINE; g.font = `600 ${round(L.fs * (L.tall ? 0.88 : 0.86))}px Cabin`; g.lineWidth = 1.5;
    for (const v of [-5, 0, 2, 5, 10, 20, 35]) { const y = T.y + T.h * (1 - heightOf(v)); if (y < T.y + 4 || y > T.y + T.h - 4) continue; const inside = L.tall; g.beginPath(); g.moveTo(T.x - (inside ? -1 : 7 * L.u), y); g.lineTo(T.x + (inside ? 7 : -15 * L.u), y); g.stroke(); if (!inside) g.fillText(v + '%', T.x - 20 * L.u, y + 4); else { g.textAlign = 'left'; g.fillStyle = y > T.y + T.h * (1 - V.town) + 6 ? '#fff' : LINE; g.fillText(v + '%', T.x + 10, y + 4); } }
  }

  // ---------------------------------------------------------------- four tanks and their pipes
  function pipes(S, inside, dt = 0) {
    const T = L.town; for (const t of L.tanks) {
      const pw = max(7, 13 * L.u), px = t.x + t.w * (L.tall ? 0.5 : 0.62), top = t.y + t.h, busy = clamp({ banks: (S.flows.lend || 1) - (S.flows.repay || 1) + 1.2, people: 1.6 + S.y * 0.1, state: (S.flows.spend || 2) * 0.55, abroad: 0.5 + max(0, S.q) * 0.03 }[t.k], 0.1, 5), w = pw * clamp(busy / 3, 0.12, 0.92), y0 = inside ? T.y : top, y1 = inside ? max(T.y, T.y + T.h * (1 - V.town)) : T.y + 1;
      if (!inside) { g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(px - pw / 2, y0, pw, y1 - y0 + 4); }
      g.fillStyle = dye(V.pe, inside ? 0.8 : 0.95); g.fillRect(px - w / 2, y0, w, y1 - y0);
      g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.4; g.setLineDash([9 * L.u, 13 * L.u]); g.lineDashOffset = -clock * 60 * L.u * busy; g.beginPath(); g.moveTo(px, y0); g.lineTo(px, y1); g.stroke(); g.setLineDash([]);
      if (!inside) { g.strokeStyle = LINE; g.lineWidth = max(1.5, 2.2 * L.u); g.beginPath(); g.moveTo(px - pw / 2, y0 + 4); g.lineTo(px - pw / 2, T.y + 5); g.moveTo(px + pw / 2, y0 + 4); g.lineTo(px + pw / 2, T.y + 5); g.stroke(); if (!still && Math.random() < dt * 6) ripple('town', (px - T.x) / T.w, 0.9 * busy); }
    }
  }
  function tanks(S, dt) {
    pipes(S, false, dt);
    L.tanks.forEach((t, i) => {
      const k = t.k, y0 = t.y + t.h * (1 - clamp(V.lv[k], 0.04, 1.02)), x = t.x + t.w / 2, on = V.tapAt === i;
      // glass
      g.fillStyle = on && V.hover !== null ? 'rgba(255,255,255,.62)' : 'rgba(255,255,255,.42)'; g.fillRect(t.x, t.y, t.w, t.h);
      icon(k, x, t.y + t.h * 0.5, min(t.w * 0.34, t.h * 0.33), S);
      ink(k, t.x, y0, t.w, t.y + t.h, k === 'abroad' ? V.pe : V.pe, 0.7 * L.u, 6);
      g.globalAlpha = 0.3; icon(k, x, t.y + t.h * 0.5, min(t.w * 0.34, t.h * 0.33), S, true); g.globalAlpha = 1;
      if (k === 'state' && V.paper > 0) { const n = round(clamp(V.paper, 0, 200) / 9), ph = max(2.2, 3.6 * L.u), pwid = min(t.w * 0.34, 58 * L.u); for (let j = 0; j < n; j++) { g.fillStyle = '#fff'; g.strokeStyle = LINE; g.lineWidth = 1; const X = t.x + t.w - pwid - 6 * L.u + sin(j * 7.3) * 3 * L.u, Y = t.y + t.h - (j + 1) * ph; g.fillRect(X, Y, pwid, ph); g.strokeRect(X, Y, pwid, ph); } }
      glass(t.x, t.y, t.w, t.h, 6 * L.u, k === 'banks' ? 2 + V.glass * 0.75 : 5, k === 'banks' ? V.crack : 0);
    });
  }
  function icon(k, x, y, r, S, white) {
    g.save(); g.translate(x, y); g.scale(r / 40, r / 40); g.strokeStyle = white ? '#fff' : LINE; g.fillStyle = white ? '#fff' : LINE; g.lineWidth = 5; g.lineJoin = 'round';
    if (k === 'banks') { g.beginPath(); g.moveTo(-40, -12); g.lineTo(0, -36); g.lineTo(40, -12); g.closePath(); g.fill(); for (const a of [-28, -9, 10, 28]) g.fillRect(a - 4, -8, 8, 32); g.fillRect(-40, 28, 80, 9); }
    if (k === 'people') for (const [a, s] of [[-24, 0.85], [24, 0.85], [0, 1.1]]) { g.beginPath(); g.arc(a, -26 * s + 4, 10 * s, 0, TAU); g.fill(); g.beginPath(); g.roundRect(a - 12 * s, -12 * s + 4, 24 * s, 44 * s, 10 * s); g.fill(); if (!white) { g.lineWidth = 2; g.strokeStyle = PALE; g.stroke(); } }
    if (k === 'state') { g.beginPath(); g.moveTo(-36, 32); g.lineTo(-40, -16); g.lineTo(-18, 6); g.lineTo(0, -32); g.lineTo(18, 6); g.lineTo(40, -16); g.lineTo(36, 32); g.closePath(); g.fill(); }
    if (k === 'abroad') { g.beginPath(); g.moveTo(-40, 12); g.lineTo(40, 12); g.lineTo(27, 34); g.lineTo(-29, 34); g.closePath(); g.fill(); g.fillRect(-3, -36, 6, 46); g.beginPath(); g.moveTo(7, -34); g.quadraticCurveTo(38, -14, 32, 6); g.lineTo(7, 6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(-7, -24); g.quadraticCurveTo(-30, -8, -28, 6); g.lineTo(-7, 6); g.closePath(); g.fill(); }
    g.restore();
  }

  // ---------------------------------------------------------------- wheel, coil, plank
  function wheel(S, rate) {
    const w = L.wheel, c = L.coil, n = 12;
    // each bead is last month's rate, still on its way
    for (let i = 0; i < n; i++) { const p = along(c, (n - i - 0.5) / n * 0.97 + (V.beat || 0) / n), r = S.eff[i]; g.fillStyle = heat(r - S.now); circle(g, p[0], p[1], max(3.2, 5.4 * L.u)); g.fill(); g.strokeStyle = LINE; g.lineWidth = 1.2; g.stroke(); }
    g.save(); g.translate(w.x, w.y); g.strokeStyle = LINE; g.lineWidth = 12 * L.u; if (L.tall) g.lineWidth = 9 * L.u;
    g.fillStyle = 'rgba(255,255,255,.35)'; circle(g, 0, 0, w.r); g.fill(); g.stroke(); g.lineWidth *= 0.42; g.strokeStyle = PALE; circle(g, 0, 0, w.r); g.stroke();
    g.rotate(V.wheel); g.strokeStyle = LINE; for (let i = 0; i < 5; i++) { g.rotate(TAU / 5); g.lineWidth = 7 * L.u; g.beginPath(); g.moveTo(0, -w.r * 0.46); g.lineTo(0, -w.r); g.stroke(); g.fillStyle = PALE; g.lineWidth = 2.4 * L.u; circle(g, 0, -w.r - 2 * L.u, 9 * L.u); g.fill(); g.stroke(); }
    g.rotate(-V.wheel); g.fillStyle = '#fff'; circle(g, 0, 0, w.r * 0.54); g.lineWidth = max(1.8, 2.6 * L.u); g.fill(); g.stroke();
    g.fillStyle = LINE; g.textAlign = 'center'; g.font = `${round(w.r * 0.36)}px "Hammersmith One"`; g.fillText((rate % 1 ? rate.toFixed(rate * 4 % 2 ? 2 : 1) : rate) + '%', 0, w.r * 0.13); g.restore();
    g.fillStyle = LINE; g.textAlign = 'center'; g.font = `${round(L.fs * 1.12)}px "Hammersmith One"`; g.fillText('Interest', w.x, L.tall ? w.y + w.r + 26 * L.u : w.y - w.r - 24 * L.u);
  }
  const heat = d => d > 0 ? `rgb(${round(mix(255, 22, clamp(d / 7, 0, 1)))},${round(mix(255, 48, clamp(d / 7, 0, 1)))},${round(mix(255, 47, clamp(d / 7, 0, 1)))})` : dye(2, clamp(-d / 5, 0.12, 0.8));
  function plank(S) {
    const p = L.plank, u = L.tall ? L.u * 0.82 : L.u, a = V.tilt; g.save(); g.translate(0, p.y); g.rotate(a);
    g.fillStyle = '#c9b48b'; g.strokeStyle = LINE; g.lineWidth = max(1.6, 2.4 * u); const cut = clamp(1 - V.plank / 100, 0, 1), sx = p.w * 0.46, h = 13 * u;
    g.beginPath(); g.moveTo(-20, 0); g.lineTo(p.w, 0); g.lineTo(p.w, h); g.lineTo(sx + 5 * u, h); g.lineTo(sx, h * (1 - cut * 0.94)); g.lineTo(sx - 5 * u, h); g.lineTo(-20, h); g.closePath(); g.fill(); g.stroke();
    if (cut > 0.12 && V.fall === 0) { const k = still ? 0 : sin(clock * 9) * 5 * u * (S.u > 7 || V.plank < 60 ? 1 : 0.2); g.fillStyle = '#dfe8e4'; g.lineWidth = 1.5; g.save(); g.translate(sx, h * (1 - cut * 0.9)); g.rotate(0.22); g.beginPath(); g.moveTo(-4 * u + k * 0.3, 3 * u + k); g.lineTo(-4 * u, 46 * u + k); g.lineTo(9 * u, 46 * u + k); g.lineTo(4 * u, 3 * u + k); g.closePath(); g.fill(); g.stroke(); g.fillStyle = LINE; box(g, -5 * u, 44 * u + k, 16 * u, 15 * u, 4); g.fill(); g.restore(); }
    // you
    g.translate(p.w * 0.78, -1 + V.fall * V.fall * 900 * u); g.rotate(V.fall * 2); const s = (L.tall ? 2.5 : 3.0) * u; person(0, 0, s, V.fall ? 'wave' : 'stand', clock, true); g.fillStyle = LINE; box(g, -4.6 * s, -25.4 * s, 9.2 * s, 1.7 * s, 1); g.fill(); g.fillRect(-2.9 * s, -31 * s, 5.8 * s, 6 * s);
    g.restore();
    g.fillStyle = LINE; g.textAlign = 'left'; g.font = `${round(L.fs * 1.12)}px "Hammersmith One"`; g.fillText('You', L.tall ? 12 : 18 * u, p.y - 12 * u);
  }

  // ---------------------------------------------------------------- one frame
  const money = P => P < 10 ? P.toFixed(2) : P < 1e4 ? round(P).toLocaleString('en-US') : P < 1e6 ? round(P / 1e3) + ' thousand' : P < 1e9 ? round(P / 1e6) + ' million' : 'billions';
  function frame(S, dt, over, ctl) {
    const flow = over ? 0 : ctl.flow;
    clock += dt; const e = k => 1 - exp(-dt * k), b = S.book, N = exp(S.lnP) * S.pot * (1 + S.y / 100), pc = x => 100 * x / N;
    V.pe += (clamp(mix(S.pe, S.now ?? S.pi12, 0.5), -9, 900) - V.pe) * e(2); V.target = S.c.target;
    V.town += (clamp(heightOf(mix(S.pi12, S.now ?? S.pi12, clamp(S.flex * 2, 0, 1))), 0.05, 1.5) - V.town) * e(1.8);
    const lv = { banks: 0.16 + 0.17 * sqrt(max(0, pc(b.R))) * 0.62, people: clamp(0.14 + pc(b.money) / 230, 0, 1), state: 0.14 + 0.2 * sqrt(max(0, pc(b.G))), abroad: 0.1 + 0.145 * sqrt(max(0, pc(b.F * b.E))) };
    if (V.burst) lv[{ run: 'banks', currency: 'abroad', default: 'state' }[over]] = 0;
    for (const k in lv) V.lv[k] += (clamp(lv[k], 0.05, 0.97) - V.lv[k]) * e(2.4);
    V.flow += (flow - V.flow) * e(9); V.handle += ((flow === 0 ? 0 : (flow > 0 ? 1 : -1) * (0.45 + 0.35 * sqrt(abs(flow)))) * 2 - V.handle) * e(7);
    V.out += (S.u - V.out) * e(3); V.queue += (clamp((S.fear - 0.03) * 1.15, 0, 1) - V.queue) * e(3); V.boom += (S.boom - V.boom) * e(2); V.glass += (ctl.rules - V.glass) * e(5); V.crack += (clamp((6.5 - S.k) / 8, 0, 1) - V.crack) * e(2.5);
    V.ice += (clamp((-0.3 - S.pi12) / 2.5, 0, 1) - V.ice) * e(1.2); V.paper += (pc(b.debt) - V.paper) * e(2); V.trust += (S.trust - V.trust) * e(3); V.plank += (S.patience - V.plank) * e(3); V.tilt += ((1 - S.patience / 100) ** 2 * 0.2 + (V.fall ? 0.9 : 0) - V.tilt) * e(4); V.k = S.k;
    if (over === 'fired') V.fall = min(3, V.fall + dt); else V.fall = 0;
    if (over === 'depression') V.dim += (1 - V.dim) * e(1); else V.dim += (0 - V.dim) * e(3);
    V.shake = max(0, V.shake - dt * 1.4); for (const k in wave) settle(wave[k]);

    g.setTransform(D, 0, 0, D, 0, 0); g.drawImage(back, 0, 0, W, H);
    if (V.shake > 0 && !still) g.translate(sin(clock * 71) * V.shake * 9, cos(clock * 57) * V.shake * 7);
    town(S, dt); tanks(S, dt); wheel(S, ctl.rate); plank(S);
    const t = L.tanks[V.tapAt], y0 = L.spout - 4 * L.tap, inside = V.tapX > t.x && V.tapX < t.x + t.w, near = L.tanks.findIndex(q => V.tapX > q.x && V.tapX < q.x + q.w), under = near < 0 ? null : L.tanks[near], hit = under ? under.y + under.h * (1 - V.lv[under.k]) : L.town.y + L.town.h * (1 - V.town);
    if (abs(V.flow) > 0.03) {
      stream(V.tapX, y0, hit, V.flow, V.pe);
      if (!still && Math.random() < dt * 40) { const k = under ? under.k : 'town', o = under || L.town; ripple(k, (V.tapX - o.x) / o.w, (V.flow > 0 ? 2.4 : -2) * sqrt(abs(V.flow))); if (V.flow > 0) drops.push({ x: V.tapX, y: hit, vx: (Math.random() - 0.5) * 130 * L.u, vy: -(60 + Math.random() * 120) * L.u, r: (1.4 + Math.random() * 2.4) * L.u, floor: hit }); }
    } else if (!still && !over) {                                          // a slow drip
      V.drop += dt / 1.6; if (V.drop > 1) { V.drop = 0; ripple(under ? under.k : 'town', under ? (V.tapX - under.x) / under.w : 0.5, 5); }
      const q = V.drop, dy = q < 0.55 ? 0 : (q - 0.55) ** 2 / 0.2025; g.fillStyle = dye(V.pe); const yy = mix(y0 + 6 * L.tap, hit, dy), r = 5.2 * L.tap * min(1, q / 0.5); g.beginPath(); g.moveTo(V.tapX, yy - r * 2.1); g.quadraticCurveTo(V.tapX + r * 1.3, yy, V.tapX, yy + r); g.quadraticCurveTo(V.tapX - r * 1.3, yy, V.tapX, yy - r * 2.1); g.fill();
    }
    g.fillStyle = dye(V.pe, 0.9); for (let i = drops.length; i--;) { const d = drops[i]; d.vy += 620 * L.u * dt; d.x += d.vx * dt; d.y += d.vy * dt; if (d.y > d.floor + 4) { drops.splice(i, 1); continue; } circle(g, d.x, d.y, d.r); g.fill(); }
    tap(V.tapX, L.rail, L.tap, V.flow > 0.05 || V.flow < -0.05, V.handle, dye(V.pe));
    // the flood leaves the glass
    const want = over === 'flood' ? 1.15 : clamp((V.town - 1.0) * 0.9, 0, 0.5); V.spill += (want - V.spill) * e(over === 'flood' ? 0.9 : 1.2);
    if (V.spill > 0.004) {
      const y = H * (1 - V.spill); g.fillStyle = dye(V.pe, 0.93); g.beginPath(); g.moveTo(-20, H + 20); for (let i = 0; i <= 60; i++) g.lineTo(-20 + (W + 40) * i / 60, y + (still ? 0 : sin(clock * 2 + i * 0.5) * 9 + sin(clock * 1.3 - i * 0.27) * 11)); g.lineTo(W + 20, H + 20); g.closePath(); g.fill(); g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.5; g.stroke();
      if (V.town > 1 && over !== 'flood') { const T = L.town; g.fillStyle = dye(V.pe, 0.9); for (const [x, d] of [[T.x - 10 * L.u, -1], [T.x + T.w + 4 * L.u, 1]]) g.fillRect(x, T.y - 2, 8 * L.u, H - T.y); }
      if (over === 'flood' && !still) { if (notes.length < 70 && Math.random() < dt * 40) notes.push({ x: Math.random() * W, a: Math.random() * 6, s: 0.6 + Math.random() * 0.8, p: Math.random() * 6 }); for (const n of notes) { const yy = y + sin(clock * 1.6 + n.p) * 9 + n.s * 30 - 26; g.save(); g.translate(n.x + sin(clock * 0.5 + n.p) * 30, yy); g.rotate(sin(clock + n.p) * 0.35); g.scale(n.s, n.s); g.fillStyle = '#f7f3e4'; g.strokeStyle = LINE; g.lineWidth = 1.6; g.fillRect(-26, -13, 52, 26); g.strokeRect(-26, -13, 52, 26); g.fillStyle = LINE; g.font = '15px "Hammersmith One"'; g.textAlign = 'center'; g.fillText('¤', 0, 5); g.restore(); } }
    } else notes.length = 0;
    if (over === 'freeze') { V.frost = min(1, (V.frost || 0) + dt * 0.5); frost(V.frost); } else V.frost = 0;
    if (over === 'run' || over === 'currency' || over === 'default') { if (!shards.length && !V.burst) burst(over); fly(dt); } else { shards.length = 0; V.burst = 0; }
    if (V.dim > 0.01) { g.fillStyle = `rgba(16,28,28,${V.dim * 0.55})`; g.fillRect(-20, -20, W + 40, H + 40); }
  }
  function burst(kind) {
    V.burst = 1; V.shake = 1.2; const t = L.tanks[{ run: 0, currency: 3, default: 2 }[kind]];
    for (let i = 0; i < (kind === 'default' ? 60 : 80); i++) shards.push({ kind, x: t.x + Math.random() * t.w, y: t.y + Math.random() * t.h, vx: (Math.random() - 0.5) * 900 * L.u, vy: (-Math.random() * 760 - 60) * L.u, a: Math.random() * 6, w: (Math.random() - 0.5) * 9, s: (8 + Math.random() * 30) * L.u, n: 3 + floor(Math.random() * 2) });
  }
  function fly(dt) {
    for (const p of shards) {
      const paper = p.kind === 'default'; p.vy += (paper ? 260 : 900) * L.u * dt; if (paper) { p.vx *= 0.985; p.vy = min(p.vy, 150 * L.u); } p.x += (p.vx + (paper ? sin(clock * 3 + p.a) * 60 : 0)) * dt; p.y += p.vy * dt; p.a += p.w * dt * (paper ? 0.3 : 1);
      g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.strokeStyle = LINE; g.lineWidth = 1.5;
      if (paper) { g.fillStyle = '#fff'; g.fillRect(-14 * L.u, -18 * L.u, 28 * L.u, 36 * L.u); g.strokeRect(-14 * L.u, -18 * L.u, 28 * L.u, 36 * L.u); g.beginPath(); for (let i = 0; i < 4; i++) { g.moveTo(-9 * L.u, (-10 + i * 6) * L.u); g.lineTo(9 * L.u, (-10 + i * 6) * L.u); } g.lineWidth = 1; g.stroke(); }
      else { g.fillStyle = p.s > 24 * L.u ? dye(V.pe, 0.8) : 'rgba(255,255,255,.85)'; g.beginPath(); for (let i = 0; i < p.n; i++) g.lineTo(cos(i / p.n * TAU + p.w) * p.s, sin(i / p.n * TAU + p.w) * p.s * (0.45 + 0.2 * i)); g.closePath(); g.fill(); g.stroke(); }
      g.restore();
    }
  }
  function frost(a) {
    g.strokeStyle = `rgba(255,255,255,${0.9 * a})`; g.lineWidth = 2; g.fillStyle = `rgba(226,243,249,${0.42 * a})`; g.fillRect(-20, -20, W + 40, H + 40);
    const arm = (x, y, d, len, n) => { const X = x + cos(d) * len, Y = y + sin(d) * len; g.moveTo(x, y); g.lineTo(X, Y); if (n) for (const q of [-0.7, 0, 0.7]) arm(mix(x, X, q ? 0.6 : 1), mix(y, Y, q ? 0.6 : 1), d + q, len * 0.62, n - 1); };
    g.beginPath(); for (let i = 0; i < 12; i++) { const s = i / 12, x = i % 2 ? s * W : (i % 4 ? W : 0), y = i % 2 ? (i % 4 === 1 ? 0 : H) : s * H; arm(x, y, Math.atan2(H / 2 - y, W / 2 - x) + sin(i * 5) * 0.4, a * 88 * max(0.6, L.u), 3); } g.stroke();
  }
  return { V, resize, frame, ripple, get L() { return L; }, kick(x) { V.shake = max(V.shake, x); }, splash(k) { for (let i = 0; i < 8; i++) ripple(k, 0.2 + 0.6 * Math.random(), 7); }, repaint: paintBack, money };
}
