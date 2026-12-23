// Water, wheel, bell, glass. All made from noise and sine waves in the browser.
let A = null, master, water, waterTone, on = true;
const noise = () => { const b = A.createBuffer(1, A.sampleRate * 2, A.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = l * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = l; } return b; };
let hiss = null;
function wake() {
  if (A) { if (A.state === 'suspended') A.resume(); return; }
  const C = window.AudioContext || window.webkitAudioContext; if (!C) return; A = new C(); hiss = noise();
  master = A.createGain(); master.gain.value = on ? 0.55 : 0; master.connect(A.destination);
  const s = A.createBufferSource(); s.buffer = hiss; s.loop = true; waterTone = A.createBiquadFilter(); waterTone.type = 'bandpass'; waterTone.frequency.value = 700; waterTone.Q.value = 0.7; water = A.createGain(); water.gain.value = 0; s.connect(waterTone).connect(water).connect(master); s.start();
}
const tone = (f, t, v, type = 'sine', slide = 1, at = 0) => { if (!A || !on) return; const o = A.createOscillator(), g = A.createGain(), n = A.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, n); o.frequency.exponentialRampToValueAtTime(f * slide, n + t); g.gain.setValueAtTime(0, n); g.gain.linearRampToValueAtTime(v, n + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, n + t); o.connect(g).connect(master); o.start(n); o.stop(n + t + 0.02); };
const puff = (f, t, v, q = 1, at = 0) => { if (!A || !on) return; const s = A.createBufferSource(), b = A.createBiquadFilter(), g = A.createGain(), n = A.currentTime + at; s.buffer = hiss; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.setValueAtTime(v, n); g.gain.exponentialRampToValueAtTime(0.0001, n + t); s.connect(b).connect(g).connect(master); s.start(n, Math.random()); s.stop(n + t); };
export const sound = {
  wake, get on() { return on; }, set(v) { on = v; if (A) master.gain.setTargetAtTime(on ? 0.55 : 0, A.currentTime, 0.05); },
  water(flow) { if (!A) return; const a = Math.abs(flow); water.gain.setTargetAtTime(a ? 0.12 + 0.13 * Math.sqrt(a) : 0, A.currentTime, 0.12); waterTone.frequency.setTargetAtTime(flow < 0 ? 360 : 620 + 260 * a, A.currentTime, 0.15); },
  drip() { tone(900, 0.09, 0.05, 'sine', 1.9); }, tick(up) { tone(up ? 1500 : 1150, 0.03, 0.05, 'square', 0.8); }, slide() { puff(1800, 0.12, 0.12, 3); }, clunk() { tone(170, 0.12, 0.25, 'triangle', 0.6); puff(900, 0.05, 0.15); },
  bell() { for (const [f, v] of [[1318, 0.14], [2637, 0.07], [3520, 0.04]]) { tone(f, 1.1, v); tone(f, 1.1, v * 0.8, 'sine', 1, 0.24); } }, news() { puff(3200, 0.16, 0.1, 0.8); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 0.13, 'triangle', 1, i * 0.1)); },
  break(kind) {
    if (kind === 'flood') { puff(300, 3, 0.9, 0.4); puff(900, 2.4, 0.4, 0.5, 0.3); }
    else if (kind === 'freeze') for (let i = 0; i < 14; i++) tone(1800 + Math.random() * 2600, 0.3, 0.05, 'sine', 1.1, i * 0.12 * Math.random() * 2);
    else if (kind === 'fired') { tone(620, 0.9, 0.2, 'triangle', 0.2); puff(500, 0.8, 0.6, 0.5, 0.95); }
    else if (kind === 'depression') { tone(140, 2.6, 0.3, 'triangle', 0.45); tone(142, 2.6, 0.3, 'triangle', 0.44); }
    else if (kind === 'default') for (let i = 0; i < 16; i++) puff(2400 + Math.random() * 2000, 0.12, 0.13, 1.2, i * 0.07);
    else if (kind === 'retired') this.win();
    else { puff(4200, 0.5, 0.7, 0.6); for (let i = 0; i < 12; i++) tone(2200 + Math.random() * 4200, 0.35, 0.06, 'sine', 0.96, Math.random() * 0.5); puff(400, 1.4, 0.5, 0.5, 0.1); }
  },
};
