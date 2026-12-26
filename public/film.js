// After every mission a short film tells the whole story: a few pictures that move, each with one or more captions. The words are in text.js.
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
// The ground of a film (GROUND) and the land behind it. Both are the same in each of its pictures: grass or sand, a second line of hills, two clouds by day.
let ground, dark;
const GROUND = { ark: 'grass', well: 'grass', gideon: 'grass', giant: 'grass', cord: 'grass', carmel: 'grass', naaman: 'grass', shepherds: 'grass', feed: 'grass', sheep: 'grass', palm: 'grass', tomb: 'grass', lions: 'grass', malta: 'grass' };
const TINT = { grass: 'rgba(160,190,110,.24)', sand: 'rgba(228,190,115,.26)', floor: 'rgba(190,150,110,.17)' };
const land = (c, y = G, kind = ground) => {
  c.fillStyle = TINT[kind]; c.fillRect(X0, y, X1 - X0, Y1 - y); seed('film' + y); line(c, [[X0 - 20, y], [900, y + 2], [X1 + 20, y - 1]], 5);
  if (kind === 'floor') { pencil(c, [[X0, y + 48], [X1, y + 48]], 3); range(9, i => pencil(c, [[230 + i * 185, y + 4], [230 + i * 185 + (i - 4) * 26, Y1]], 3)); return; }
  range(9, i => { const x = 210 + i * 185 + (i * 71) % 60, Y = y + 34 + (i * 37) % 58; if (kind === 'grass') for (const d of [-9, 0, 9]) line(c, [[x + d * .4, Y], [x + d, Y - 15 + Math.abs(d) * .5]], 3.4, '#8fae68'); else if (i % 3 === 1) shape(c, oval(x, Y, 13, 7, 8), STONE, { w: 3 }); else pencil(c, [[x - 24, Y], [x, Y - 5], [x + 24, Y]], 3); });
};
const hills = (c, y = 470) => {
  const ridge = range(9, i => [i * 240 - 20, y + Math.sin(i * 1.7 + y) * 60]); seed('far' + y); shape(c, [...ridge, [X1 + 40, G], [X1 + 40, G], [X0 - 40, G], [X0 - 40, G]], dark ? 'rgba(60,66,100,.35)' : 'rgba(236,226,196,.38)', { w: 0, ink: null }); pencil(c, ridge); pencil(c, range(9, i => [i * 240 - 20, y + 96 + Math.sin(i * 2.3 + 1) * 26]));
  range(5, i => { const x = 300 + i * 330, Y = y + 100 + Math.sin(i * 1.4 + 2) * 20; pencil(c, [[x - 16, Y], [x - 18, Y - 18], [x, Y - 30], [x + 18, Y - 18], [x + 16, Y]], 3); });
  if (!dark) for (const [x, Y, s] of [[640, 150, 1], [1180, 120, .8]]) { seed('sky' + x); pencil(c, [[-70, 14], [-84, -4], [-56, -20], [-34, -14], [-10, -38], [26, -30], [34, -14], [64, -18], [80, 4], [66, 14], [-70, 14]].map(([a, b]) => [x + a * s, Y + b * s]), 3.4); }
};
const night = (c, stars = 34) => { dark = true; c.fillStyle = '#6b7093'; c.fillRect(0, 0, W, H); for (let i = 0; i < stars; i++) dot(c, 170 + (i * 977) % 1580, 70 + (i * 233) % 350, 2 + i % 3, '#f9e3a3'); };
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
const city = (c, x, y, list) => list.forEach(([dx, h, w = 130], i) => { seed('city' + i); shape(c, box(x + dx, y - h, w, h), i % 2 ? '#f6ead2' : PAPER, { w: 4.5 }); shape(c, box(x + dx - 7, y - h - 14, w + 14, 20), PAPER, { w: 4.5 }); for (const q of w > 150 ? [.16, .62] : [.36]) shape(c, box(x + dx + w * q, y - h + 40, 30, 40), '#8a7a6a', { w: 3 }); shape(c, [[-22, 0], [-22, 0], [-22, -62], [0, -84], [22, -62], [22, 0], [22, 0]].map(([a, b]) => [x + dx + w / 2 + a, y + b]), '#c08a5a', { w: 4 }); });
const pharaoh = (c, x, y, s) => { folk(c, x, y, 0, { s, robe: '#fbf7ec' }); seed('nemes'); const q = p => p.map(([a, b]) => [x + a * s, y + b * s]); for (const d of [-1, 1]) shape(c, q([[d * 13, -60], [d * 21, -52], [d * 24, -30], [d * 14, -30]]), BLUE, { w: 4 }); shape(c, q([[-18, -54], [-14, -68], [0, -73], [14, -68], [18, -54], [0, -59]]), YELLOW, { w: 4 }); };
const crown = (c, x, y, s) => { seed('crown'); shape(c, [[-13, -60], [-15, -76], [-15, -76], [-6, -67], [0, -79], [0, -79], [6, -67], [15, -76], [15, -76], [13, -60]].map(([a, b]) => [x + a * s, y + b * s]), YELLOW, { w: 4 }); };
const angel = (c, x, y, s, t, shine = .8) => { if (shine) glow(c, x, y - 60, 300, undefined, shine); seed('wings'); for (const d of [-1, 1]) shape(c, [[d * 8, -36], [d * 34, -66 - Math.sin(t * 3) * 4], [d * 58, -62 - Math.sin(t * 3) * 6], [d * 46, -34], [d * 16, -16]].map(([a, b]) => [x + a * s, y + b * s]), '#ffffff', { w: 4.5 }); folk(c, x, y, 0, { s, robe: '#ffffff', up: true }); };
const bigFish = (c, x, y, s, face = 1) => at(c, x, y, s, () => { c.scale(face, 1); seed('bigfish'); shape(c, [[-150, 0], [-200, -56], [-200, -56], [-176, 0], [-200, 50], [-200, 50]], '#6f8fc0', { w: 6 }); shape(c, [[150, -6], [96, -70], [0, -84], [-100, -50], [-160, 0], [-100, 50], [0, 74], [100, 56]], '#6f8fc0', { w: 6 }); dot(c, 92, -20, 11, PAPER); dot(c, 95, -20, 5); line(c, [[146, 6], [110, 22], [70, 18]], 5); line(c, [[6, -20], [-20, 6], [4, 30]], 4); });
const loaf = (c, x, y, s = 1) => { seed('loaf'); shape(c, oval(x, y, 24 * s, 14 * s, 11), '#dda456', { w: 4 }); };
const coin = (c, x, y) => { seed('coin'); shape(c, oval(x, y, 11, 11, 9), YELLOW, { w: 3.5 }); };
const board = (c, x, y, w) => { seed('board' + w); shape(c, box(x - w / 2, y, w, 22), '#d3a26b', { w: 5 }); };
const lions = (c, t, list, mood) => list.forEach(([x, y, s], i) => at(c, x, y, s, () => art.lion(c, 0, 0, i, { mood }, t)));
const giant = (c, t, x, o = {}) => at(c, x, G, .92, () => { c.translate(0, -900); art.goliath(c, { X: 0, TOP: 700, face: -1, actAt: -9, hitAt: -9, blockAt: -9, fellAt: null, act: 'walk', waves: [], bare: false, openTill: 0, ...o }, t); });

// ---------- the same thing in every picture ----------
// What is seen more than once in a film is drawn by one function, at one place and in one size, so that it never changes between two pictures.
const tree = (c, x, y = G, s = 1) => at(c, x, y, s, () => { seed('tree' + x); shape(c, [[-13, 2], [-13, 2], [-8, -90], [8, -90], [13, 2], [13, 2]], WOOD, { w: 5 }); shape(c, range(16, i => { const a = i / 16 * TAU, r = i % 2 ? 66 : 78; return [Math.cos(a) * r, -140 + Math.sin(a) * r * .9]; }), '#b9d49c', { w: 5 }); pencil(c, [[-26, -150], [-8, -140], [10, -152]], 4); });
const bush = (c, x, y = G, bloom) => { seed('bush' + x); shape(c, [[x - 46, y], [x - 50, y - 26], [x - 24, y - 48], [x + 6, y - 40], [x + 32, y - 50], [x + 50, y - 22], [x + 44, y]], '#b9d49c', { w: 4.5 }); if (bloom) for (const [a, b] of [[-26, -26], [0, -20], [26, -30]]) dot(c, x + a, y + b, 6, bloom); };
const pillar = (c, x) => { seed('pillar' + x); shape(c, box(x - 34, 190, 68, G - 190), PAPER, { w: 5 }); shape(c, box(x - 50, 160, 100, 32), YELLOW, { w: 5 }); shape(c, box(x - 48, G - 28, 96, 28), PAPER, { w: 5 }); for (const d of [-12, 12]) pencil(c, [[x + d, 206], [x + d + 2, G - 44]], 4); };
const palace = c => { land(c, G, 'floor'); seed('beam'); shape(c, box(X0 - 20, 104, X1 - X0 + 40, 56), '#f6ead2', { w: 5 }); for (const x of [230, 1690]) pillar(c, x); };
// A ship with a mast; whoever is on deck stands behind its side. The deck is 0.
const ship = (c, x, y, s, deck) => at(c, x, y, s, () => { deck(); P.boat(c, -300, 0, 600, { mast: 400 }); seed('flag'); shape(c, [[0, -400], [0, -400], [-62, -382], [0, -362], [0, -362]], RED, { w: 4 }); });
const bow = (c, i, x, k, o) => { c.save(); c.translate(x, G); c.rotate(-1.35 * k); folk(c, 0, 0, i, o); c.restore(); };   // k = 1: on the face
const horn = (c, x, y, d) => { seed('horn' + d); shape(c, [[x + d * 24, y - 84], [x + d * 24, y - 76], [x + d * 70, y - 92], [x + d * 86, y - 124], [x + d * 58, y - 104]], YELLOW, { w: 4 }); };
const HAIR = '#8c8792', EARTH = '#a9764a', PINK = '#ea8ca6';

