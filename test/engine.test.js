import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { create, step, robot, replay, RS } from '../js/economy.js';
import { ROOMS, BREAKS } from '../js/rooms.js';
import * as K from '../js/checks.js';

const play = (room, policy) => {
  const S = create(room.scenario, room.seed); step(S, room.start);
  while (!S.over && S.t < room.months) { if (room.done(S)) return 'won'; step(S, policy(S)); }
  return S.over || 'late';
};
const room = id => ROOMS.find(r => r.id === id);

test('the two sets of books always agree', () => assert.ok(K.books(40).worst < 1e-12));

test('monthly output equation matches the quarterly estimate', () => {
  // Rudebusch-Svensson: y = 1.16 y(-1) - 0.25 y(-2). A shock, followed for four years.
  const q = [1, 1.16]; for (let i = 2; i < 16; i++) q.push(1.16 * q[i - 1] - 0.25 * q[i - 2]);
  const m = [1, RS.a1]; for (let i = 2; i < 48; i++) m.push(RS.a1 * m[i - 1] + RS.a2 * m[i - 2]);
  const life = (a, per) => a.reduce((s, x, i) => s + i * x, 0) / a.reduce((s, x) => s + x, 0) / per;
  assert.ok(Math.abs(life(q, 4) - life(m, 12)) < 0.35, `${life(q, 4)} ${life(m, 12)}`);
  assert.ok(Math.abs(RS.b / (1 - RS.a1 - RS.a2) - 0.10 / 0.09) < 1e-9);
  assert.ok(Math.abs(RS.w.reduce((a, b) => a + b) - 1) < 1e-9);
});

test('a higher rate lowers prices and costs jobs, slowly', () => {
  const h = K.hike(); assert.ok(h.prices < -0.2 && h.prices > -1.5, h.prices); assert.ok(h.jobsPeak > 6 && h.half > 12);
});

test('the Volcker years land near the real ones', () => {
  const v = K.volcker(JSON.parse(fs.readFileSync(new URL('../data/volcker.json', import.meta.url))).quarters);
  assert.ok(v.miss < 2.1, v.miss); assert.ok(v.missU < 2.2, v.missU);
});

test('disinflation costs about what was measured', () => { const s = K.sacrifice(); assert.ok(s.ratio > 0.8 && s.ratio < 4, s.ratio); });

test('a timid rate lets inflation go, a firm one brings it back', () => {
  const t = K.taylor(); assert.ok(t.weak.at(-1) > 6, t.weak.at(-1)); assert.ok(t.strong.at(-1) < 5, t.strong.at(-1));
});

test('printing every month ends in hyperinflation', () => { const p = K.presses(); assert.ok(p.share > 0.9 && p.median > 24 && p.median < 60); });

test('a sensible rule outlasts doing nothing, and doing nothing outlasts printing', () => {
  const s = K.styles(40); assert.ok(s.rule > s.nothing && s.nothing > s.print && s.print > s.hard, JSON.stringify(s));
});

test('the same luck gives the same history', () => {
  const S = create({}, 9), moves = [];
  while (!S.over && S.t < 80) step(S, S.t === 12 ? { rate: 6 } : S.t === 30 ? { tap: 'banks', flow: 1 } : S.t === 36 ? { flow: 0 } : undefined);
  const R = replay({}, 9, S.log, 80); assert.equal(R.lnP, S.lnP); assert.equal(R.u, S.u);
});

test('every room is lost by doing nothing and won by the right move', () => {
  const lost = { 1979: 'late', 2008: 'run', 1933: 'freeze', 1997: 'currency', 2001: 'default', 1923: 'flood' };
  const win = {
    1979: S => ({ rate: 16 }), 2008: S => ({ rate: 0, tap: 'banks', flow: S.fear > 0.02 ? 1 : 0 }), 1933: () => ({ rate: 0, tap: 'people', flow: 3 }),
    1997: () => ({ rate: 16 }), 2001: () => ({ rate: 2 }), 1923: () => ({ flow: 0, rate: 12 }),
  };
  for (const r of ROOMS) { assert.equal(play(r, () => ({})), lost[r.id], r.id); assert.equal(play(r, win[r.id]), 'won', r.id); }
});

test('every way of breaking money can happen', () => {
  const seen = new Set(); const add = (r, p) => seen.add(play(r, p));
  add(room('1979'), S => ({ rate: 25, rules: 14, tap: 'banks', flow: S.fear > 0.05 ? 1 : 0 }));
  for (const r of ROOMS) add(r, () => ({}));
  for (let s = 1; s < 60; s++) { const S = create({}, s); while (!S.over) step(S, robot(S)); seen.add(S.over); }
  for (let s = 1; s < 40 && !seen.has('depression'); s++) { const S = create({}, s); while (!S.over) step(S, { tap: 'banks', flow: -1 }); seen.add(S.over); }
  for (const b of Object.keys(BREAKS)) assert.ok(seen.has(b), b);
});
