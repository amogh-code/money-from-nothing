// The run: time, hands, nudges, endings.
import { TAPS, NOTCHES, create, step, robot, replay } from './economy.js';
import { ROOMS, BREAKS, GOVERNORS } from './rooms.js';
import { makeScene } from './scene.js';
import { drawNote, drawReign, drawJar, drawRoom } from './note.js';
import { NEWS, FIRSTS, NUDGES, MONTHS, TANK } from './words.js';
import { sound } from './sound.js';

const $ = id => document.getElementById(id), body = document.body, scene = makeScene($('view')), V = scene.V, q = new URLSearchParams(location.search);
const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), pick = a => a[Math.floor(Math.random() * a.length)];
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('mfn-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('mfn-' + k, JSON.stringify(v)); } catch { /* private window */ } } };
const months = m => { const y = Math.floor(m / 12), r = m % 12, p = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`; return y ? p(y, 'year') + (r ? ' ' + p(r, 'month') : '') : p(m, 'month'); };
const amount = bn => bn >= 1e15 ? 'more than anyone can count' : bn >= 1e6 ? '¤' + (bn / 1e6).toPrecision(3) + ' quadrillion' : bn >= 1e3 ? '¤' + (bn / 1e3).toPrecision(3) + ' trillion' : '¤' + Math.round(bn) + ' billion';

let S, ctl, mode = 'idle', room = null, seed = 1, acc = 0, paused = false, speed = 1, made = 0, over = null, overAt = 0, said = new Set(), newsUntil = 0, nudgeAt = 0, nudge = null, last = 0, demo = null, tested = false, lastTouch = 0, firstFlow = 1;

function begin(m, opts = {}) {
  mode = m; room = opts.room || null; seed = opts.seed ?? (room ? room.seed : 1 + Math.floor(Math.random() * 999998));
  S = create(room ? room.scenario : opts.scenario || {}, seed); ctl = { rate: S.rate, tap: 'people', flow: 0, rules: S.rules };
  if (room) { Object.assign(ctl, room.start); } made = 0; over = null; acc = 0; paused = false; said = new Set(); nudge = null; nudgeAt = 0; S.moved = false; newsUntil = 0;
  V.tapAt = TAPS.indexOf(ctl.tap); firstFlow = 1; sync(); $('end').hidden = true; $('menu').hidden = true; $('bell').hidden = true; $('paper').classList.remove('show'); hush();
  body.className = `${m === 'idle' ? 'idle' : 'play'}${room ? ' inroom' : ''}${m === 'demo' ? ' demo' : ''}${sound.on ? '' : ' mute'}`;
  if (room) { $('room').querySelector('b').textContent = `${room.id} · ${room.say}`; $('room').querySelector('span').textContent = room.fix; }
  tuck(m !== 'idle'); place(); label();
}
const tuck = v => { if (window.Amogh && Amogh.tuck) Amogh.tuck(v); };
function play() { if (mode === 'idle') { const s = S; mode = 'term'; body.classList.replace('idle', 'play'); tuck(true); S = s; } }

// The hands set ctl. The economy takes it at the next month.
function sync() { sound.water(over || paused || mode === 'idle' && !ctl.flow ? 0 : ctl.flow); $('wheel').setAttribute('aria-valuenow', ctl.rate); $('wheel').setAttribute('aria-valuetext', ctl.rate + '%'); $('tap').setAttribute('aria-pressed', ctl.flow !== 0); }
function setFlow(f) { if (over) return; play(); if (f === ctl.flow) return; ctl.flow = f; if (f > 0) firstFlow = f; sound.clunk(); touched(); sync(); }
function notch(d) { const i = NOTCHES.indexOf(ctl.flow); setFlow(NOTCHES[clamp(i + d, 0, NOTCHES.length - 1)]); }
function setRate(r) { if (over) return; r = clamp(Math.round(r * 4) / 4, 0, 25); if (r === ctl.rate) return; play(); sound.tick(r > ctl.rate); ctl.rate = r; touched(); sync(); }
function setTap(i, glide = true) { if (over || i === TAPS.indexOf(ctl.tap)) { V.tapAt = TAPS.indexOf(ctl.tap); return; } ctl.tap = TAPS[i]; V.tapAt = i; S.moved = true; sound.slide(); if (mode !== 'idle') touched(); sync(); place(); }
function setRules(d) { if (over) return; ctl.rules = clamp(ctl.rules + d, 4, 16); touched(); sound.tick(d > 0); sync(); }
const touched = () => { lastTouch = performance.now(); if (nudge) { nudgeAt = Math.max(nudgeAt, performance.now() + 1500); hush(); } };

// ---------------------------------------------------------------- time
function tick() {
  if (S.over || over) return; const before = S.fear;
  step(S, ctl);
  if (ctl.flow > 0) made += ctl.flow * Math.exp(S.lnP) * S.pot / 10;
  if (S.fear > 0.3 && before <= 0.3) { sound.bell(); scene.kick(0.4); }
  if (S.event && NEWS[S.event]) news(NEWS[S.event]); else for (const [k, f, t] of FIRSTS) if (!said.has(k) && f(S)) { said.add(k); if (S.t > 1) { news(t); break; } }
  if (S.event === 'crash') scene.kick(0.8);
  label();
  if (S.over) return finish(S.over);
  if (room && mode === 'room') { if (room.done(S)) return finish('won'); if (S.t >= room.months) return finish('late'); }
}
function label() {
  $('when').textContent = `${MONTHS[S.t % 12]}, year ${Math.floor(S.t / 12) + 1}`; $('made').textContent = made > 0 ? `Made from nothing: ${amount(made)}` : ''; $('cost').textContent = '¤' + scene.money(Math.exp(S.lnP));
  const b = $('bell'); if (S.ask && !over && mode === 'term') { if (b.hidden) { b.hidden = false; sound.bell(); } b.querySelector('circle').style.strokeDashoffset = 132 * (1 - S.ask.left / 10); } else b.hidden = true;
  if (S.t >= 9 || (room && ['2008', '1933'].includes(room.id))) body.classList.add('grown');
  if (room) $('room').querySelector('i').style.width = 100 * clamp(room.progress(S), 0, 1) + '%';
}
function news(t) { const p = $('paper'); p.querySelector('p').textContent = t; p.classList.add('show'); newsUntil = performance.now() + 4200; sound.news(); }
function hush() { nudge = null; $('hint').classList.remove('show'); }
function teach(now) {
  if (mode === 'idle' || mode === 'demo' || over || paused) return; const seen = { ...S, now: S.now ?? S.pi12, flow: ctl.flow, tap: ctl.tap, rate: ctl.rate };
  if (nudge) { if (!nudge[1](seen) || now - nudge.since > 9000) { hush(); nudgeAt = now + 5000; } return; }
  if (now < nudgeAt || S.t < 2) return; const n = NUDGES.find(n => n[1](seen)); if (!n) return; nudge = n; nudge.since = now; nudgeAt = now + 14000; point(n[2], n[3]);
}
function point(text, at) {
  const h = $('hint'), L = scene.L; h.firstElementChild.textContent = text; h.classList.add('show'); const w = h.offsetWidth, hh = h.offsetHeight; let x, y, side = 'down';
  if (at === 'wheel') { if (L.tall) { x = L.wheel.x; y = L.wheel.y - L.wheel.r * 1.35; } else { x = L.wheel.x - L.wheel.r * 1.35 - w / 2 - 14; y = L.wheel.y + hh / 2; side = 'right'; } }
  else if (at === 'tap') { x = scene.V.tapX; y = L.rail - 26 * L.tap; } else if (at === 'rules') { const t = L.tanks[0]; x = t.x + t.w / 2; y = t.y + t.h * 0.3; } else { const t = L.tanks[TAPS.indexOf(at)]; x = t.x + t.w / 2; y = t.y + t.h * 0.35; }
  const lx = clamp(x - w / 2, 8, innerWidth - w - 8); h.style.left = lx + 'px'; h.style.top = Math.max(6, side === 'down' ? y - hh - 12 : y - hh) + 'px'; const a = h.lastElementChild.style; if (side === 'down') { a.left = clamp(x - lx - 7, 12, w - 26) + 'px'; a.top = hh - 8 + 'px'; } else { a.left = w - 8 + 'px'; a.top = hh / 2 - 7 + 'px'; }
}

// ---------------------------------------------------------------- the end
function finish(kind) {
  over = kind; overAt = performance.now(); sound.water(0); hush(); $('bell').hidden = true; body.classList.add('over'); if (kind === 'won') sound.win(); else if (kind !== 'late') { sound.break(kind); scene.kick(1); }
  if (BREAKS[kind] && mode !== 'demo') { const s = new Set(store.get('shelf', [])); s.add(kind); store.set('shelf', [...s]); }
  if (kind === 'won') { const s = new Set(store.get('won', [])); s.add(room.id); store.set('won', [...s]); }
  setTimeout(card, kind === 'won' || kind === 'late' ? 900 : 3000);
}
// Take back one decision at a time, keep the luck, and see which one mattered most.
export function autopsy(S, scenario) {
  const log = S.log, groups = []; for (const e of log) { const g = groups.find(g => g.k === e.k && e.t - g.to <= 2); if (g) { g.items.push(e); g.to = e.t; } else groups.push({ k: e.k, from: e.t, to: e.t, items: [e] }); }
  let best = null; for (const g of groups.slice(-60)) { const R = replay(scenario, S.seed, log.filter(e => !g.items.includes(e)), 288), gain = R.t - S.t; if (gain > 2 && (!best || gain > best.gain)) best = { ...g, gain, lived: R.t }; }
  return best;
}
const did = g => { const v = g.items[g.items.length - 1].v, i = v => TANK[v] || v; return g.k === 'rate' ? `interest to ${v}%` : g.k === 'flow' ? (v > 0 ? 'the tap opened' : v < 0 ? 'the tap set to drain' : 'the tap closed') : g.k === 'tap' ? `the tap moved to ${i(v)}` : v > S.c.rules ? 'thicker glass' : 'thinner glass'; };
let fatal = null;
function card() {
  if (!over) return; const B = BREAKS[over], won = over === 'won', late = over === 'late'; body.classList.remove('demo'); tuck(false); const end = $('end'); end.hidden = false; end.scrollTop = 0; $('real').hidden = false;
  $('fate').textContent = won ? 'You fixed it.' : late ? 'Too slow.' : B.name; $('why').textContent = won ? room.learned : late ? 'You ran out of time. Someone else got the job.' : B.why;
  $('real').textContent = won || late || room ? `${room.place}, ${room.id}. ${room.real}` : `For real: ${B.real}`; $('note').hidden = !!(won || late); $('keep').hidden = !!(won || late);
  if (!won && !late) drawNote($('note'), S, months(S.t));
  fatal = null; $('blame').hidden = true; if (!won && mode !== 'demo' && over !== 'retired') { fatal = autopsy(S, S.c); if (fatal) { $('blame').hidden = false; $('blame').firstElementChild.textContent = `${MONTHS[fatal.from % 12]}, year ${Math.floor(fatal.from / 12) + 1}: ${did(fatal)}. Without it you last ${months(fatal.gain)} longer.`; } }
  drawReign($('reign'), S, fatal?.from);
  const days = S.t * 30.44, beat = GOVERNORS.filter(g => g[2] < days).pop(), next = GOVERNORS.find(g => g[2] >= days); let line = '';
  if (!room && mode !== 'demo') { const R = replayRobot(); line = `${months(S.t)} in office. ${beat ? `Longer than ${beat[0]}, ${beat[1]}.` : `Even ${next[0]} of ${next[1]} lasted longer.`} A plain rule, same luck: ${months(R)}.`; } else line = won ? `Done in ${months(S.t)}.` : mode === 'demo' ? 'Now you try.' : `${months(S.t)}.`;
  $('against').textContent = line; $('again').textContent = mode === 'demo' ? 'My turn' : room ? (won ? 'Next one' : 'Try again') : 'New luck'; $('same').hidden = mode === 'demo' || !!room; $('more-rooms').hidden = false; $('again').focus({ preventScroll: true });
}
const replayRobot = () => { const R = create({}, S.seed); while (!R.over) step(R, robot(R)); return R.t; };
function rewind() {
  const at = Math.max(0, fatal.from - 1), log = S.log.filter(e => e.t < at || (e.t === 0 && at === 0 && e !== fatal.items[0])), old = S, m = mode, r = room; begin(m, { room: r, seed: old.seed, scenario: old.c });
  S = replay(old.c, old.seed, log, at, { rate: old.hist[0].rate }); ctl = { rate: S.rate, tap: S.tap, flow: S.flow, rules: S.rules }; S.moved = true; V.tapAt = TAPS.indexOf(ctl.tap); made = 0; body.classList.toggle('grown', S.t >= 9); sync(); place(); label(); news('Governor gets a second chance.');
}

// ---------------------------------------------------------------- layout of the buttons
function place() {
  const L = scene.L; if (!L) return; const px = (e, x, y, w, h) => { e = typeof e === 'string' ? $(e) : e; e.style.left = x + 'px'; e.style.top = y + 'px'; if (w) e.style.width = w + 'px'; if (h) e.style.height = h + 'px'; };
  moveTap(); [...$('tanks').children].forEach((b, i) => { const t = L.tanks[i]; px(b, t.x, t.y - 24, t.w, t.h + 24); });
  const w = L.wheel, r = w.r * 1.24, k = $('up').offsetWidth, low = innerHeight < 480; px('wheel', w.x - r, w.y - r, 2 * r, 2 * r);
  if (L.tall) { px('down', w.x - r - k - 2, w.y - k / 2); px('up', w.x + r + 2, w.y - k / 2); px('line', 14, 62); px('when', 14, 64); px('made', 14, 92); px('room', 14, 92); px('paper', 14, L.town.y + L.town.h * 0.62); px('rules', L.tanks[0].x - 4, L.tanks[0].y + L.tanks[0].h + 9); }
  else { px('down', w.x - w.r - k / 2, w.y + r + 2); px('up', Math.min(w.x + w.r - k / 2, innerWidth - k - 6), w.y + r + 2); px('line', low ? 14 : L.x0 - 6, low ? 12 : 20); px('when', low ? 14 : L.x0, low ? 14 : 30); px('made', low ? 14 : L.x0, (low ? 12 : 30) + Math.max(27, innerWidth * 0.028)); px('room', low ? 14 : L.x0, (low ? 12 : 34) + Math.max(27, innerWidth * 0.028)); px('paper', 16, innerHeight * 0.6); L.tanks[0].w > 185 ? px('rules', L.tanks[0].x + L.tanks[0].w - $('rules').offsetWidth, L.tanks[0].y - 37) : px('rules', L.tanks[0].x - 2, L.tanks[0].y + L.tanks[0].h + (low ? 4 : 10)); $('down').style.zIndex = $('up').style.zIndex = 2; }
  const b = L.tanks[2]; px('bell', L.tall ? innerWidth - 168 : b.x + b.w / 2 - 84, L.tall ? 62 : b.y - 68);
}
function moveTap() { const L = scene.L, s = L.tap, x = V.tapX, y = L.rail, el = $('tap').style; el.left = x - 98 * s + 'px'; el.top = y - 8 * s + 'px'; el.width = 124 * s + 'px'; el.height = 112 * s + 'px'; const k = $('up').offsetWidth; $('less').style.left = $('more').style.left = Math.min(x + 28 * s, innerWidth - k - 4) + 'px'; if (L.tall) { $('less').style.left = x - k - 24 * s + 'px'; $('more').style.left = Math.min(x + 24 * s, innerWidth - k - 3) + 'px'; $('less').style.top = $('more').style.top = L.spout - 8 + 'px'; } else { $('more').style.top = y + 6 * s + 'px'; $('less').style.top = y + 6 * s + k + 5 + 'px'; } }

// ---------------------------------------------------------------- hands
function hold(el, start, move, end) { el.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); el.focus({ preventScroll: true }); el.setPointerCapture(e.pointerId); sound.wake(); if (mode === 'demo') return begin('idle'); const st = start(e); const mv = e => move(e, st), up = e => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); end && end(e, st); }; el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }); }
let dragX = null;
hold($('tap'), e => ({ x: e.clientX, y: e.clientY, at: V.tapX, n: 0, far: false }), (e, s) => {
  const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.hypot(dx, dy) > 9) s.far = true; if (!s.far) return;
  if (!s.way) s.way = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
  if (s.way === 'x') { dragX = clamp(s.at + dx, scene.L.x0, scene.L.x1); const i = scene.L.tapXs.reduce((b, x, i) => Math.abs(x - dragX) < Math.abs(scene.L.tapXs[b] - dragX) ? i : b, 0); if (TAPS[i] !== ctl.tap) setTap(i); }
  else { const n = Math.round(dy / 30); if (n !== s.n) { notch(Math.sign(n - s.n)); s.n = n; } }
}, (e, s) => { dragX = null; if (!s.far) setFlow(ctl.flow ? 0 : firstFlow); });
hold($('wheel'), e => ({ a: angle(e), rate: ctl.rate, sum: 0 }), (e, s) => { let d = angle(e) - s.a; s.a += d; if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; s.sum += d; setRate(s.rate + s.sum * 1.35); });
const angle = e => Math.atan2(e.clientY - scene.L.wheel.y, e.clientX - scene.L.wheel.x);
$('wheel').addEventListener('wheel', e => { e.preventDefault(); setRate(ctl.rate - Math.sign(e.deltaY) * 0.25); }, { passive: false });
const click = (el, f) => (typeof el === 'string' ? $(el) : el).addEventListener('click', () => { sound.wake(); if (mode === 'demo' && el !== 'years' && el !== 'sound') return begin('idle'); f(); });
click('less', () => notch(-1)); click('more', () => notch(1)); click('up', () => setRate(ctl.rate + 0.5)); click('down', () => setRate(ctl.rate - 0.5));
const [thin, thick] = $('rules').querySelectorAll('button'); click(thin, () => setRules(-1)); click(thick, () => setRules(1));
TAPS.forEach((k, i) => { const b = document.createElement('button'); b.setAttribute('aria-label', `Move the tap over ${TANK[k]}`); $('tanks').append(b); click(b, () => setTap(i)); });
click('bell', () => { setTap(2); setFlow(Math.max(1, ctl.flow)); });
$('tap').addEventListener('keydown', e => { const i = TAPS.indexOf(ctl.tap), k = e.key; if (k === ' ' || k === 'Enter') { sound.wake(); setFlow(ctl.flow ? 0 : firstFlow); } else if (k === 'ArrowLeft') setTap(clamp(i - 1, 0, 3)); else if (k === 'ArrowRight') setTap(clamp(i + 1, 0, 3)); else if (k === 'ArrowDown') notch(1); else if (k === 'ArrowUp') notch(-1); else return; e.preventDefault(); });
$('wheel').addEventListener('keydown', e => { const d = { ArrowUp: 0.25, ArrowRight: 0.25, ArrowDown: -0.25, ArrowLeft: -0.25, PageUp: 2, PageDown: -2 }[e.key]; if (d) { e.preventDefault(); setRate(ctl.rate + d); } });
addEventListener('keydown', e => { if (e.key === 'Escape' && !$('menu').hidden) closeMenu(); else if (e.key === 'p' && mode !== 'idle') pause(!paused); });
const pause = v => { paused = v; $('pause').classList.toggle('lit', v); $('pause').querySelector('path').setAttribute('d', v ? 'M7 5l12 7-12 7z' : 'M7 5v14M17 5v14'); sync(); };
click('pause', () => pause(!paused)); click('speed', () => { speed = speed === 1 ? 2.6 : 1; $('speed').classList.toggle('lit', speed > 1); });
click('sound', () => { sound.set(!sound.on); body.classList.toggle('mute', !sound.on); store.set('sound', sound.on); });
click('demo', watch); click('years', menu); click('more-rooms', menu); click('rewind', rewind);
click('again', () => { if (room && over === 'won') { const i = ROOMS.indexOf(room); return begin('room', { room: ROOMS[(i + 1) % ROOMS.length] }); } if (room) return begin('room', { room }); begin('idle'); });
click('same', () => begin('idle', { seed: S.seed }));
click('keep', () => { const a = document.createElement('a'); a.download = 'money-from-nothing.png'; a.href = $('note').toDataURL('image/png'); a.click(); });
let wasPaused = false;
function menu() {
  wasPaused = paused; paused = true; sync(); tuck(false); const won = store.get('won', []), shelf = store.get('shelf', []); $('rooms').replaceChildren(...ROOMS.map(r => { const b = document.createElement('button'), c = document.createElement('canvas'); b.innerHTML = `<b>${r.id}</b><em>${r.place}</em><span>${r.say}</span>`; b.prepend(c); drawRoom(c, r); b.classList.toggle('won', won.includes(r.id)); b.classList.toggle('deep', r.id === '1923'); click(b, () => { pause(false); begin('room', { room: r }); }); return b; }));
  $('shelf').replaceChildren(...Object.entries(BREAKS).map(([k, b]) => { const f = document.createElement('figure'), c = document.createElement('canvas'), t = document.createElement('figcaption'), have = shelf.includes(k); drawJar(c, k, have); t.textContent = have ? b.name : ''; f.append(c, t); return f; })); $('count').textContent = `${shelf.length} of ${Object.keys(BREAKS).length} ways it ends`; $('menu').hidden = false; $('menu').scrollTop = 0; $('menu').querySelector('.close').focus();
}
function closeMenu() { $('menu').hidden = true; pause(wasPaused); tuck(mode !== 'idle' && $('end').hidden); }
click($('menu').querySelector('.close'), closeMenu);

// ---------------------------------------------------------------- watch it break
// A hand plays the oldest mistake: free money for all, then more of it.
const STORY = [[0, 'tap', () => setFlow(1), 'Money for everyone!'], [4, 'more', () => notch(1), 'They like it. More.'], [8, 'down', () => setRate(1), 'And cheap loans.'], [13, 'people', null, 'Everyone has money. The shops have the same bread.'], [18, 'tap', null, 'So the bread costs more.'], [21, 'up', () => setRate(6), 'Too late.']];
function watch() { begin('demo', { seed: 7, scenario: { events: 0 } }); demo = { i: 0, x: innerWidth * 0.6, y: innerHeight * 0.7, tx: 0, ty: 0, wait: 0.7 }; acc = -1.2; if (q.has('silent')) sound.set(false); }
function guide(dt) {
  if (over) { $('hand').style.opacity = 0; return; } $('hand').style.opacity = ''; const L = scene.L, d = demo, s = STORY[Math.min(d.i, STORY.length - 1)], at = { tap: [V.tapX - 34 * L.tap, L.rail + 20 * L.tap], people: [L.tapXs[1] + 30, L.tanks[1].y + 30] }[s[1]] || (r => [r.left + r.width / 2, r.top + r.height / 2])($(s[1]).getBoundingClientRect());
  if (d.i < STORY.length) { const k = 1 - Math.exp(-dt * 4.5); d.x += (at[0] - d.x) * k; d.y += (at[1] - d.y) * k; if (S.t >= s[0] && Math.hypot(at[0] - d.x, at[1] - d.y) < 12) { s[2] && s[2](); d.i++; d.press = 0.25; point(s[3], s[1] === 'people' ? 'people' : s[1] === 'down' || s[1] === 'up' ? 'wheel' : 'tap'); } }
  d.press = Math.max(0, (d.press || 0) - dt); $('hand').style.transform = `translate(${d.x - 13}px, ${d.y - 4}px) scale(${d.press ? 0.86 : 1})`;
}

// ---------------------------------------------------------------- frame
let vWheel = 0, vWheelV = 0;
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now; advance(dt, now); requestAnimationFrame(loop);
}
function advance(dt, now) {
  if (mode !== 'idle' && !paused && !over) { const month = (mode === 'demo' ? 0.72 : room ? 1.35 : 1.25) * (S.fear > 0.2 ? 1.5 : 1) / (mode === 'demo' ? 1 : speed); acc += dt; if (acc > month) { acc = 0; tick(); } V.beat = clamp(acc / month, 0, 1); }
  const goal = ctl.rate * 0.74; vWheelV += ((goal - vWheel) * 90 - vWheelV * 13) * dt; vWheel += vWheelV * dt; V.wheel = vWheel;
  const tx = dragX ?? scene.L.tapXs[V.tapAt]; V.tapV = (V.tapV || 0) + ((tx - V.tapX) * 120 - (V.tapV || 0) * 16) * dt; V.tapX += V.tapV * dt; moveTap();
  if (mode === 'demo') guide(dt); if (newsUntil && now > newsUntil) { newsUntil = 0; $('paper').classList.remove('show'); } teach(now);
  scene.frame(S, paused && !over ? 0.0001 : dt, over, ctl);
}
const fit = () => { scene.resize(); place(); };
addEventListener('resize', fit); addEventListener('load', () => tuck(mode !== 'idle' && $('end').hidden));
sound.set(store.get('sound', true)); if (q.has('silent')) sound.set(false);
begin('idle', q.has('luck') ? { seed: +q.get('luck') || 1 } : {}); fit();
document.fonts.ready.then(() => Promise.all(['20px "Hammersmith One"', '20px Cabin', '600 20px Cabin', '20px UnifrakturCook', '20px "Old Standard TT"', '700 20px "Old Standard TT"'].map(f => document.fonts.load(f, 'A¤')))).then(() => { scene.repaint(); place(); });
if (q.has('demo')) watch(); const want = ROOMS.find(r => r.id === q.get('room')); if (want) begin('room', { room: want });
if (q.has('test')) window.game = { get S() { return S; }, get ctl() { return ctl; }, get over() { return over; }, get mode() { return mode; }, scene, setRate, setFlow, setTap, setRules, tick, begin, card, finish, menu, advance, skip(n) { for (let i = 0; i < n && !over; i++) tick(); }, settle(t = 2) { for (let i = 0; i < t * 30; i++) advance(1 / 30, performance.now()); } }; else requestAnimationFrame(loop);
