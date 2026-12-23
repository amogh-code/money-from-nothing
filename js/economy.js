// The economy behind the glass. One step is one month.
//
// Everyday part: Rudebusch & Svensson (1999), estimated on US data 1961-1996, cut into months.
// Beliefs: the more people trust you, the more they expect your target instead of last year's prices.
// Very high inflation: Cagan (1956). People flee money, shops reprice daily, prices chase the money.
// Banks, currency, state debt and politics are our own simple rules, tuned to published results.
import { Ledger } from './ledger.js';
import { luck } from './rng.js';

export const TAPS = ['banks', 'people', 'state', 'abroad'];
export const NOTCHES = [-2, -1, -0.5, 0, 0.5, 1, 3];   // % of a year's GDP, each month

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sig = x => 1 / (1 + Math.exp(-x));
const sum = a => a.reduce((s, x) => s + x, 0);

// Rudebusch-Svensson, monthly. The two roots of their quarterly output equation are cube-rooted,
// the interest effect is scaled to the same long-run size, and so is the inflation slope.
const root = s => Math.cbrt((1.16 + s * Math.sqrt(1.16 ** 2 - 4 * 0.25)) / 2);
export const RS = (() => {
  const r1 = root(1), r2 = root(-1), a1 = r1 + r2, a2 = -r1 * r2;
  const w = [0.70, 0.70, 0.70, -0.10, -0.10, -0.10, 0.28, 0.28, 0.28, 0.12, 0.12, 0.12].map(x => x / 3);
  const lag = sum(w.map((x, j) => x * (j + 1)));
  return { a1, a2, b: 0.10 / 0.09 * (1 - a1 - a2), w, slope: 0.14 / 1.82 / 3 * lag };
})();

export const CAGAN = 5.46;           // Germany 1920-23, per month
const DEFAULTS = {
  target: 2, band: 1, rstar: 1.5, ustar: 4.5, growth: 2, worldRate: 1.5,
  rate: 3.5, infl: 2, y: 0, trust: 80, patience: 75, rules: 8, pass: 0.05,
  tax: 30, deficit: 0.3, boom: 0, risk: 0.2, fear: 0, noise: 0.55, events: 1, flight: 0, flightMonths: 0,
  books: { D: 104, L: 90, Bb: 15, Bp: 37, Bc: 8, R: 10, G: 1.5, F: 12, W: 4 },
};

export function create(scenario = {}, seed = 1) {
  const c = { ...DEFAULTS, ...scenario, books: { ...DEFAULTS.books, ...scenario.books } };
  const m = Math.log(1 + c.infl / 100) / 12;
  const S = {
    c, seed, t: 0, over: null,
    lnP: 0, dp: Array(24).fill(m), pi12: c.infl, piM: (Math.exp(m) - 1) * 100, pe: c.infl, fast: m,
    y: c.y, y1: c.y, u: unemployment(c, c.y), pot: 100, potAtStart: 100,
    rate: c.rate, eff: Array(12).fill(c.eff ?? c.rate), rules: c.rules, tap: 'people', flow: 0,
    trust: c.trust, patience: c.patience, supply: 0, habit: 0,
    loanRate: c.rate + 2.2, coupon: c.coupon ?? c.rate + 1, bankCoupon: c.coupon ?? c.rate + 1, long: c.rate + 1,
    boom: c.boom, mom: c.crashed ? -2.8 : 0, crash: !!c.crashed, risk: c.risk, fear: c.fear, k: 0, short: 0, dry: 0, sick: 0,
    q: 0, lnE: Array(13).fill(0), arrears: 0, strike: 0, premium: 0, freeze: 0,
    ask: null, event: null, shocks: [], flex: 0, x: 0,
    lnK: 0, Bc0: 0, why: {}, flows: {}, log: [], hist: [], rescued: 0,
  };
  S.book = new Ledger(c.books);
  S.flex = S.burnt = flexible(m);
  S.lnK = Math.log(S.book.money / 100) + CAGAN * Math.max(0, m - 0.004) + 0.15 * (1 - S.flex) * Math.log((0.5 + c.rate) / (0.5 + c.rstar + c.target));
  S.Bc0 = S.book.Bc;
  yields(S, 100 * S.book.debt / nominal(S), 0); S.q = c.q ?? pull(S, 0);                 // start from rest
  S.coupon = S.bankCoupon = c.coupon ?? S.long;
  bankHealth(S); record(S);
  return S;
}

