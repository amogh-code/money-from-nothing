// Six real rooms to walk into, each with one thing to put right.
// Starting numbers are rounded from history; the economy that follows is the model's, not a re-enactment.
const quiet = { events: 0, noise: 0.35 };

export const ROOMS = [
  {
    id: '1979', place: 'America', say: 'Cool it down.', fix: 'Below 4%', months: 60, seed: 11,
    start: { rate: 10 }, 
    scenario: { ...quiet, infl: 11, trust: 12, rate: 10, y: 1, ustar: 6, politics: 0.55, boom: 4, risk: 0,
      books: { D: 66, L: 55, Bb: 9, Bp: 14, Bc: 5, R: 9, G: 1, F: 2, W: 2 } },
    done: S => S.t > 6 && S.pi12 < 4, progress: S => (11 - S.pi12) / 7,
    learned: 'High rates cure inflation. The price is jobs.', real: 'Volcker took rates to 20%. Unemployment hit 10.8%.',
  },
  {
    id: '2008', place: 'Everywhere', say: 'Save the banks.', fix: 'No panic', months: 40, seed: 5,
    start: { rate: 2 },
    scenario: { ...quiet, infl: 3.5, trust: 82, rate: 2, y: -0.5, politics: 0.5, boom: 14, risk: -0.8, fear: 0.34, crashed: true,
      books: { D: 110, L: 104, Bb: 8, Bp: 40, Bc: 6, R: 4, G: 1.5, F: 3, W: 2 } },
    done: S => S.t > 6 && S.fear < 0.02 && !S.crash && S.k > 5, progress: S => 1 - S.fear * 1.6 - Math.max(0, 5 - S.k) * 0.08,
    learned: 'A bank with no cash needs your tap. A bank with no worth needs a rescue.', real: 'Central banks lent, then states bought the banks.',
  },
  {
    id: '1933', place: 'America', say: 'Thaw it out.', fix: 'Out of work below 12', months: 30, seed: 8,
    start: { rate: 0 },
    scenario: { ...quiet, infl: -6, trust: 35, rate: 0, y: -17, ustar: 5, politics: 0.12, boom: -7, risk: -0.6, deficit: 0,
      books: { D: 82, L: 68, Bb: 14, Bp: 20, Bc: 5, R: 9, G: 1, F: 5, W: 2 } },
    done: S => S.u < 12 && S.pi12 > 0, progress: S => (19 - S.u) / 7,
    learned: 'At zero, rates stop working. Money in pockets still does.', real: 'One in four had no work. Prices had fallen by a quarter.',
  },
  {
    id: '1997', place: 'Thailand', say: 'Hold the currency.', fix: '18 months', months: 60, seed: 3,
    start: { rate: 6 },
    scenario: { ...quiet, infl: 5, trust: 60, rate: 6, y: 1, target: 3, growth: 4, rstar: 2.5, worldRate: 2.5, pass: 0.07, politics: 0.4, flight: 62, flightMonths: 11, boom: 10, risk: -0.4,
      books: { D: 95, L: 98, Bb: 4, Bp: 8, Bc: 2, R: 10, G: 1.5, F: 11, W: -30 } },
    done: S => S.t >= 18, progress: S => S.t / 18,
    learned: 'Money runs to where it is paid and trusted.', real: 'Thailand ran out of dollars. The baht lost half its value.',
  },
  {
    id: '2001', place: 'Argentina', say: 'Keep the state alive.', fix: '24 months', months: 60, seed: 4,
    start: { rate: 10 },
    scenario: { ...quiet, infl: -1, trust: 40, rate: 10, y: -5, ustar: 9, politics: 0.3, deficit: 5, premium: 2.5, boom: -4, risk: -0.5,
      books: { D: 28, C: 4, L: 22, Bb: 7, Bp: 34, Bc: 4, R: 5, G: 1, F: 8, W: 6, Z: 30 } },
    done: S => S.t >= 24 && S.arrears < 1, progress: S => S.t / 24,
    learned: 'A state breaks when nobody will lend to it. Cheap money buys time.', real: 'Argentina locked bank accounts at $250 a week, then stopped paying.',
  },
  {
    id: '1923', place: 'Germany', say: 'Stop the presses.', fix: '6 calm months', months: 60, seed: 2,
    start: { rate: 8, tap: 'state', flow: 3 },
    scenario: { ...quiet, infl: 220, trust: 8, rate: 8, y: -1, politics: 0.25, deficit: 8, tax: 22, boom: 0, risk: -0.5,
      books: { D: 24, C: 6, L: 20, Bb: 3, Bp: 3, Bc: 14, R: 6, G: 1, F: 2, W: 2 } },
    done: S => S.t > 6 && S.hist.slice(-6).every(h => h.piM < 3), progress: S => S.hist.slice(-6).filter(h => h.piM < 3).length / 6,
    learned: 'When the state lives off the tap, stopping hurts. Not stopping hurts more.', real: 'In November 1923 prices doubled every 4 days. Then the printing stopped.',
  },
];

// Seven ways to break money, and the one way out.
export const BREAKS = {
  flood: { name: 'Hyperinflation', why: 'Prices rose 50% in a month.', real: 'Hungary, 1946. Prices doubled every 15 hours.' },
  run: { name: 'Bank run', why: 'Everyone wanted their money at once.', real: 'Silicon Valley Bank, 2023. Over $40 billion left in a day.' },
  freeze: { name: 'The freeze', why: 'Prices kept falling, so everyone waited.', real: 'America, 1930 to 1933. Money shrank by nearly a third.' },
  currency: { name: 'Currency crash', why: 'Nobody abroad wanted your money.', real: 'Thailand, 1997. The baht lost half its value.' },
  default: { name: 'Default', why: 'The state could not pay.', real: 'Argentina, 2001. The bank tap closed at $250 a week.' },
  depression: { name: 'Depression', why: 'One in five had no work.', real: 'America, 1933. Unemployment passed 20%.' },
  fired: { name: 'Fired', why: 'The state lost patience first.', real: 'Turkey, 2021. A governor lasted four months.' },
  retired: { name: 'Undefeated', why: 'Twenty-four years. Nobody lasts longer.', real: 'Montagu Norman, London, 1920 to 1944.' },
};

// Real terms, in days.
export const GOVERNORS = [
  ['Amitav Ghosh', 'India', 20], ['B. N. Adarkar', 'India', 42], ['Naci Ağbal', 'Turkey', 133], ['G. William Miller', 'America', 516],
  ['Urjit Patel', 'India', 828], ['Raghuram Rajan', 'India', 1096], ['Janet Yellen', 'America', 1461], ['D. Subbarao', 'India', 1825],
  ['C. D. Deshmukh', 'India', 2149], ['Benegal Rama Rau', 'India', 2754], ['Arthur Burns', 'America', 2921], ['Paul Volcker', 'America', 2927],
  ['Marriner Eccles', 'America', 4825], ['Rudolf Havenstein', 'Germany', 5700], ['Alan Greenspan', 'America', 6748], ['William McChesney Martin', 'America', 6879],
  ['Montagu Norman', 'Britain', 8766],
];
