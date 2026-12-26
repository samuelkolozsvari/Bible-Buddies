// All sound is made here, live. Recorded choirs play instead of ours if their files are there. Two buses, music and sounds, each with its own volume.
import { TUNES, read, hz, SCALE } from './tunes.js';

const level = { music: .6, sounds: .8 };
let ac, bus = {}, hall, noise;
export function unlock() {
  if (!ac) {
    ac = new AudioContext();
    const out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    for (const k of ['music', 'sounds']) { bus[k] = ac.createGain(); bus[k].gain.value = level[k]; bus[k].connect(out); }
    bus.duck = ac.createGain(); bus.duck.connect(bus.music);
    noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // a church to sing in
    const room = ac.createBuffer(2, ac.sampleRate * 2.2, ac.sampleRate);
    for (const ch of [0, 1]) { const d = room.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3; }
    hall = ac.createConvolver(); hall.buffer = room; const wet = ac.createGain(); wet.gain.value = .5; hall.connect(wet).connect(bus.sounds);
    for (const k of ['hallelujah', 'heaven']) fetch(`${k}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { clips[k] = b; }, () => { /* the game plays on without it */ });
  }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
export function volume(k, v) { level[k] = v; if (ac) bus[k].gain.setTargetAtTime(v, ac.currentTime, .03); }
export function duck(v) { if (ac) bus.duck.gain.setTargetAtTime(v, ac.currentTime, .06); }

function tone(freq, { to = freq, len = .2, vol = .15, type = 'sine', at = 0, vibrato = 0, bright = 0, out = bus.sounds } = {}) {
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  if (vibrato) { const v = ac.createOscillator(), d = ac.createGain(); v.frequency.value = 6; d.gain.value = vibrato; v.connect(d).connect(o.frequency); v.start(t); v.stop(t + len); }
  let n = o; if (bright) { const f = ac.createBiquadFilter(); f.frequency.value = bright; n = o.connect(f); }
  n.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function hiss(len, vol, { from = 2000, to = from, q = 1, type = 'bandpass', at = 0, out = bus.sounds } = {}) {
  const t = ac.currentTime + at, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noise; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * .5); s.stop(t + len);
}
// A choir: a few slightly different voices per note, shaped by the vowel they sing.
const VOWEL = { a: [[800, 1], [1200, .6], [2800, .25]], e: [[450, 1], [1900, .5], [2600, .3]], u: [[340, 1], [700, .4], [2500, .08]] };
function sing(midis, vowel, at, len, vol = .1, swell = .05) {
  const t = ac.currentTime + at, g = ac.createGain(), mix = ac.createGain();
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + swell); g.gain.setValueAtTime(vol, t + Math.max(swell, len - .1)); g.gain.linearRampToValueAtTime(.0001, t + len + .12);
  for (const [f, a] of VOWEL[vowel]) { const b = ac.createBiquadFilter(), v = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 5; v.gain.value = a * 2.4; mix.connect(b).connect(v).connect(g); }
  for (const m of midis) for (const off of [-9, 0, 8]) {
    const o = ac.createOscillator(), v = ac.createOscillator(), d = ac.createGain();
    o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = off; v.frequency.value = 5 + off * .06; d.gain.value = 14; v.connect(d).connect(o.detune);
    const part = ac.createGain(); part.gain.value = .3; o.connect(part).connect(mix); for (const x of [o, v]) { x.start(t); x.stop(t + len + .15); }
  }
  g.connect(bus.sounds); g.connect(hall);
}
// Ha-lle-lu-jah! Once for a mission, twice for the whole journey.
const HALLELUJAH = [[62, 66, 69], [62, 67, 71], [64, 69, 73], [62, 66, 69, 74]];
const hallelujah = (up, at) => HALLELUJAH.forEach((n, i) => sing(n.map(m => m + up), 'aeua'[i], at + i * .5, i < 3 ? .42 : 1.9, .24, .06));
// The recorded choirs: hallelujah.mp3 and heaven.mp3, both optional.
const clips = {};
function clip(name, vol, len) {
  const buffer = clips[name]; if (!buffer) return;
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime, end = Math.min(len ?? buffer.duration, buffer.duration);
  s.buffer = buffer; g.gain.setValueAtTime(vol, t); g.gain.setValueAtTime(vol, t + end - .4); g.gain.linearRampToValueAtTime(0, t + end);
  s.connect(g).connect(bus.sounds); s.start(t); s.stop(t + end);
}

// The narrator of the story films. Called on every frame: `id` is the film, or null for silence; `age` its seconds, below 0 to only get it ready.
let track = {}, voice = null;   // track: { id, buffer }, voice: { s, g, id, zero }
export function tell(id, age) {
  if (!ac) return;
  if (id && track.id !== id) { const mine = track = { id }; fetch(`voice/${id}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { mine.buffer = b; }, () => { /* the captions tell it */ }); }
  const now = ac.currentTime, on = id && age >= 0;
  if (voice && (!on || voice.id !== id || Math.abs(now - voice.zero - age) > .3)) { voice.g.gain.setTargetAtTime(0, now, .02); voice.s.stop(now + .15); voice = null; }
  if (!on || voice || !track.buffer || age >= track.buffer.duration) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = track.buffer; s.connect(g).connect(bus.sounds); s.start(now, age); voice = { s, g, id, zero: now - age };
}