const ararat = c => { hills(c); seed('ararat'); shape(c, [[820, G + 4], [820, G + 4], [930, 610], [1040, 536], [1230, 528], [1440, 538], [1560, 620], [1700, G + 4], [1700, G + 4]], '#f1ead9', { w: 5.5 }); pencil(c, [[960, 640], [1010, 590]], 4); pencil(c, [[1530, 650], [1500, 600]], 4); ark(c, 1230, 534, 1); };
const shinar = (c, t, rows) => { hills(c, 560); land(c); city(c, 190, G, [[0, 170, 110]]); city(c, 1620, G, [[0, 210, 120]]); bricks(c, 960, G, rows, 6, .5); seed('ladder'); for (const d of [0, 34]) line(c, [[640 + d, G], [720 + d, G - 200]], 5, WOOD); range(5, i => line(c, [[650 + i * 15, G - 30 - i * 36], [684 + i * 15, G - 30 - i * 36]], 5, WOOD)); };
const field = (c, rock) => { hills(c); land(c); tree(c, 640, G, .95); well(c, 1100, rock); };
const laban = c => { hills(c); land(c); tree(c, 300, G, .95); city(c, 1480, G, [[0, 270, 210]]); };
const stores = c => { hills(c); land(c); city(c, 190, G, [[0, 340, 200], [220, 390, 200]]); P.palmTree(c, 1700, G, 300); };
const seaside = c => { hills(c); land(c); c.fillStyle = '#cbe2ee'; c.fillRect(1480, G - 4, X1 - 1480, Y1 - G + 4); seed('shoreline'); line(c, [[1440, G + 2], [1490, G + 12], [1500, Y1]], 5); range(4, i => line(c, [[1530 + (i % 2) * 110, G + 24 + i * 22], [1565 + (i % 2) * 110, G + 16 + i * 22], [1600 + (i % 2) * 110, G + 24 + i * 22]], 4, BLUE)); };
const cloud = (c, x, t) => { glow(c, x, 380, 330, '255,240,190', .5); seed('cloud'); shape(c, [[-60, G + 4], [-88, 610], [-64, 540], [-92, 450], [-66, 370], [-96, 280], [-60, 200], [-90, 110], [-70, 20], [70, 20], [92, 120], [62, 210], [94, 300], [64, 390], [92, 470], [60, 560], [86, 620], [58, G + 4]].map(([a, b], i) => [x + a + Math.sin(t * 1.3 + i) * 5, b]), '#ffffff', { w: 5 }); for (const y of [160, 330, 510]) pencil(c, [[x - 34, y], [x - 6, y - 16], [x + 28, y]], 4); };
const pyramids = c => [[330, 210], [600, 130]].forEach(([x, h], i) => { seed('pyramid' + i); shape(c, [[x - h * 1.1, G], [x - h * 1.1, G], [x, G - h * 1.5], [x, G - h * 1.5], [x + h * 1.1, G], [x + h * 1.1, G]], '#f3e3bb', { w: 5 }); pencil(c, [[x + h * .16, G - h * 1.2], [x + h * .5, G - 14]], 4); });
const camp = c => { hills(c); land(c); [[300, 1.4], [560, 1.1]].forEach(([x, s]) => P.tent(c, x, G, s)); };
const battle = (c, t, dx, reach, { seat, hold = 0, mood } = {}) => { hillTop(c); if (seat) { seed('seat'); shape(c, box(918, 392, 84, 40), STONE, { w: 5 }); } man(c, t, 1, 960, { y: seat ? 396 : 430, s: 1.9, reach, mood }); one(c, t, 1, 826 + 32 * hold, { y: 432, beard: true, up: hold > .9 }); one(c, t, 2, 1094 - 32 * hold, { y: 432, beard: true, up: hold > .9 }); fight(c, t, dx); };
const midian = c => { night(c); hills(c); land(c); [[860, 1.1], [1060, 1.25], [960, 1.4]].forEach(([x, s]) => P.tent(c, x, G - 40, s, '#efe6d6')); };
const elah = c => { hills(c); land(c); tree(c, 1690, G, .9); };
const enemies = (c, t, run = 0) => [1560, 1660].forEach((x, i) => P.soldier(c, x + run * 60, G - (run ? hop(t, i, 14) : 0), i, { s: 1.8, arms: !run }));
const baal = c => { bricks(c, 1260, G, 3, 4, 0, { w: 62, h: 38 }); seed('bull'); shape(c, [[1186, 578], [1216, 546], [1296, 540], [1334, 578]], '#c4594c', { w: 5 }); };
const elijah = (c, t, o) => one(c, t, 1, 360, { s: 2.6, beard: true, robe: EARTH, ...o });
const samaria = (c, t) => { hills(c); land(c); city(c, 1430, G, [[0, 330, 220]]); tree(c, 1720, G, .8); [480, 620].forEach((x, i) => one(c, t, i, x, { s: 2, beard: i > 0 })); animal(c, 280, G, 8, t, 2.4, 1); };
const NINEVEH = [[0, 260, 120], [130, 360, 140], [280, 300, 130]];
const sailors = (c, t, o) => [[-258, 0], [-192, 1], [262, 2]].forEach(([x, i]) => one(c, t, i, x, { y: 0, s: 1.7, beard: i > 0, ...o }));
const den = c => { seed('denhill'); shape(c, [[250, G], [250, G], [300, 480], [520, 400], [740, 480], [800, G], [800, G]], PAPER, { w: 6 }); pencil(c, [[330, 620], [360, 530]], 4); pencil(c, [[720, 640], [690, 540]], 4); shape(c, oval(525, 580, 104, 104, 16), STONE, { w: 6 }); bush(c, 850); };
const jerusalem = (c, rows) => { hills(c); land(c); city(c, 420, G, [[0, 420, 120], [150, 470, 110], [700, 450, 130], [860, 420, 120]]); bricks(c, 960, G, rows, 15, 0, { w: 100, h: 58 }); seed('gate'); shape(c, [[890, G], [890, G], [890, G - 180], [960, G - 236], [1030, G - 180], [1030, G], [1030, G]], '#c08a5a', { w: 5.5 }); pencil(c, [[960, G - 230], [960, G - 6]], 4); };
const king = (c, t, i, x, s, o) => { const [X, Y] = one(c, t, i, x, { s, beard: true, robe: PURPLE, ...o }); crown(c, X, Y, s); };
const bethlehem = (c, t) => { night(c); land(c); city(c, 190, G, [[0, 250, 120], [130, 310, 130]]); at(c, 1240, G, 1.85, () => art.stable(c, 0, 0, t)); };
const meadow = c => { night(c); hills(c, 590); land(c); [[560, 1], [690, -1], [1330, 1], [1460, -1]].forEach(([x, f]) => animal(c, x, G, 0, 0, 1.6, f)); };
const capernaum = (c, t, hole) => { hills(c); land(c); house(c, t, hole); man(c, t, 12, 1190, { face: -1, s: 1.9, mood: hole ? 'happy' : 'sing' }); };
const lakeside = c => { hills(c); land(c); };
const telling = (c, t, o) => { hills(c); land(c); tree(c, 270, G, 1); man(c, t, 12, 480, { s: 2.3, ...o }); };
const SHEPHERD = { beard: true, robe: EARTH, s: 2.5 }, ZACCHAEUS = { s: 1.6, robe: PURPLE, beard: true }, MARY = { veil: '#d98aa0', s: 2.4 };
const road = c => { hills(c); land(c); P.palmTree(c, 340, G - 6, 290); P.palmTree(c, 1620, G - 6, 270); };
const easter = c => { hills(c); land(c); at(c, 1330, G, 1.15, () => P.garden(c, 0, 0)); bush(c, 880, G, '#f0a8b8'); bush(c, 1730, G, '#fff'); };
// The lake: seven disciples, always the same and each in his place; Peter is the last one.
const lake = (c, t, o = {}, peter = true) => { const y = 570 + Math.sin(t * 1.6) * 5; range(peter ? 7 : 6, i => one(c, t, i, 440 + i * 76, { y, s: 1.7, beard: i % 2 > 0 || i === 6, ...o })); P.boat(c, 390, y, 550); };
const beach = c => { seed('bank'); shape(c, [[1470, 810], [1470, 810], [1490, 690], [1530, 646], [1640, 640], [1800, 638], [1800, 810], [1800, 810]], '#f3e6c6', { w: 5 }); bush(c, 1735, 640); };
const deck = (c, t, o = {}) => { one(c, t, 0, -258, { y: 0, s: 1.7, ...o }); P.soldier(c, -192, 0, 1, { s: 1.7, arms: false }); one(c, t, 2, 262, { y: 0, s: 1.7, beard: true, ...o }); };

