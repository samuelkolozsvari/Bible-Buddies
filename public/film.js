// After every mission a short film tells the whole story: three pictures that move, with one caption each. The words are in text.js.
import { W, H } from './game.js';
import { SHOTS } from './voice.js';
import { TAU, INK, PAPER, PENCIL, RED, YELLOW, GREEN, BLUE, PURPLE, seed, line, bar, shape, oval, box, dot, frame } from './pen.js';
import { hero } from './heroes.js';
import * as art from './art.js';
import * as P from './places.js';

const SHOT = 6.5, G = 690, X0 = 150, X1 = 1770, Y0 = 44, Y1 = 800, { animal, arrow, folk, glow, sun, text } = art;
const pencil = (c, p, w = 3) => line(c, p, w, PENCIL), WOOD = '#a06c44', STONE = '#ddd8cd', range = (n, f) => Array.from({ length: n }, (_, i) => f(i));
// 0 before a, 1 after b, soft in between
const ease = (t, a, b) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const land = (c, y = G) => { seed('film' + y); line(c, [[X0 - 20, y], [900, y + 2], [X1 + 20, y - 1]], 5); };
const hills = (c, y = 470) => { seed('far' + y); pencil(c, range(9, i => [i * 240 - 20, y + Math.sin(i * 1.7 + y) * 60])); };
const night = (c, stars = 34) => { c.fillStyle = '#6b7093'; c.fillRect(0, 0, W, H); for (let i = 0; i < stars; i++) dot(c, 170 + (i * 977) % 1580, 70 + (i * 233) % 350, 2 + i % 3, '#f9e3a3'); };
const at = (c, x, y, s, f) => { c.save(); c.translate(x, y); c.scale(s, s); f(); c.restore(); };
const hop = (t, i = 0, h = 12) => Math.abs(Math.sin(t * 6 + i * 1.3)) * h;
// A hero, or one of the many others; with `to` they walk there between the seconds a and b.
const man = (c, t, who, x, { to = x, a = 0, b = SHOT, y = G, s = 1.9, face, ...o } = {}) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))), go = to !== x && k > 0 && k < 1; hero(c, { x: x + (to - x) * k, y, who, t, scale: s, face: face ?? (Math.sign(to - x) || 1), walk: go ? t * 9 : 0, ...o }); };
const one = (c, t, i, x, { to = x, a = 0, b = SHOT, y = G, s = 2, veil, ...o } = {}) => {
  const k = Math.max(0, Math.min(1, (t - a) / (b - a))), X = x + (to - x) * k, Y = y - (to !== x && k > 0 && k < 1 ? hop(t, i, 9) : 0);
  if (veil) { seed('veil'); shape(c, [[-17, -66], [0, -72], [17, -66], [25, -44], [23, -16], [-23, -16], [-25, -44]].map(([p, q]) => [X + p * s, Y + q * s]), veil, { w: 4 }); }
  folk(c, X, Y, i, { s, robe: veil, ...o }); return [X, Y];
};
const crowd = (c, t, xs, o = {}) => xs.forEach((x, i) => one(c, t, i, x, { beard: i % 3 === 1, s: 1.8, ...o, ...(o.to ? { to: x + o.to } : {}), y: (o.y ?? G) - (o.up && !o.still ? hop(t, i) : 0) }));
const says = (c, x, y, w, h, draw, col) => { art.card(c, x - w / 2, y - h, w, h, col ?? PAPER, [x, 26]); c.save(); c.translate(x, y - h / 2); draw(); c.restore(); };
const light = (c, x, t) => glow(c, x, 60, 520, undefined, .45 + Math.sin(t * 2) * .05);
const heart = (c, x, y, s) => { seed('heart'); shape(c, [[0, 30], [0, 30], [-34, 0], [-30, -28], [-8, -30], [0, -14], [0, -14], [8, -30], [30, -28], [34, 0]].map(([a, b]) => [x + a * s, y + b * s]), RED, { w: 5 }); };
const rainbow = (c, x, y, r, k) => [RED, YELLOW, GREEN, BLUE, PURPLE].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 24; c.lineCap = 'butt'; c.beginPath(); c.arc(x, y, r - i * 24, Math.PI, Math.PI + Math.PI * k); c.stroke(); });
const ark = (c, x, y, s, t, shut) => at(c, x, y, s, () => { art.goal(c, { kind: 'ark', x: -110, y: 0 }, false, 0, t); if (shut) { seed('arkdoor'); shape(c, [[-58, 1], [-58, 1], [-57, -62], [-40, -104], [0, -122], [40, -104], [57, -62], [58, 1], [58, 1]], WOOD, { w: 5 }); line(c, [[0, -118], [0, -2]], 4); } });
const bricks = (c, x, y, rows, w0, less, { w = 86, h = 52 } = {}) => { for (let r = 0; r < rows; r++) { const n = Math.max(1, w0 - Math.floor(r * less)); for (let i = 0; i < n; i++) { seed(`brick${r}${i}`); shape(c, box(x + (i - n / 2) * w + (r % 2 ? 8 : -8), y - (r + 1) * h, w - 3, h - 2), (r + i) % 3 ? PAPER : '#eadfca', { w: 4 }); } } };
const city = (c, x, y, list) => list.forEach(([dx, h, w = 130], i) => { seed('city' + i); shape(c, box(x + dx, y - h, w, h), PAPER, { w: 4.5 }); shape(c, box(x + dx + w * .36, y - h + 34, 30, 40), '#8a7a6a', { w: 3 }); });
const pharaoh = (c, x, y, s) => { folk(c, x, y, 0, { s, robe: '#fbf7ec' }); seed('nemes'); const q = p => p.map(([a, b]) => [x + a * s, y + b * s]); for (const d of [-1, 1]) shape(c, q([[d * 13, -60], [d * 21, -52], [d * 24, -30], [d * 14, -30]]), BLUE, { w: 4 }); shape(c, q([[-18, -54], [-14, -68], [0, -73], [14, -68], [18, -54], [0, -59]]), YELLOW, { w: 4 }); };
const crown = (c, x, y, s) => { seed('crown'); shape(c, [[-13, -60], [-15, -76], [-15, -76], [-6, -67], [0, -79], [0, -79], [6, -67], [15, -76], [15, -76], [13, -60]].map(([a, b]) => [x + a * s, y + b * s]), YELLOW, { w: 4 }); };
const angel = (c, x, y, s, t) => { glow(c, x, y - 60, 300, undefined, .8); seed('wings'); for (const d of [-1, 1]) shape(c, [[d * 8, -36], [d * 34, -66 - Math.sin(t * 3) * 4], [d * 58, -62 - Math.sin(t * 3) * 6], [d * 46, -34], [d * 16, -16]].map(([a, b]) => [x + a * s, y + b * s]), '#ffffff', { w: 4.5 }); folk(c, x, y, 0, { s, robe: '#ffffff', up: true }); };
const bigFish = (c, x, y, s, face = 1) => at(c, x, y, s, () => { c.scale(face, 1); seed('bigfish'); shape(c, [[-150, 0], [-200, -56], [-200, -56], [-176, 0], [-200, 50], [-200, 50]], '#6f8fc0', { w: 6 }); shape(c, [[150, -6], [96, -70], [0, -84], [-100, -50], [-160, 0], [-100, 50], [0, 74], [100, 56]], '#6f8fc0', { w: 6 }); dot(c, 92, -20, 11, PAPER); dot(c, 95, -20, 5); line(c, [[146, 6], [110, 22], [70, 18]], 5); line(c, [[6, -20], [-20, 6], [4, 30]], 4); });
const loaf = (c, x, y, s = 1) => { seed('loaf'); shape(c, oval(x, y, 24 * s, 14 * s, 11), '#dda456', { w: 4 }); };
const coin = (c, x, y) => { seed('coin'); shape(c, oval(x, y, 11, 11, 9), YELLOW, { w: 3.5 }); };
const board = (c, x, y, w) => { seed('board' + w); shape(c, box(x - w / 2, y, w, 22), '#d3a26b', { w: 5 }); };
const lions = (c, t, list, mood) => list.forEach(([x, y, s], i) => at(c, x, y, s, () => art.lion(c, 0, 0, i, { mood }, t)));
const giant = (c, t, x, o = {}) => at(c, x, G, .92, () => { c.translate(0, -900); art.goliath(c, { X: 0, TOP: 700, face: -1, actAt: -9, hitAt: -9, blockAt: -9, fellAt: null, act: 'walk', waves: [], bare: false, openTill: 0, ...o }, t); });

