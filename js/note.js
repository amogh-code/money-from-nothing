// The banknote you leave behind. Its rosettes are drawn from your own run.
import { dye, LINE } from './scene.js';
import { BREAKS } from './rooms.js';
const TAU = Math.PI * 2;

export function denomination(P) {                      // what a loaf costs, rounded up to a proud number
  if (P < 1.5) return '1'; const d = Math.floor(Math.log10(P)), lead = [1, 2, 5, 10].find(k => k * 10 ** d >= P); return (lead * 10 ** d).toLocaleString('en-US');
}
export function drawNote(cv, S, months) {
  const g = cv.getContext('2d'), W = cv.width, H = cv.height, h = S.hist, top = [...h].sort((a, b) => b.pi - a.pi)[0].pi, col = dye(Math.max(1.5, Math.min(120, top))), n = h.length;
  const val = i => { const o = h[Math.min(n - 1, Math.floor(i * n))]; return Math.asinh((o.pi - 2) / 3) * 0.16 + (o.u - 5) * 0.02; };
  g.fillStyle = '#f5f1e3'; g.fillRect(0, 0, W, H);
  g.lineWidth = 1; g.strokeStyle = col; g.globalAlpha = 0.2; for (let k = 0; k < 26; k++) { g.beginPath(); for (let x = 0; x <= W; x += 7) { const y = H * (k + 0.5) / 26 + Math.sin(x * 0.018 + k * 0.5) * 11 + Math.sin(x * 0.041 - k * 0.3) * 6 + val(x / W) * 60; x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); } g.globalAlpha = 1;
  const rosette = (cx, cy, R, petals, turns) => { g.strokeStyle = col; g.lineWidth = 1.1; for (let k = 0; k < turns; k++) { g.globalAlpha = 0.55; g.beginPath(); for (let i = 0; i <= 720; i++) { const a = i / 720 * TAU, r = R * (0.46 + 0.3 * k / turns + 0.2 * Math.cos(petals * a + k * 0.42) + 0.12 * Math.sin((petals * 2 + 1) * a - k * 0.3) + 0.34 * val(i / 720)); i ? g.lineTo(cx + r * Math.cos(a), cy + r * Math.sin(a)) : g.moveTo(cx + r, cy); } g.stroke(); } g.globalAlpha = 1; };
  rosette(W * 0.5, H * 0.5, 196, 9, 17); rosette(W * 0.865, H * 0.68, 112, 7, 11); rosette(W * 0.1, H * 0.2, 74, 6, 9);
  g.strokeStyle = LINE; g.lineWidth = 7; g.strokeRect(22, 22, W - 44, H - 44); g.lineWidth = 2; g.strokeRect(33, 33, W - 66, H - 66);
  // the governor
  g.save(); g.translate(W * 0.17, H * 0.94 - 6); g.fillStyle = '#f5f1e3'; g.strokeStyle = LINE; g.lineWidth = 3; g.beginPath(); g.ellipse(0, -176, 118, 160, 0, 0, TAU); g.fill(); g.stroke(); g.clip(); g.lineWidth = 1; g.globalAlpha = 0.5; for (let y = -340; y < 0; y += 6) { g.beginPath(); g.moveTo(-130, y); g.lineTo(130, y); g.stroke(); } g.globalAlpha = 1; g.fillStyle = LINE; g.beginPath(); g.roundRect(-78, -112, 156, 160, 48); g.fill(); g.beginPath(); g.arc(0, -168, 44, 0, TAU); g.fill(); g.fillRect(-66, -212, 132, 13); g.fillRect(-42, -288, 84, 80); g.fillStyle = '#f5f1e3'; g.beginPath(); g.moveTo(-17, -112); g.lineTo(0, -72); g.lineTo(17, -112); g.fill(); g.restore();
  const later = S.over === 'flood' ? 24 : 0, d = denomination(Math.exp(S.lnP) * (1 + S.piM / 100) ** later), text = (t, x, y, s, a = 'center', f = 'Hammersmith One', w = 1e4) => { g.textAlign = a; g.font = `${s}px "${f}"`; g.fillText(t, x, y, w); };
  g.fillStyle = LINE; text('The Bank of Nothing', W * 0.62, 92, 45, 'center', 'UnifrakturCook');
  g.lineJoin = 'round'; g.strokeStyle = '#f5f1e3'; g.lineWidth = 18; let s = Math.min(190, 1150 / (d.length + 1)); s = Math.max(40, s); g.font = `${s}px "Hammersmith One"`; g.textAlign = 'center'; g.strokeText('¤' + d, W * 0.6, H * 0.5 + s * 0.32, W * 0.66); g.fillText('¤' + d, W * 0.6, H * 0.5 + s * 0.32, W * 0.66);
  g.lineWidth = 10; const line = (t, x, y, sz, a, f) => { g.textAlign = a; g.font = `${sz}px "${f}"`; g.strokeText(t, x, y); g.fillText(t, x, y); };
  line(later ? 'Issued two years later, at this pace' : 'I promise to pay the bearer nothing', W * 0.6, H * 0.5 - s * 0.42 - 22, 27, 'center', 'Old Standard TT');
  line(`Governor for ${months}`, W * 0.33, H - 116, 33, 'left', 'Hammersmith One'); line(BREAKS[S.over]?.name || 'Still standing', W * 0.33, H - 72, 33, 'left', 'Hammersmith One');
  g.textAlign = 'right'; g.font = '19px Cabin'; g.lineWidth = 7; g.strokeText('Built by Amogh Sai Krishnan', W - 52, H - 52); g.fillText('Built by Amogh Sai Krishnan', W - 52, H - 52);
  g.save(); g.translate(W - 46, 66); text(('No ' + String(S.seed).padStart(6, '0')), 0, 0, 22, 'right', 'Cabin'); g.restore();
}