// ---------- the pictures: t is the time since this one began ----------
const FILMS = {
  ark: [
    (c, t) => { hills(c); land(c); tree(c, 700); light(c, 420, t); man(c, t, 0, 420, { mood: 'sleep', s: 2.2, reach: [[8, -34], [14, -36]] }); [[960, 1], [1120, -1], [1420, 1], [1580, -1]].forEach(([x, d], i) => { one(c, t, i, x + d * Math.max(0, Math.sin(t * 2 + (i >> 1))) * 14, { s: 2, up: true, sad: true, beard: i % 2 > 0 }); if (d > 0) says(c, x + 80, 470, 110, 84, () => text(c, '#!', 0, 4, 52, RED)); }); },
    (c, t) => { hills(c); land(c); tree(c, 280); light(c, 520, t); ark(c, 1230, G, 1.35, t); man(c, t, 0, 520, { mood: 'happy' }); one(c, t, 1, 800, { to: 900, b: 4, up: true }); board(c, 800 + 25 * Math.min(4, t), G - 138, 190); for (const [x, y] of [[660, 22], [690, 44], [650, 66]]) board(c, x, G - y, 150); },
    (c, t) => { hills(c); land(c); tree(c, 280); ark(c, 1230, G, 1.35, t, t > 5.7); [2, 4, 9, 3, 0].forEach((kind, i) => { for (const d of [0, -92]) { const x = 1090 + d - i * 215 + t * 236; if (x < 1225) animal(c, x, G, kind, t, 1.45, 1, t * 9 + i + d); } }); if (t < 5.6) { man(c, t, 0, 1560, { to: 1236, a: 4.4, b: 5.6, mood: t < 4.4 ? 'happy' : 'idle', face: -1 }); one(c, t, 2, 1680, { to: 1240, a: 4.4, b: 5.6, veil: '#d98aa0' }); } },
    (c, t) => { const up = ease(t, 0, 5); c.fillStyle = '#d3d8e2'; c.fillRect(0, 0, W, H); [[420, 550], [1560, 590]].forEach(([x, y], i) => { seed('peak' + i); shape(c, [[x - 260, 820], [x - 260, 820], [x - 60, y + 40], [x, y], [x + 80, y + 60], [x + 260, 820], [x + 260, 820]], '#f1ead9', { w: 5 }); }); ark(c, 960, 700 - up * 140 + Math.sin(t * 2) * 8, 1.35, t, true); art.water(c, 690 - up * 170, t); art.rain(c, t, 1); },
    (c, t) => { sun(c, 420, 180, 50); ararat(c); man(c, t, 0, 1230, { y: 530, s: 1.1, mood: 'happy' }); const k = ease(t, 2.4, 5.6), x = 330 + 790 * k, y = 240 + 170 * k; art.water(c, 610 + ease(t, 0, 5) * 40, t); if (t > 2.2) { animal(c, x, y, 7, t, 1.5, 1); seed('olive'); shape(c, [[x + 62, y - 56], [x + 88, y - 78], [x + 106, y - 60], [x + 84, y - 48]], GREEN, { w: 4 }); } },
    (c, t) => { rainbow(c, 960, 640, 520, ease(t, 3, 5)); ararat(c); land(c); at(c, 700, G, 1, () => { bricks(c, 0, 0, 2, 3, 0, { w: 62, h: 38 }); P.fire(c, 0, -74, t, .7); }); man(c, t, 0, 460, { mood: 'happy' }); one(c, t, 2, 330, { veil: '#d98aa0' }); one(c, t, 1, 860, { up: true }); [[1080, 2, 1], [1660, 4, -1]].forEach(([x, kind, f]) => animal(c, x, G + 60, kind, t, 1.45, f)); },
  ],
  babel: [
    (c, t) => { shinar(c, t, Math.min(9, 3 + Math.floor(t * 1.2))); crowd(c, t, [380, 500, 1420, 1540], { up: true }); one(c, t, 4, 230, { to: 600, b: 5 }); const x = 230 + 370 * Math.min(1, t / 5); seed('load'); shape(c, box(x + 22, G - 96, 46, 30), '#eadfca', { w: 4 }); },
    (c, t) => { shinar(c, t, 9); light(c, 960, t); crowd(c, t, [380, 560, 1380, 1560], { sad: true }); ['#!?', 'BLA', 'OIO', '???'].forEach((s, i) => { if (t > .8 + i * .7) says(c, [360, 560, 1380, 1580][i], G - 160, 170, 90, () => text(c, s, 0, 4, 52, [RED, BLUE, GREEN, PURPLE][i])); }); },
    (c, t) => { shinar(c, t, 9); [[820, 180], [700, 0], [600, -120], [1100, 1740], [1220, 1900], [1330, 2040]].forEach(([x, to], i) => one(c, t, i, x, { to, b: 7, sad: true, beard: i % 2 > 0 })); },
  ],
  well: [
    (c, t) => { field(c, 1100); one(c, t, 0, 1400, { beard: true }); one(c, t, 3, 1690); one(c, t, 1, 230, { to: 840, b: 5, beard: true, robe: GREEN }); [[1500, 1], [1600, -1]].forEach(([x, f]) => animal(c, x, G, 0, t, 1.6, f)); },
    (c, t) => { const k = ease(t, 2.6, 4.6); field(c, 1100 + 230 * k); one(c, t, 0, 1580, { beard: true }); one(c, t, 3, 1700); one(c, t, 1, 960 + 230 * k, { beard: true, robe: GREEN }); one(c, t, 2, 190, { to: 520, b: 3, veil: PINK }); [400, 290, 180].forEach((x, i) => { const w = ease(t, 3.4, 5.8), q = x - 60 * (1 - ease(t, 0, 3)) + 560 * w + i * 10; animal(c, q, G, 0, t, 1.6, 1, w > 0 && w < 1 ? t * 12 : 0); }); },
    (c, t) => { laban(c); one(c, t, 1, 640, { s: 2.5, beard: true, robe: GREEN }); one(c, t, 3, 1240, { s: 2.5, beard: true, robe: HAIR }); says(c, 720, 480, 300, 190, () => { one(c, 0, 2, -60, { y: 76, s: 2, veil: PINK }); heart(c, 70, 0, 1); }); art.dots(c, 7, Math.floor(ease(t, 2, 5) * 7.01), 1240, 380); [[370, 1], [480, 1]].forEach(([x, f]) => animal(c, x, G, 0, t, 1.6, f)); },
    (c, t) => { laban(c); one(c, t, 1, 700, { s: 2.5, beard: true, robe: GREEN }); one(c, t, 2, 1300, { s: 2.3, veil: PINK }); says(c, 780, 470, 170, 130, () => heart(c, 0, 2, 1.1)); art.dots(c, 7, Math.floor(ease(t, .6, 5) * 7.01), 960, 200); [[420, 1], [540, 1], [980, -1], [1110, -1]].forEach(([x, f]) => animal(c, x, G, 0, t, 1.6, f)); },
    (c, t) => { laban(c); one(c, t, 3, 460, { s: 2.5, beard: true, robe: HAIR }); one(c, t, 0, 640, { to: 800, b: 1.8, s: 2.3, veil: '#9db8dc' }); one(c, t, 1, 960, { s: 2.5, beard: true, robe: GREEN, sad: t < 3.4 }); if (t > 3) { one(c, t, 2, 1480, { to: 1130, a: 3, b: 4.6, s: 2.3, veil: PINK }); heart(c, 1046, 390 - ease(t, 4.6, 6.4) * 30, 1.1 * ease(t, 4.4, 5.2)); } },
  ],
  grain: [
    (c, t) => { palace(c); range(7, i => animal(c, 330 + i * 112, 360, 9, t, 1.6, 1, t * 5 + i)); range(7, i => at(c, 350 + i * 112, 590, 1, () => { c.scale(.62, 1.2); animal(c, 0, 0, 9, t, 1.25, 1, t * 5 + i); })); pharaoh(c, 1290, G, 3); man(c, t, 9, 1730, { to: 1520, a: 3.4, b: 5, face: -1, s: 2.2 }); },
    (c, t) => { palace(c); pharaoh(c, 1290, G, 3); man(c, t, 9, 1520, { face: -1, s: 2.2, mood: t > 4.4 ? 'happy' : 'idle' }); if (t > 4.4) light(c, 1520, t); range(7, i => { const x = 340 + i * 112; if (t > .6 + i * .2) P.sheaf(c, x, 440, 1.7); if (t > 2.4 + i * .2) { seed('thin' + i); line(c, [[x, G - 10], [x + 4, G - 70], [x - 2, G - 120]], 5, WOOD); line(c, [[x - 2, G - 120], [x + 16, G - 104]], 4, WOOD); } }); },
    (c, t) => { stores(c); const n = Math.floor(Math.min(28, 3 + t * 5)); range(n, i => { const r = i < 10 ? 0 : i < 19 ? 1 : i < 25 ? 2 : 3, k = i - [0, 10, 19, 25][r]; P.sheaf(c, 860 + r * 28 + k * 56, G - r * 58, 1.25); }); man(c, t, 9, 730, { mood: 'happy', s: 2.1 }); },
    (c, t) => { stores(c); man(c, t, 9, 730, { mood: 'happy', s: 2.1 }); range(3, i => P.sheaf(c, 840 + i * 50, G, 1.25)); range(5, i => one(c, t, i, 1240 + i * 150, { to: 1040 + i * 116, b: 4, sad: t < 4, up: t > 4, beard: i % 2 > 0 })); animal(c, 1920 - 240 * ease(t, 0, 4), G + 50, 4, t, 2, -1, t < 4 ? t * 8 : 0); },
  ],
  sea: [
    (c, t) => { hills(c); land(c); pyramids(c); cloud(c, 1640, t); crowd(c, t, [560, 670, 780, 890, 1000], { to: 240, up: true, still: true }); man(c, t, 1, 1160, { to: 1400, s: 1.9 }); },
    (c, t) => { seaside(c); at(c, 40 + t * 70, G, 1, () => art.chariots(c, 200, 0, t)); crowd(c, t, [860, 960, 1060, 1160], { to: 120, sad: true }); man(c, t, 1, 1270, { to: 1400, mood: 'fall' }); },
    (c, t) => { night(c); seaside(c); at(c, 230, G, 1, () => art.chariots(c, 200, 0, 0)); crowd(c, t, [980, 1080, 1180, 1280], { up: t > 4.6, still: true }); man(c, t, 1, 1400, { face: -1, mood: t < 3 ? 'sing' : 'happy' }); cloud(c, 1640 - 950 * ease(t, 2.6, 4.6), t); },
    (c, t) => { night(c); const k = ease(t, .8, 5); c.fillStyle = '#a9c9dc'; for (const d of [-1, 1]) { const x = 1150 + d * (20 + 210 * k); c.fillRect(d < 0 ? 640 : x, 360, d < 0 ? x - 640 : X1 - x, G - 360); seed('side' + d); if (d < 0) line(c, [[640, 360], [642, G]], 5); line(c, [[d < 0 ? 640 : X1, 360], [x, 356], [x, 356], [x, G]], 5); range(4, i => line(c, [[x + d * (60 + i * 60), 430 + i * 60], [x + d * (90 + i * 60), 420 + i * 60], [x + d * (120 + i * 60), 430 + i * 60]], 4, BLUE)); } land(c); man(c, t, 1, 440, { s: 2.4, mood: 'sing' }); for (let i = 0; i < 4; i++) { const x = X1 - ((t * 420 + i * 420) % 1500); line(c, [[x, 150 + i * 46], [x + 70, 140 + i * 46], [x + 150, 152 + i * 46]], 4, PAPER); } },
    (c, t) => { sun(c, 1600, 250, 54); const k = ease(t, 2.4, 4.2); land(c); c.fillStyle = '#a9c9dc'; const e = 330 + 720 * k; c.fillRect(X0, G - 300, e - X0, 300); seed('back'); line(c, [[X0, G - 300], [X0 + (e - X0) * .5, G - 306], [e, G - 300], [e, G - 300], [e + 4, G]], 5); if (k > .4) range(4, i => line(c, [[330 + i * 180, 540], [370 + i * 180, 530], [410 + i * 180, 540]], 4, BLUE)); [740, 640, 540, 440].forEach((x, i) => one(c, t, i, x, { to: x + 620, b: 2.4, up: t > 3, beard: i === 1 })); man(c, t, 1, 880, { to: 1520, b: 2.4, mood: t > 2.4 ? 'happy' : 'idle' }); man(c, t, 2, 1000, { to: 1660, b: 2.4, mood: t > 2.4 ? 'happy' : 'idle' }); },
  ],
  manna: [
    (c, t) => { camp(c); sun(c, 1600, 190, 58); crowd(c, t, [800, 920, 1040, 1160], { sad: true }); man(c, t, 1, 1420, { face: -1 }); light(c, 1420, t); },
    (c, t) => { camp(c); light(c, 1000, t); man(c, t, 1, 1000, { s: 2.2, mood: 'happy' }); range(6, i => { const k = ease(t, 1.6 + i * .3, 3.4 + i * .3); if (k > 0) P.wafer(c, 1190 + i * 90, 130 + (G - 130) * k + (i % 2) * 24, false, t); }); },
    (c, t) => { camp(c); sun(c, 1600, 440 - ease(t, 0, 6) * 150, 58); range(9, i => P.wafer(c, 250 + i * 150, G + 34 + (i % 3) * 22, false, t)); [800, 1000].forEach((x, i) => one(c, t, i, x, { beard: i === 1 })); one(c, t, 2, 1130); man(c, t, 1, 1420, { face: -1 }); if (t > 1.6) says(c, 900, G - 160, 120, 100, () => text(c, '?', 0, 6, 80, RED)); if (t > 4) says(c, 1340, 470, 150, 100, () => P.wafer(c, 0, 14, false, t)); },
    (c, t) => { camp(c); sun(c, 1600, 190, 58); P.pot(c, 1060, G, 1); [800, 920, 1200, 1320].forEach((x, i) => { one(c, t, i, x, { up: true, beard: i === 1, y: G - hop(t, i) }); P.wafer(c, x + 40, G - 116 - hop(t, i), false, t); }); if (t > 1.9) art.dots(c, 7, t > 3.2 ? 7 : 6, 1060, 300); },
  ],
  hands: [
    (c, t) => { battle(c, t, 0); sun(c, 1500, 190, 60); },
    (c, t) => { const k = ease(t, 3, 5.6); battle(c, t, 90 - 190 * k, [[-38, -96 + 66 * k], [38, -96 + 66 * k]], { mood: k > .5 ? 'push' : 'idle' }); sun(c, 1500, 210, 60); },
    (c, t) => { sun(c, 1500, 230 + ease(t, 0, 6) * 300, 60); battle(c, t, 150 + t * 50, [[-40, -96], [40, -96]], { seat: true, hold: ease(t, 0, .8), mood: 'happy' }); },
  ],
  jericho: [
    (c, t) => { hills(c); land(c); town(c, 0, t); light(c, 380, t); crowd(c, t, [150, 240, 330], { to: 80, b: 3.2, y: G + 60 }); one(c, t, 1, 420, { to: 520, b: 3.2, y: G + 60, s: 2.3, beard: true, robe: BLUE }); },
    (c, t) => { hills(c); land(c); town(c, 0, t); const x = 210 + t * 100; crowd(c, t, [x - 190, x - 110], { to: 1, y: G + 60 }); at(c, x + 40, G - 30, 1, () => art.covenant(c, { x: 0, y: 0, half: 84, tilt: 0 })); [x - 50, x + 130].forEach((q, i) => one(c, t, i, q, { y: G + 56 - hop(t, i, 7), beard: true, s: 1.8, robe: '#fbf7ec' })); range(7, i => { const q = x + 250 + i * 88, y = G + 56 - hop(t, i, 7); one(c, t, i, q, { y, beard: true, s: 1.6, robe: '#fbf7ec' }); horn(c, q, y, 1); }); },
    (c, t) => { hills(c); land(c); town(c, 0, t, t > 3.6); crowd(c, t, [190, 290, 1640, 1730], { y: G + 60, up: t > 3.6 }); [400, 500, 600, 1190, 1290, 1390, 1490].forEach((x, i) => { one(c, t, i, x, { y: G + 60, beard: true, s: 1.6, robe: '#fbf7ec' }); if (t > 2) { horn(c, x, G + 60, i > 2 ? -1 : 1); art.note(c, x + (i > 2 ? -90 : 90), G - 70 - (t * 60 + i * 30) % 90, 1.2, RED); } }); },
    (c, t) => { hills(c); land(c); town(c, ease(t, 0, 1.2), t); crowd(c, t, [240, 360, 480], { y: G + 60, up: true }); one(c, t, 2, 1480, { veil: '#d98aa0', y: G + 60 }); [1590, 1680].forEach((x, i) => one(c, t, i + 1, x, { y: G + 60, beard: !i })); },
  ],
  gideon: [
    (c, t) => { hills(c); land(c); const mine = t > 3.4; if (mine) light(c, 380, t); one(c, t, 1, 380, { s: 2.6, beard: true, robe: BLUE, sad: !mine }); crowd(c, t, [620, 730, 840], { sad: true }); range(4, i => { const x = 1130 + i * 150 + t * 42; P.soldier(c, x, G - hop(t, i, 7), i, { s: 1.9, arms: false }); P.sheaf(c, x + 4, G - 146 - hop(t, i, 7), 1.5); }); },
    (c, t) => { hills(c); land(c); const k = ease(t, 3.4, 5.4); range(26, i => folk(c, 640 + (i % 9) * 122 + (i % 3 ? k * 1300 : 0), G - 120 + Math.floor(i / 9) * 56, i, { s: 1.4, beard: i % 2 > 0 })); one(c, t, 1, 380, { s: 2.6, beard: true, robe: BLUE }); text(c, k < .5 ? '32 000' : '10 000', 960, 190, 150, INK); },
    (c, t) => { hills(c); land(c); one(c, t, 1, 380, { s: 2.6, beard: true, robe: BLUE }); seed('brook'); shape(c, [[560, G + 66], [700, G + 44], [1100, G + 50], [1500, G + 40], [1790, G + 56], [1790, G + 104], [1300, G + 98], [800, G + 108]], '#cbe2ee', { w: 5 }); range(9, i => { const x = 640 + i * 124; if (i % 3 === 1) { one(c, t, i, x, { y: G + 34, s: 1.8, beard: true }); const y = G - 30 - 20 * Math.abs(Math.sin(t * 2 + i)); dot(c, x + 16, y, 8, BLUE); glow(c, x, G - 40, 110, undefined, .7); } else { c.save(); c.translate(x, G + 34); c.rotate(1.25); folk(c, 0, 0, i, { s: 1.8, beard: i % 2 > 0 }); c.restore(); } }); if (t > 1.6) text(c, '300', 960, 190, 150, RED); },
    (c, t) => { midian(c); const lit = t > 3.4; [230, 400, 570, 1350, 1520, 1690].forEach((x, i) => { one(c, t, i, x, { y: G + 40, beard: true, robe: BLUE }); if (lit) { P.torch(c, x + 44, G - 30, t); horn(c, x, G + 40, i > 2 ? -1 : 1); } else P.jar(c, x + 46, G + 2, false, t); }); if (lit && t < 4) for (let i = 0; i < 14; i++) dot(c, 280 + i * 104, G - 40 + (i * 37) % 60 + (t - 3.4) * 60, 7, '#cf7a4c'); },
    (c, t) => { midian(c); [230, 400, 570].forEach((x, i) => { one(c, t, i, x, { y: G + 40, beard: true, robe: BLUE, up: true }); P.torch(c, x + 40, G - 60, t); }); range(7, i => P.soldier(c, 800 + i * 105 + t * 150, G + 20 - hop(t * 2, i, 14), i, { s: 1.8, arms: false })); },
  ],
  giant: [
    (c, t) => { elah(c); enemies(c, t); giant(c, t, 1300); crowd(c, t, [240, 350, 460, 570], { sad: true }); },
    (c, t) => { hills(c); land(c); P.tent(c, 1560, G, 1.7); king(c, t, 1, 1240, 2.6); crowd(c, t, [1430, 1680], { sad: true, y: G + 30 }); man(c, t, 3, 260, { to: 900, b: 2.8, s: 2 }); if (t < 3) { const k = Math.min(1, t / 2.8); seed('food'); shape(c, [[-40, -34], [0, -28], [40, -34], [30, 0], [-30, 0]].map(([a, b]) => [340 + 640 * k + a, G + b]), '#d3a26b', { w: 5 }); loaf(c, 340 + 640 * k, G - 40); } else says(c, 860, 470, 300, 190, () => at(c, 0, 34, .95, () => art.lion(c, 0, 0, 0, { mood: 'calm' }, 1)), PAPER); },
    (c, t) => { elah(c); enemies(c, t); giant(c, t, 1300); crowd(c, t, [230, 330], { sad: true }); light(c, 600, t); man(c, t, 3, 420, { to: 620, b: 2.6, s: 2 }); },
    (c, t) => { elah(c); const hit = 1.2; enemies(c, t, Math.max(0, t - 3.4)); if (t < hit) { const k = Math.max(0, (t - .3) / (hit - .3)); art.pebble(c, 700 + 580 * k, 560 - 210 * k, 15); } giant(c, t, 1300, { fellAt: t < hit ? null : hit }); man(c, t, 3, 620, { s: 2, mood: t > hit ? 'happy' : 'push' }); crowd(c, t, [230, 330], { up: t > 2.6, still: t < 2.6 }); },
  ],
  cord: [
    (c, t) => { hills(c); land(c); one(c, t, 0, 700, { s: 2.5, up: true }); one(c, t, 3, 1220, { s: 2.5, up: true, beard: true }); bar(c, [[640, 530], [960, 536], [1280, 530]], 12, WOOD); range(5, i => P.sheaf(c, 800 + i * 80, 528, 1.5)); tree(c, 330); },
    (c, t) => { hills(c); land(c); tree(c, 330); const k = ease(t, 1.2, 3); seed('trip'); shape(c, oval(880, G - 4, 34, 20, 9), STONE, { w: 4.5 }); c.save(); c.translate(800, G); c.rotate(1.4 * (1 - k)); folk(c, 0, 0, 0, { s: 2.5, sad: k < .6 }); c.restore(); one(c, t, 3, 1060, { to: 990, b: 1.2, s: 2.5, beard: true }); if (k > .15) line(c, [[850 + 40 * (1 - k), G - 60 - 40 * k], [950, G - 92]], 8); },
    (c, t) => { night(c); hills(c); land(c); tree(c, 330); P.fire(c, 700, G, t, 1.2); [1000, 1110].forEach((x, i) => { seed('sleeper' + i); shape(c, oval(x, G - 70, 36, 33, 11), ['#c98f66', '#b67f5a'][i], { w: 4 }); for (const e of [-11, 11]) line(c, [[x + e - 6, G - 72], [x + e, G - 67], [x + e + 6, G - 72]], 3.4); if (i) shape(c, [[x - 26, G - 58], [x, G - 50], [x + 26, G - 58], [x + 14, G - 34], [x - 14, G - 34]], '#5b4138', { w: 3.5 }); }); seed('rug'); shape(c, [[930, G - 2], [940, G - 46], [1055, G - 56], [1170, G - 46], [1182, G - 2]], BLUE, { w: 5 }); text(c, 'Z', 1190, G - 130 - Math.sin(t * 2) * 8, 60, PAPER); },
    (c, t) => { hills(c); land(c); one(c, t, 2, 420, { s: 2.3, sad: true }); one(c, t, 1, 760, { to: 560, b: 2.4, s: 2.5, beard: true, robe: HAIR, up: true }); pencil(c, [[930, 260], [934, 460], [928, G - 20]], 4); one(c, t, 0, 1140, { s: 2.5, up: t > 2.8 }); one(c, t, 3, 1270, { s: 2.5, up: t > 2.8, beard: true }); one(c, t, 1, 1450, { to: 1680, a: 3.2, b: 5.6, s: 2.5, beard: true, robe: HAIR, sad: t > 3 }); },
    (c, t) => { hills(c); land(c); tree(c, 330); const s = Math.sin(t * 3) * 14; art.rope(c, [660 + s, 540], [1280 + s, 540], 650, G); one(c, t, 0, 490 + s, { s: 2.3 }); one(c, t, 3, 600 + s, { s: 2.3, beard: true }); [1340, 1450].forEach((x, i) => one(c, t, i ? 4 : 2, x + s, { s: 2.3 })); },
  ],
  carmel: [
    (c, t) => { hills(c); land(c); elijah(c, t); says(c, 440, 470, 130, 110, () => text(c, '?', 0, 6, 86, RED)); crowd(c, t, [1040, 1160, 1280, 1400, 1520]); },
    (c, t) => { hills(c); land(c); elijah(c, t); says(c, 460, 460, 200, 180, () => P.fire(c, 0, 66, t, 1)); baal(c); [980, 1060, 1450].forEach((x, i) => one(c, t, i, x, { robe: HAIR, beard: true })); crowd(c, t, [1560, 1650, 1730]); },
    (c, t) => { sun(c, 700 + t * 150, 330 - Math.sin(Math.min(1, t / 6) * Math.PI) * 170, 54); hills(c); land(c); elijah(c, t); baal(c); [860, 960, 1060, 1450, 1550, 1650].forEach((x, i) => one(c, t, i, x + Math.sin(t * 2 + i) * 20, { up: true, y: G - hop(t, i, 26), robe: HAIR, beard: true })); },
    (c, t) => { sun(c, 1600, 390, 54); hills(c); land(c); baal(c); const n = Math.min(12, Math.floor(t * 4)), wet = Math.max(0, Math.min(12, Math.floor((t - 3.2) * 4.5))); at(c, 780, G, 1, () => { c.translate(-960, -900); art.altar(c, { X: 960, stones: n, poured: wet, fireAt: null }, t); }); elijah(c, t); [[570, 1], [990, -1]].forEach(([x, d], i) => { one(c, t, i, x, { s: 1.8, up: t > 2.6 }); if (t < 2.6) return; at(c, x + d * 26, G - 150, 1, () => { c.rotate(d * (t > 3.2 ? 1.1 : .2)); P.jar(c, 0, 20, false, t); }); if (t > 3.2 && t < 6) range(5, k => dot(c, x + d * (62 + k * 14), G - 150 + ((t * 200 + k * 40) % 130), 7, BLUE)); }); crowd(c, t, [1500, 1610, 1720]); },
    (c, t) => { sun(c, 1600, 420, 54); hills(c); land(c); baal(c); at(c, 780, G, 1, () => { c.translate(-960, -900); art.altar(c, { X: 960, stones: 12, poured: 12, fireAt: Math.max(2.4, t - 1.6) }, t); }); elijah(c, t, { up: true }); const k = ease(t, 4, 4.8); [1500, 1610, 1720].forEach((x, i) => bow(c, i, x, k, { s: 1.8, beard: i % 3 === 1 })); },
  ],
  naaman: [
    (c, t) => { hills(c); land(c); [420, 560, 1360, 1500].forEach((x, i) => P.soldier(c, x, G, i, { s: 1.9 })); animal(c, 1180, G, 8, t, 2.4, -1); P.naamanMan(c, 900, G, 2.9, false, false); },
    (c, t) => { hills(c); land(c); city(c, 1380, G, [[0, 380, 200]]); P.naamanMan(c, 1130, G, 2.9, false, false); one(c, t, 0, 660, { s: 1.6, veil: '#79b2e0' }); one(c, t, 2, 470, { s: 2.4, veil: PURPLE }); if (t > 3) says(c, 740, 510, 190, 130, () => folk(c, 0, 52, 1, { s: 1.5, beard: true, robe: EARTH })); },
    (c, t) => { samaria(c, t); one(c, t, 3, 1320, { s: 2.1 }); says(c, 1230, 480, 260, 150, () => { text(c, '7x', -62, 4, 74, BLUE); for (const y of [-16, 8, 32]) line(c, [[10, y], [36, y - 10], [62, y], [88, y - 10], [108, y]], 5, BLUE); }); P.naamanMan(c, 900, G, 2.9, false, false); if (t > 3 && t < 5) says(c, 860, 440, 110, 90, () => text(c, '!?', 0, 4, 58, RED)); },
    (c, t) => { hills(c); bush(c, 260, 640); bush(c, 1640, 640); const n = Math.min(7, Math.floor(t * 1.9)), f = (t * 1.9) % 1, d = n < 7 ? Math.sin(f * Math.PI) * 150 : 0; if (n >= 7) glow(c, 960, 560, 320, undefined, .6); P.naamanMan(c, 960, 740 + d, 2.9, n >= 7, n >= 7); art.water(c, 650, t); art.dots(c, 7, n, 960, 150); },
    (c, t) => { samaria(c, t); one(c, t, 1, 1310, { s: 2.3, beard: true, robe: EARTH }); P.naamanMan(c, 700 + 330 * ease(t, 0, 2.2), G - (t > 2.2 ? 0 : hop(t)), 2.9, true, t > 2.6); if (t > 2.6) light(c, 1030, t); },
  ],
  jonah: [
    (c, t) => { hills(c); land(c); light(c, 520, t); tree(c, 260); man(c, t, 11, 520, { s: 2.1, face: 1 }); city(c, 1240, G, NINEVEH); if (t > 2.6) [[1200, 1], [1330, 2], [1470, 3]].forEach(([x, i]) => says(c, x + 50, 290 - (i === 2 ? 60 : 0), 110, 84, () => text(c, '#!', 0, 4, 52, RED))); },
    (c, t) => { sun(c, 360, 180, 52); hills(c); ship(c, 760 + t * 80, 560 + Math.sin(t * 2) * 8, 1, () => { sailors(c, t); man(c, t, 11, -96, { y: 0, s: 1.8, mood: 'happy' }); }); art.water(c, 640, t); },
    (c, t) => { c.fillStyle = '#c3c8d6'; c.fillRect(0, 0, W, H); art.rain(c, t, 1); c.save(); c.translate(960, 560 + Math.sin(t * 1.8 + 1) * 16); c.rotate(Math.sin(t * 1.8) * .08); ship(c, 0, 0, 1, () => { sailors(c, t, { sad: true, up: t < 3 }); man(c, t, 11, -96, { y: 0, s: 1.8, mood: t > 3.2 ? 'sing' : 'fall' }); }); c.restore(); art.water(c, 640 + Math.sin(t * 1.8) * 14, t * 1.6); },
    (c, t) => { const calm = ease(t, 2, 3.4); c.fillStyle = `rgba(195,200,214,${1 - calm})`; c.fillRect(0, 0, W, H); art.rain(c, t, 1 - calm); const k = ease(t, .4, 2.2); if (k >= 1) sun(c, 1560, 190, 52); ship(c, 560, 550, 1, () => sailors(c, t, { up: t < 1.6 })); if (k < 1) man(c, t, 11, 850 + 330 * k, { y: 530 - Math.sin(k * Math.PI) * 220 + 170 * k, spin: k * 5, mood: 'fall', s: 1.8 }); art.whale(c, 1190, 640, Math.max(0, Math.min(1, (t - 3.2) / 2.4))); art.water(c, 640 + 14 * calm, t * (calm < .5 ? 1.4 : 1)); },
    (c, t) => { c.fillStyle = '#a9c6da'; c.fillRect(0, 0, W, H); range(9, i => shape(c, oval(240 + i * 180, 760 - (t * 40 + i * 137) % 700, 10 + i % 3 * 5, 10 + i % 3 * 5, 10), PAPER, { w: 3.5 })); range(6, i => pencil(c, [[230 + i * 280, 800], [214 + i * 280, 750], [236 + i * 280, 706]], 5)); bigFish(c, 990, 430, 3.5); seed('belly'); shape(c, oval(900, 440, 330, 200, 18), '#f0e2c4', { w: 6 }); man(c, t, 11, 900, { y: 610, s: 2.4, mood: 'sleep', reach: [[8, -34], [14, -36]] }); },
    (c, t) => { hills(c); land(c); c.fillStyle = '#cbe2ee'; c.fillRect(X0, 600, 550, 220); seed('shore'); line(c, [[X0, 600], [400, 606], [700, 600]], 5); bigFish(c, 410, 640, 1.15); line(c, [[700, 600], [704, 800]], 5); city(c, 1240, G, NINEVEH); if (t > 1.6 && t < 3.6) light(c, 800, t); man(c, t, 11, 800, { to: 1120, a: 3, b: 5, s: 2.1 }); if (t > 4.4) [1290, 1430, 1580].forEach((x, i) => one(c, t, i, x, { y: G + 50, up: true, s: 1.8, beard: i === 1 })); },
  ],
  lions: [
    (c, t) => { palace(c); king(c, t, 2, 520, 2.7); light(c, 800, t); man(c, t, 7, 800, { s: 2.3, face: -1, mood: 'happy' }); [1270, 1400, 1530].forEach((x, i) => one(c, t, i, x, { s: 2.2, robe: HAIR, beard: true, sad: true })); if (t > 3.4) says(c, 1400, 470, 130, 110, () => text(c, '?', 0, 6, 86, RED)); },
    (c, t) => { land(c, G, 'floor'); seed('window'); shape(c, box(760, 210, 330, 260), '#dcecf4', { w: 6 }); at(c, 850, 466, .3, () => city(c, 0, 0, [[0, 210, 130], [150, 300, 120]])); line(c, [[925, 212], [926, 468]], 5); sun(c, 1010, 290, 34); board(c, 480, G - 96, 220); for (const x of [396, 564]) line(c, [[x, G - 74], [x, G]], 7, WOOD); P.jar(c, 450, G - 96, false, t); man(c, t, 7, 800, { s: 2.3, reach: [[8, -34], [14, -36]], mood: 'sleep' }); light(c, 900, t); [1430, 1550].forEach((x, i) => one(c, t, i, x, { s: 2.2, robe: HAIR, beard: true, sad: true })); },
    (c, t) => { night(c); hills(c); land(c); den(c); king(c, t, 2, 1200, 2.7, { to: 1500, a: 3, b: 6, sad: true }); },
    (c, t) => { sun(c, 1600, 420 - ease(t, 0, 6) * 160, 56); hills(c); land(c); den(c); king(c, t, 2, 1500, 2.7, { to: 1010, b: 2.8, up: t > 2.8 }); if (t > 3) says(c, 960, 440, 120, 100, () => text(c, '?', 0, 6, 80, RED)); },
    (c, t) => { const up = ease(t, 4, 6) * 170; sun(c, 1600, 170, 56); lions(c, t, [[420, 740, 1.2], [1500, 740, 1.2]], 'sleep'); c.fillStyle = PAPER; c.fillRect(X0, 740, X1 - X0, 70); land(c, 740); [[260, 22], [700, 30], [1240, 20], [1700, 34]].forEach(([x, d]) => { seed('bone' + x); shape(c, oval(x, 740 + d, 22, 12, 9), STONE, { w: 4 }); }); if (up) line(c, [[960, 40], [960, 640 - up]], 7, WOOD); c.save(); c.globalAlpha = 1 - ease(t, 3.4, 4.2); angel(c, 960, 330, 1.8, t); c.restore(); man(c, t, 7, 960, { y: 738 - up, s: 2.3, mood: 'happy' }); },
  ],
  wall: [
    (c, t) => { palace(c); const sad = t > 2.4; one(c, t, 1, 700, { s: 2.5, beard: true, robe: BLUE, sad }); if (sad) { says(c, 780, 520, 620, 300, () => { range(6, i => { const h = [150, 90, 40, 60, 120, 170][i]; seed('ruin' + i); shape(c, box(-280 + i * 94, 110 - h, 88, h), i % 2 ? PAPER : '#eadfca', { w: 4.5 }); }); P.fire(c, -40, 74, t, .8); }); dot(c, 684, 560 + (t * 50) % 60, 6, BLUE); } },
    (c, t) => { palace(c); king(c, t, 2, 1240, 2.8, { up: t > 4.6 }); one(c, t, 1, 700, { s: 2.5, beard: true, robe: BLUE }); says(c, 780, 470, 300, 190, () => bricks(c, 0, 66, 3, 4, 0, { w: 58, h: 40 })); },
    (c, t) => { jerusalem(c, 2 + Math.min(4, Math.floor(t))); [300, 560, 760, 1160, 1380, 1620].forEach((x, i) => { one(c, t, i, x, { y: G + 60, beard: i % 2 > 0, s: 1.9 }); if (t > 3) P.spear(c, x + 46, G + 60, 170); seed('brick in hand' + i); shape(c, box(x - 78, G - 54 - hop(t, i, 24), 52, 36), STONE, { w: 4 }); }); },
    (c, t) => { sun(c, 1640, 150, 48); jerusalem(c, 6); range(15, i => { seed('merlon' + i); shape(c, box(222 + i * 100, G - 392, 56, 42), PAPER, { w: 4.5 }); }); [300, 430, 560, 760, 1160, 1380, 1620].forEach((x, i) => one(c, t, i, x, { y: G + 60 - hop(t, i), up: true, beard: i % 2 > 0, s: 1.9 })); },
  ],
  shepherds: [
    (c, t) => { bethlehem(c, t); },
    (c, t) => { meadow(c); crowd(c, t, [330, 440, 1580], { up: t < 2, still: true }); angel(c, 980, G, 2.3, t); },
    (c, t) => { meadow(c); [[330, 230], [600, 160], [1360, 160], [1630, 230], [850, 250], [1110, 250]].forEach(([x, y], i) => { const k = ease(t, i * .2, 1 + i * .2); if (k) { c.save(); c.globalAlpha = k; angel(c, x, y + 60 - Math.sin(t * 2 + i) * 5, 1.3, t, .25); c.restore(); } }); range(3, i => art.note(c, 480 + i * 480, 380 - (t * 36 + i * 30) % 80, 1.4, YELLOW)); crowd(c, t, [330, 440, 1580]); angel(c, 980, G, 2.3, t); },
    (c, t) => { bethlehem(c, t); [150, 40, -70].forEach((x, i) => one(c, t, i, x + 100, { to: x + 640, b: 3.4, s: 1.8, beard: i === 1 })); animal(c, 860 - 340 * (1 - ease(t, 0, 3.4)), G + 44, 0, t, 1.6, 1, t < 3.4 ? t * 10 : 0); },
    (c, t) => { meadow(c); [400, 510, 620].forEach((x, i) => { const [X, Y] = one(c, t, i, x + 260, { to: x + 470, up: true, s: 1.8, beard: i === 1 }); art.note(c, X + 40, Y - 190 - (t * 40 + i * 30) % 80, 1.5, [YELLOW, '#f4b3a6', '#a9d0e2'][i]); }); [250, 360].forEach((x, i) => one(c, t, i + 2, x, { y: G + 30, up: true, veil: i ? undefined : GREEN })); },
  ],
  roof: [
    (c, t) => { capernaum(c, t); [270, 370, 1560, 1660].forEach((x, i) => one(c, t, i, x, {})); crowd(c, t, [600, 690, 780, 870, 960, 1050, 1310], { s: 1.7 }); },
    (c, t) => { capernaum(c, t); crowd(c, t, [600, 690, 780, 870, 960, 1050, 1310], { s: 1.7 }); one(c, t, 4, 520, { s: 1.8 }); one(c, t, 3, 1450, { s: 1.8 }); const x = 340 - 260 * (1 - ease(t, 0, 2.6)); [-150, 150].forEach((d, i) => one(c, t, i, x + d * .9, { y: G - 14, s: 1.7, beard: i > 0 })); mat(c, x, G - 78); [-105, 105].forEach((d, i) => one(c, t, i + 2, x + d, { y: G + 40, s: 1.7, sad: t > 3.4, beard: i > 0 })); },
    (c, t) => { capernaum(c, t, true); const y = 280 + 260 * ease(t, .5, 4); for (const d of [-1, 1]) line(c, [[960 + d * 110, y], [960 + d * 100, 250]], 6, WOOD); [-250, -160, 160, 250].forEach((d, i) => one(c, t, i, 960 + d, { y: 248, s: 1.7, beard: i % 2 > 0 })); mat(c, 960, y); crowd(c, t, [600, 690, 780, 1310], { s: 1.7 }); },
    (c, t) => { capernaum(c, t, true); [-250, -160, 160, 250].forEach((d, i) => one(c, t, i, 960 + d, { y: 248, s: 1.7, beard: i % 2 > 0, up: t > 4.4 })); crowd(c, t, [600, 690, 780, 1310], { s: 1.7, up: t > 4.4 }); if (t < 3.6) { mat(c, 960, 540 + 80 * ease(t, 0, .8)); return; } const [x, y] = one(c, t, 2, 960, { to: 330, a: 4.2, b: 6.4, y: G + 40, s: 2, robe: BLUE }); seed('roll'); shape(c, oval(x + 40, y - 70, 17, 50, 11), '#d9bd95', { w: 5 }); },
  ],
  feed: [
    (c, t) => { lakeside(c); range(18, i => folk(c, 940 + (i % 9) * 96, 560 + Math.floor(i / 9) * 56, i, { s: 1.3, beard: i % 4 === 1 })); man(c, t, 12, 420, { s: 2.2 }); one(c, t, 1, 590, { s: 2.2, beard: true }); if (t > 2.6) { one(c, t, 2, 920, { to: 730, a: 2.6, b: 4, s: 1.6 }); at(c, 990 - 190 * Math.min(1, (t - 2.6) / 1.4), G + 6, 1.2, () => art.basket(c, 0, 0)); } },
    (c, t) => { lakeside(c); man(c, t, 12, 420, { s: 2.2, mood: 'sing' }); loaf(c, 420, 450, 1.6); light(c, 420, t); range(10, i => { const x = 760 + (i % 5) * 190, y = 590 + Math.floor(i / 5) * 100, on = t > 3 + i * .25; folk(c, x, y - (on ? hop(t, i, 8) : 0), i, { s: 1.6, up: on, beard: i % 4 === 1 }); if (on) (i % 3 ? loaf : P.fishy)(c, x + 34, y - 100 - hop(t, i, 8)); }); },
    (c, t) => { lakeside(c); man(c, t, 12, 420, { s: 2.2, mood: 'happy' }); range(12, i => { if (t > 1 + i * .35) at(c, 660 + (i % 6) * 196, i < 6 ? 690 : 784, 1.15, () => { seed('left' + i); shape(c, [[-50, -44], [0, -36], [50, -44], [38, -2], [-38, -2]], '#d3a26b', { w: 5 }); for (const d of [-24, 4, 28]) loaf(c, d, -48); }); }); },
  ],
  sheep: [
    (c, t) => { telling(c, t, { mood: 'sing' }); crowd(c, t, [860, 960, 1060]); [1380, 1500, 1620].forEach((x, i) => one(c, t, i, x, { s: 2, robe: '#4f5a7a', beard: true, sad: true })); if (t > 3.2) says(c, 540, 470, 330, 170, () => { range(5, i => animal(c, -120 + i * 44, 30, 0, 0, .7)); animal(c, 128, 30, 0, 0, .7, -1); shape(c, oval(128, 12, 32, 34, 12), 'rgba(0,0,0,0)', { w: 4, ink: RED }); }); },
    (c, t) => { hills(c); land(c); range(12, i => animal(c, 230 + (i % 6) * 84, G - (i > 5 ? 0 : 62), 0, t + i, 1.4, i % 3 ? 1 : -1)); one(c, t, 1, 800, { to: 1330, b: 5, ...SHEPHERD, up: t > 5.2 }); animal(c, 1560, G, 0, t, 1.5, -1); seed('rock'); shape(c, [[1580, G + 2], [1580, G + 2], [1600, 590], [1670, 540], [1740, 590], [1764, G + 2], [1764, G + 2]], STONE, { w: 5.5 }); if (t < 5) says(c, 860 + 100 * Math.min(5, t), 470, 110, 92, () => text(c, '?', 0, 6, 74, RED)); },
    (c, t) => { hills(c); land(c); city(c, 1530, G, [[0, 300, 200]]); const [x, y] = one(c, t, 1, 330, { to: 860, b: 3.6, ...SHEPHERD }); animal(c, x, y - 158, 0, t, 1.5, 1); crowd(c, t, [1130, 1240, 1350, 1460], { up: t > 3.6, still: t < 3.6 }); },
    (c, t) => { telling(c, t, { mood: 'happy' }); light(c, 960, t); [[1000, 210], [1240, 170], [1480, 210]].forEach(([x, y], i) => angel(c, x, y + 60 - Math.sin(t * 3 + i) * 6, 1.3, t, .25)); one(c, t, 1, 1500, { to: 800, b: 3.4, s: 2.1, sad: t < 3.2, up: t > 3.6 }); if (t > 3) heart(c, 640, 400, ease(t, 3, 4)); },
  ],
  zacchaeus: [
    (c, t) => { hills(c); land(c); city(c, 230, G, [[0, 330, 200]]); for (const x of [640, 880]) line(c, [[x, G - 68], [x, G]], 7, WOOD); one(c, t, 0, 760, { y: G - 50, ...ZACCHAEUS }); board(c, 760, G - 90, 300); range(9, i => coin(c, 640 + (i % 3) * 26, G - 102 - Math.floor(i / 3) * 14)); crowd(c, t, [1180, 1300, 1420, 1540], { sad: true }); },
    (c, t) => { hills(c); land(c); man(c, t, 12, 1000, { to: 1560, y: G - 40, s: 2 }); crowd(c, t, [760, 880, 1000, 1120, 1240, 1360, 1480], { s: 2.6, y: G + 30 }); one(c, t, 0, 520, { ...ZACCHAEUS, up: true, y: G + 30 - hop(t, 0, 46) }); },
    (c, t) => { hills(c); land(c); at(c, 1080, G, .9, () => { c.translate(-1080, -900); art.sycamore(c, { TREE: 1080, Y: 900, branch: { x: 980, y: 560, w: 200 } }); }); one(c, t, 0, 1080, { y: 390, ...ZACCHAEUS, up: t > 4 }); man(c, t, 12, 300, { to: 780, b: 3, s: 2, mood: t > 3 ? 'sing' : 'idle' }); crowd(c, t, [140, 40], { to: 380, b: 3 }); },
    (c, t) => { hills(c); land(c); city(c, 1500, G, [[0, 330, 200]]); man(c, t, 12, 1240, { face: -1, s: 2, mood: 'happy' }); one(c, t, 0, 1000, { ...ZACCHAEUS, up: true }); [340, 480, 620].forEach((x, i) => one(c, t, i + 1, x, { up: t > 1.5 + i * .5 })); if (t < 4.4) range(4, i => { const k = (t * .7 + i * .25) % 1; coin(c, 950 - 330 * k, 540 - Math.sin(k * Math.PI) * 130); }); else light(c, 1120, t); },
  ],
  palm: [
    (c, t) => { hills(c); land(c); city(c, 1430, G, [[0, 300, 200]]); tree(c, 1720, G, .8); one(c, t, 3, 1370, { beard: true }); one(c, t, 0, 1050, { to: 620, a: 4 }); one(c, t, 1, 1160, { to: 730, a: 4, beard: true }); P.donkey(c, 1010 - 430 * Math.max(0, (t - 4) / (SHOT - 4)), G, t, 2.05, -1, t > 4 ? t * 9 : 0); },
    (c, t) => { road(c); range(8, i => P.cloak(c, 260 + i * 190, G + 34, i, i % 3 === 2)); crowd(c, t, [500, 620, 1180, 1300, 1420], { up: true, y: G - 10 }); P.rider(c, 420 + t * 110, G + 34, t, t * 8); },
    (c, t) => { road(c); range(8, i => P.cloak(c, 260 + i * 190, G + 34, i, i % 3 === 2)); P.rider(c, 760, G + 34, t, 0); crowd(c, t, [500, 620], { up: true, y: G - 10 }); [1180, 1310, 1440].forEach((x, i) => one(c, t, i, x, { s: 2.1, sad: true, beard: true, robe: '#4f5a7a' })); range(9, i => art.pebble(c, 900 + i * 34, G + 72 + (i % 2) * 14, 15)); if (t > 3.4) range(3, i => art.note(c, 950 + i * 80, G + 40 - (t * 50 + i * 40) % 90, 1.4, YELLOW)); },
  ],
  tomb: [
    (c, t) => { night(c, 20); easter(c); one(c, t, 2, 260, { to: 780, a: 2.8, b: 5.2, ...MARY, sad: t < 5.2, up: t > 5.4 }); },
    (c, t) => { sun(c, 260, 560 - ease(t, 0, 6) * 150, 50); easter(c); at(c, 1300, G - 8, .6, () => P.cloths(c, 0, 0)); one(c, t, 1, 240, { to: 1090, b: 5, s: 2.1, beard: true }); one(c, t, 3, 340, { to: 1230, b: 5, s: 2 }); },
    (c, t) => { sun(c, 260, 370, 50); easter(c); for (const x of [1284, 1376]) angel(c, x, G - 6, 1.25, t, 0); at(c, 1322, G - 4, .5, () => P.cloths(c, 0, 0)); const [x] = one(c, t, 2, 1010, { ...MARY, sad: true }); dot(c, x - 14, 590 + (t * 50) % 70, 6, BLUE); },
    (c, t) => { sun(c, 260, 330, 50); easter(c); glow(c, 520, 500, 380, undefined, .5); man(c, t, 12, 520, { s: 2.2, mood: 'happy' }); one(c, t, 2, 760, { ...MARY, sad: t < 3.8, up: t > 3.8 }); },
    (c, t) => { land(c, G, 'floor'); seed('room'); shape(c, box(1560, 230, 130, 150), '#dcecf4', { w: 5 }); light(c, 640, t); one(c, t, 2, 330, { to: 640, b: 2, ...MARY, up: t > 2 }); crowd(c, t, [980, 1110, 1240, 1370, 1500], { s: 2.1, up: t > 3.6, still: t < 3.6 }); if (t > 2) says(c, 700, 460, 120, 104, () => heart(c, 0, 4, .9)); },
  ],
  fish: [
    (c, t) => { night(c); lake(c, t, { sad: true }); P.net(c, 1080, 600, 84, 0); art.water(c, 650, t); beach(c); },
    (c, t) => { sun(c, 1300, 470 - ease(t, 0, 6) * 130, 56); hills(c); lake(c, t); if (t > 5.4) P.net(c, 1080, 640, 84, 0); art.water(c, 650, t); beach(c); man(c, t, 12, 1610, { y: 644, face: -1, s: 1.9, mood: t > 2.4 ? 'sing' : 'idle' }); },
    (c, t) => { sun(c, 1300, 330, 56); hills(c); const k = ease(t, 3.6, 5); lake(c, t, { up: true }, k <= 0); P.net(c, 1080, 700, 100, 14); if (k > 0 && k < 1) one(c, t, 6, 896 + 330 * k, { y: 570 - Math.sin(k * Math.PI) * 150 + 160 * k, s: 1.7, beard: true, up: true }); else if (k) folk(c, 1226 + (t - 5) * 70, 736, 6, { s: 1.7, beard: true, up: true }); art.water(c, 650, t); beach(c); man(c, t, 12, 1610, { y: 644, face: -1, s: 1.9 }); },
    (c, t) => { sun(c, 1300, 210, 56); hills(c); land(c); bush(c, 1730); P.fire(c, 960, G, t, 1.5); P.fishy(c, 920, G - 56, 1.3); loaf(c, 1010, G - 40, 1.2); man(c, t, 12, 740, { mood: 'happy', s: 1.9 }); [1180, 1280, 1380, 1480, 1580, 560, 450].forEach((x, i) => one(c, t, i, x, { s: 1.7, beard: i % 2 > 0 || i === 6 })); P.net(c, 270, G + 50, 90, 14); },
  ],
  malta: [
    (c, t) => { sun(c, 360, 180, 52); hills(c); ship(c, 780 + t * 60, 560 + Math.sin(t * 1.6) * 6, 1, () => { deck(c, t); man(c, t, 13, -96, { y: 0, s: 1.9 }); }); art.water(c, 640, t); },
    (c, t) => { night(c, 0); art.rain(c, t, 1); c.save(); c.translate(960, 560); c.rotate(Math.sin(t * 1.8) * .06); ship(c, 0, 0, 1, () => { deck(c, t, { sad: t < 3.2, up: t > 3.2 }); man(c, t, 13, -96, { y: 0, s: 1.9, mood: t > 3 ? 'sing' : 'idle' }); }); c.restore(); if (t > 3) glow(c, 900, 440, 260, undefined, .5); art.water(c, 640, t * 1.6); },
    (c, t) => { c.fillStyle = '#c3c8d6'; c.fillRect(0, 0, W, H); art.rain(c, t, .7); c.save(); c.translate(500, 640); c.rotate(-.24); ship(c, 0, 0, 1, () => {}); c.restore(); range(5, i => { const x = 880 + i * 130 + t * 38, y = 650 + Math.sin(t * 2 + i) * 8; folk(c, x, y + 40, i, { s: 1.6, up: i % 2 === 0, beard: i % 2 > 0 }); if (i % 2) board(c, x, y + 2, 170); }); art.water(c, 650, t); seed('isle'); shape(c, [[1530, 820], [1530, 820], [1560, 660], [1660, 620], [1800, 610], [1800, 820], [1800, 820]], '#f3e6c6', { w: 6 }); man(c, t, 13, 1630, { y: 632, s: 1.6, face: -1, mood: 'happy' }); one(c, t, 2, 1730, { y: 618, s: 1.6, up: true, beard: true }); },
    (c, t) => { art.rain(c, t, .35); hills(c, 560); land(c); P.palmTree(c, 260, G, 270); P.fire(c, 960, G, t, 1.9); man(c, t, 13, 720, { s: 1.9 }); one(c, t, 0, 440, { s: 1.7 }); P.soldier(c, 580, G, 1, { s: 1.7, arms: false }); [1220, 1340, 1460, 1580].forEach((x, i) => one(c, t, i + 1, x, { up: i % 2 === 0, robe: i % 2 ? GREEN : RED })); },
  ],
};
function well(c, x, rock) { seed('filmwell'); shape(c, oval(x, G + 6, 150, 20, 18), STONE, { w: 5 }); shape(c, oval(x, G + 4, 108, 12, 16), Math.abs(rock - x) > 90 ? '#a9d0e2' : '#7d8a94', { w: 4.5 }); art.part(c, { kind: 'stone', x: rock - 100, y: G - 150, w: 200, h: 150 }, true); }
function hillTop(c) { hills(c); land(c); seed('mount'); shape(c, [[560, G], [560, G], [660, 540], [800, 440], [800, 430], [1120, 430], [1120, 440], [1260, 540], [1370, G], [1370, G]], '#f1ead9', { w: 6 }); pencil(c, [[720, 600], [780, 520]], 4); pencil(c, [[1190, 620], [1140, 530]], 4); }
function fight(c, t, dx) { for (const d of [-1, 1]) range(3, i => folk(c, 960 + dx + d * (54 + i * 78), G + 70 - hop(t, i + d, 8), i, { s: 1.7, robe: d < 0 ? BLUE : '#8c8792', beard: d > 0 })); }
function town(c, fallen, t, shake) {
  const x = 960 + (shake ? Math.sin(t * 45) * 4 : 0); city(c, 780, G, [[0, 390, 120], [130, 450, 120], [260, 370, 120]]);
  if (fallen) { P.palmTree(c, 1690, G - 4, 250); range(12, i => { seed('rubble' + i); shape(c, box(600 + i * 64, G - 34 - (i % 3) * 14 * fallen, 60, 34), i % 2 ? PAPER : '#eadfca', { w: 4 }); }); at(c, 1290, G, 1, () => { city(c, 0, 0, [[0, 250, 150]]); line(c, [[70, -196], [74, -150], [68, -110]], 7, RED); }); return; }
  P.palmTree(c, 1690, G - 4, 250); bricks(c, x, G, 5, 8, 0, { w: 100, h: 60 }); range(8, i => { seed('tooth' + i); shape(c, box(x - 392 + i * 100, G - 342, 56, 42), PAPER, { w: 4.5 }); }); at(c, x + 330, G - 300, 1, () => { seed('rahab'); shape(c, box(20, 40, 44, 54), '#8a7a6a', { w: 4 }); line(c, [[42, 92], [46, 130], [40, 168]], 7, RED); });
}
function house(c, t, hole) { seed('home'); shape(c, box(540, 250, 860, G - 250), '#fbf3df', { w: 6 }); for (const x of [590, 1290]) shape(c, box(x, 330, 56, 70), '#8a7a6a', { w: 4 }); line(c, [[1090, 400], [1250, 402]], 6, WOOD); for (const x of [1120, 1210]) P.jar(c, x, 398, false, 0); if (hole) { c.fillStyle = PAPER; c.fillRect(830, 238, 260, 26); line(c, [[830, 236], [830, 268]], 5); line(c, [[1090, 236], [1090, 268]], 5); } }
function mat(c, x, y) { seed('filmmat'); shape(c, [[x - 122, y], [x - 122, y], [x, y + 10], [x + 122, y], [x + 122, y], [x + 112, y + 18], [x, y + 28], [x - 112, y + 18]], '#d9bd95', { w: 5 }); shape(c, [[x - 40, y + 2], [x - 34, y - 28], [x + 40, y - 28], [x + 84, y - 12], [x + 90, y + 4]], BLUE, { w: 4.5 }); shape(c, oval(x - 62, y - 18, 24, 21, 11), '#deab82', { w: 4 }); for (const e of [-8, 7]) dot(c, x - 62 + e, y - 20, 3); }

