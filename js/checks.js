// The engine marks its own homework, in front of you. Used by check.html and by the tests.
import { create, step, robot, replay } from './economy.js';
import { ROOMS } from './rooms.js';

const calm = { events: 0, noise: 0, politics: 0 };

// 1. The two sets of books, over many whole games with random decisions.
export function books(games = 40) {
  let worst = 0, months = 0;
  for (let g = 1; g <= games; g++) {
    const S = create({}, g); let r = g * 7919;
    while (!S.over) {
      r = (r * 48271) % 2147483647;
      const move = S.t % 6 === 0 ? { rate: r % 12, tap: ['banks', 'people', 'state', 'abroad'][r % 4], flow: [-1, -0.5, 0, 0, 0.5, 1][r % 6] } : undefined;
      step(S, move); worst = Math.max(worst, S.book.error()); months++;
    }
  }
  return { games, months, worst };
}

// 2. Raise the rate by one point for a year, and compare with not doing it.
export function hike(points = 1, length = 24, trust = 30) {
  const go = up => { const S = create({ ...calm, trust }, 1), p = []; for (let i = 0; i < 60; i++) { step(S, { rate: 3.5 + (i < length ? up : 0) }); p.push([S.lnP, S.y, S.u]); } return p; };
  const a = go(0), b = go(points), path = a.map((x, i) => 100 * (b[i][0] - x[0])), jobs = a.map((x, i) => b[i][2] - x[2]);
  return { path, jobs, prices: Math.min(...path), jobsPeak: jobs.indexOf(Math.max(...jobs)) + 1, half: path.findIndex(x => x < Math.min(...path) / 2) + 1 };
}

// 3. The real American interest rate, 1979 to 1985, fed into this economy.
// Two dials were fitted: how much people trusted the Fed (28 of 100) and the size of the 1979 oil shock.
export function volcker(quarters) {
  const s = quarters.findIndex(q => q[0] === 1979 && q[1] === 3);
  const S = create({ ...calm, infl: quarters[s][2], trust: 28, rate: quarters[s][3] + 1.5, ustar: 6, rstar: 2, books: ROOMS[0].scenario.books }, 1);
  S.shocks.push({ k: 'supply', x: 8, t: 6 });
  const out = [{ when: 1979.5, ours: S.pi12, real: quarters[s][2], u: S.u, realU: quarters[s][4], rate: S.rate }];
  for (let q = 1; q <= 25; q++) {
    const Q = quarters[s + q]; for (let m = 0; m < 3; m++) step(S, { rate: Q[3] + 1.5 });
    out.push({ when: Q[0] + (Q[1] - 1) / 4, ours: S.pi12, real: Q[2], u: S.u, realU: Q[4], rate: S.rate });
  }
  const rms = (a, b) => Math.sqrt(out.slice(1).reduce((t, o) => t + (o[a] - o[b]) ** 2, 0) / 25);
  return { path: out, miss: rms('ours', 'real'), missU: rms('u', 'realU'), peakU: Math.max(...out.map(o => o.u)), realPeakU: Math.max(...out.map(o => o.realU)) };
}

// 4. What a point of inflation costs in lost output, in years of 1% of GDP.
export function sacrifice() {
  const r = ROOMS[0], S = create({ ...r.scenario, noise: 0, politics: 0 }, 1); let lost = 0;
  while (S.pi12 > 4 && S.t < 90) { step(S, { rate: S.t < 3 ? 13 : 16 }); lost -= Math.min(0, S.y) / 12; }
  return { ratio: lost / (11 - S.pi12), months: S.t };
}

// 5. Keep the rate below inflation, or above it, after the same push.
export function taylor() {
  const go = k => { const S = create({ ...calm, trust: 10, infl: 6, rate: 7.5 }, 1); while (!S.over && S.t < 96) step(S, { rate: Math.max(0, 3.5 + k * (S.pi12 - 2)) }); return S.hist.map(h => h.pi); };
  return { weak: go(0.5), strong: go(1.5) };
}

// 6. Print 1% of a year's output for people every month, and count.
export function presses(seeds = 30) {
  const t = []; for (let s = 1; s <= seeds; s++) { const S = create({}, s); while (!S.over) step(S, { tap: 'people', flow: 1 }); if (S.over === 'flood') t.push(S.t); }
  t.sort((a, b) => a - b); return { share: t.length / seeds, median: t[t.length >> 1] };
}

// How long different governors last on the same sixty lives.
export function styles(seeds = 60) {
  const run = f => { const t = []; for (let s = 1; s <= seeds; s++) { const S = create({}, s); while (!S.over) step(S, f(S)); t.push(S.t); } return t.sort((a, b) => a - b)[seeds >> 1]; };
  return { nothing: run(() => ({})), rule: run(robot), print: run(() => ({ tap: 'people', flow: 1 })), hard: run(() => ({ rate: 15 })) };
}
export { replay };
