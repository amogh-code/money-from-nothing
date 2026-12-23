// Small seeded random numbers, so the same seed always brings the same luck.
export function rng(seed) {
  let a = seed >>> 0;
  const u = () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return { u, n: () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u()) };
}
// Luck for one month never depends on what the player did, so terms can be replayed and compared.
export function luck(seed, t) {
  const r = rng((seed ^ Math.imul(t + 1, 0x9E3779B1)) >>> 0); r.u();
  return { y: r.n(), p: r.n(), q: r.n(), h: r.n(), event: r.u(), kind: r.u(), size: r.u(), rumour: r.u() };
}
