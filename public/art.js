// Real-time hand-painted look: watercolour washes, paper grain and ink lines that "boil" (redraw with a wobble).
// Inspired by the style of github.com/JohnHeibel/ClaudeAnimationBase; everything here is drawn with plain canvas.
import { W, H } from './game.js';

const TAU = Math.PI * 2;
export const INK = '#2a2336', CREAM = '#fff4de';
export const FONT = '"Chalkboard SE","Segoe Print","Comic Neue",cursive';
export const CAST = [
  { name: 'Sprig', col: '#86b56a', dark: '#4d7a45' }, { name: 'Capp', col: '#e0705c', dark: '#9c3d3f' },
  { name: 'Whorl', col: '#9a80c8', dark: '#5f4a8f' }, { name: 'Petal', col: '#ef9fb4', dark: '#b8587c' },
  { name: 'Corn', col: '#e6b04c', dark: '#96642f' }, { name: 'Puff', col: '#7fb6da', dark: '#43749f' },
  { name: 'Twig', col: '#55b0a4', dark: '#2c6e6c' }, { name: 'Lune', col: '#e9dfcb', dark: '#93856f' },
];
// Body proportions, so the silhouettes differ even without colour.
const BUILD = [[25, 27, .16], [27, 24, .1], [23, 29, .22], [24, 28, .05], [28, 24, .2], [28, 25, 0], [21, 30, .12], [25, 26, -.08]];

let boil = 0, rnd = Math.random;
export const setBoil = t => { boil = Math.floor(t * 9); };
const seeded = s => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
function seed(key, frame = boil) { let h = 2166136261; for (const c of key + '|' + frame) h = Math.imul(h ^ c.charCodeAt(0), 16777619); rnd = seeded(h); }
const jit = a => (rnd() * 2 - 1) * a;

function canvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c;
}
let blotch, grain;
export function initArt() {
  rnd = seeded(7);
  // Pigment pooling: soft dark and light blobs that tile.
  blotch = canvas(512, 512, c => {
    for (let i = 0; i < 90; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 20 + rnd() * 80, col = i % 3 ? '42,35,70' : '255,250,230';
      for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) {
        const g = c.createRadialGradient(x + ox, y + oy, r * .2, x + ox, y + oy, r);
        g.addColorStop(0, `rgba(${col},.05)`); g.addColorStop(.85, `rgba(${col},.08)`); g.addColorStop(1, `rgba(${col},0)`);
        c.fillStyle = g; c.fillRect(x + ox - r, y + oy - r, 2 * r, 2 * r);
      }
    }
  });
  grain = canvas(W, H, c => {
    c.fillStyle = '#fbf3e4'; c.fillRect(0, 0, W, H);
    for (let i = 0; i < 26000; i++) { c.fillStyle = `rgba(90,70,60,${rnd() * .1})`; c.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 1.5); }
    c.lineWidth = 1;
    for (let i = 0; i < 700; i++) {
      const x = rnd() * W, y = rnd() * H; c.strokeStyle = `rgba(110,85,70,${.04 + rnd() * .08})`;
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + jit(20), y + jit(20), x + jit(36), y + jit(36)); c.stroke();
    }
    const g = c.createRadialGradient(W / 2, H / 2, H * .5, W / 2, H / 2, W * .62);
    g.addColorStop(0, 'rgba(60,40,70,0)'); g.addColorStop(1, 'rgba(60,40,70,.3)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  });
}
export function paper(c) { c.save(); c.globalCompositeOperation = 'multiply'; c.drawImage(grain, 0, 0); c.restore(); }