// ---------- the pictures: t is the time since this one began ----------
const FILMS = {
  ark: [
    (c, t) => { hills(c); land(c); light(c, 520, t); ark(c, 1230, G, 1.35, t); man(c, t, 0, 520, { mood: 'happy' }); one(c, t, 1, 800, { to: 900, b: 4, up: true }); board(c, 800 + 25 * Math.min(4, t), G - 138, 190); },
    (c, t) => { ark(c, 960, 660 - ease(t, 0, 5) * 70 + Math.sin(t * 2) * 8, 1.25, t, true); art.water(c, 680 - ease(t, 0, 5) * 100, t); art.rain(c, t, 1); },
    (c, t) => { rainbow(c, 960, 640, 520, ease(t, 1.2, 4)); hills(c, 560); land(c); ark(c, 1330, G, 1, t); man(c, t, 0, 560, { mood: 'happy', reach: null }); const k = ease(t, 0, 2.4), x = 1250 - 560 * k, y = 230 + 210 * k; animal(c, x, y, 7, t, 1.5, -1); seed('olive'); shape(c, [[x - 62, y - 56], [x - 88, y - 78], [x - 106, y - 60], [x - 84, y - 48]], GREEN, { w: 4 }); },
  ],
  babel: [
    (c, t) => { hills(c, 560); land(c); bricks(c, 960, G, Math.min(9, 3 + Math.floor(t * 1.2)), 6, .5); crowd(c, t, [330, 460, 1420, 1560], { up: true }); one(c, t, 4, 230, { to: 640, b: 5 }); },
    (c, t) => { hills(c, 560); land(c); light(c, 960, t); bricks(c, 960, G, 9, 6, .5); crowd(c, t, [330, 560, 1360, 1590], { sad: true }); ['#!?', 'BLA', 'OIO', '???'].forEach((s, i) => { if (t > .8 + i * .7) says(c, [330, 560, 1360, 1590][i], G - 160, 170, 90, () => text(c, s, 0, 4, 52, [RED, BLUE, GREEN, PURPLE][i])); }); },
    (c, t) => { hills(c, 560); land(c); bricks(c, 960, G, 8, 6, .5); [[820, 180], [700, 0], [600, -120], [1100, 1740], [1220, 1900], [1330, 2040]].forEach(([x, to], i) => one(c, t, i, x, { to, b: 7, sad: true, beard: i % 2 > 0 })); },
  ],
  well: [
    (c, t) => { hills(c); land(c); well(c, 1260, 1260); one(c, t, 1, 260, { to: 960, b: 5, beard: true, robe: GREEN }); [[1500, 1], [1600, -1]].forEach(([x, f]) => animal(c, x, G, 0, t, 1.6, f)); },
    (c, t) => { hills(c); land(c); const k = ease(t, 1.6, 4); well(c, 960, 960 + 260 * k); one(c, t, 1, 830 + 230 * k, { beard: true, robe: GREEN }); one(c, t, 2, 190, { to: 470, b: 3, veil: '#ea8ca6' }); [330, 230, 130].forEach((x, i) => { const w = ease(t, 2.6, 5.5), q = x + 440 * w + i * 10; animal(c, q, G, 0, t, 1.6, 1, w > 0 && w < 1 ? t * 12 : 0); }); },
    (c, t) => { hills(c); land(c); one(c, t, 1, 860, { s: 2.6, beard: true, robe: GREEN }); one(c, t, 2, 1040, { s: 2.6, veil: '#ea8ca6' }); heart(c, 950, 400 - ease(t, 0, 3) * 40, 1.2 * ease(t, .3, 1.4)); art.dots(c, 7, Math.floor(ease(t, 1, 5) * 7.01), 960, 200); [[420, 1], [1460, -1], [1590, -1]].forEach(([x, f]) => animal(c, x, G, 0, t, 1.6, f)); },
  ],
  grain: [
    (c, t) => { land(c); range(7, i => animal(c, 230 + i * 118, 330, 9, t, 1.6, 1, t * 5 + i)); range(7, i => at(c, 260 + i * 118, 560, 1, () => { c.scale(.62, 1.2); animal(c, 0, 0, 9, t, 1.25, 1, t * 5 + i); })); pharaoh(c, 1290, G, 3); man(c, t, 9, 1530, { face: -1, s: 2.2 }); },
    (c, t) => { land(c); city(c, 1180, G, [[0, 340, 200], [220, 390, 200]]); const n = Math.floor(Math.min(28, 3 + t * 5)); range(n, i => { const r = i < 10 ? 0 : i < 19 ? 1 : i < 25 ? 2 : 3, k = i - [0, 10, 19, 25][r]; P.sheaf(c, 560 + r * 28 + k * 58, G - r * 58, 1.25); }); man(c, t, 9, 360, { mood: 'happy' }); },
    (c, t) => { land(c); city(c, 230, G, [[0, 390, 220]]); man(c, t, 9, 560, { mood: 'happy', s: 2.1 }); range(3, i => P.sheaf(c, 660 + i * 50, G, 1.3)); range(5, i => one(c, t, i, 1100 + i * 170, { to: 880 + i * 150, b: 4, sad: t < 4, up: t > 4, beard: i % 2 > 0 })); animal(c, 1880 - 260 * ease(t, 0, 4), G, 4, t, 2, -1, t < 4 ? t * 8 : 0); },
  ],
  sea: [
    (c, t) => { hills(c); land(c); at(c, 90 + t * 95, G, 1, () => art.chariots(c, 200, 0, t)); crowd(c, t, [1000, 1100, 1200, 1300], { to: 260, sad: true }); man(c, t, 1, 1410, { to: 1640, s: 1.8, mood: 'fall' }); },
    (c, t) => { const k = ease(t, .8, 5); c.fillStyle = '#d5e7ef'; for (const d of [-1, 1]) { const x = 1150 + d * (20 + 210 * k); c.fillRect(d < 0 ? 640 : x, 360, d < 0 ? x - 640 : X1 - x, G - 360); seed('side' + d); if (d < 0) line(c, [[640, 360], [642, G]], 5); line(c, [[d < 0 ? 640 : X1, 360], [x, 356], [x, 356], [x, G]], 5); range(4, i => line(c, [[x + d * (60 + i * 60), 430 + i * 60], [x + d * (90 + i * 60), 420 + i * 60], [x + d * (120 + i * 60), 430 + i * 60]], 4, BLUE)); } land(c); man(c, t, 1, 440, { s: 2.4, mood: 'sing' }); for (let i = 0; i < 4; i++) { const x = X1 - ((t * 420 + i * 420) % 1500); pencil(c, [[x, 150 + i * 46], [x + 70, 140 + i * 46], [x + 150, 152 + i * 46]], 4); } },
    (c, t) => { const k = ease(t, 2.4, 4.2); land(c); c.fillStyle = '#d5e7ef'; const e = 330 + 720 * k; c.fillRect(X0, G - 300, e - X0, 300); seed('back'); line(c, [[X0, G - 300], [X0 + (e - X0) * .5, G - 306], [e, G - 300], [e, G - 300], [e + 4, G]], 5); if (k > .4) range(4, i => line(c, [[330 + i * 180, 540], [370 + i * 180, 530], [410 + i * 180, 540]], 4, BLUE)); [700, 560, 420].forEach((x, i) => one(c, t, i, x, { to: x + 640, b: 2.4, up: t > 3 })); man(c, t, 1, 860, { to: 1520, b: 2.4, mood: t > 2.4 ? 'happy' : 'idle' }); man(c, t, 2, 980, { to: 1660, b: 2.4, mood: t > 2.4 ? 'happy' : 'idle' }); },
  ],
  manna: [
    (c, t) => { hills(c); land(c); sun(c, 1500, 190, 60); [[300, 1.4], [560, 1.1]].forEach(([x, s]) => P.tent(c, x, G, s)); crowd(c, t, [800, 920, 1040, 1160], { sad: true }); man(c, t, 1, 1420, { face: -1 }); light(c, 1420, t); },
    (c, t) => { hills(c); land(c); sun(c, 360, 470 - ease(t, 0, 6) * 190, 58); [[1420, 1.3], [1640, 1.1]].forEach(([x, s]) => P.tent(c, x, G, s)); range(9, i => P.wafer(c, 250 + i * 130, G + 34 + (i % 3) * 22, false, t)); [560, 760, 1130].forEach((x, i) => one(c, t, i, x, {})); if (t > 1.6) says(c, 660, G - 160, 120, 100, () => text(c, '?', 0, 6, 80, RED)); },
    (c, t) => { hills(c); land(c); sun(c, 1560, 200, 58); P.tent(c, 330, G, 1.4); P.pot(c, 960, G, 1); [640, 780, 1140, 1280].forEach((x, i) => { one(c, t, i, x, { up: true, beard: i === 1, y: G - hop(t, i) }); P.wafer(c, x + 40, G - 116 - hop(t, i), false, t); }); },
  ],
  hands: [
    (c, t) => { hillTop(c); man(c, t, 1, 960, { y: 430, s: 1.9 }); fight(c, t, 0); },
    (c, t) => { hillTop(c); const k = ease(t, 1.5, 5); man(c, t, 1, 960, { y: 430, reach: [[-38, -96 + 66 * k], [38, -96 + 66 * k]], mood: k > .5 ? 'push' : 'idle' }); fight(c, t, 90 - 190 * k); },
    (c, t) => { sun(c, 1500, 330 + ease(t, 0, 6) * 190, 64); hillTop(c); seed('seat'); shape(c, box(918, 392, 84, 40), STONE, { w: 5 }); man(c, t, 1, 960, { y: 396, reach: [[-40, -96], [40, -96]], mood: 'happy' }); one(c, t, 1, 858, { y: 432, beard: true, up: true }); one(c, t, 2, 1062, { y: 432, beard: true, up: true }); fight(c, t, 150 + t * 60); },
  ],
  jericho: [
    (c, t) => { land(c); town(c, 0, t); const x = 230 + t * 190; crowd(c, t, [x - 190, x - 110], { to: 1, y: G + 60 }); at(c, x + 60, G - 30, 1, () => art.covenant(c, { x: 0, y: 0, half: 84, tilt: 0 })); [x - 30, x + 150].forEach((q, i) => one(c, t, i, q, { y: G + 56 - hop(t, i, 7), beard: true, s: 1.9, robe: '#fbf7ec' })); },
    (c, t) => { land(c); town(c, 0, t, t > 2.4); crowd(c, t, [250, 370, 1500, 1620], { y: G + 60, up: t > 2 }); [520, 1330].forEach((x, i) => { one(c, t, i, x, { y: G + 60, beard: true, robe: '#fbf7ec' }); const d = i ? -1 : 1; seed('horn' + i); shape(c, [[x + d * 26, G - 40], [x + d * 26, G - 32], [x + d * 90, G - 54], [x + d * 108, G - 92], [x + d * 74, G - 66]], YELLOW, { w: 4.5 }); if (t > 1) art.note(c, x + d * 130, G - 100 - (t * 60) % 90, 1.4, RED); }); },
    (c, t) => { land(c); town(c, ease(t, 0, 1.2), t); crowd(c, t, [240, 360, 480], { y: G + 60, up: true }); one(c, t, 2, 1480, { veil: '#d98aa0', y: G + 60 }); [1590, 1680].forEach((x, i) => one(c, t, i + 1, x, { y: G + 60, beard: !i })); },
  ],
  gideon: [
    (c, t) => { hills(c); land(c); const k = ease(t, 2, 5); range(26, i => folk(c, 640 + (i % 9) * 122 + (i > 4 ? k * 1200 : 0), G - 120 + Math.floor(i / 9) * 56, i, { s: 1.4, beard: i % 2 > 0 })); one(c, t, 1, 380, { s: 2.6, beard: true, robe: BLUE }); text(c, k < .5 ? '32000' : '300', 960, 190, 150, k < .5 ? INK : RED); },
    (c, t) => { night(c); land(c); [860, 1060, 960].forEach((x, i) => P.tent(c, x, G - 60, 1.1 + i * .15, '#efe6d6')); const lit = t > 2; [230, 400, 570, 1350, 1520, 1690].forEach((x, i) => { one(c, t, i, x, { y: G + 40, beard: true, robe: BLUE }); lit ? P.torch(c, x + 44, G - 30, t) : P.jar(c, x + 46, G + 2, false, t); }); if (lit && t < 2.6) for (let i = 0; i < 14; i++) dot(c, 280 + i * 104, G - 40 + (i * 37) % 60 + (t - 2) * 60, 7, '#cf7a4c'); },
    (c, t) => { night(c); land(c); [230, 370, 510].forEach((x, i) => { one(c, t, i, x, { y: G + 30, beard: true, robe: BLUE, up: true }); P.torch(c, x + 40, G - 70, t); }); range(7, i => P.soldier(c, 800 + i * 105 + t * 150, G + 20 - hop(t * 2, i, 14), i, { s: 1.8, arms: false })); },
  ],
  giant: [
    (c, t) => { hills(c); land(c); giant(c, t, 1300); crowd(c, t, [260, 370, 480, 590], { sad: true }); },
    (c, t) => { hills(c); land(c); giant(c, t, 1380); man(c, t, 3, 330, { to: 640, b: 2.6, s: 2.1 }); light(c, 560, t); },
    (c, t) => { hills(c); land(c); const hit = 1.2; if (t < hit) { const k = Math.max(0, (t - .3) / (hit - .3)); art.pebble(c, 640 + 640 * k, 560 - 210 * k, 15); } giant(c, t, 1180, { fellAt: t < hit ? null : hit, face: t < hit ? -1 : -1 }); man(c, t, 3, 540, { s: 2.1, mood: t > hit ? 'happy' : 'push' }); if (t > 2.6) crowd(c, t, [230, 340], { up: true }); },
  ],
  cord: [
    (c, t) => { hills(c); land(c); one(c, t, 0, 700, { s: 2.6, up: true }); one(c, t, 3, 1220, { s: 2.6, up: true, beard: true }); bar(c, [[640, 530], [960, 536], [1280, 530]], 12, WOOD); range(5, i => P.sheaf(c, 800 + i * 80, 528, 1.5)); },
    (c, t) => { hills(c); land(c); const k = ease(t, 1.2, 3); c.save(); c.translate(660, G); c.rotate(-1.4 * (1 - k)); folk(c, 0, 0, 0, { s: 2.5, sad: k < .6 }); c.restore(); one(c, t, 3, 830, { s: 2.5, beard: true }); line(c, [[690 - 60 * (1 - k), G - 60 - 40 * k], [800, G - 90]], 8); seed('rug'); [1260, 1370].forEach((x, i) => { shape(c, oval(x, G - 70, 34, 31, 11), ['#deab82', '#9c6546'][i], { w: 4 }); for (const e of [-11, 11]) line(c, [[x + e - 6, G - 72], [x + e, G - 67], [x + e + 6, G - 72]], 3.4); }); shape(c, [[1190, G - 2], [1200, G - 48], [1315, G - 58], [1430, G - 48], [1442, G - 2]], BLUE, { w: 5 }); text(c, 'Z', 1440, G - 130 - Math.sin(t * 2) * 8, 60); },
    (c, t) => { hills(c); land(c); const s = Math.sin(t * 3) * 14; art.rope(c, [640 + s, 540], [1280 + s, 540], 650, G); [470, 580].forEach((x, i) => one(c, t, i, x + s, { s: 2.3, beard: i > 0 })); [1340, 1450].forEach((x, i) => one(c, t, i + 2, x + s, { s: 2.3 })); },
  ],
  carmel: [
    (c, t) => { hills(c); land(c); one(c, t, 1, 560, { s: 2.7, beard: true, robe: '#a9764a' }); says(c, 620, 470, 130, 110, () => text(c, '?', 0, 6, 86, RED)); crowd(c, t, [1040, 1160, 1280, 1400, 1520]); },
    (c, t) => { hills(c); land(c); sun(c, 400 + t * 150, 330 - Math.sin(Math.min(1, t / 6) * Math.PI) * 170, 54); bricks(c, 960, G, 3, 4, 0, { w: 70, h: 40 }); seed('bull'); shape(c, [[890, 570], [920, 536], [1000, 530], [1036, 570]], '#c4594c', { w: 5 }); [520, 640, 760, 1160, 1280, 1400].forEach((x, i) => one(c, t, i, x + Math.sin(t * 2 + i) * 20, { up: true, y: G - hop(t, i, 26), robe: '#8c8792', beard: true })); },
    (c, t) => { land(c); at(c, 960, G, 1, () => { c.translate(-960, -900); art.altar(c, { X: 960, stones: 12, poured: 12, fireAt: Math.max(1.4, t - 1.6) }, t); }); one(c, t, 1, 560, { s: 2.6, beard: true, robe: '#a9764a', up: true }); crowd(c, t, [1330, 1440, 1550, 1660], { up: t > 2, still: t < 2 }); },
  ],
  naaman: [
    (c, t) => { land(c); city(c, 1380, G, [[0, 380, 200]]); P.naamanMan(c, 1080, G, 2.9, false, false); one(c, t, 0, 660, { s: 1.6, veil: '#79b2e0' }); one(c, t, 2, 470, { s: 2.4, veil: PURPLE }); if (t > 1) says(c, 700, 510, 190, 130, () => folk(c, 0, 52, 1, { s: 1.5, beard: true, robe: '#a9764a' })); },
    (c, t) => { hills(c); const n = Math.min(7, Math.floor(t * 1.25)), f = (t * 1.25) % 1, d = n < 7 ? Math.sin(f * Math.PI) * 150 : 0; P.naamanMan(c, 960, 740 + d, 3, n >= 7, n >= 7); art.water(c, 650, t); art.dots(c, 7, n, 960, 150); },
    (c, t) => { hills(c); land(c); glow(c, 960, 520, 260, undefined, .5); P.naamanMan(c, 960, G - hop(t, 0, 10), 3, true, true); animal(c, 1380, G, 8, t, 2.4, -1); crowd(c, t, [480, 620], { up: true }); one(c, t, 0, 740, { s: 1.6, veil: '#79b2e0' }); },
  ],
  jonah: [
    (c, t) => { sun(c, 360, 180, 52); const x = 560 + t * 110, y = 560 + Math.sin(t * 2) * 8; man(c, t, 11, x + 120, { y, s: 1.7, mood: 'happy' }); one(c, t, 1, x + 330, { y, s: 1.7, beard: true }); P.boat(c, x, y, 440, { mast: 400 }); art.water(c, 640, t); },
    (c, t) => { art.rain(c, t, 1); const y = 540; P.boat(c, 330, y, 420, { mast: 380 }); [420, 520, 620].forEach((x, i) => one(c, t, i, x, { y, s: 1.6, up: t < 1.6, beard: i > 0 })); const k = ease(t, .4, 2.4); if (k < 1) man(c, t, 11, 760 + 360 * k, { y: 520 - Math.sin(k * Math.PI) * 220 + 170 * k, spin: k * 5, mood: 'fall', s: 1.6 }); art.whale(c, 1120, 640, Math.max(0, Math.min(1, (t - 1.5) / 2.2))); art.water(c, 650 + 20 * ease(t, 3, 5), t * (t < 3 ? 1.4 : 1)); },
    (c, t) => { c.fillStyle = '#d5e7ef'; c.fillRect(X0, 600, 560, 220); seed('shore'); line(c, [[X0, 600], [400, 606], [710, 600]], 5); bigFish(c, 410, 640, 1.15); line(c, [[700, G], [1200, G + 2], [X1, G]], 5); line(c, [[700, G], [704, 800]], 5); city(c, 1360, G, [[0, 260, 120], [130, 330, 130], [270, 290, 140]]); man(c, t, 11, 800, { to: 1240, a: 1, b: 5.5 }); },
  ],
  lions: [
    (c, t) => { land(c); seed('window'); shape(c, box(760, 210, 330, 260), '#dcecf4', { w: 6 }); line(c, [[925, 212], [926, 468]], 5); sun(c, 1010, 290, 34); man(c, t, 7, 800, { s: 2.5, reach: [[8, -34], [14, -36]], mood: 'sleep' }); light(c, 900, t); [1430, 1550].forEach((x, i) => one(c, t, i + 1, x, { robe: '#8c8792', beard: true, sad: true })); },
    (c, t) => { night(c); land(c); seed('denhill'); shape(c, [[250, G], [250, G], [300, 480], [520, 400], [740, 480], [800, G], [800, G]], PAPER, { w: 6 }); shape(c, oval(525, 560, 118, 112, 16), STONE, { w: 6 }); const [x, y] = one(c, t, 2, 1200, { to: 1500, a: 1, b: 5, s: 2.7, beard: true, robe: PURPLE, sad: true }); crown(c, x, y, 2.7); },
    (c, t) => { sun(c, 1560, 170, 56); lions(c, t, [[420, 740, 1.2], [1500, 740, 1.2]], 'sleep'); c.fillStyle = PAPER; c.fillRect(X0, 740, X1 - X0, 70); land(c, 740); man(c, t, 7, 960, { y: 738, s: 2.5, mood: 'happy' }); angel(c, 960, 330, 1.8, t); },
  ],
  wall: [
    (c, t) => { hills(c); land(c); range(9, i => { seed('ruin' + i); shape(c, box(760 + i * 104, G - [120, 60, 30, 90, 40, 26, 70, 34, 100][i], 96, [120, 60, 30, 90, 40, 26, 70, 34, 100][i]), i % 2 ? PAPER : '#eadfca', { w: 4.5 }); }); one(c, t, 1, 470, { s: 2.7, beard: true, robe: BLUE, sad: true }); dot(c, 452, 540 + (t * 50) % 70, 6, BLUE); },
    (c, t) => { hills(c); land(c); bricks(c, 960, G, 2 + Math.min(4, Math.floor(t)), 13, 0, { w: 100, h: 58 }); [330, 640, 960, 1280, 1590].forEach((x, i) => { one(c, t, i, x, { y: G + 50, beard: i % 2 > 0, s: 2 }); P.spear(c, x + 46, G + 50, 170); seed('brick in hand' + i); shape(c, box(x - 78, G - 64 - hop(t, i, 24), 52, 36), STONE, { w: 4 }); }); },
    (c, t) => { sun(c, 1500, 170, 52); land(c); bricks(c, 960, G, 6, 15, 0, { w: 100, h: 58 }); range(15, i => { seed('merlon' + i); shape(c, box(222 + i * 100, G - 392, 56, 42), PAPER, { w: 4.5 }); }); seed('gate'); shape(c, [[890, G], [890, G], [890, G - 180], [960, G - 236], [1030, G - 180], [1030, G], [1030, G]], '#c08a5a', { w: 5.5 }); crowd(c, t, [360, 500, 640, 780, 1140, 1280, 1420], { y: G + 60, up: true }); },
  ],
  shepherds: [
    (c, t) => { night(c); hills(c, 590); land(c); [[560, 1], [680, -1], [1300, 1], [1430, -1]].forEach(([x, f]) => animal(c, x, G, 0, t, 1.6, f)); crowd(c, t, [330, 440, 1580]); angel(c, 960, 400 - ease(t, 0, 2) * 30, 2.4, t); },
    (c, t) => { night(c); land(c); at(c, 1060, G, 1.55, () => art.stable(c, 0, 0, t)); [150, 40, -70].forEach((x, i) => one(c, t, i, x + 100, { to: x + 460, b: 3.4, beard: i > 0 })); animal(c, 700 - 200 * (1 - ease(t, .6, 3.4)), G, 0, t, 1.5, 1, t < 3.4 ? t * 10 : 0); },
    (c, t) => { night(c); hills(c, 590); land(c); [400, 560, 720].forEach((x, i) => { const [X, Y] = one(c, t, i, x, { to: x + 420, up: true, beard: i > 0 }); art.note(c, X + 40, Y - 190 - (t * 40 + i * 30) % 80, 1.5, [YELLOW, '#f4b3a6', '#a9d0e2'][i]); }); [1480, 1600].forEach((x, i) => one(c, t, i + 2, x, { veil: i ? undefined : GREEN })); [230, 330].forEach(x => animal(c, x + t * 62, G, 0, t, 1.5, 1, t * 10)); },
  ],
  roof: [
    (c, t) => { land(c); house(c, t); [270, 370, 1560, 1660].forEach((x, i) => one(c, t, i, x, {})); crowd(c, t, [650, 740, 830, 1130, 1220, 1310], { s: 1.7 }); man(c, t, 12, 985, { s: 1.9, mood: 'sing' }); },
    (c, t) => { land(c); house(c, t, true); const y = 280 + 260 * ease(t, .5, 4); for (const d of [-1, 1]) { line(c, [[960 + d * 110, y], [960 + d * 100, 250]], 6, WOOD); one(c, t, 1 + d, 960 + d * 160, { y: 248, s: 1.6 }); one(c, t, 2 + d, 960 + d * 250, { y: 248, s: 1.6, beard: true }); } mat(c, 960, y); man(c, t, 12, 1190, { face: -1 }); crowd(c, t, [600, 690, 1330], { s: 1.7 }); },
    (c, t) => { land(c); house(c, t, true); man(c, t, 12, 1190, { face: -1, mood: 'happy' }); crowd(c, t, [600, 690, 1330], { s: 1.7, up: true }); const [x, y] = one(c, t, 2, 960, { to: 300, a: 1.4, b: 6, s: 2.1 }); seed('roll'); shape(c, oval(x + 40, y - 70, 17, 50, 11), '#d9bd95', { w: 5 }); },
  ],
  feed: [
    (c, t) => { hills(c); land(c); range(18, i => folk(c, 900 + (i % 9) * 100, 560 + Math.floor(i / 9) * 56, i, { s: 1.3, beard: i % 4 === 1 })); man(c, t, 12, 380, { s: 2.2 }); one(c, t, 1, 560, { s: 2.2, beard: true }); one(c, t, 2, 720, { s: 1.6 }); at(c, 790, G + 6, 1.3, () => art.basket(c, 0, 0)); },
    (c, t) => { hills(c); land(c); man(c, t, 12, 420, { s: 2.4, mood: 'sing' }); loaf(c, 420, 440, 1.6); light(c, 420, t); range(10, i => { const x = 760 + (i % 5) * 190, y = 590 + Math.floor(i / 5) * 100, on = t > .8 + i * .35; folk(c, x, y - (on ? hop(t, i, 8) : 0), i, { s: 1.6, up: on }); if (on) (i % 3 ? loaf : P.fishy)(c, x + 34, y - 100 - hop(t, i, 8)); }); },
    (c, t) => { hills(c); land(c); range(12, i => { if (t > i * .3) at(c, 330 + (i % 6) * 210, i < 6 ? 600 : 740, 1.35, () => { seed('left' + i); shape(c, [[-50, -44], [0, -36], [50, -44], [38, -2], [-38, -2]], '#d3a26b', { w: 5 }); for (const d of [-24, 4, 28]) loaf(c, d, -48); }); }); man(c, t, 12, 1610, { face: -1, mood: 'happy' }); },
  ],
  sheep: [
    (c, t) => { hills(c); land(c); man(c, t, 12, 480, { s: 2.3, mood: 'sing' }); crowd(c, t, [900, 1010, 1120, 1230]); if (t > 1) says(c, 540, 470, 330, 170, () => { range(5, i => animal(c, -120 + i * 44, 30, 0, 0, .7)); animal(c, 128, 30, 0, 0, .7, -1); shape(c, oval(128, 12, 32, 34, 12), 'rgba(0,0,0,0)', { w: 4, ink: RED }); }); },
    (c, t) => { hills(c); land(c); const [x, y] = one(c, t, 1, 330, { to: 860, b: 3.6, s: 2.5, beard: true, robe: '#a9764a' }); animal(c, x, y - 158, 0, t, 1.5, 1); crowd(c, t, [1190, 1300, 1410, 1520], { up: t > 2.6, still: t < 2.6 }); },
    (c, t) => { hills(c); land(c); light(c, 960, t); range(5, i => one(c, t, i, 1180 + i * 105, { up: true, y: G - hop(t, i) })); one(c, t, 1, 260, { to: 720, b: 3.4, s: 2.2, sad: t < 3.2 }); man(c, t, 12, 960, { face: -1, s: 2.3, mood: 'happy' }); if (t > 3) heart(c, 840, 330, ease(t, 3, 4)); },
  ],
  zacchaeus: [
    (c, t) => { land(c); board(c, 760, G - 90, 300); for (const x of [640, 880]) line(c, [[x, G - 68], [x, G]], 7, WOOD); one(c, t, 0, 760, { y: G - 92, s: 1.7, robe: PURPLE, beard: true }); board(c, 760, G - 90, 300); range(9, i => coin(c, 640 + (i % 3) * 26, G - 102 - Math.floor(i / 3) * 14)); crowd(c, t, [1180, 1300, 1420, 1540], { sad: true }); },
    (c, t) => { land(c); at(c, 1080, G, .9, () => { c.translate(-1080, -900); art.sycamore(c, { TREE: 1080, Y: 900, branch: { x: 980, y: 560, w: 200 } }); }); one(c, t, 0, 1080, { y: 382 + 8, s: 1.5, robe: PURPLE, beard: true, up: t > 3 }); man(c, t, 12, 300, { to: 780, b: 2.6, s: 2.1, mood: t > 2.6 ? 'sing' : 'idle' }); crowd(c, t, [140, 40], { to: 380, b: 2.6 }); },
    (c, t) => { land(c); city(c, 1400, G, [[0, 380, 250]]); man(c, t, 12, 1240, { face: -1, mood: 'happy' }); one(c, t, 0, 1000, { s: 1.7, robe: PURPLE, beard: true, up: true }); [340, 480, 620].forEach((x, i) => one(c, t, i + 1, x, { up: t > 1.5 + i * .5 })); range(4, i => { const k = (t * .7 + i * .25) % 1; coin(c, 950 - 330 * k, 540 - Math.sin(k * Math.PI) * 130); }); },
  ],
  palm: [
    (c, t) => { hills(c); land(c); city(c, 1430, G, [[0, 300, 200]]); one(c, t, 3, 1370, { beard: true }); one(c, t, 0, 1050, { to: 620, a: 1.6 }); one(c, t, 1, 1160, { to: 730, a: 1.6, beard: true }); P.donkey(c, 1010 - 430 * Math.max(0, (t - 1.6) / (SHOT - 1.6)), G, t, 2.1, -1, t > 1.6 ? t * 9 : 0); },
    (c, t) => { hills(c); land(c); P.palmTree(c, 340, G - 6, 290); P.palmTree(c, 1590, G - 6, 270); range(8, i => P.cloak(c, 260 + i * 190, G + 34, i, i % 3 === 2)); crowd(c, t, [500, 620, 1180, 1300, 1420], { up: true, y: G - 10 }); P.rider(c, 420 + t * 110, G + 34, t, t * 8); },
    (c, t) => { hills(c); land(c); P.rider(c, 620, G, t, 0); crowd(c, t, [330, 420], { up: true }); [1180, 1310, 1440].forEach((x, i) => one(c, t, i, x, { s: 2.2, sad: true, beard: true, robe: '#4f5a7a' })); range(9, i => art.pebble(c, 800 + i * 34, G + 44 + (i % 2) * 14, 15)); if (t > 2.5) range(3, i => art.note(c, 850 + i * 80, G + 10 - (t * 50 + i * 40) % 90, 1.4, YELLOW)); },
  ],
  tomb: [
    (c, t) => { sun(c, 260, 560 - ease(t, 0, 6) * 160, 50); land(c); at(c, 1400, G, 1, () => P.garden(c, 0, 0)); one(c, t, 1, 240, { to: 1010, s: 2.2, beard: true }); one(c, t, 2, 340, { to: 1230, s: 2.1 }); },
    (c, t) => { sun(c, 300, 230, 52); land(c); at(c, 1160, G, 1.35, () => P.garden(c, 0, 0)); at(c, 1130, G - 8, .72, () => P.cloths(c, 0, 0)); const [x] = one(c, t, 2, 560, { s: 2.6, veil: '#d98aa0', sad: true }); dot(c, x - 14, 580 + (t * 50) % 70, 6, BLUE); },
    (c, t) => { sun(c, 1560, 180, 60); hills(c); land(c); at(c, 420, G, .8, () => P.garden(c, 0, 0)); glow(c, 1130, 500, 380, undefined, .5); man(c, t, 12, 1130, { face: -1, s: 2.5, mood: 'happy' }); one(c, t, 2, 860, { s: 2.6, veil: '#d98aa0', up: t > 1.6 }); },
  ],
  fish: [
    (c, t) => { night(c); const y = 570 + Math.sin(t * 1.6) * 6; [655, 740, 825, 910, 995, 1080, 1165].forEach((x, i) => one(c, t, i, x, { y, s: 1.7, sad: true, beard: i % 2 > 0 })); P.boat(c, 620, y, 580); P.net(c, 1330, 600, 80, 0); art.water(c, 650, t); },
    (c, t) => { sun(c, 1540, 330, 56); const y = 570; [430, 505, 580, 655, 730, 805].forEach((x, i) => one(c, t, i, x, { y, s: 1.6, up: true })); P.boat(c, 390, y, 550); P.net(c, 1080, 700, 116, 14); const k = ease(t, 1.6, 3.2); if (k < 1) one(c, t, 1, 890 + 390 * k, { y: y - Math.sin(k * Math.PI) * 150 + 130 * k, s: 1.8, beard: true, up: k > 0 }); else folk(c, 1280 + (t - 3.2) * 60, 740, 1, { s: 1.8, beard: true, up: true }); art.water(c, 650, t); man(c, t, 12, 1640, { y: 640, face: -1, s: 1.7 }); seed('bank'); line(c, [[1480, 700], [1500, 644], [1640, 640], [X1, 638]], 5); },
    (c, t) => { sun(c, 340, 230, 56); land(c); P.fire(c, 960, G, t, 1.5); P.fishy(c, 920, G - 56, 1.3); loaf(c, 1010, G - 40, 1.2); man(c, t, 12, 700, { mood: 'happy', s: 2.2 }); [1180, 1290, 1400, 1510, 1620].forEach((x, i) => one(c, t, i, x, { beard: i % 2 > 0 })); one(c, t, 3, 480, { beard: true }); one(c, t, 2, 370, {}); },
  ],
  malta: [
    (c, t) => { night(c, 0); art.rain(c, t, 1); c.save(); c.translate(960, 560); c.rotate(Math.sin(t * 1.8) * .05); c.translate(-960, -560); [700, 810, 1130, 1230].forEach((x, i) => one(c, t, i, x, { y: 560, s: 1.7, sad: t < 3, up: t > 3, beard: i % 2 > 0 })); man(c, t, 13, 970, { y: 560, s: 2, mood: t > 1 && t < 4 ? 'sing' : 'idle' }); P.boat(c, 620, 560, 700); c.restore(); art.water(c, 640, t * 1.6); },
    (c, t) => { art.rain(c, t, .7); c.save(); c.translate(430, 640); c.rotate(-.22); P.boat(c, -200, -40, 330, { mast: 280 }); c.restore(); range(5, i => { const x = 700 + i * 150 + t * 42, y = 650 + Math.sin(t * 2 + i) * 8; folk(c, x, y + 40, i, { s: 1.6, up: i % 2 === 0, beard: i % 2 > 0 }); if (i % 2) board(c, x, y + 2, 170); }); art.water(c, 650, t); seed('isle'); shape(c, [[1530, 820], [1530, 820], [1560, 660], [1660, 620], [1800, 610], [1800, 820], [1800, 820]], PAPER, { w: 6 }); [1660, 1730].forEach((x, i) => one(c, t, i, x, { y: 624, s: 1.6, up: true })); },
    (c, t) => { art.rain(c, t, .35); hills(c, 560); land(c); P.fire(c, 960, G, t, 1.9); man(c, t, 13, 700, { s: 2.2 }); [380, 520].forEach((x, i) => one(c, t, i, x, { beard: i > 0 })); [1220, 1340, 1460, 1580].forEach((x, i) => one(c, t, i + 1, x, { up: i % 2 === 0, robe: i % 2 ? GREEN : RED })); },
  ],
};
function well(c, x, rock) { seed('filmwell'); shape(c, oval(x, G + 6, 150, 20, 18), STONE, { w: 5 }); shape(c, oval(x, G + 4, 108, 12, 16), Math.abs(rock - x) > 90 ? '#a9d0e2' : '#7d8a94', { w: 4.5 }); art.part(c, { kind: 'stone', x: rock - 100, y: G - 150, w: 200, h: 150 }, true); }
function hillTop(c) { land(c); seed('mount'); shape(c, [[560, G], [560, G], [660, 540], [800, 440], [800, 430], [1120, 430], [1120, 440], [1260, 540], [1370, G], [1370, G]], PAPER, { w: 6 }); pencil(c, [[720, 600], [780, 520]], 4); pencil(c, [[1190, 620], [1140, 530]], 4); }
function fight(c, t, dx) { for (const d of [-1, 1]) range(3, i => folk(c, 960 + dx + d * (54 + i * 78), G + 70 - hop(t, i + d, 8), i, { s: 1.7, robe: d < 0 ? BLUE : '#8c8792', beard: d > 0 })); }
function town(c, fallen, t, shake) {
  const x = 960 + (shake ? Math.sin(t * 45) * 4 : 0); city(c, 780, G, [[0, 390, 120], [130, 450, 120], [260, 370, 120]]);
  if (fallen) { range(12, i => { seed('rubble' + i); shape(c, box(600 + i * 64, G - 34 - (i % 3) * 14 * fallen, 60, 34), i % 2 ? PAPER : '#eadfca', { w: 4 }); }); at(c, 1290, G, 1, () => { city(c, 0, 0, [[0, 250, 150]]); line(c, [[70, -196], [74, -150], [68, -110]], 7, RED); }); return; }
  bricks(c, x, G, 5, 8, 0, { w: 100, h: 60 }); range(8, i => { seed('tooth' + i); shape(c, box(x - 392 + i * 100, G - 342, 56, 42), PAPER, { w: 4.5 }); }); at(c, x + 330, G - 300, 1, () => { seed('rahab'); shape(c, box(20, 40, 44, 54), '#8a7a6a', { w: 4 }); line(c, [[42, 92], [46, 130], [40, 168]], 7, RED); });
}
function house(c, t, hole) { seed('home'); shape(c, box(540, 250, 860, G - 250), '#fbf3df', { w: 6 }); if (hole) { c.fillStyle = PAPER; c.fillRect(830, 238, 260, 26); line(c, [[830, 236], [830, 268]], 5); line(c, [[1090, 236], [1090, 268]], 5); } }
function mat(c, x, y) { seed('filmmat'); shape(c, [[x - 122, y], [x - 122, y], [x, y + 10], [x + 122, y], [x + 122, y], [x + 112, y + 18], [x, y + 28], [x - 112, y + 18]], '#d9bd95', { w: 5 }); shape(c, [[x - 40, y + 2], [x - 34, y - 28], [x + 40, y - 28], [x + 84, y - 12], [x + 90, y + 4]], BLUE, { w: 4.5 }); shape(c, oval(x - 62, y - 18, 24, 21, 11), '#deab82', { w: 4 }); for (const e of [-8, 7]) dot(c, x - 62 + e, y - 20, 3); }

