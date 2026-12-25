// All sound is synthesised here. Every Muki has its own note, and any mix of them is in tune.
const SCALE = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3];
let ac, out;
function audio() {
  if (!ac) { ac = new AudioContext(); out = ac.createDynamicsCompressor(); out.connect(ac.destination); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(freq, { to = freq, len = .2, vol = .15, type = 'sine', at = 0, vibrato = 0 } = {}) {
  const a = audio(), t = a.currentTime + at, o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  if (vibrato) { const v = a.createOscillator(), d = a.createGain(); v.frequency.value = 6; d.gain.value = vibrato; v.connect(d).connect(o.frequency); v.start(t); v.stop(t + len); }
  o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
const run = (notes, gap, o) => notes.forEach((n, i) => tone(SCALE[n], { ...o, at: i * gap }));
const SOUNDS = {
  jump: s => tone(SCALE[s] * .75, { to: SCALE[s] * 1.3, len: .12, vol: .06, type: 'triangle' }),
  land: () => tone(120, { to: 60, len: .08, vol: .1 }),
  sing: s => { tone(SCALE[s], { len: .5, vol: .16, type: 'triangle', vibrato: 6 }); tone(SCALE[s] * 2, { len: .4, vol: .04 }); },
  bloom: s => run([s % 4, s % 4 + 2, s % 4 + 4], .07, { len: .3 }),
  bell: s => { tone(SCALE[s] * 2, { len: 1.2, vol: .18 }); tone(SCALE[s] * 5.4, { len: .5, vol: .04 }); },
  fly: () => run([5, 7], .08, { len: .25 }),
  home: s => tone(SCALE[s], { to: SCALE[s] * 2, len: .25, vol: .14 }),
  lift: () => run([0, 3, 5], .06, { len: .35 }),
  chord: () => run([0, 2, 3, 5, 7], .03, { len: 1, vol: .1, type: 'triangle' }),
  win: () => run([0, 2, 3, 5, 3, 5, 7], .12, { len: .35, type: 'triangle' }),
  wrong: () => tone(185, { to: 120, len: .3, vol: .12, type: 'triangle' }),
  thud: () => tone(90, { to: 35, len: .4, vol: .4 }),
  splash: () => tone(500, { to: 90, len: .3, vol: .1 }),
  join: s => run([s, (s + 2) % 8], .09, { len: .25 }),
  wind: () => tone(300, { to: 520, len: 1.2, vol: .05, type: 'triangle', vibrato: 40 }),
};
export const play = (k, slot) => SOUNDS[k]?.(slot);
export const unlock = audio;
