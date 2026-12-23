// The books. Every payment is written twice: once as a change in what people hold,
// once as a change in what each sector is worth. The two must always agree.
//
// Stocks (home currency unless noted)
//   D  bank deposits        people own, banks owe
//   C  banknotes            people own, central bank owes
//   L  loans                banks own, people owe
//   Bb Bp Bc  state bonds   banks / people / central bank own, state owes
//   R  reserves             banks own, central bank owes
//   A  emergency loans      central bank owns, banks owe
//   G  state's account      state owns, central bank owes
//   F  foreign reserves     central bank owns, abroad owes   (foreign currency)
//   W  other foreign wealth people own, abroad owes          (foreign currency, can be negative)
//   Z  state's foreign debt abroad owns, state owes          (foreign currency)
//   E  price of foreign currency

export const SECTORS = ['people', 'banks', 'state', 'central', 'abroad'];

export class Ledger {
  constructor(stocks) {
    Object.assign(this, { D: 0, C: 0, L: 0, Bb: 0, Bp: 0, Bc: 0, R: 0, A: 0, G: 0, F: 0, W: 0, Z: 0, E: 1 }, stocks);
    this.worth = this.fromStocks();
  }

  fromStocks() {
    const { D, C, L, Bb, Bp, Bc, R, A, G, F, W, Z, E } = this;
    return {
      people: D + C + Bp + W * E - L,
      banks: L + Bb + R - D - A,
      state: G - Bb - Bp - Bc - Z * E,
      central: Bc + A + F * E - R - C - G,
      abroad: (Z - F - W) * E,
    };
  }

  move(from, to, x) { this.worth[from] -= x; this.worth[to] += x; }

  get money() { return this.D + this.C; }
  get bankEquity() { return this.L + this.Bb + this.R - this.D - this.A; }
  get bankAssets() { return this.L + this.Bb + this.R; }
  get debt() { return this.Bb + this.Bp + this.Bc + this.Z * this.E; }

  // --- payments ---
  taxes(x) { this.D -= x; this.R -= x; this.G += x; this.move('people', 'state', x); }
  spending(x) { this.D += x; this.R += x; this.G -= x; this.move('state', 'people', x); }
  peopleToBanks(x) { this.D -= x; this.move('people', 'banks', x); }
  stateToBanks(x) { this.G -= x; this.R += x; this.move('state', 'banks', x); }
  centralToBanks(x) { this.R += x; this.move('central', 'banks', x); }
  centralToState(x) { this.G += x; this.move('central', 'state', x); }

  // --- money made and unmade by the banks ---
  lend(x) { this.L += x; this.D += x; }
  repay(x) { this.L -= x; this.D -= x; }
  writeOff(x) { this.L -= x; this.move('banks', 'people', x); }

  // --- money made and unmade by the central bank ---
  gift(x) { this.R += x; this.D += x; this.move('central', 'people', x); }
  buyFromBanks(x) { this.Bb -= x; this.Bc += x; this.R += x; }
  buyFromPeople(x) { this.Bp -= x; this.Bc += x; this.R += x; this.D += x; }
  buyFromState(x) { this.Bc += x; this.G += x; }
  emergency(x) { this.A += x; this.R += x; }

  // --- the state borrows ---
  sellToBanks(x) { this.Bb += x; this.R -= x; this.G += x; }
  sellToPeople(x) { this.Bp += x; this.D -= x; this.R -= x; this.G += x; }
  rescueBanks(x) { this.Bb += x; this.move('state', 'banks', x); }

  // --- cash and foreign money ---
  withdraw(x) { this.D -= x; this.C += x; this.R -= x; }
  trade(x) { this.W += x / this.E; this.move('abroad', 'people', x); }
  buyForeign(x) { const f = x / this.E; this.F += f; this.W -= f; this.D += x; this.R += x; }
  foreignInterest(x) { this.spending(x); this.W -= x / this.E; this.move('people', 'abroad', x); }
  reprice(E) {
    const d = E - this.E; this.E = E;
    this.worth.people += this.W * d; this.worth.central += this.F * d;
    this.worth.state -= this.Z * d; this.worth.abroad += (this.Z - this.F - this.W) * d;
  }

  // Largest disagreement between the two sets of books, as a share of all money.
  error() {
    const s = this.fromStocks(); let worst = 0, sum = 0;
    for (const k of SECTORS) { worst = Math.max(worst, Math.abs(s[k] - this.worth[k])); sum += s[k]; }
    return Math.max(worst, Math.abs(sum)) / Math.max(1e-9, Math.abs(this.D) + Math.abs(this.L));
  }
}
