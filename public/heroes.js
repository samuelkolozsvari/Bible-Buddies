// The heroes: big round heads on small robes. Drawn around the feet at 0,0; the head is 60 wide and ends 84 up.
import { TAU, INK, PAPER, RED, seed, mix, canvas, trace, path, bar, brush, shape, oval, dot, line } from './pen.js';

const DARK = '#5b4138', WHITE = '#f3eee2', BROWN = '#8a5a3c';
// long: hair down to here; hood: a veil in this colour; beard: how long; hat: worn on the head; hold: carried in the near hand. Names are in text.js.
export const CAST = [
  { col: '#d9bf84', skin: '#e7b48f', hair: WHITE, beard: 1.1, hat: 'dove' },   // Noah
  { col: '#cf5446', skin: '#d29b70', hood: '#f0dfb6', beard: .8, bc: '#b9b0ae', band: '#8a3340', hold: 'staff' },   // Moses
  { col: '#ea8ca6', skin: '#dda67a', hair: DARK, long: 1, hold: 'drum' },   // Miriam
  { col: '#4fae9b', skin: '#efbd92', hair: '#c0603a', curls: true, hold: 'harp' },   // David
  { col: '#9270c2', skin: '#dba47a', hair: DARK, long: 1, hat: 'crown' },   // Esther
  { col: '#b57f52', skin: '#c68c64', hair: DARK, long: 1.5, beard: .25, band: '#d9503f' },   // Samson
  { col: '#ecc24e', skin: '#d59d70', hood: '#df8350', hold: 'wheat' },   // Ruth
  { col: '#5272bd', skin: '#d0986d', hair: DARK, hat: 'lion' },   // Daniel
  { col: '#79b2e0', skin: '#edbd96', hood: '#79b2e0' },   // Mary
  { col: '#e9964c', skin: '#dfa87d', hair: DARK, stripes: ['#cf5470', '#f0d267', '#5fa877', '#5b87c6'] },   // Joseph
  { col: '#7dac58', skin: '#b17a59', hair: DARK, curls: true, hat: 'palm' },   // Deborah
  { col: '#c0c957', skin: '#e6b086', hair: BROWN, beard: .2, hat: 'fish' },   // Jonah
  { col: '#f6f0e2', skin: '#d29a6e', hair: BROWN, long: .9, part: true, beard: .3, sash: RED },   // Jesus
  { col: '#8b9aa8', skin: '#dba67c', hair: '#4a3a36', bald: true, beard: .75, hold: 'pen' },   // Paul
];
const RX = 30, RY = 26, MID = -58, NECK = -33, HEM = -7, HAND = [26, -26], PEN = 3;
const at = (u, v) => [u * RX, MID + v * RY], thru = (p, closed = false) => trace(p, { closed, thru: true, wob: 1.2 });
// A shape in the careful pen, for the parts that are drawn once.
function fill(c, p, col, { w = PEN, inside, sharp } = {}) {
  const t = sharp ? trace(p.flatMap(q => [q, q]), { closed: true, wob: .6 }) : thru(p, true), q = path(t, true);
  c.fillStyle = PAPER; c.fill(q); c.save(); c.translate(1.2, 1); c.fillStyle = col; c.fill(q); c.restore();
  if (inside) { c.save(); c.clip(q); inside(); c.restore(); }
  if (w) brush(c, [...t, ...t.slice(1, 4)], w);
}
const PARTS = {
  back(c, k) {
    if (k.hood) fill(c, [at(-.75, -1.15), at(.75, -1.15), at(1.26, -.1), at(1.35, 1.35), at(0, 1.7), at(-1.35, 1.35), at(-1.26, -.1)], k.hood);
    else if (k.long) fill(c, [at(-.8, -.95), at(.8, -.95), at(1.24, .1), at(1.22, k.long + .15), at(.5, k.long + .4), at(-.5, k.long + .4), at(-1.24, k.long + .15), at(-1.24, .1)], k.hair);
  },
  body(c, k) {
    const m = (NECK + HEM) / 2;
    fill(c, [[-10, NECK], [0, NECK - 2], [10, NECK], [15.5, m], [18, HEM - 2], [9, HEM + 1], [-9, HEM], [-18, HEM - 2], [-15.5, m]], k.col, { inside() {
      k.stripes?.forEach((col, j) => { const X = (j - 1.5) * 9.4; c.fillStyle = col; c.beginPath(); c.moveTo(X * .5 - 2.3, NECK - 4); c.lineTo(X * .5 + 2.3, NECK - 4); c.lineTo(X * 1.1 + 2.3, HEM + 4); c.lineTo(X * 1.1 - 2.3, HEM + 4); c.fill(); });
      if (k.sash) brush(c, thru([[-22, m + 1], [0, m + 2.5], [22, m + 1]]), 4.5, k.sash);
    } });
  },
  head(c, k) {
    const e = k.hood ? .82 : .97, roof = MID - RY - 2;
    fill(c, k.hood ? oval(...at(0, .05), RX * .84, RY * .9, 10, -1.9) : oval(0, MID, RX, RY, 10, -1.9), k.skin);
    if (k.beard) { const L = k.beard * .5; fill(c, [at(-e, .16), at(-e * .86, .7), at(-.42, .92 + L * .7), at(0, 1.02 + L), at(.42, .92 + L * .7), at(e * .86, .7), at(e, .16), at(.52, .44), at(0, .36), at(-.52, .44)], k.bc ?? k.hair); }
    if (k.curls) for (const [a, b] of [[-1.02, -.2], [-.86, -.68], [-.36, -1.02], [.24, -1.04], [.76, -.78], [1.02, -.24]]) fill(c, oval(...at(a, b), RX * .34, RX * .32, 7), k.hair);
    else if (k.bald) for (const s of [-1, 1]) fill(c, oval(...at(s * .93, -.02), RX * .17, RX * .4, 8, s * .3), k.hair);
    else if (k.part) fill(c, [at(-1.06, .55), at(-1.1, -.3), at(-.6, -1.02), at(0, -1.13), at(.6, -1.02), at(1.1, -.3), at(1.06, .55), at(.78, .1), at(.5, -.42), at(0, -.76), at(-.5, -.42), at(-.78, .1)], k.hair);
    else if (k.hair) fill(c, [at(-1.05, .06), at(-.98, -.6), at(-.4, -1.1), at(.4, -1.12), at(.98, -.6), at(1.05, .06), at(.62, -.36), at(0, -.42), at(-.6, -.32)], k.hair);
    if (k.band) brush(c, thru([at(-e * 1.02, -.42), at(0, -.56), at(e * 1.02, -.42)]), RY * .2, k.band);
    if (!k.hat) return;
    c.translate(0, roof + { crown: 4, dove: -3, lion: -8, palm: 4, fish: -5 }[k.hat]); c.scale(1.1, 1.1);
    if (k.hat === 'crown') fill(c, [[-12, 0], [-14, -15], [-6, -7], [0, -17], [6, -7], [14, -15], [12, 0]], '#f2c14e', { sharp: true });
    if (k.hat === 'dove') { fill(c, [[-15, 1], [-6, -4], [3, -10], [11, -9], [10, -2], [3, 5], [-7, 5]], '#ffffff'); brush(c, thru([[-6, -1], [-2, 2], [3, -2]]), 1.8); dot(c, 7, -6, 1.2); brush(c, [[12, -7], [17, -5]], 2.8, '#e39a3a'); }
    if (k.hat === 'lion') { fill(c, Array.from({ length: 18 }, (_, j) => { const a = j / 18 * TAU, r = j % 2 ? 14 : 10.5; return [Math.cos(a) * r, Math.sin(a) * r]; }), '#c87a38', { sharp: true }); fill(c, oval(0, 1, 7.5, 7), '#f1c36b', { w: 2 }); for (const [x, y] of [[-2.6, 0], [2.6, 0], [0, 3]]) dot(c, x, y, 1.2); }
    if (k.hat === 'palm') for (const a of [-1, 1, -.45, .45]) { const s = Math.sin(a), q = Math.cos(a); fill(c, [[0, 2], [s * 12 - 4 * q, -q * 12 - 4 * s], [s * 24, -q * 23], [s * 12 + 4 * q, -q * 12 + 4 * s]], '#6aa552'); }
    if (k.hat === 'fish') { fill(c, [[-17, 0], [-8, -8], [5, -8], [14, -2], [22, -10], [21, 6], [13, 1], [4, 6], [-9, 6]], '#6fa3cc'); dot(c, -10, -2, 1.4); }
  },
  // drawn where the hand is when the hero stands still and looks to the right
  hold(c, k) {
    const [X, Y] = HAND;
    if (k.hold === 'staff') { const p = thru([[X, -1], [X + 1, MID], [X + 1, MID - RY * 1.1], [X + 7, MID - RY * 1.45], [X + 13, MID - RY * 1.05]]); brush(c, p, 7.6); brush(c, p, 4, '#a06c44'); return; }
    c.translate(X, Y); c.scale(1.1, 1.1);
    if (k.hold === 'drum') { c.translate(5, -2); fill(c, oval(0, 0, 10), '#f5e4bd'); for (let j = 0; j < 5; j++) dot(c, Math.cos(j * 1.26) * 10, Math.sin(j * 1.26) * 10, 2.4); }
    if (k.hold === 'harp') { c.translate(4, -4); fill(c, [[-6, 11], [-8, -13], [2, -10], [13, -14], [6, 4]], '#e0a94c', { sharp: true }); for (const q of [-3, 1, 5]) brush(c, [[q, -8], [q - 1, 5]], 1.1); }
    if (k.hold === 'pen') { c.rotate(.3); brush(c, [[0, 17], [0, -6]], 2.6); fill(c, [[0, -3], [-8, -11], [-9, -25], [-3, -38], [8, -47], [9, -32], [7, -16]], '#ffffff', { w: 2.4 }); brush(c, [[0, -2], [1, -20], [5, -38]], 1.6); for (const y of [-14, -23]) line(c, [[-7, y - 5], [0, y]], 1.5); }
    if (k.hold === 'wheat') for (const a of [.35, .75, 1.15]) { const q = Math.sin(a) * 24, z = -Math.cos(a) * 24; brush(c, [[-q * .3, -z * .3], [q, z]], 1.9, '#a9772a'); fill(c, oval(q, z, 3.4, 6.6, 8), '#f2cf5e', { w: 2.2 }); }
  },
};
// The still parts of a hero are drawn once; a frame only moves them around.
const BIG = 4, parts = new Map();
function put(c, who, name) {
  const k = CAST[who], key = `${who}${name}`; if (name === 'hold' ? !k.hold : name === 'back' && !k.hood && !k.long) return;
  if (!parts.has(key)) parts.set(key, canvas(130 * BIG, 145 * BIG, c => { c.scale(BIG, BIG); c.translate(65, 125); c.lineJoin = 'round'; seed(key); PARTS[name](c, k); }));
  c.drawImage(parts.get(key), -65, -125, 130, 145);
}

