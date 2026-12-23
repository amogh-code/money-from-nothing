import * as K from './checks.js';
import { dye, LINE } from './scene.js';
const $ = id => document.getElementById(id), INK = '#2034c8';
function sheet(id) { const c = $(id), D = Math.min(2, devicePixelRatio || 1), W = c.clientWidth, H = c.clientHeight; c.width = W * D; c.height = H * D; const g = c.getContext('2d'); g.scale(D, D); g.lineJoin = g.lineCap = 'round'; g.font = '600 14px Cabin'; g.fillStyle = LINE; return { g, W, H }; }
function lines(id, sets, { x0 = 40, x1 = 84, lo, hi, marks = [], unit = '', years }) {
  const { g, W, H } = sheet(id), n = sets[0].v.length - 1, X = i => x0 + (W - x0 - x1) * i / n, Y = v => 10 + (H - 38) * (hi - v) / (hi - lo); g.lineWidth = 1; g.strokeStyle = 'rgba(22,48,47,.22)'; g.textAlign = 'right';
  for (const m of marks) { g.beginPath(); g.moveTo(x0, Y(m)); g.lineTo(W - x1, Y(m)); g.stroke(); g.fillText(m + unit, x0 - 7, Y(m) + 5); } g.textAlign = 'center'; for (const [i, t] of years) g.fillText(t, X(i), H - 5);
  let used = []; for (const s of sets) { g.strokeStyle = s.c; g.lineWidth = s.w || 3.4; g.setLineDash(s.dash || []); g.beginPath(); s.v.forEach((v, i) => i ? g.lineTo(X(i), Y(v)) : g.moveTo(X(i), Y(v))); g.stroke(); g.setLineDash([]); let y = Y(s.v[n]) + 5; for (const u of used) if (Math.abs(u - y) < 17) y = u + (y >= u ? 17 : -17); used.push(y); g.fillStyle = s.c; g.textAlign = 'left'; g.fillText(s.n, W - x1 + 8, y); g.fillStyle = LINE; }
}
function bars(id, rows, max, unit) { const { g, W, H } = sheet(id), h = H / rows.length; rows.forEach(([n, v, c], i) => { const y = i * h + h * 0.16, w = (W - 220) * v / max; g.fillStyle = c; g.beginPath(); g.roundRect(134, y, w, h * 0.66, 5); g.fill(); g.fillStyle = LINE; g.textAlign = 'right'; g.fillText(n, 124, y + h * 0.33 + 5); g.textAlign = 'left'; g.fillText(unit(v), 142 + w, y + h * 0.33 + 5); }); }
const say = (id, t, ok = true) => { const e = $('c-' + id); e.textContent = t; e.classList.toggle('off', !ok); return ok; };
const rest = () => new Promise(r => setTimeout(r, 20)), yrs = m => m >= 24 ? `${(m / 12).toFixed(1)} years` : `${m} months`;

async function run() {
  await document.fonts.ready; const ok = [];
  const v = K.volcker((await (await fetch('data/volcker.json')).json()).quarters);
  const drawV = () => lines('volcker', [{ n: 'Real', v: v.path.map(o => o.real), c: LINE }, { n: 'This game', v: v.path.map(o => o.ours), c: INK }], { lo: 0, hi: 16, marks: [0, 5, 10, 15], unit: '%', years: [2, 6, 10, 14, 18, 22].map(i => [i, 1979.5 + i / 4]) }); drawV();
  ok.push(say('volcker', `Fed the real American interest rates, prices land within ${v.miss.toFixed(1)} points on average. Unemployment peaks at ${v.peakU.toFixed(1)}%. The real peak was ${v.realPeakU}%.`, v.miss < 2.5)); await rest();
  const h = K.hike(), drawH = () => lines('hike', [{ n: 'Prices', v: h.path, c: INK }, { n: 'Jobless', v: h.jobs, c: LINE, dash: [2, 7] }], { lo: -1, hi: 0.4, marks: [-0.9, -0.5, 0], unit: '%', years: [[12, 'Year 2'], [24, 'Year 3'], [36, 'Year 4'], [48, 'Year 5']] }); drawH();
  ok.push(say('hike', `Held for two years, it leaves prices ${Math.abs(h.prices).toFixed(1)}% lower. The average of 67 studies is 0.9%. Right direction, too gentle.`, false)); await rest();
  const t = K.taylor(), drawT = () => lines('taylor', [{ n: 'Timid', v: t.weak, c: dye(20) }, { n: 'Firm', v: t.strong, c: INK }], { lo: 0, hi: 8, marks: [0, 2, 4, 6, 8], unit: '%', years: [[24, 'Year 3'], [48, 'Year 5'], [72, 'Year 7']] }); drawT();
  ok.push(say('taylor', 'Raise interest by less than prices rise, and prices stay high. By more, and they come home.', t.weak.at(-1) > 5 && t.strong.at(-1) < 3)); await rest();
  const s = K.sacrifice(), drawS = () => bars('sacrifice', [['Rich countries', 1.4, '#7b958f'], ['America, 1980s', 1.8, LINE], ['This game', +s.ratio.toFixed(1), INK]], 3, x => x + '% of a year'); drawS();
  ok.push(say('sacrifice', 'What the country gives up to bring prices down by one point.', s.ratio > 0.8 && s.ratio < 3)); await rest();
  const b = K.books(60); $('n-books').textContent = '¤0'; ok.push(say('books', `missing after ${b.months.toLocaleString('en-US')} months of random decisions in ${b.games} games.`, b.worst < 1e-10)); await rest();
  const y = K.styles(60), drawY = () => bars('styles', [['Free money', y.print, dye(60)], ['15% interest', y.hard, '#7b958f'], ['Does nothing', y.nothing, LINE], ['A plain rule', y.rule, INK]], y.rule * 1.08, yrs); drawY();
  ok.push(say('styles', 'The middle result of 60 lives each. The rule is Taylor’s, from 1993, plus lending to banks in a panic.', y.rule > y.nothing && y.nothing > y.print));
  $('score').textContent = `${ok.filter(Boolean).length} of ${ok.length} hold. One is only half right.`; document.body.dataset.done = 1;
  addEventListener('resize', () => { drawV(); drawH(); drawT(); drawS(); drawY(); });
}
run();