function unemployment(c, y) { return clamp(c.ustar - 0.5 * Math.max(y, -8) - 0.9 * Math.min(0, y + 8), 1.2, 60); }
export const nominal = S => Math.exp(S.lnP) * S.pot * (1 + S.y / 100);

// How much of the country reprices at once, from the pace of prices per month.
const flexible = p => 1 - Math.exp(-((Math.max(0, p - 0.008) / 0.03) ** 1.3));

// What the state pays to borrow, and how hard money pulls towards or away from the country.
function yields(S, debt, ease) {
  const c = S.c;
  S.premium = (0.05 * Math.max(0, debt - 80) * (1.4 - S.trust / 100) + 0.09 * Math.max(0, 50 - S.trust) * Math.min(1.5, debt / 60)) * (c.premium ?? 1);
  S.strike = clamp((S.premium - 4.5) / 3, 0, 1);
  const believed = S.trust / 100 * c.target + (1 - S.trust / 100) * Math.min(S.pi12, 60);
  S.long = Math.max(0.1, 0.4 * S.rate + 0.6 * (c.rstar + believed) + 0.8 - 0.25 * ease + S.premium);
}
const pull = (S, flight) => -2.2 * clamp(S.rate - S.pi12 - S.c.worldRate, -15, 12) + 0.8 * Math.max(0, 65 - S.trust) * (1 - S.flex) + flight + 1.5 * S.premium;

function bankHealth(S) {
  const b = S.book;
  const paper = (1 - S.flex) * Math.max(0, 5.5 * (S.long - S.bankCoupon) / 100) * (b.Bb + 0.25 * b.L);   // bonds bought when rates were lower
  S.paper = paper; S.k = 100 * (b.bankEquity - paper) / Math.max(1e-9, b.bankAssets);
}

// Things that happen to you. Rates are per month.
const EVENTS = {
  oil: { p: 0.018, hit: (S, z) => S.shocks.push({ k: 'supply', x: 3 + 4 * z, t: 7 }) },
  harvest: { p: 0.012, hit: (S, z) => S.shocks.push({ k: 'supply', x: 3 + 4 * z, t: 5 }) },
  virus: { p: 0.004, hit: (S, z) => S.shocks.push({ k: 'demand', x: -(0.8 + 0.6 * z), t: 3 }, { k: 'demand', x: 0.5, t: 3, wait: 5 }, { k: 'supply', x: 3 + 2 * z, t: 12, wait: 8 }, { k: 'deficit', x: 5, t: 12 }) },
  boom: { p: 0.012, hit: (S, z) => { S.risk = Math.min(1.4, S.risk + 0.5); S.mom += 0.6 + z * 0.6; } },
  scandal: { p: 0.010, hit: (S, z) => { S.fear = Math.max(S.fear, 0.12 + 0.2 * z); } },
  election: { p: 0.014, hit: S => S.shocks.push({ k: 'deficit', x: 3, t: 12 }) },
  flight: { p: 0.012, hit: (S, z) => S.shocks.push({ k: 'flight', x: 8 + 16 * z, t: 9 }) },
  slump: { p: 0.012, hit: (S, z) => S.shocks.push({ k: 'demand', x: -(0.22 + 0.25 * z), t: 6 }) },
};