const run = (notes, gap, o) => notes.forEach((n, i) => tone(SCALE[n], { ...o, at: (o.at ?? 0) + i * gap }));
const SOUNDS = {
  click: () => tone(660, { to: 880, len: .07, vol: .1, type: 'triangle' }),
  jump: s => tone(SCALE[s] * .75, { to: SCALE[s] * 1.5, len: .13, vol: .07, type: 'square', bright: 1800 }),
  land: () => { tone(130, { to: 60, len: .08, vol: .1 }); hiss(.05, .04, { from: 700 }); },
  sing: s => sing([Math.round(69 + 12 * Math.log2(SCALE[s] / 440))], 'a', 0, .42, .3, .03),
  bloom: s => run([s % 4, s % 4 + 2, s % 4 + 4], .07, { len: .3, type: 'triangle' }),
  bell: s => { tone(SCALE[s] * 2, { len: 1.3, vol: .18 }); tone(SCALE[s] * 5.4, { len: .5, vol: .04 }); sing([62, 69, 74], 'a', .05, .8, .08, .2); },
  swap: () => { hiss(.4, .1, { from: 500, to: 3500, q: 2 }); run([5, 3, 1, 4, 7], .06, { len: .15, type: 'triangle' }); },
  home: s => { tone(SCALE[s], { to: SCALE[s] * 2, len: .25, vol: .14, type: 'triangle' }); tone(SCALE[s] * 3, { len: .4, vol: .04, at: .15 }); },
  lift: () => sing([62, 66, 69, 74], 'a', 0, .5, .12, .06),
  part: () => { hiss(1, .16, { from: 250, to: 1400, q: .7 }); tone(70, { to: 180, len: .8, vol: .16 }); },
  fall: () => { for (let i = 0; i < 9; i++) { tone(110 - i * 5, { to: 32, len: .5, vol: .22, type: 'triangle', at: i * .11 }); hiss(.3, .16, { from: 400, to: 120, at: i * .11 }); } },
  smash: () => { hiss(.18, .2, { from: 3200, to: 900, q: .8 }); tone(420, { to: 160, len: .1, vol: .08, type: 'triangle' }); },
  ouch: s => tone(SCALE[s] * 1.5, { to: SCALE[s] * .6, len: .3, vol: .1, type: 'square', bright: 1400, vibrato: 30 }),
  grab: s => { tone(SCALE[s] * .8, { to: SCALE[s] * 1.3, len: .09, vol: .12, type: 'triangle' }); hiss(.06, .1, { from: 900 }); },
  catch: s => run([s % 4, s % 4 + 2, s % 4 + 4], .05, { len: .2, type: 'triangle' }),
  sling: () => hiss(.22, .8, { from: 700, to: 3800, q: 3 }),
  clank: () => { tone(1250, { len: .16, vol: .06, type: 'square', bright: 3000 }); tone(1870, { len: .12, vol: .04, type: 'square', bright: 4000 }); },
  bonk: () => { tone(300, { to: 90, len: .25, vol: .3, type: 'triangle' }); run([5, 7, 9], .06, { len: .25, at: .1, type: 'triangle' }); },
  warn: () => { for (const at of [0, .16]) tone(196, { len: .12, vol: .1, type: 'sawtooth', bright: 900, at }); },
  spear: () => { hiss(.25, .2, { from: 2600, to: 500, q: 1.5 }); tone(140, { to: 60, len: .2, vol: .2 }); },
  pick: s => tone(SCALE[s] * 2, { to: SCALE[s] * 3, len: .1, vol: .1, type: 'triangle' }),
  stir: () => { for (const at of [0, .35, .65, .88]) tone(98, { to: 80, len: .2, vol: .18, type: 'sawtooth', bright: 420, at }); },
  wake: () => tone(233, { to: 220, len: .5, vol: .1, type: 'sawtooth', bright: 800 }),
  sleep: () => run([4, 2, 0], .12, { len: .3, vol: .07 }),
  roar: () => { hiss(.7, .3, { from: 500, to: 180, q: .8 }); tone(130, { to: 65, len: .7, vol: .3, type: 'sawtooth', bright: 600, vibrato: 14 }); },
  lever: () => { tone(200, { to: 120, len: .1, vol: .2, type: 'square', bright: 900 }); run([0, 2, 3, 5], .09, { len: .3, at: .15, type: 'triangle' }); },
  lap: () => { for (const [f, at, len] of [[294, 0, .18], [392, .2, .18], [440, .4, .6]]) tone(f, { len, vol: .1, type: 'sawtooth', bright: 1500, at }); },
  page: () => (clips.heaven ? clip('heaven', .8) : [[62, 66, 69], [67, 71, 74], [69, 74, 78]].forEach((n, i) => sing(n, 'a', i * .55, i < 2 ? .6 : 1.4, .09, .25))),
  end: () => { if (clips.hallelujah) clip('hallelujah', .8); else { hallelujah(0, 0); hallelujah(5, 3.8); } },
  win: () => (clips.hallelujah ? clip('hallelujah', .8, 4.4) : hallelujah(0, 0)),
  lost: () => run([5, 3, 2, 0], .2, { len: .35, type: 'triangle' }),
  wrong: () => { tone(185, { to: 120, len: .3, vol: .12, type: 'square', bright: 900 }); },
  thud: () => { tone(90, { to: 35, len: .4, vol: .4 }); hiss(.2, .12, { from: 300 }); },
  splash: () => { hiss(.45, .2, { from: 1800, to: 400, q: .7 }); tone(500, { to: 90, len: .25, vol: .08 }); },
  join: s => run([s, (s + 2) % 8, (s + 4) % 10], .08, { len: .22, type: 'triangle' }),
  wind: () => hiss(1.8, .7, { from: 400, to: 1100, q: 4 }),
};
export function play(k, who) { if (SOUNDS[k]) { unlock(); SOUNDS[k](who); } }

