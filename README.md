# Money from nothing

Open the tap and money appears. Run a central bank until something breaks.

**Play it: https://amogh-code.github.io/money-from-nothing/**

![The glass money machine](shots/tap.jpg)

Built by Amogh Sai Krishnan. See [all my cool projects](https://amogh-code.github.io/).

## What it is

A glass machine full of money. You hold a tap that is joined to nothing. Pour on the banks, the people, the state or foreign money, turn one wheel for interest, and keep the ink level with the quay. There are eight ways it ends, and six real crises to walk into and fix.

When it breaks, the game replays your months with one decision removed at a time and the same luck. It finds the move that broke you, and lets you go back to that month.

It runs in the browser. No sign-up, no server, no AI, nothing to install.

## How it works

| Part | From |
|---|---|
| Money, loans and reserves | Double-entry books for five sectors. Loans create deposits, as the [Bank of England](https://www.bankofengland.co.uk/quarterly-bulletin/2014/q1/money-creation-in-the-modern-economy) describes |
| Jobs, prices and interest | [Rudebusch and Svensson 1999](https://www.nber.org/chapters/c7417.pdf), estimated on the US, cut into months |
| Hyperinflation | [Cagan's](https://fraser.stlouisfed.org/files/docs/historical/frbrich/wp/frbrich_wp79-5.pdf) money demand |
| Bank runs, house prices, currency, state debt, politics | Our own simple rules, tuned so each disaster has its usual cause |
| The look | [Bill Phillips' water computer](https://en.wikipedia.org/wiki/Phillips_Machine), 1949, and Isotype pictograms |

## Is it right?

[The check page](https://amogh-code.github.io/money-from-nothing/check.html) runs the tests in front of you.

- Fed the real US interest rates from 1979 to 1985, inflation lands within 1.9 points on average. Two dials were fitted for this: how much people trusted the Fed, and the size of the oil shock.
- Bringing inflation down one point costs 2.1% of a year's output here. Ball (1994) measured 1.4 on average and 1.8 for the 1980s in America.
- One point more interest for two years lowers prices by 0.6%. The average of 67 studies is 0.9%. The game is too gentle.
- After thousands of random months, the two sets of books agree to the last digit.

It is a teaching machine, not a forecast.

## Files

- `js/ledger.js` the books, `js/economy.js` the month, `js/rooms.js` the six crises
- `js/scene.js` the drawing, `js/game.js` the play, `js/note.js` the banknote, `js/sound.js` the sound
- `js/checks.js` and `check.html` the live checks
- `data/volcker.json` US prices, interest and unemployment from FRED

`npm test` checks the economy. `npm run test:browser` clicks through the game on five screen sizes (needs Playwright). To publish, push to `main`. There is no build step.

Fonts: Hammersmith One, Cabin, Old Standard TT, UnifrakturCook, all under the SIL Open Font License.

## The start page

`index.html` is the start page: what this is, how to use it, then Start. The project itself is `play.html` beside it. The start page is written by [`start/make.mjs`](https://github.com/amogh-code/amogh-code.github.io/tree/main/start) in the home page repo, so change it there. Links with a `?` or `#` skip straight to `play.html`.