export function step(S, ctl) {
  if (S.over) return S;
  const c = S.c, b = S.book, z = luck(S.seed, S.t), f = {};
  if (ctl) for (const k of ['rate', 'tap', 'flow', 'rules']) if (ctl[k] !== undefined && ctl[k] !== S[k]) { S[k] = ctl[k]; S.log.push({ t: S.t, k, v: ctl[k] }); }
  S.t++; S.event = null;
  const N = nominal(S), pct = N / 100, mon = 1 / 1200;

  // --- luck ---
  let supply = 0, demand = 0, extraDeficit = 0, flight = 0;
  if (c.events && S.t > (c.quiet ?? 10)) {
    let r = z.event; const speed = c.events * (1 + S.t / 120);
    for (const [name, e] of Object.entries(EVENTS)) { r -= e.p * speed; if (r < 0) { e.hit(S, z.size); S.event = name; break; } }
  }
  if (S.t <= c.flightMonths) flight += c.flight;
  for (const s of S.shocks) {
    if (s.wait > 0) { s.wait--; continue; } s.t--;
    if (s.k === 'supply') supply += s.x; if (s.k === 'demand') demand += s.x; if (s.k === 'deficit') extraDeficit += s.x; if (s.k === 'flight') flight += s.x;
  }
  S.shocks = S.shocks.filter(s => s.t > 0);
  S.supply += 0.6 * (supply - S.supply);

  // --- the state asks for a favour ---
  if (S.ask) {
    S.ask.left--;
    if (S.tap === 'state' && S.flow > 0) S.ask.got += S.flow;
    if (S.ask.got >= S.ask.need) { S.patience = Math.min(100, S.patience + 22); S.ask = null; S.event = S.event || 'thanks'; }
    else if (S.ask.left <= 0) { S.patience -= 12; S.trust = Math.min(100, S.trust + 3); S.ask = null; S.event = S.event || 'refused'; }
  } else if (c.events && S.t > 14 && z.kind < 0.045) S.ask = { need: 3, got: 0, left: 10 };

  // --- the tap ---
  const m = S.flow * pct; let gift = 0, toState = 0, qe = 0;
  f.tap = S.flow;
  const drain = Math.max(m, -Math.max(0, b.R - 0.005 * b.D));                 // can't take out more than the banks hold
  if (m && S.tap === 'people') { if (m > 0) { b.gift(m); gift = S.flow; } else b.buyFromPeople(drain); }
  if (m && S.tap === 'state') { const x = Math.max(m, -Math.max(0, b.G)); b.buyFromState(x); toState = S.flow; }
  if (m && S.tap === 'abroad') b.buyForeign(m > 0 ? m : -Math.min(-drain, Math.max(0, b.F * b.E)));
  if (m && S.tap === 'banks') {
    if (m > 0) {
      const lend = S.fear > 0.12 ? m : 0, buy = m - lend; b.emergency(lend);
      const fromBanks = Math.min(buy, Math.max(0, b.Bb - 0.4 * c.books.Bb * pct)); b.buyFromBanks(fromBanks); b.buyFromPeople(buy - fromBanks);
    } else { const back = Math.min(-drain, b.A); b.emergency(-back); b.buyFromPeople(drain + back); }
    qe = S.flow;
  }

  // --- rates and currency ---
  // Once prices have raced, people look at the last three months, not the last year. It fades slowly.
  S.burnt = Math.max(S.flex, S.burnt * 0.93); const lately = 400 * (S.dp[21] + S.dp[22] + S.dp[23]);
  S.now = (1 - S.burnt) * S.pi12 + S.burnt * lately;
  const real = S.rate - S.now, held = 100 * (b.Bc / N - S.Bc0 / 100);
  const ease = held > 0 ? 6 * (1 - Math.exp(-held / 27)) : held * 0.12;     // about 2 points for 10% of GDP, then less and less
  const debt = 100 * b.debt / N;
  yields(S, debt, ease);
  const spread = 0.9 * Math.max(0, S.rules + 0.5 - S.k) * 0.5 + 5 * S.fear + 0.4 * S.premium;
  S.eff.push(S.rate - ease + Math.min(9, spread)); S.eff.shift();

  let dq = 0.25 * (pull(S, flight) - S.q) + 1.0 * c.noise * z.q;
  if (S.tap === 'abroad') dq += 1.6 * (m > 0 || b.F > 0 ? S.flow : 0);
  S.q += dq;

  // --- banks ---
  const L = b.L, gapLoose = clamp(S.rate - ease - S.now - c.rstar, -8, 12);
  S.loanRate += (S.rate + 2.2 + Math.min(6, spread) - S.loanRate) / 24;
  S.bankCoupon += (S.long - S.bankCoupon) / 48; S.coupon += (S.long - S.coupon) / 72;
  b.peopleToBanks(S.loanRate * mon * L);
  b.peopleToBanks(-Math.max(0, 0.6 * S.rate - 0.3) * mon * b.D);
  b.centralToBanks(S.rate * mon * b.R - (S.rate + 0.5) * mon * b.A);
  b.stateToBanks(S.coupon * mon * b.Bb);
  b.peopleToBanks(-2.6 * mon * L);
  const lossRate = 0.5 + 0.25 * Math.max(0, S.u - c.ustar - 0.5) + 0.07 * Math.max(0, -S.boom) + 0.15 * Math.max(0, clamp(real, 0, 15) - 4);
  b.writeOff(lossRate * mon * L);
  bankHealth(S);
  const extra = b.bankEquity - (S.rules + 2) / 100 * b.bankAssets;
  if (extra > 0) b.peopleToBanks(-extra * 0.12);                            // profits paid out
  const squeeze = Math.min(25, 3.5 * Math.max(0, S.rules + 0.5 - S.k) + 40 * S.fear);
  const want = c.growth + clamp(S.now, -5, 400) - 1.2 * gapLoose + 0.3 * S.y + 0.8 * clamp(S.mom, -3, 3) + 2 * S.risk - squeeze;
  const due = L / 96, fresh = Math.max(0, due + want * mon * L);
  b.repay(due); b.lend(fresh);
  f.lend = 100 * fresh / N; f.repay = 100 * due / N; f.squeeze = squeeze;

  // --- a run ---
  const weak = sig((3.0 - S.k) / 0.6);
  if (z.rumour < 0.004 + 0.12 * weak) S.fear = Math.max(S.fear, 0.2 + 0.2 * weak);
  let cover = 0; S.short = 0;
  if (S.fear > 0.02) {
    const run = 0.10 * S.fear ** 2 * b.D, spare = Math.max(0, b.R - 0.03 * b.D), paid = Math.min(run, spare);
    b.withdraw(paid); S.short = 100 * (run - paid) / N; f.run = 100 * run / N;
    cover = qe > 0 ? clamp(qe / 1 , 0, 1) : 0;
    if (S.short > 0) b.writeOff(0.25 * (run - paid));                       // selling in a hurry
    S.fear = clamp(S.fear + S.fear * (1 - S.fear) * (0.15 + 0.75 * weak) + (S.short > 0 ? 0.06 : 0) - S.fear * (0.62 * cover + 0.22 * (1 - weak) + (b.R > 0.12 * b.D ? 0.08 : 0)), 0, 1);
  } else { b.withdraw(-0.04 * Math.max(0, b.C)); S.fear = 0; }
  S.dry = S.fear > 0.85 && S.short > 0 ? S.dry + 1 : 0;
  if (S.k < 1.5) S.sick++; else S.sick = 0;
  if (S.sick > 5 && debt < 170 && S.strike < 0.5 && S.fear < 0.8) {          // the state buys the banks
    b.rescueBanks(Math.max(0, (S.rules + 1.5 - S.k) / 100 * b.bankAssets)); S.sick = 0; S.rescued++; S.patience -= 12; S.trust -= 4; S.event = 'rescue';
  }
  bankHealth(S);

  // --- homes and shares ---
  const calm = Math.abs(S.y) < 3 && S.fear < 0.05 && !S.crash;
  S.risk = clamp(S.risk + (calm ? 0.012 : -0.02), -1, 1.4);
  S.mom = 0.9 * S.mom + 0.1 * (-0.25 * gapLoose - 0.03 * S.boom + 0.6 * S.risk) + 0.12 * c.noise * z.h;
  if (!S.crash && S.boom > 20 && S.mom < -0.25) { S.crash = true; S.risk = -1; S.event = 'crash'; S.fear = Math.max(S.fear, 0.1); }
  if (S.crash) { S.mom = -2.8; if (S.boom < -8) { S.crash = false; S.mom = 0; } }
  S.boom += S.mom;

  // --- the state ---
  if (toState > 0) S.habit = Math.min(12, S.habit + 0.10 * toState); else S.habit *= 0.985;
  const late = Math.exp(-2 * Math.max(0, S.dp[23] - 0.003));                 // taxes arrive late, worth less
  const cut = S.arrears > 0 ? Math.min(14, S.arrears * 1.1) : 0;
  const structural = c.deficit + S.habit + extraDeficit - cut;
  const taxes = c.tax / 100 * N / 12 * late, spend = (c.tax + structural - 0.45 * S.y) / 100 * N / 12;
  b.taxes(taxes);
  const interest = S.coupon * mon * b.Bp; b.spending(Math.max(0, spend) + interest);
  if (b.Z) b.foreignInterest(0.05 / 12 * b.Z * b.E);
  const profit = S.coupon * mon * b.Bc + (S.rate + 0.5) * mon * b.A - S.rate * mon * b.R; if (profit > 0) b.centralToState(profit);
  let spree = 0; const cushion = 1.5 * pct;
  if (b.G > cushion) { spree = 0.35 * (b.G - cushion); b.spending(spree); }
  let need = cushion - b.G;
  if (need > 0) { const sold = need * (1 - S.strike); b.sellToBanks(0.3 * sold); b.sellToPeople(0.7 * sold); }
  if (b.G < 0.2 * pct) { S.arrears++; if (b.G < 0) { const owed = -b.G; b.taxes(owed); } } else S.arrears = Math.max(0, S.arrears - 0.5);
  f.tax = 100 * taxes / N; f.spend = 100 * (spend + spree) / N;

  // --- demand and jobs ---
  const gap = clamp(sum(S.eff) / 12 - S.now - c.rstar, -7, 24);
  const p3 = (S.dp[21] + S.dp[22] + S.dp[23]) / 3;
  const e = 0.25 * c.noise * z.y + demand + 0.15 * gift + 0.15 * 100 * spree / N + 0.012 * (structural - c.deficit)
    + 0.0009 * clamp(S.boom, -30, 50) + 0.0012 * clamp(S.q, -30, 40) - 0.012 * Math.min(squeeze, 25) * 0.6 - 0.45 * S.fear ** 2
    - 0.012 * Math.min(cut, 14) + 0.0006 * 100 * clamp(S.x, -0.2, 0.5) - 0.03 * Math.sqrt(Math.max(0, p3 * 100 - 3))
    - 0.05 * Math.max(0, 25 - S.trust) / 25;
  const y = clamp(RS.a1 * S.y + RS.a2 * S.y1 - RS.b * gap + e, -45, 12);
  S.y1 = S.y; S.y = y; S.pot *= 1 + c.growth * mon;
  S.u += 0.4 * (unemployment(c, y) - S.u);

  // --- prices ---
  const back = (1 - S.burnt) * 1200 * RS.w.reduce((s, w, j) => s + w * S.dp[23 - j], 0) + S.burnt * lately;
  const trend = S.trust / 100 * c.target + (1 - S.trust / 100) * back;
  const heat = RS.slope * Math.max(y, -3) + 0.06 * Math.min(0, y + 3) + 0.2 * Math.max(0, y - 2) ** 2;
  const imports = 12 * c.pass * (1 + S.flex) * dq;
  const sticky = (trend + heat + imports + S.supply + 0.8 * c.noise * z.p) / 1200;
  // Once prices race, people watch the press: when it stops, they stop fleeing (Sargent 1982).
  const press = clamp(S.flow, 0, 1);
  S.fast += 0.4 * (S.dp[23] * (1 - 0.8 * S.flex * (1 - press)) - S.fast);
  const flee = (1 - S.trust / 100) * S.fast + S.trust / 100 * c.target / 1200;
  const n2 = Math.exp(S.lnP) * S.pot * (1 + S.y / 100);
  const wantMoney = S.lnK - CAGAN * Math.max(0, flee - 0.004) - 0.15 * (1 - S.flex) * Math.log((0.5 + S.rate) / (0.5 + c.rstar + c.target));
  S.x = Math.log(b.money / n2) - wantMoney;
  S.flex = flexible(p3);
  const chase = flee + 0.35 * S.x + 0.3 * S.supply / 1200;
  const dp = (1 - S.flex) * sticky + S.flex * chase;
  S.why = { belief: trend, heat: (1 - S.flex) * heat, abroad: imports, luck: S.supply, flood: S.flex * chase * 1200 };
  S.lnP += dp; S.dp.push(dp); S.dp.shift();
  S.pi12 = (Math.exp(sum(S.dp.slice(12))) - 1) * 100; S.piM = (Math.exp(dp) - 1) * 100; S.pe = (1 - S.flex) * trend + S.flex * flee * 1200;
  S.lnK += 0.02 * (1 - S.flex) * (Math.log(b.money / n2) - S.lnK);
  S.lnE.push(S.lnE[12] + dq / 100 + dp - 0.02 / 12); S.lnE.shift(); b.reprice(Math.exp(S.lnE[12]));
  b.trade(clamp(0.0012 * S.q - 0.002 * S.y, -0.01, 0.02) * n2 / 12);

  // --- trust and patience ---
  const off = Math.min(S.pi12, S.now) - c.target, miss = Math.max(0, Math.abs(off) - c.band);
  let dT = miss ? -(off > 0 ? 0.3 : 0.16) * Math.min(miss, 14) : 1.1 * (1 - S.trust / 100);
  if (off > 1 && S.rate - S.pi12 > 1) dT += 0.9;                              // seen to be serious
  if (S.flex > 0.05 && S.flow <= 0 && S.piM < S.hist[S.hist.length - 1].piM + 1) dT = Math.max(dT, 1.5 + (S.rate > S.now ? 1.5 : 0));            // the printing has stopped
  if (gift > 0) dT -= gift * (off > -0.7 ? 0.9 : 0.1);
  if (toState > 0) dT -= 1.3 * toState;
  if (qe > 0 && off > 2) dT -= 0.3 * qe;
  S.trust = clamp(S.trust + dT, 1, 98);
  const angry = Math.min(4.5, Math.max(0, S.u - c.ustar - 1) * 0.9) + Math.min(4, Math.max(0, real - 3)) * 0.3 + Math.min(2.5, 0.25 * Math.max(0, Math.abs(off) - 2));
  S.patience = clamp(S.patience + (1.0 - angry) * (c.politics ?? 1), 0, 100);

  // --- has something broken? ---
  S.freeze = S.pi12 < -1 && S.rate <= 1 ? S.freeze + 1 : Math.max(0, S.freeze - 2);
  const fall = S.lnE[12] - S.lnE[0], prices = sum(S.dp.slice(12));
  if (S.piM >= 50) S.over = 'flood';
  else if (S.dry >= 2 || S.k < -6) S.over = 'run';
  else if (fall > 0.6 && fall - prices > 0.4 && S.flex < 0.3) S.over = 'currency';
  else if (S.arrears >= 7 && debt > 25) S.over = 'default';
  else if (S.u >= 20) S.over = 'depression';
  else if (S.freeze >= 18) S.over = 'freeze';
  else if (S.patience <= 0) S.over = 'fired';
  else if (S.t >= 288) S.over = 'retired';
  S.flows = f; record(S);
  return S;
}