// ---------- strokes ----------
function trace(c, pts, closed, j) {
  const p = pts.map(([x, y]) => [x + jit(j), y + jit(j)]), n = p.length;
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  c.beginPath();
  if (closed) {
    c.moveTo(...m(p[n - 1], p[0]));
    for (let i = 0; i < n; i++) c.quadraticCurveTo(...p[i], ...m(p[i], p[(i + 1) % n]));
    c.closePath();
  } else {
    c.moveTo(...p[0]);
    for (let i = 1; i < n - 1; i++) c.quadraticCurveTo(...p[i], ...m(p[i], p[i + 1]));
    c.lineTo(...p[n - 1]);
  }
}
export function line(c, pts, w = 4, col = INK, j = 1) {
  c.strokeStyle = col; c.lineCap = c.lineJoin = 'round';
  c.lineWidth = w; trace(c, pts, false, j); c.stroke();
}
// One painted shape: wash, pigment, shadow at the foot, then two passes of ink that do not quite agree.
export function shape(c, pts, col, { w = 4, j = 1.2, ink = INK, rim = 0, shade = .22 } = {}) {
  let y0 = Infinity, y1 = -Infinity;
  for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  c.lineJoin = c.lineCap = 'round';
  trace(c, pts, true, j);
  if (rim) { c.strokeStyle = CREAM; c.lineWidth = w + rim; c.stroke(); }
  c.fillStyle = col; c.fill();
  c.fillStyle = c.createPattern(blotch, 'repeat'); c.fill();
  if (shade) {
    const g = c.createLinearGradient(0, y0, 0, y1);
    g.addColorStop(.45, 'rgba(50,30,80,0)'); g.addColorStop(1, `rgba(50,30,80,${shade})`);
    c.fillStyle = g; c.fill();
  }
  if (!ink) return;
  c.strokeStyle = ink; c.lineWidth = w; c.stroke();
  trace(c, pts, true, j * 1.6); c.globalAlpha *= .55; c.lineWidth = w * .45; c.stroke(); c.globalAlpha /= .55;
}
const oval = (x, y, rx, ry = rx, n = 12, rot = 0) => Array.from({ length: n }, (_, i) => { const a = rot + i / n * TAU; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
// Corners stay crisp because each one is given twice.
const box = (x, y, w, h) => [[x, y], [x + w / 2, y], [x + w, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h], [x, y + h / 2], [x, y]];
function dot(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
export function glow(c, x, y, r, col = '255,214,130', a = .5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.4, `rgba(${col},${a * .4})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function text(c, str, x, y, size, col = CREAM, align = 'center', outline = INK) {
  c.font = `700 ${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (outline) { c.strokeStyle = outline; c.lineWidth = size * .2; c.strokeText(str, x, y); }
  c.fillStyle = col; c.fillText(str, x, y);
}

// ---------- the Mukis: little seed-folk, each with something different growing on its head ----------
const TOPPERS = [
  (c, k) => { line(c, [[0, 0], [1, -8], [0, -14]], 4); for (const s of [-1, 1]) shape(c, [[0, -13], [s * 9, -25], [s * 24, -25], [s * 22, -14], [s * 9, -9]], k.col, { w: 3 }); },
  (c, k) => { shape(c, [[-33, 6], [-32, -7], [-16, -23], [0, -26], [16, -23], [32, -7], [33, 6], [0, 9]], k.dark, { w: 4 }); dot(c, -14, -8, 5, CREAM); dot(c, 6, -15, 4, CREAM); dot(c, 19, -3, 4.5, CREAM); },
  (c, k) => { const p = []; for (let i = 0; i < 22; i++) { const a = i * .42 + 1.7, r = 17 - i * .7; p.push([Math.cos(a) * r + 2, Math.sin(a) * r - 12]); } shape(c, oval(2, -12, 18, 17), k.dark, { w: 4 }); line(c, p, 3, CREAM, .6); },
  (c, k) => { for (const [x, r] of [[-12, -.5], [12, .5], [0, 0]]) { c.save(); c.translate(x * .5, 2); c.rotate(r); shape(c, [[-10, 0], [-12, -16], [0, -32], [12, -16], [10, 0]], x ? k.dark : k.col, { w: 3 }); c.restore(); } },
  (c, k) => { shape(c, [[-29, 5], [-27, -9], [-13, -18], [0, -20], [13, -18], [27, -9], [29, 5], [0, 8]], k.dark, { w: 4 }); line(c, [[0, -19], [2, -26], [7, -31]], 6); for (const x of [-15, -2, 11]) line(c, [[x, -12], [x + 6, -4], [x + 1, 3]], 2); },
  (c) => { shape(c, [[-24, 4], [-31, -8], [-19, -20], [-6, -19], [3, -31], [19, -24], [21, -12], [31, -3], [22, 6], [0, 7]], '#f4f6f4', { w: 3.5 }); },
  () => {},
  (c) => { line(c, [[0, 2], [-2, -8], [2, -15]], 4); shape(c, [[-9, -45], [8, -40], [14, -28], [7, -16], [-10, -13], [0, -21], [3, -30], [-1, -38]], '#f6cf62', { w: 3 }); },
];
function antlers(c, k) {
  for (const s of [-1, 1]) { const a = [[s * 8, 4], [s * 13, -10], [s * 21, -24]], b = [[s * 13, -10], [s * 23, -11], [s * 28, -17]]; for (const p of [a, b]) { line(c, p, 9); line(c, p, 4.5, k.dark); } }
}

/** p: x,y = centre of the feet; mood: sing | happy | fall | push | sleep | idle */
export function muki(c, { x, y, slot, t, face = 1, walk = 0, sq = 0, air = false, mood = 'idle', scale = 1, sway = 0, phase = slot * 1.7 }) {
  const k = CAST[slot], [rx, ry, pear] = BUILD[slot];
  seed('muki' + slot);
  c.save();
  c.translate(x, y); c.scale(scale * (1 + sq), scale * (1 - sq));
  const breathe = Math.sin(t * 3 + phase) * 1.2, step = Math.sin(walk);
  const lift = air ? 0 : Math.abs(Math.cos(walk)) * (walk ? 3 : 0);
  // feet
  for (const s of [-1, 1]) {
    const fx = s * 11 + (air ? -s * 2 : step * s * 9), fy = -5 - (air ? -4 : Math.max(0, Math.cos(walk) * s) * (walk ? 7 : 0));
    shape(c, oval(fx, fy, 10, 6, 8), k.dark, { w: 3.5, rim: 5, shade: 0, j: .7 });
  }
  c.translate(0, -8 - lift);
  c.rotate(sway * .12);
  const top = -2 * ry - breathe;
  // far arm, then body, then near arm
  const up = mood === 'sing' || mood === 'happy' || air;
  const arm = s => { const w = Math.sin(t * 9 + phase + s) * (up ? 4 : 1.5); const a = [[s * (rx + 1), -ry * .7], [s * (rx + 6), -ry * (up ? 1.2 : .7) + w], [s * (rx + 10), -ry * (up ? 1.75 : .35) + w]]; line(c, a, 12); line(c, a, 6.5, k.col); };
  if (slot === 6) { c.save(); c.translate(0, top + 5); c.rotate(-sway * .1); antlers(c, k); c.restore(); }
  arm(-face);
  const body = Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, s = Math.sin(a); return [Math.cos(a) * rx * (1 + pear * s) * 1.05, s * (ry + breathe / 2) * 1.06 - ry]; });
  shape(c, body, k.col, { w: 4.5, rim: 6, j: 1 });
  c.globalAlpha *= .5; dot(c, -rx * .45, -ry * 1.5, 4.5, CREAM); c.globalAlpha *= 2;
  arm(face);
  // head growth drags behind the body
  c.save(); c.translate(0, top + 5); c.rotate(-sway * .28 + Math.sin(t * 2.2 + phase) * .05); TOPPERS[slot](c, k); c.restore();
  // face
  const ex = face * 6, ey = -ry * 1.12, blink = (t * .37 + phase) % 1 < .035;
  for (const s of [-1, 1]) {
    const X = ex + s * 9;
    if (mood === 'sing' || mood === 'happy') line(c, [[X - 5, ey + 2], [X, ey - 5], [X + 5, ey + 2]], 3.5, INK, .5);
    else if (mood === 'sleep' || blink) line(c, [[X - 5, ey], [X, ey + 3], [X + 5, ey]], 3.5, INK, .4);
    else {
      const big = mood === 'fall';
      c.fillStyle = INK; c.beginPath(); c.ellipse(X, ey, big ? 5 : 3.8, big ? 7.5 : 6, 0, 0, TAU); c.fill();
      dot(c, X + 1.2, ey - 2.4, big ? 2 : 1.5, CREAM);
      if (mood === 'push') line(c, [[X - 6, ey - 8 - s * face * 2.5], [X + 6, ey - 8 + s * face * 2.5]], 3.5, INK, .4);
    }
    c.globalAlpha *= .4; dot(c, ex + s * 16, ey + 9, 4, '#e2566a'); c.globalAlpha /= .4;
  }
  const my = ey + 11;
  if (mood === 'sing' || mood === 'fall') { shape(c, oval(ex, my + 2, mood === 'sing' ? 6 : 4, mood === 'sing' ? 7.5 : 5, 8), '#6b2740', { w: 2.5, j: .5, shade: 0 }); }
  else if (mood === 'push') line(c, [[ex - 5, my + 2], [ex - 1, my - 1], [ex + 2, my + 2], [ex + 6, my]], 3, INK, .5);
  else line(c, [[ex - 5, my - 1], [ex, my + 3], [ex + 5, my - 1]], 3, INK, .4);
  c.restore();
}

export function note(c, x, y, s, col, a = 1) {
  c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  line(c, [[6, 0], [6, -24], [15, -18]], 5); shape(c, oval(0, 2, 8, 6, 8, -.3), col, { w: 3, shade: 0 });
  c.restore();
}

// ---------- backdrops ----------
export const THEMES = {
  lobby: { sky: ['#f3b98f', '#f8e3bd'], hills: ['#d99a8c', '#a97f97', '#6f6a8d'], earth: '#75604f', grass: '#8a9f58', stars: 0 },
  buds: { sky: ['#f2a98c', '#f9dfb6'], hills: ['#d68f8c', '#a27a9a', '#6a678c'], earth: '#7a5f50', grass: '#8ba25a', stars: 0 },
  gourd: { sky: ['#c98fa8', '#f4cfae'], hills: ['#b07f9e', '#7f6c98', '#565a85'], earth: '#6d5560', grass: '#a0934f', stars: .1 },
  choir: { sky: ['#5f8f9d', '#d8d9b4'], hills: ['#6d9a98', '#4d7a83', '#3b5d70'], earth: '#59564f', grass: '#6f9a63', stars: .2 },
  raft: { sky: ['#4f6f9f', '#c9b4b8'], hills: ['#6a80a6', '#4d638f', '#3b4c76'], earth: '#5a5262', grass: '#6b8f72', stars: .5 },
  bells: { sky: ['#4a4580', '#b98fa9'], hills: ['#66588f', '#4c4577', '#383661'], earth: '#544a63', grass: '#77805f', stars: .8 },
  moon: { sky: ['#262c5c', '#6d6699'], hills: ['#444679', '#343764', '#292c52'], earth: '#4b4767', grass: '#5e7780', stars: 1 },
};
function hill(c, i, col) {
  const base = 520 + i * 125, pts = [[-80, H + 60], [-80, base]];
  for (let x = 0; x <= W; x += 120) pts.push([x, base + Math.sin(x * .0031 * (1 + i * .35) + i * 2.1) * 75 + Math.sin(x * .011 + i) * 18]);
  pts.push([W + 80, base], [W + 80, H + 60]);
  shape(c, pts, col, { w: 3, ink: 'rgba(42,35,54,.35)', j: 2, shade: 0 });
}
function tuft(c, x, y, col) { const h = 9 + rnd() * 13; line(c, [[x - 5, y + 2], [x - 6 + jit(3), y - h * .7]], 3.5, col); line(c, [[x, y + 2], [x + jit(4), y - h]], 3.5, col); line(c, [[x + 5, y + 2], [x + 8 + jit(3), y - h * .6]], 3.5, col); }
function reed(c, x, y, h, col) { line(c, [[x, y], [x + 6, y - h * .5], [x + 2, y - h]], 5, col); shape(c, oval(x + 2, y - h - 14, 6, 17, 8), '#8d5a4a', { w: 3, ink: 'rgba(42,35,54,.6)' }); }

// Three slightly different paintings of the same place; the screen flips between them.
export function backdrop(L) {
  const th = THEMES[L.key];
  return [0, 1, 2].map(v => canvas(W, H, c => {
    const g = c.createLinearGradient(0, 0, 0, 760); g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.fillStyle = c.createPattern(blotch, 'repeat'); c.save(); c.globalAlpha = .4; c.scale(2.6, 1.7); c.fillRect(0, 0, W, H); c.restore();
    seed('stars', 0);
    for (let i = 0; i < 90 * th.stars; i++) dot(c, rnd() * W, rnd() * 560, 1.5 + rnd() * 2.2, `rgba(255,244,215,${.4 + rnd() * .6})`);
    seed('cloud', 0);
    for (let i = 0; i < 4; i++) { const x = 160 + i * 500 + jit(90), y = 130 + rnd() * 190; c.globalAlpha = .28; shape(c, [[x - 120, y + 20], [x - 100, y - 14], [x - 40, y - 34], [x + 20, y - 44], [x + 80, y - 20], [x + 135, y + 16], [x, y + 28]], CREAM, { ink: null, shade: 0, j: 5 }); c.globalAlpha = 1; }
    seed('hills', v);
    th.hills.forEach((col, i) => hill(c, i, col));
    seed('reeds' + L.key, 0);
    const back = Array.from({ length: 9 }, () => [rnd() * W, 70 + rnd() * 130]);
    seed('reeds', v);
    c.globalAlpha = .55; for (const [x, h] of back) reed(c, x, 905, h, th.hills[2]); c.globalAlpha = 1;
    seed('ground', v);
    for (const s of L.solids) if (s.kind === 'earth' || s.kind === 'pit' || s.kind === 'shelf') ground(c, s, th);
  }));
}
function ground(c, s, th) {
  if (s.kind === 'shelf') {
    // a bracket fungus growing out of the scenery
    const { x, y, w } = s;
    shape(c, [[x - 4, y], [x - 4, y], [x + w / 2, y - 2], [x + w + 4, y], [x + w + 4, y], [x + w - 12, y + 22], [x + w * .66, y + 38], [x + w * .3, y + 34], [x + 10, y + 20]], '#d9a673', { w: 5 });
    line(c, [[x + 14, y + 13], [x + w / 2, y + 22], [x + w - 16, y + 12]], 3, '#9a6547');
    return;
  }
  const { x, y, w } = s, x0 = x <= 0 ? -30 : x, x1 = x + w >= W ? W + 30 : x + w;
  shape(c, box(x0, y, x1 - x0, H + 60 - y), th.earth, { w: 5, shade: .35 });
  for (let i = 0; i < (x1 - x0) / 60; i++) { const X = x0 + 24 + rnd() * (x1 - x0 - 48), Y = y + 45 + rnd() * 150; line(c, [[X - 9, Y], [X, Y + 4], [X + 10, Y + 1]], 3, 'rgba(42,35,54,.35)'); }
  if (s.kind === 'pit') return;
  const top = [[x0, y - 2], [x0, y - 2]]; for (let X = x0; X <= x1; X += 46) top.push([X, y - 3]);
  top.push([x1, y - 2], [x1, y + 14]); for (let X = x1; X >= x0; X -= 30) top.push([X, y + 15 + rnd() * 12]);
  shape(c, top, th.grass, { w: 4, j: 1.5 });
  for (let X = x0 + 20; X < x1 - 15; X += 34 + rnd() * 60) tuft(c, X, y, th.grass);
}

// ---------- things ----------
// Grandpa Stump: asleep until the task is done, then his mouth is the way out.
export function stump(c, { x, y }, open, since, t) {
  seed('stump');
  const wake = open ? Math.min(1, since * 2.5) : 0, bounce = open ? Math.sin(since * 14) * Math.exp(-since * 4) * 12 : Math.sin(t * 1.5) * 2;
  const top = y - 218 - bounce;
  if (open) glow(c, x + 110, y - 60, 230, '255,205,110', .55 * wake);
  shape(c, [[x - 26, y + 4], [x - 26, y + 4], [x + 8, y - 34], [x + 16, y - 120], [x + 8, top + 18], [x + 60, top], [x + 160, top], [x + 212, top + 18], [x + 204, y - 120], [x + 212, y - 34], [x + 246, y + 4], [x + 246, y + 4], [x + 110, y + 7]], '#a97b58', { w: 6, rim: 6 });
  shape(c, oval(x + 110, top + 12, 101, 21, 14), '#dcb584', { w: 5 });
  line(c, oval(x + 110, top + 12, 62, 11, 10), 3, '#a97b58'); line(c, oval(x + 114, top + 12, 26, 5, 8), 3, '#a97b58');
  shape(c, [[x + 4, top + 26], [x - 24, top + 14], [x - 40, top + 26], [x - 24, top + 40]], '#86a25c', { w: 4 });
  for (const s of [-1, 1]) {
    const X = x + 110 + s * 45, Y = y - 146;
    if (wake > .3) { shape(c, oval(X, Y, 17, 19 * wake, 10), CREAM, { w: 4, shade: 0 }); dot(c, X, Y + 5, 8, INK); dot(c, X + 3, Y + 2, 2.5, CREAM); line(c, [[X - 19, Y - 27], [X, Y - 33], [X + 19, Y - 27]], 7); }
    else { line(c, [[X - 17, Y], [X, Y + 9], [X + 17, Y]], 5); line(c, [[X - 19, Y - 15], [X, Y - 18], [X + 19, Y - 14]], 7); }
  }
  shape(c, oval(x + 110, y - 119, 17, 13, 9), '#c48f66', { w: 4 });
  if (wake > .05) { const h = 98 * wake; shape(c, [[x + 56, y + 2], [x + 56, y + 2], [x + 58, y - h * .7], [x + 110, y - h], [x + 162, y - h * .7], [x + 164, y + 2], [x + 164, y + 2]], '#ffd27a', { w: 6, shade: .4 }); }
  else {
    line(c, [[x + 82, y - 66], [x + 100, y - 58], [x + 122, y - 58], [x + 138, y - 66]], 5);
    for (let i = 0; i < 3; i++) { const f = (t * .35 + i / 3) % 1, s = 6 + f * 13, X = x + 190 + f * 50, Y = top - 8 - f * 90; c.globalAlpha = Math.sin(f * Math.PI); line(c, [[X - s, Y - s], [X + s, Y - s], [X + s, Y - s], [X - s, Y + s], [X - s, Y + s], [X + s, Y + s]], 5, CREAM, .6); c.globalAlpha = 1; }
  }
}
export function bud(c, { x, y, slot, open }, since, t) {
  seed('bud' + x); const k = CAST[slot], sway = Math.sin(t * 1.6 + x) * 4, o = open ? 1 + Math.sin(since * 13) * Math.exp(-since * 4) * .4 : 0;
  line(c, [[x, y], [x - 5, y - 34], [x + sway, y - 66]], 9); line(c, [[x, y], [x - 5, y - 34], [x + sway, y - 66]], 4.5, '#7fa35c');
  shape(c, [[x - 3, y - 22], [x + 14, y - 38], [x + 30, y - 32], [x + 16, y - 20]], '#7fa35c', { w: 3 });
  c.save(); c.translate(x + sway, y - 74);
  if (open) { glow(c, 0, 0, 90, '255,235,170', .5); for (let i = 0; i < 6; i++) { c.save(); c.rotate(i / 6 * TAU + .3); shape(c, oval(0, -24 * o, 13, 19 * o, 9), k.col, { w: 3.5, rim: 4 }); c.restore(); } shape(c, oval(0, 0, 13, 13, 9), '#f6d06a', { w: 3.5 }); }
  else { shape(c, [[-15, 8], [-17, -12], [0, -36], [17, -12], [15, 8], [0, 14]], k.col, { w: 4, rim: 5 }); line(c, [[0, 11], [-4, -8], [0, -30]], 3); }
  c.restore();
}
export function gourd(c, G, pushers, need, t) {
  seed('gourd'); c.save(); c.translate(G.x + G.w / 2, G.y + G.h);
  const rock = Math.sin(G.x * .05) * .05; c.rotate(rock);
  shape(c, [[-76, -8], [-80, -58], [-58, -106], [0, -119], [58, -106], [80, -58], [76, -8], [0, 3]], '#d99a4e', { w: 6, rim: 6 });
  for (const s of [-1, 1]) line(c, [[s * 16, -114], [s * 42, -60], [s * 20, -4]], 4, '#a5662f');
  line(c, [[0, -116], [4, -134], [18, -141]], 11, '#5f7a45');
  const awake = pushers >= need;
  for (const s of [-1, 1]) { if (awake) { shape(c, oval(s * 22, -68, 9, 11, 9), CREAM, { w: 3, shade: 0 }); dot(c, s * 22 + 3, -66, 4, INK); } else line(c, [[s * 22 - 10, -66], [s * 22, -60], [s * 22 + 10, -66]], 4); }
  line(c, awake ? [[-9, -38], [0, -44], [9, -38]] : [[-9, -42], [0, -37], [9, -42]], 4);
  c.restore();
  for (let i = 0; i < need; i++) { const X = G.x + G.w / 2 + (i - (need - 1) / 2) * 34, Y = G.y - 62 + Math.sin(t * 4 + i) * 3; shape(c, oval(X, Y, 12, 12, 9), i < pushers ? '#ffd66e' : '#57506b', { w: 4, rim: 4, shade: 0 }); }
}
export function lily(c, s, left, t) {
  seed('lily' + s.x); const mx = s.x + s.w / 2;
  if (!s.on) { shape(c, [[mx - 12, 958], [mx - 14, 938], [mx, 914], [mx + 14, 938], [mx + 12, 958]], '#c9889f', { w: 3.5 }); return; }
  const shake = left < 1.3 ? Math.sin(t * 50) * 3 : 0;
  c.save(); c.translate(shake, 0);
  line(c, [[mx, s.y + 12], [mx - 8, 900], [mx, 960]], 11); line(c, [[mx, s.y + 12], [mx - 8, 900], [mx, 960]], 6, '#6f9a63');
  for (const d of [-1, 0, 1]) shape(c, [[mx + d * 36 - 20, s.y + 20], [mx + d * 48 - 14, s.y - 6], [mx + d * 58, s.y - 20], [mx + d * 42 + 18, s.y + 2], [mx + d * 34 + 18, s.y + 20]], '#e7a3b5', { w: 3 });
  shape(c, [[s.x - 6, s.y + 2], [s.x + 14, s.y], [mx, s.y - 1], [s.x + s.w - 14, s.y], [s.x + s.w + 6, s.y + 2], [s.x + s.w - 12, s.y + 21], [mx, s.y + 27], [s.x + 12, s.y + 21]], '#7fae6c', { w: 4, rim: 4 });
  c.restore();
}
export function raft(c, R) {
  seed('raft'); const m = R.x + R.w / 2;
  shape(c, [[R.x - 16, R.y - 10], [R.x + 40, R.y + 1], [m, R.y + 1], [R.x + R.w - 40, R.y + 1], [R.x + R.w + 34, R.y - 26], [R.x + R.w + 8, R.y + 22], [m + 80, R.y + 52], [m - 90, R.y + 52], [R.x, R.y + 26]], '#9bb560', { w: 6, rim: 6 });
  line(c, [[R.x + 6, R.y + 12], [m, R.y + 26], [R.x + R.w + 14, R.y - 4]], 4, '#5f7a3f');
  for (let i = 1; i < 6; i++) line(c, [[R.x + i * 66, R.y + 20], [R.x + i * 66 + 24, R.y + 42]], 3, '#5f7a3f');
}
export function firefly(c, f, t) {
  seed('fly' + f.x); const x = f.x + Math.sin(t * 1.3 + f.x) * 6, y = f.y + Math.sin(t * 2.1 + f.x) * 7;
  glow(c, x, y, 80 + Math.sin(t * 5 + f.x) * 12, '255,226,120', .85);
  for (const s of [-1, 1]) { c.save(); c.translate(x, y - 6); c.rotate(s * (.7 + Math.sin(t * 40) * .25)); c.globalAlpha = .8; shape(c, oval(0, -14, 7, 14, 8), CREAM, { w: 2.5, shade: 0 }); c.restore(); }
  shape(c, oval(x, y, 11, 13, 9), '#ffdf6b', { w: 3.5, shade: .1 }); dot(c, x - 4, y - 3, 2, INK); dot(c, x + 4, y - 3, 2, INK);
}
export function water(c, y, t, col = '#4c7f94') {
  seed('water'); const pts = [[-40, H + 60], [-40, y]];
  for (let x = 0; x <= W; x += 60) pts.push([x, y + Math.sin(x * .013 + t * 1.6) * 7]);
  pts.push([W + 40, y], [W + 40, H + 60]);
  c.globalAlpha = .82; shape(c, pts, col, { w: 4, shade: .4 }); c.globalAlpha = 1;
  for (let i = 0; i < 16; i++) { const x = (i * 131 + t * 14) % W, Y = y + 34 + (i * 37) % 90; line(c, [[x - 24, Y], [x, Y - 5], [x + 26, Y]], 3, 'rgba(255,244,222,.4)'); }
}
export function wind(c, dir, t) {
  seed('wind');
  for (let i = 0; i < 12; i++) { const x = (((i * 263 + dir * t * 900) % (W + 400)) + W + 400) % (W + 400) - 200, y = 330 + (i * 97) % 470; line(c, [[x - 90, y], [x - 30, y - 8], [x + 30, y + 6], [x + 90, y - 4]], 4, 'rgba(255,244,222,.6)', 2); }
}
export function bell(c, b, t) {
  seed('bell' + b.x); const k = CAST[b.slot], a = t - b.rang, y = b.y - 232, sw = Math.sin(a * 13) * Math.exp(-a * 2.2) * .6;
  // a bellflower on a crooked stem
  const stem = [[b.x + 62, b.y], [b.x + 72, b.y - 130], [b.x + 50, y - 38], [b.x, y - 34], [b.x, y - 8]];
  line(c, stem, 11); line(c, stem, 6, '#7c9a62');
  c.save(); c.translate(b.x, y - 10); c.rotate(sw);
  if (a < .6) glow(c, 0, 35, 110, '255,235,170', .6 * (1 - a / .6));
  line(c, [[0, 40], [0, 66]], 5); dot(c, 0, 68, 7, INK);
  shape(c, [[-9, 0], [0, -5], [9, 0], [25, 22], [27, 48], [41, 60], [20, 56], [0, 63], [-20, 56], [-41, 60], [-27, 48], [-25, 22]], k.col, { w: 4.5, rim: 5 });
  line(c, [[-10, 12], [-14, 40]], 3, k.dark); line(c, [[10, 12], [14, 40]], 3, k.dark);
  c.restore();
}
export function moonFace(c, x, y, r, awake, t) {
  seed('moon'); glow(c, x, y, r * 2.6, '255,236,180', .25 + awake * .5);
  shape(c, oval(x, y, r, r, 18), '#f8e6b0', { w: 6, rim: 6, j: 2 });
  for (const [a, b, q] of [[-.5, -.55, .13], [.55, -.4, .1], [.45, .55, .15], [-.6, .4, .1]]) { c.globalAlpha = .45; dot(c, x + a * r, y + b * r, q * r, '#d9ba7c'); c.globalAlpha = 1; }
  for (const s of [-1, 1]) line(c, awake > .95 ? [[x + s * r * .33 - 15, y], [x + s * r * .33, y - 16], [x + s * r * .33 + 15, y]] : [[x + s * r * .33 - 15, y - 6], [x + s * r * .33, y + 4], [x + s * r * .33 + 15, y - 6]], 6);
  if (awake > .95) shape(c, [[x - 26, y + 24], [x, y + 28], [x + 26, y + 24], [x + 14, y + 48], [x - 14, y + 48]], '#8c4157', { w: 5 });
  else line(c, [[x - 12, y + 34], [x, y + 39 + Math.sin(t * 2) * 2], [x + 12, y + 34]], 5);
}
// The beat: a loose ring closes onto a fixed one; sing when they meet.
export function cue(c, x, y, k, lit, col, result) {
  seed('cue' + x);
  shape(c, oval(x, y, 62, 62, 16), lit ? col : '#4d4a70', { w: 6, rim: 6, shade: .1 });
  note(c, x - 6, y + 14, 1.7, lit ? CREAM : '#8783a8');
  if (lit && k < 1) line(c, [...oval(x, y, 62 + (1 - k) * 130, undefined, 18), [x + 62 + (1 - k) * 130, y]], 9, CREAM, 2);
  if (result) { c.globalAlpha = result.a; if (result.ok) line(c, [[x - 34, y + 2], [x - 8, y + 28], [x + 40, y - 30]], 15, '#c9f08a'); else { line(c, [[x - 30, y - 30], [x + 30, y + 30]], 15, '#ff8d7a'); line(c, [[x + 30, y - 30], [x - 30, y + 30]], 15, '#ff8d7a'); } c.globalAlpha = 1; }
}

const LETTERS = [
  [[[0, 100], [8, 6], [8, 6], [42, 66], [42, 66], [76, 6], [76, 6], [86, 100]]],
  [[[0, 4], [2, 62], [20, 98], [52, 98], [70, 62], [72, 4]]],
  [[[4, 0], [2, 100]], [[68, 4], [8, 56], [8, 56], [72, 100]]],
  [[[4, 30], [4, 100]]],
];
export function logo(c, x, y, s, t) {
  const cols = [1, 5, 4, 0]; let X = x - 172 * s;
  const jobs = LETTERS.map((strokes, i) => { const at = X; X += [122, 108, 104, 40][i] * s; return { strokes, at, y: y + Math.sin(t * 2.2 + i * .9) * 7, col: CAST[cols[i]].col }; });
  for (const [w, pick] of [[58, () => CREAM], [46, () => INK], [30, j => j.col]]) {
    jobs.forEach((j, i) => { seed('logo' + i); for (const p of j.strokes) line(c, p.map(([a, b]) => [j.at + a * s, j.y + b * s]), w * s, pick(j), 1.5); });
  }
  // the dot of the i is a sprout
  c.save(); c.translate(jobs[3].at + 4 * s, jobs[3].y - 2 * s); c.scale(s * 1.5, s * 1.5); seed('dot'); TOPPERS[0](c, CAST[0]); c.restore();
}