export const FILMED = Object.keys(FILMS);
// Two lines of about the same length, never a single word below.
function even(c, str, width, size) { let best = art.wrap(c, str, width, size); const n = best.length; for (let w = width - 40; n > 1; w -= 40) { const l = art.wrap(c, str, w, size); if (l.length > n) break; best = l; } return best; }
/** words: { lang, name, from, lines: [3 captions] }; age: seconds since the film began */
export function film(c, key, words, age) {
  const long = SHOTS[words.lang][key]; let i = 0; while (i < 2 && age >= long[i]) age -= long[i++];
  // The pictures are drawn for SHOT seconds, and take their time when the narrator does.
  const t = age / long[i] * SHOT;
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  const rim = box(X0, Y0, X1 - X0, Y1 - Y0), hole = new Path2D(); rim.forEach(([x, y], j) => (j ? hole.lineTo(x, y) : hole.moveTo(x, y)));
  c.save(); c.clip(hole); FILMS[key][i](c, t);
  const cut = Math.max(0, 1 - t / .35, i < 2 ? (t - SHOT + .25) / .25 : 0); if (cut) { c.fillStyle = `rgba(255,253,247,${cut})`; c.fillRect(0, 0, W, H); }
  c.restore(); seed('screen'); line(c, [...rim, rim[0]], 8);
  c.font = `40px ${art.FONT}`; const w = c.measureText(`${words.name}  ${words.from}`).width + 70; seed('filmcard'); shape(c, frame(X0 + 34, Y0 - 22, w, 66), PAPER, { w: 5 }); text(c, words.name, X0 + 68, Y0 + 12, 40, INK, 'left'); const nw = c.measureText(words.name + '  ').width; text(c, words.from, X0 + 68 + nw, Y0 + 12, 40, RED, 'left');
  const size = 56, lines = even(c, words.lines[i], 1560, size); c.globalAlpha = Math.min(1, t / .3);
  lines.forEach((l, j) => text(c, l, W / 2, 892 + (j - (lines.length - 1) / 2) * 66, size)); c.globalAlpha = 1;
  art.dots(c, 3, i + 1, W / 2, 1014);
}