function record(S) {
  const N = nominal(S);
  S.hist.push({ t: S.t, pi: S.pi12, piM: S.piM, u: S.u, rate: S.rate, trust: S.trust, y: S.y, k: S.k, fear: S.fear, q: S.q, debt: 100 * S.book.debt / N, boom: S.boom, patience: S.patience, tap: S.tap, flow: S.flow, event: S.event, lnP: S.lnP, money: 100 * S.book.money / N });
}

// A plain rule in the governor's chair: Taylor (1993), plus Bagehot (1873) when banks are in trouble.
export function robot(S) {
  const c = S.c, want = c.rstar + S.pi12 + 0.5 * (S.pi12 - c.target) + 0.5 * S.y;
  const ctl = { rate: clamp(Math.round(want * 4) / 4, 0, 25), rules: S.rules, tap: 'banks', flow: 0 };
  if (S.fear > 0.12) ctl.flow = 1; else if (want < -1 && S.pi12 < c.target) ctl.flow = 1; else if (S.book.A > 0.5) ctl.flow = -0.5;
  return ctl;
}

// Plays a list of decisions against the same luck.
export function replay(scenario, seed, log, months = 288, from = {}) {
  const S = create(scenario, seed); const ctl = { ...from }; let i = 0;
  const sorted = [...log].sort((a, b) => a.t - b.t);
  while (!S.over && S.t < months) { while (i < sorted.length && sorted[i].t <= S.t) { ctl[sorted[i].k] = sorted[i].v; i++; } step(S, ctl); }
  return S;
}