// A small round bow, up or down: smiles, closed eyes.
const bow = (c, x, y, w, h, thick) => { c.strokeStyle = INK; c.lineWidth = thick; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + h * 1.7, x + w, y); c.stroke(); };

/** p: x,y = centre of the feet; mood: sing | happy | fall | push | sleep | stun | idle; carry: arms over the head; spin: turn in the air; pad: colour of the game controller in both hands; reach: where both hands are */
export function hero(c, { x, y, who, t, face = 1, walk = 0, sq = 0, air = false, mood = 'idle', scale = 1, sway = 0, carry = false, spin = 0, pad = null, reach = null, phase = who * 1.7 }) {
  const k = CAST[who], step = Math.sin(walk), bob = air || !walk ? 0 : Math.abs(Math.cos(walk)) * 3;
  seed(`hero${who}`); c.save(); c.imageSmoothingQuality = 'high'; c.translate(x, y); if (spin) { c.translate(0, -44 * scale); c.rotate(spin); c.translate(0, 44 * scale); }
  c.scale(scale * (1 + sq), scale * (1 - sq));
  for (const s of [-1, 1]) bar(c, [[s * 7.5, HEM - 3], [s * (7.5 + (air ? 3 : 0)) + step * s * 7, -4 - (air ? 0 : Math.max(0, Math.cos(walk) * s) * (walk ? 5 : 0))]], 5, k.skin, PEN);
  c.translate(0, -bob); c.rotate(sway * .07);
  c.save(); c.translate(0, MID); c.rotate(-sway * .1); c.translate(0, -MID); put(c, who, 'back'); c.restore();   // hair and veils trail behind the walk
  const up = carry || mood === 'sing' || mood === 'happy' || air, swing = Math.sin(t * 9 + phase) * (mood === 'sing' || mood === 'fall' ? 3 : 0) + step * 3;
  const hand = s => (reach ? reach[s < 0 ? 0 : 1] : pad ? [s * 17, -20] : up ? [s * 35, MID - RY * (carry ? 1.25 : .95) + swing * s] : mood === 'push' ? [face * (s === face ? 32 : 25), -24 - (s === face ? 4 : -2)] : [s * HAND[0], (s === face ? HAND[1] : -18) + swing * s]);
  const fist = ([a, b]) => { dot(c, a, b, 5, INK); dot(c, a, b, 2.9, k.skin); };
  const arm = s => { bar(c, [[s * 8, NECK + 7], hand(s)], 5, k.col, PEN); fist(hand(s)); };
  arm(-1); arm(1); put(c, who, 'body');
  c.save(); c.translate(0, NECK); c.rotate(-sway * .05); c.translate(0, -NECK); put(c, who, 'head');
  const blink = (t * .37 + phase) % 1 < .035, X0 = face * .12 * RX, Y = MID, [mx, my] = [X0, MID + RY * (.42 + (k.beard ? .2 : 0))], glad = mood === 'sing' || mood === 'happy';
  for (const s of [-1, 1]) {
    const X = X0 + s * 12;
    if (!k.beard) { c.globalAlpha *= .4; dot(c, X0 * .5 + s * RX * (k.hood ? .5 : .64), Y + RY * .34, RX * .13, '#e0566a'); c.globalAlpha /= .4; }
    if (glad) bow(c, X, Y + 1.6, 4, -5, 2.3);
    else if (mood === 'sleep' || blink) bow(c, X, Y, 3.8, 3, 2.3);
    else if (mood === 'stun') { line(c, [[X - 3.4, Y - 3.4], [X + 3.4, Y + 3.4]], 2.3); line(c, [[X + 3.4, Y - 3.4], [X - 3.4, Y + 3.4]], 2.3); }
    else {
      const b = mood === 'fall' ? 1.25 : 1; c.fillStyle = INK; c.beginPath(); c.ellipse(X, Y, 2.5 * b, 4 * b, 0, 0, TAU); c.fill(); dot(c, X + .8, Y - 1.4, 1, '#fff');
      if (mood === 'push') line(c, [[X - 4, Y - 7 - s * face * 1.8], [X + 4, Y - 7 + s * face * 1.8]], 2.3);
    }
  }
  if (mood === 'sing' || mood === 'fall' || mood === 'stun') { const b = mood === 'sing' ? 1.25 : 1; c.beginPath(); c.ellipse(mx, my + 1, 2.9 * b, 3.7 * b, 0, 0, TAU); c.fillStyle = '#7a2c40'; c.fill(); c.lineWidth = 1.6; c.strokeStyle = INK; c.stroke(); }
  else if (mood === 'push') bow(c, mx, my + 1, 3.8, -2.4, 2.2);
  else bow(c, mx, my - 1, 4.6, 4.2, 2.2);
  c.restore();
  if (pad) {   // a game controller, held in both hands
    c.save(); c.translate(0, -19); c.scale(.8, .8);
    shape(c, [[-15, -9], [-5, -7], [5, -7], [15, -9], [22, -2], [24, 11], [17, 13], [10, 6], [-10, 6], [-17, 13], [-24, 11], [-22, -2]], pad, { w: 3.6 });
    line(c, [[-16, -1], [-8, -1]], 3); line(c, [[-12, -5], [-12, 3]], 3); dot(c, 9, 1, 2.6, '#f2c24f'); dot(c, 15, -3.5, 2.6, RED); c.restore();
    for (const s of [-1, 1]) fist([s * 18, -15]);
  } else if (k.hold && !reach && !up && mood !== 'push') { c.save(); c.scale(face, 1); c.translate(0, swing); put(c, who, 'hold'); c.restore(); fist(hand(face)); }
  c.restore();
}

// The head alone, painted once: marks what belongs to whom, everywhere in the game.
const faces = new Map();
export function face(who) {
  if (!faces.has(who)) faces.set(who, canvas(160, 160, c => {
    const ring = path(trace(oval(80, 80, 73, 73, 14), { closed: true }), true); c.save(); c.clip(ring); c.fillStyle = mix(CAST[who].col, PAPER, .55); c.fillRect(0, 0, 160, 160);
    hero(c, { x: 80, y: 190, who, t: 1, scale: 1.75 }); c.restore(); c.lineWidth = 7; c.strokeStyle = INK; c.stroke(ring);
  }));
  return faces.get(who);
}
export const badge = (c, who, x, y, r) => c.drawImage(face(who), x - r, y - r, r * 2, r * 2);