// Your months in office: prices as ink, jobs as a dashed line, one flag on the move that did it.
export function drawReign(cv, S, flag) {
  const D = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth, H = cv.clientHeight; cv.width = W * D; cv.height = H * D; const g = cv.getContext('2d'); g.scale(D, D);
  const h = S.hist, n = Math.max(2, h.length - 1), x = i => 4 + (W - 74) * i / n, f = v => Math.asinh(v / 4), hi = Math.max(f(8), ...h.map(o => f(Math.max(o.pi, o.u)))), lo = Math.min(0, ...h.map(o => f(o.pi))), y = v => H - 22 - (H - 40) * (f(v) - lo) / (hi - lo);
  for (let i = 0; i < h.length - 1; i++) { g.fillStyle = dye(h[i].pi, 0.92); g.beginPath(); g.moveTo(x(i), y(h[i].pi)); g.lineTo(x(i + 1) + 0.6, y(h[i + 1].pi)); g.lineTo(x(i + 1) + 0.6, y(0)); g.lineTo(x(i), y(0)); g.fill(); }
  g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); g.moveTo(2, y(0)); g.lineTo(x(n), y(0)); g.stroke(); g.setLineDash([2, 5]); g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); h.forEach((o, i) => i ? g.lineTo(x(i), y(o.u)) : g.moveTo(x(i), y(o.u))); g.stroke(); g.setLineDash([]);
  g.fillStyle = LINE; g.font = '600 13px Cabin'; g.textAlign = 'left'; const a = h[h.length - 1]; let ya = y(a.pi) + 4, yb = y(a.u) + 4; if (Math.abs(ya - yb) < 15) { if (ya < yb) ya = yb - 15; else yb = ya - 15; } g.fillText('Prices', x(n) + 7, ya); g.fillText('Jobless', x(n) + 7, yb);
  g.textAlign = 'center'; for (let m = 12; m <= n; m += n > 150 ? 48 : n > 60 ? 24 : 12) g.fillText('Year ' + (m / 12 + 1), Math.min(x(m), W - 90), H - 4);
  if (flag !== undefined) { const X = x(flag); g.lineWidth = 2.5; g.beginPath(); g.moveTo(X, y(0)); g.lineTo(X, 5); g.stroke(); g.beginPath(); g.moveTo(X, 4); g.lineTo(X + 17, 10); g.lineTo(X, 17); g.fill(); }
}