// ---------- music ----------
let song = null;   // { key, calm, tune, data, beat, time }
// calm: the same tune, slow and soft, as the music of a story film
export function music(key, calm = false) {
  if (song?.key === key && song.calm === calm) return;
  song = null;
  if (TUNES[key]) { unlock(); const tune = calm ? { ...TUNES[key], soft: true, strings: true, drums: false, bpm: Math.min(80, TUNES[key].bpm * .65) } : TUNES[key]; song = { key, calm, tune, data: read(tune), beat: 0, time: ac.currentTime + .1 }; }
}
// One held note that swells and fades, under the melody of a story film.
function strings(freq, len, at, out) {
  const t = ac.currentTime + at, g = ac.createGain(), f = ac.createBiquadFilter(); f.frequency.value = 1100;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.022, t + Math.min(.6, len / 2)); g.gain.setValueAtTime(.022, t + len); g.gain.linearRampToValueAtTime(0, t + len + .5);
  for (const off of [-6, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = off; o.connect(f); o.start(t); o.stop(t + len + .55); }
  f.connect(g).connect(out);
}
// Play the beats from a to b, starting `at` seconds from now.
function stretch({ tune, data }, a, b, at, beat) {
  const out = bus.duck, when = x => at + (x - a) * beat, inside = o => o.at >= a - 1e-6 && o.at < b - 1e-6, { soft, bar } = tune;
  for (const n of data.notes.filter(inside)) {
    const o = { len: Math.min(n.len * beat * .95, soft ? 2 : .45), at: when(n.at), out };
    if (soft) { tone(hz(n.midi), { ...o, len: n.len * beat * 1.3, vol: .11, type: 'triangle' }); tone(hz(n.midi + 12), { ...o, vol: .025 }); }
    else { tone(hz(n.midi), { ...o, vol: .085, type: 'square', bright: 2600 }); tone(hz(n.midi - 12), { ...o, vol: .035, type: 'triangle' }); }
  }
  if (tune.strings) data.chords.filter(inside).forEach(c => {
    const root = 48 + c.root - (c.root > 6 ? 12 : 0);
    for (const i of [0, 7, 12 + c.third, 19]) strings(hz(root + i), c.len * beat, when(c.at), out);
  });
  for (let x = Math.ceil(a - 1e-6); x < b - 1e-6; x++) {
    const c = data.chords.findLast(c => c.at <= x + 1e-6), first = x % bar === 0, low = first || (bar === 4 && x % 4 === 2), root = 36 + c.root;
    if (low) tone(hz(root + (first ? 0 : 7) + (root < 40 ? 12 : 0)), { len: beat * .8, vol: soft ? .1 : .17, type: 'triangle', at: when(x), out });
    else for (const i of [0, c.third, 7]) tone(hz(60 + c.root + i - (c.root > 6 ? 12 : 0)), { len: beat * (soft ? .9 : .35), vol: .03, type: soft ? 'sine' : 'square', bright: soft ? 0 : 1600, at: when(x), out });
    if (tune.drums) {
      if (low) tone(120, { to: 45, len: .12, vol: .2, at: when(x), out }); else hiss(.09, .05, { from: 1800, q: .6, at: when(x), out });
      for (const d of [0, .5]) hiss(.03, d ? .035 : .02, { from: 8000, type: 'highpass', at: when(x + d), out });
    }
  }
}
setInterval(() => {
  if (!song || ac.state !== 'running') return;
  const beat = 60 / song.tune.bpm;
  if (song.time < ac.currentTime - 1) song.time = ac.currentTime + .05;   // the computer was asleep
  while (song.time < ac.currentTime + .4) {
    stretch(song, song.beat, song.beat + 1, Math.max(0, song.time - ac.currentTime), beat);
    song.beat = (song.beat + 1) % song.data.beats; song.time += beat;
  }
}, 100);
