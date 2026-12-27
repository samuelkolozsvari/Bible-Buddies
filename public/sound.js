// Things you could touch (water, stone, wood, lions) are recordings from sfx/; singing, bells and jumps are made here, live. Recorded choirs play instead of ours if their files are there. The music and the narrator are files. Two buses, music and sounds, each with its own volume.
import { hz, SCALE } from './tunes.js';

const SFX = 'splash1 splash2 splash3 water smash1 smash2 thud stones1 stones2 pebble fire page crack wood cloth ring swing roar growl step click horn baa'.split(' ');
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
    for (const k of ['hallelujah', 'heaven', ...SFX.map(k => `sfx/${k}`)]) fetch(`${k}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { clips[k] = b; }, () => { /* the game plays on without it */ });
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
function hit(name, vol, { rate = 1, at = 0 } = {}) {   // never twice exactly the same
  const buffer = clips[`sfx/${name}`]; if (!buffer) return;
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buffer; s.playbackRate.value = rate * (.94 + Math.random() * .12); g.gain.value = vol; s.connect(g).connect(bus.sounds); s.start(ac.currentTime + at);
}
const any = (name, n) => name + (1 + Math.floor(Math.random() * n));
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
  click: () => hit('click', .4),
  jump: s => tone(SCALE[s] * .75, { to: SCALE[s] * 1.5, len: .13, vol: .07, type: 'square', bright: 1800 }),
  land: () => hit('step', .22),
  sing: s => sing([Math.round(69 + 12 * Math.log2(SCALE[s] / 440))], 'a', 0, .42, .3, .03),
  bloom: s => run([s % 4, s % 4 + 2, s % 4 + 4], .07, { len: .3, type: 'triangle' }),
  bell: s => { tone(SCALE[s] * 2, { len: 1.3, vol: .18 }); tone(SCALE[s] * 5.4, { len: .5, vol: .04 }); sing([62, 69, 74], 'a', .05, .8, .08, .2); },
  swap: () => { hiss(.4, .1, { from: 500, to: 3500, q: 2 }); run([5, 3, 1, 4, 7], .06, { len: .15, type: 'triangle' }); },
  home: s => { tone(SCALE[s], { to: SCALE[s] * 2, len: .25, vol: .14, type: 'triangle' }); tone(SCALE[s] * 3, { len: .4, vol: .04, at: .15 }); },
  lift: () => sing([62, 66, 69, 74], 'a', 0, .5, .12, .06),
  part: () => { hit('water', .36); tone(70, { to: 180, len: .8, vol: .1 }); },
  fall: () => { for (let i = 0; i < 6; i++) hit(any('stones', 2), .5 - i * .05, { rate: .62 + Math.random() * .2, at: i * .16 }); for (let i = 0; i < 4; i++) tone(90 - i * 8, { to: 32, len: .5, vol: .2, type: 'triangle', at: i * .2 }); },
  crack: () => hit('crack', .28),
  fire: () => hit('fire', .8),
  smash: () => hit(any('smash', 2), .45),
  ouch: s => tone(SCALE[s] * 1.5, { to: SCALE[s] * .6, len: .3, vol: .1, type: 'square', bright: 1400, vibrato: 30 }),
  grab: () => hit('cloth', .22),
  catch: s => run([s % 4, s % 4 + 2, s % 4 + 4], .05, { len: .2, type: 'triangle' }),
  sling: () => hit('swing', .38),
  clank: () => hit('ring', .26),
  bonk: () => { tone(300, { to: 90, len: .25, vol: .3, type: 'triangle' }); run([5, 7, 9], .06, { len: .25, at: .1, type: 'triangle' }); },
  warn: () => { for (const at of [0, .16]) tone(196, { len: .12, vol: .1, type: 'sawtooth', bright: 900, at }); },
  spear: () => { hit('swing', .35); hit('wood', .42, { at: .08 }); },
  pick: () => hit('pebble', .35),
  stir: () => { for (const at of [0, .35, .65, .88]) tone(98, { to: 80, len: .2, vol: .18, type: 'sawtooth', bright: 420, at }); },
  wake: () => hit('growl', .23),
  sleep: () => run([4, 2, 0], .12, { len: .3, vol: .07 }),
  roar: () => { hit('roar', .46); hit('growl', .28, { rate: .8, at: .05 }); },
  lever: () => { tone(200, { to: 120, len: .1, vol: .2, type: 'square', bright: 900 }); run([0, 2, 3, 5], .09, { len: .3, at: .15, type: 'triangle' }); },
  lap: () => hit('horn', .22),
  horn: () => hit('horn', .3),
  baa: far => hit('baa', [.65, .3, .1][far]),   // louder when somebody is close to it
  half: () => run([0, 2, 4, 7], .11, { len: .5, vol: .1, type: 'triangle' }),
  page: () => { hit('page', .5); clips.heaven ? clip('heaven', .8) : [[62, 66, 69], [67, 71, 74], [69, 74, 78]].forEach((n, i) => sing(n, 'a', i * .55, i < 2 ? .6 : 1.4, .09, .25)); },
  end: () => { if (clips.hallelujah) clip('hallelujah', .8); else { hallelujah(0, 0); hallelujah(5, 3.8); } },
  win: () => (clips.hallelujah ? clip('hallelujah', .8, 4.4) : hallelujah(0, 0)),
  lost: () => run([5, 3, 2, 0], .2, { len: .35, type: 'triangle' }),
  wrong: () => { tone(185, { to: 120, len: .3, vol: .12, type: 'square', bright: 900 }); },
  thud: () => { hit('thud', .38, { rate: .85 }); tone(90, { to: 35, len: .3, vol: .2 }); },
  splash: () => hit(any('splash', 3), .45),
  join: s => run([s, (s + 2) % 8, (s + 4) % 10], .08, { len: .22, type: 'triangle' }),
  wind: () => hiss(1.8, .7, { from: 400, to: 1100, q: 4 }),
};
export function play(k, who) { if (SOUNDS[k]) { unlock(); SOUNDS[k](who); } }

// ---------- music ----------
// One recording for every mission, and four of nature alone; build/music.py makes them ready. The last RING seconds fade away over the beginning of the next round.
const RING = 7;
let song = null;   // { key, out, buffer, next }
export function music(key) {
  if ((song?.key ?? null) === key) return;
  if (song) { const { out } = song, t = ac.currentTime; out.gain.setTargetAtTime(0, t, .4); setTimeout(() => out.disconnect(), 3000); }
  song = null; if (!key) return;
  unlock(); const mine = song = { key, out: ac.createGain() }; mine.out.connect(key.startsWith('quiet') ? bus.sounds : bus.duck);
  fetch(`music/${key}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { mine.buffer = b; }, () => { /* the game plays on without it */ });
}
setInterval(() => {
  if (!song?.buffer || ac.state !== 'running' || song.next > ac.currentTime + 3) return;
  const s = ac.createBufferSource(), t = Math.max(song.next ?? 0, ac.currentTime + .05); s.buffer = song.buffer; s.connect(song.out); s.start(t); song.next = t + s.buffer.duration - RING;
}, 100);