// Little jars for the shelf and the rooms.
export function drawJar(cv, kind, have) {
  const D = 2, W = 110, H = 138; cv.width = W * D; cv.height = H * D; const g = cv.getContext('2d'); g.scale(D, D); g.lineJoin = 'round'; g.lineWidth = 3.2; g.strokeStyle = LINE;
  const x = 18, y = 34, w = 74, h = 98, body = () => { g.beginPath(); g.moveTo(x + 9, y - 10); g.lineTo(x + 9, y); g.quadraticCurveTo(x, y + 5, x, y + 18); g.lineTo(x, y + h - 9); g.quadraticCurveTo(x, y + h, x + 9, y + h); g.lineTo(x + w - 9, y + h); g.quadraticCurveTo(x + w, y + h, x + w, y + h - 9); g.lineTo(x + w, y + 18); g.quadraticCurveTo(x + w, y + 5, x + w - 9, y); g.lineTo(x + w - 9, y - 10); g.closePath(); };
  if (!have) { g.setLineDash([5, 6]); g.globalAlpha = 0.45; body(); g.stroke(); g.fillStyle = LINE; g.font = '34px "Hammersmith One"'; g.textAlign = 'center'; g.fillText('?', x + w / 2, y + 62); return; }
  body(); g.fillStyle = 'rgba(255,255,255,.65)'; g.fill(); g.save(); g.clip();
  const pour = (lvl, pe) => { g.fillStyle = dye(pe); g.fillRect(x, y + h * (1 - lvl), w, h * 2); };
  if (kind === 'flood') pour(1.2, 120); if (kind === 'run') { pour(0.22, 3); g.strokeStyle = LINE; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 8; i++) { g.moveTo(x + 46, y + 46); g.lineTo(x + 46 + Math.cos(i * 0.8) * 48, y + 46 + Math.sin(i * 0.8 + 0.3) * 48); } g.stroke(); }
  if (kind === 'freeze') { pour(0.6, -8); g.fillStyle = '#fff'; g.strokeStyle = LINE; g.lineWidth = 2; for (const [a, b, s] of [[34, 72, 0.3], [58, 86, -0.2], [70, 66, 0.5], [44, 104, 0.1]]) { g.save(); g.translate(a, b); g.rotate(s); g.fillRect(-11, -11, 22, 22); g.strokeRect(-11, -11, 22, 22); g.restore(); } }
  if (kind === 'currency') { g.save(); g.translate(x + w / 2, y + h * 0.66); g.rotate(-0.38); g.fillStyle = dye(9); g.fillRect(-80, 0, 160, 90); g.restore(); }
  if (kind === 'default') { pour(0.1, 4); for (let i = 0; i < 9; i++) { g.save(); g.translate(x + w / 2 + Math.sin(i * 4) * 12, y + h - 8 - i * 9); g.rotate(Math.sin(i * 7) * 0.5); g.fillStyle = '#fff'; g.lineWidth = 2; g.fillRect(-20, -13, 40, 26); g.strokeRect(-20, -13, 40, 26); g.restore(); } }
  if (kind === 'depression') { g.fillStyle = '#5d716d'; g.fillRect(x, y - 10, w, h + 10); pour(0.12, -3); g.fillStyle = LINE; g.beginPath(); g.arc(x + w / 2, y + 48, 7, 0, TAU); g.fill(); g.beginPath(); g.roundRect(x + w / 2 - 8, y + 56, 16, 22, 6); g.roundRect(x + w / 2 - 8, y + 71, 26, 8, 3); g.fill(); g.fillRect(x + w / 2 + 11, y + 74, 7, 18); }
  if (kind === 'fired') { pour(0.46, 2); g.fillStyle = LINE; g.save(); g.translate(x + w / 2, y + 48); g.rotate(0.25); g.fillRect(-24, 4, 48, 7); g.fillRect(-15, -26, 30, 31); g.restore(); }
  if (kind === 'retired') { pour(0.5, 2); g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 25, a = i / 10 * TAU - Math.PI / 2; g.lineTo(x + w / 2 + r * Math.cos(a), y + 48 + r * Math.sin(a)); } g.closePath(); g.fill(); g.lineWidth = 2.5; g.stroke(); }
  g.restore(); g.lineWidth = 3.2; g.strokeStyle = LINE; body(); g.stroke(); g.fillStyle = '#9fb5ae'; g.beginPath(); g.roundRect(x + 5, y - 20, w - 10, 13, 4); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x + 9, y + 20, 6, 52);
}
export function drawRoom(cv, room) {
  const W = 340, H = 224; cv.width = W * 2; cv.height = H * 2; const g = cv.getContext('2d'); g.scale(2, 2); const c = room.scenario, pe = c.infl, k = { 1979: 0.53, 2008: 0.42, 1933: 0.2, 1997: 0.5, 2001: 0.28, 1923: 0.98 }[room.id], y = H * (1 - k);
  g.fillStyle = dye(pe > 90 ? 200 : pe, 0.92); g.beginPath(); g.moveTo(0, H); for (let x = 0; x <= W + 6; x += 6) g.lineTo(x, y + Math.sin(x * 0.045 + pe) * (2 + Math.min(9, Math.max(0, pe) * 0.35))); g.lineTo(W, H); g.fill();
}
