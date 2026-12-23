// Headlines and nudges. One short line each.
export const NEWS = {
  oil: 'Oil jumps. Everything costs more.', harvest: 'Harvest fails. Bread is dear.', virus: 'A new illness shuts the shops.', boom: 'House prices only go up, says everyone.',
  scandal: 'A banker flees at night.', election: 'Election called. Promises made.', flight: 'Foreign investors head for the airport.', slump: 'Orders dry up at the works.',
  crash: 'House prices do not only go up.', rescue: 'State buys the banks.', thanks: 'The state is grateful.', refused: 'Governor says no to the state.',
};
// Said once each, when the number first passes.
export const FIRSTS = [
  ['p5', S => S.pi12 > 5, 'Prices are creeping up.'], ['p10', S => S.pi12 > 10, 'Wages chase prices. Prices win.'], ['p25', S => S.pi12 > 25, 'Shoppers buy now, before lunch.'],
  ['p80', S => S.piM > 7, 'Shops change prices daily.'], ['p200', S => S.piM > 18, 'Coffee costs more by the second cup.'], ['p400', S => S.piM > 32, 'Wages now come by wheelbarrow.'],
  ['d0', S => S.pi12 < 0, 'Prices are falling. Nobody is buying.'], ['d2', S => S.pi12 < -2, 'Why buy today? It is cheaper tomorrow.'],
  ['u8', S => S.u > 8, 'Works lets the night shift go.'], ['u12', S => S.u > 12, 'Queues at the job office.'], ['u17', S => S.u > 17, 'One in six has no work.'],
  ['full', S => S.u < 2.6, 'Works cannot find staff.'], ['k4', S => S.k < 4.5, 'Are the banks all right?'], ['run', S => S.fear > 0.3, 'Queue forms outside the bank.'], ['boom', S => S.boom > 14, 'Garden shed sells for a fortune.'],
  ['t40', S => S.trust < 40, 'Nobody believes the bank any more.'], ['q25', S => S.q > 28, 'Holidays abroad now cost double.'], ['arr', S => S.arrears > 2, 'Teachers go unpaid.'], ['pat', S => S.patience < 30, 'Minister eyes the governor’s chair.'],
];
// The teacher: at most one nudge at a time, pointing at the thing to touch.
export const NUDGES = [
  ['run', S => S.fear > 0.14 && !(S.tap === 'banks' && S.flow > 0), 'A bank run! Pour on the banks.', 'banks'],
  ['shut', S => S.flow > 0 && S.fear < 0.1 && S.now > 5, 'Too much. Close the tap.', 'tap'],
  ['hot', S => S.now > 4.2 && S.rate < S.now + 1 && S.rate < 24, 'Prices are running. Turn interest up.', 'wheel'],
  ['cold', S => S.now < 0.3 && S.rate > 0.5, 'Too cold. Turn interest down.', 'wheel'],
  ['zero', S => S.now < 0.3 && S.rate <= 0.5 && S.flow <= 0, 'Interest is at the bottom. Pour on people.', 'people'],
  ['jobs', S => S.u > 8 && S.now < 4 && S.rate > S.now + 2, 'People are losing work. Ease off.', 'wheel'],
  ['thin', S => S.k < 5.5 && S.fear < 0.1 && S.rules < 9, 'The banks are cracking. Thicken the glass.', 'rules'],
  ['weak', S => S.q > 32 && S.rate < S.now + 3, 'Your money is sinking abroad. Raise interest.', 'wheel'],
  ['drag', S => S.t > 3 && S.t < 60 && !S.moved && S.flow > 0, 'Drag the tap along.', 'tap'],
];
export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const TANK = { banks: 'the banks', people: 'people', state: 'the state', abroad: 'foreign money' };