export const FILMED = Object.keys(FILMS);
// Two lines of about the same length, never a single word below.
function even(c, str, width, size) { let best = art.wrap(c, str, width, size); const n = best.length; for (let w = width - 40; n > 1; w -= 40) { const l = art.wrap(c, str, w, size); if (l.length > n) break; best = l; } return best; }
/** words: { name, from, lines: for every picture its captions }; age: seconds since the film began */
export function film(c, key, words, age) {
  const sum = l => l.reduce((a, b) => a + b), last = SHOTS[key].length - 1; let i = 0, n = 0; while (i < last && age >= sum(SHOTS[key][i])) age -= sum(SHOTS[key][i++]);
  // The pictures are drawn for SHOT seconds, and take their time when the narrator does.
  const long = SHOTS[key][i], whole = sum(long), t = age / whole * SHOT; let said = age; while (n < long.length - 1 && said >= long[n]) said -= long[n++];
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H);
  const rim = box(X0, Y0, X1 - X0, Y1 - Y0), hole = new Path2D(); rim.forEach(([x, y], j) => (j ? hole.lineTo(x, y) : hole.moveTo(x, y)));
  ground = GROUND[key] ?? 'sand'; dark = false; c.save(); c.clip(hole); FILMS[key][i](c, t);
  const cut = Math.max(0, 1 - age / .35, i < last ? (age - whole + .25) / .25 : 0); if (cut) { c.fillStyle = `rgba(255,253,247,${cut})`; c.fillRect(0, 0, W, H); }
  c.restore(); seed('screen'); line(c, [...rim, rim[0]], 8);
  c.font = `40px ${art.FONT}`; const w = c.measureText(`${words.name}  ${words.from}`).width + 70; seed('filmcard'); shape(c, frame(X0 + 34, Y0 - 22, w, 66), PAPER, { w: 5 }); text(c, words.name, X0 + 68, Y0 + 12, 40, INK, 'left'); const nw = c.measureText(words.name + '  ').width; text(c, words.from, X0 + 68 + nw, Y0 + 12, 40, RED, 'left');
  const size = 56, lines = even(c, words.lines[i][n], 1560, size); c.globalAlpha = Math.min(1, said / .3);
  lines.forEach((l, j) => text(c, l, W / 2, 892 + (j - (lines.length - 1) / 2) * 66, size)); c.globalAlpha = 1;
  art.dots(c, last + 1, i + 1, W / 2, 1014);
}
