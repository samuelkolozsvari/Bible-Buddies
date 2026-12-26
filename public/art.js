// The world on white paper: places are only lines, whatever lives or matters has colour. The pen is in pen.js, the heroes are in heroes.js.
import { W, H } from './game.js';
import { TAU, INK, PAPER, SOFT, PENCIL, RED, YELLOW, GREEN, BLUE, PURPLE, seed, canvas, trace, path, line, bar, shape, oval, box, dot, frame } from './pen.js';
import { CAST, hero, face, badge } from './heroes.js';
import { PAINT, PARTS, THINGS } from './places.js';
export { INK, PAPER, SOFT, RED, YELLOW, GREEN, BLUE, PURPLE, CAST, hero, face, badge };

export const FONT = '"Buddies Hand", system-ui, sans-serif';
const lettered = () => document.fonts.check(`40px ${FONT}`);   // false until the lettering has arrived
export function glow(c, x, y, r, col = '250,205,80', a = .5) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(.4, `rgba(${col},${a * .4})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function text(c, str, x, y, size, col = INK, align = 'center', outline = null) {
  c.font = `${size}px ${FONT}`; c.textAlign = align; c.textBaseline = 'middle'; c.lineJoin = 'round';
  if (outline) { c.strokeStyle = outline; c.lineWidth = size * .16; c.strokeText(str, x, y); }
  c.fillStyle = col; c.fillText(str, x, y);
}
const shout = (c, str, x, y, size, col = RED) => text(c, str, x, y, size, col, 'center', INK);
// The ground for all words: a frame, or with a tail a speech bubble.
export function card(c, x, y, w, h, col = PAPER, tail) { seed('card' + Math.round(w)); shape(c, frame(x, y, w, h, tail), col, { w: 5 }); }
const pencil = (c, p, w = 3) => line(c, p, w, PENCIL);

export function note(c, x, y, s, col, a = 1) {
  seed('note'); c.save(); c.globalAlpha = a; c.translate(x, y); c.scale(s, s);
  line(c, [[6, 0], [6, -24], [15, -18]], 4.5); shape(c, oval(0, 2, 8, 6, 8, -.3), col, { w: 3 });
  c.restore();
}

// ---------- places ----------
// Painted once per mission.
export function backdrop(L) {
  const wide = L.width ?? W;
  return canvas(wide, H, c => {
    c.fillStyle = PAPER; c.fillRect(0, 0, wide, H); seed('hills' + L.key);
    const k = L.key.length, hills = y => Array.from({ length: Math.ceil(wide / 250) + 2 }, (_, i) => [i * 250 - 40, y + Math.sin(i * 1.15 + k * 1.7) * 75]);
    if (!['jonah', 'lions', 'lobby', 'babel', 'cord', 'sea', 'wall', 'hands', 'grain', 'fish', 'malta', 'tomb'].includes(L.key)) pencil(c, hills(L.key === 'jericho' ? 520 : 650));
    if (L.key === 'jericho') { ramparts(c, -20, L.GATE - 300, 640); c.save(); c.translate(L.GATE - 850, 0); city(c); c.restore(); }
    if (L.key === 'wall') ramparts(c, -20, wide + 20, 470);
    if (L.key === 'babel') babel(c);
    if (L.key === 'lions') pencil(c, Array.from({ length: Math.ceil(wide / 380) + 2 }, (_, i) => [i * 380 - 30, 150 + Math.sin(i * 2.1) * 34]));
    if (L.key === 'zacchaeus') for (let x = 60; x < 3000; x += 330) { const h = 210 + (x * 7) % 130; pencil(c, [[x, 898], [x, 900 - h], [x, 900 - h], [x + 220, 900 - h], [x + 220, 900 - h], [x + 220, 898]]); pencil(c, [[x + 86, 898], [x + 86, 810], [x + 86, 810], [x + 134, 810], [x + 134, 810], [x + 134, 898]]); }
    const land = L.solids.filter(s => s.on && ['earth', 'bed', 'pit', 'stair'].includes(s.kind));
    for (const s of land) {
      if (s.kind !== 'pit') line(c, [[s.x - 4, s.y], [s.x + s.w * .4, s.y + 1.5], [s.x + s.w + 4, s.y]], 5);
      // a cliff wherever the land beside it is lower, with a few strokes of shade
      for (const [X, d] of [[s.x, 1], [s.x + s.w, -1]]) {
        if (X <= 0 || X >= wide) continue;
        const next = land.find(o => o !== s && (d > 0 ? o.x + o.w : o.x) === X), low = next ? next.y : s.kind === 'stair' ? L.Y : H + 20; if (low <= s.y) continue;
        line(c, [[X, s.y], [X + d * 3, (s.y + low) / 2], [X, low]], 5);
        for (let i = 0; i < Math.min(5, (low - s.y) / 34); i++) pencil(c, [[X + d * 14, s.y + 26 + i * 32], [X + d * (44 - i * 4), s.y + 12 + i * 32]]);
      }
    }
    PAINT[L.key]?.(c, L);
    for (const s of L.solids) if (s.on && ['shelf', 'block'].includes(s.kind)) ledge(c, s);
  });
}
export function ledge(c, { x, y, w, h, kind }) { seed('ledge' + x); shape(c, box(x, y, w, kind === 'block' ? h : 26), PAPER, { w: 5 }); if (kind === 'block') pencil(c, [[x + 14, y + h - 14], [x + w * .45, y + 16]]); }
// The great tower itself, unfinished, behind the ledges.
function babel(c) { [[1240, 900, 150], [1000, 750, 130], [760, 620, 120], [520, 500, 110], [300, 390, 100]].forEach(([w, y, h]) => { pencil(c, [[960 - w / 2, y], [960 - w / 2 + 4, y - h]]); pencil(c, [[960 + w / 2, y], [960 + w / 2 - 4, y - h]]); pencil(c, [[960 - w / 2, y - h], [960, y - h - 2], [960 + w / 2, y - h]]); }); }
// A long city wall, far behind.
function ramparts(c, x0, x1, y) { pencil(c, [[x0, y + 34], [(x0 + x1) / 2, y + 36], [x1, y + 34]]); for (let x = x0; x < x1; x += 90) pencil(c, [[x, y + 34], [x, y], [x, y], [x + 46, y], [x + 46, y], [x + 46, y + 34]]); for (let i = 0; x0 + i * 170 < x1 - 60; i++) { const X = x0 + i * 170 + 40, Y = y + 90 + (i * 53) % 130; pencil(c, [[X, Y], [X + 60, Y + 1]]); pencil(c, [[X + 30, Y], [X + 31, Y + 34]]); } }
// The houses of Jericho, seen over (and later through) the walls.
function city(c) { [[640, 250], [760, 330], [900, 285], [1030, 350], [1170, 265]].forEach(([x, h]) => { shape(c, box(x, 900 - h, 121, h), PAPER, { w: 3, ink: PENCIL }); shape(c, box(x + 46, 900 - h + 30, 26, 34), PAPER, { w: 3, ink: PENCIL }); }); line(c, [[590, 900], [1330, 900]], 5); }
export function wall(c, L, t) {
  const a = L.fellAt === null ? 0 : t - L.fellAt, shake = L.lap === L.LAPS && !L.open ? Math.sin(t * 40) * 1.5 : 0;
  // big courses of stone; each one drops on its own once the shout goes up
  for (let row = 0; row < 5; row++) for (let i = 0; i < 6; i++) {
    seed(`stone${row}${i}`); const X = 600 + i * 120 + shake, Y = 900 - (row + 1) * 74, delay = (4 - row) * .12 + ((i * 7) % 5) * .05, k = Math.max(0, a - delay);
    const y = Math.min(Y + 900 * k * k, 900 - 30 + (i * 13 + row * 29) % 24);
    if (L.fellAt !== null && y > 860) { if (row < 2 && i !== 2 && i !== 3) shape(c, box(X + row * 34, 866, 58, 34), PAPER, { w: 3.5 }); continue; }
    shape(c, box(X, y, 120, 74), (i === 2 || i === 3) && row < 2 ? '#d9bd95' : PAPER, { w: 3.5 });
  }
  if (!a) for (let i = 0; i < 9; i++) { seed('top' + i); shape(c, box(604 + i * 82 + shake, 498, 44, 32), PAPER, { w: 3.5 }); }
}

// ---------- the way out of each mission ----------
export function goal(c, { kind, x, y }, open, since, t) {
  const m = x + 110, wake = open ? Math.min(1, since * 2.2) : 0;
  if (open) { glow(c, m, y - 80, 250, undefined, .7 * wake); arrow(c, m, y - (kind === 'ark' ? 370 : kind === 'house' ? 350 : 265), 'down', t); }
  seed('goal');
  const inside = pts => shape(c, pts, open ? YELLOW : INK, { w: 5 });
  if (kind === 'ark') {
    shape(c, box(x - 40, y - 262, 300, 124), PAPER, { w: 5 }); shape(c, [[x - 84, y - 256], [x - 84, y - 256], [m, y - 340], [m, y - 340], [x + 310, y - 256], [x + 310, y - 256]], PAPER, { w: 5 });
    shape(c, [[x - 172, y - 186], [x - 172, y - 186], [x - 130, y - 152], [x + 80, y - 146], [x + 330, y - 148], [x + 330, y - 148], [x + 330, y], [x + 330, y], [x - 40, y], [x - 96, y - 6], [x - 128, y - 80]], PAPER, { w: 6 });
    for (const [d, q] of [[106, -122], [58, -104]]) { line(c, [[x + q, y - d], [x - 20, y - d + 3], [x + 42, y - d + 2]], 3); line(c, [[x + 178, y - d + 2], [x + 270, y - d + 2]], 3); }
    inside([[x + 56, y], [x + 56, y], [x + 56, y - 84], [m, y - 126], [x + 164, y - 84], [x + 164, y], [x + 164, y]]);
  } else if (kind === 'tent') {
    shape(c, [[x - 34, y], [x - 34, y], [x + 24, y - 104], [m, y - 196], [m, y - 196], [x + 196, y - 104], [x + 254, y], [x + 254, y]], PAPER, { w: 6 });
    for (const s of [-1, 1]) line(c, [[m + s * 24, y - 172], [m + s * 78, y - 84], [m + s * 104, y - 4]], 3);
    inside([[x + 58, y], [x + 58, y], [x + 86, y - 80], [m, y - 122], [x + 134, y - 80], [x + 162, y], [x + 162, y]]);
  } else if (kind === 'gate') {
    if (!open) return;
    for (const s of [-1, 1]) shape(c, box(m + s * 86 - 24, y - 170, 48, 170), PAPER, { w: 5 });
    shape(c, box(x - 14, y - 206, 248, 40), PAPER, { w: 5 });
    c.globalAlpha = wake; shape(c, box(x + 48, y - 164, 124, 164), YELLOW, { w: 5 }); c.globalAlpha = 1;
  } else if (kind === 'house') {
    shape(c, box(x - 60, y - 280, 340, 280), PAPER, { w: 6 }); shape(c, box(x - 76, y - 306, 372, 30), PAPER, { w: 5 }); for (const X of [x - 26, x + 196]) shape(c, box(X, y - 200, 50, 60), PAPER, { w: 4 });
    inside([[x + 56, y], [x + 56, y], [x + 56, y - 110], [m, y - 150], [x + 164, y - 110], [x + 164, y], [x + 164, y]]);
  } else if (kind === 'den') {
    shape(c, box(x + 20, y - 176, 180, 176), PAPER, { w: 6 });
    inside([[x + 50, y], [x + 50, y], [x + 50, y - 90], [m, y - 146], [x + 170, y - 90], [x + 170, y], [x + 170, y]]);
    if (!open) for (const d of [-36, 0, 36]) line(c, [[m + d, y - 4], [m + d, y - 108 - (d ? 0 : 22)]], 7, PAPER);
  }
}

// ---------- things ----------
// Points at whatever matters now.
export function arrow(c, x, y, way, t, col = YELLOW) {
  seed('arrow' + way); c.save(); c.translate(x, y); c.rotate({ down: 0, up: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[way]); c.translate(0, Math.sin(t * 7) * 8);
  shape(c, [[-13, -34], [13, -34], [13, -34], [13, -4], [13, -4], [32, -4], [32, -4], [0, 32], [0, 32], [-32, -4], [-32, -4], [-13, -4], [-13, -4], [-13, -34]], col, { w: 5 });
  c.restore();
}
// The time until something happens, always in sight: a ring that runs empty, red at the end.
export function clock(c, x, y, left, whole) {
  const n = Math.max(0, Math.ceil(left)), late = left < 3, r = late ? 74 + (left % 1) * 10 : 66; seed('clock'); shape(c, oval(x, y, r, r, 16), PAPER, { w: 5 });
  c.lineCap = 'butt'; c.strokeStyle = late ? RED : YELLOW; c.lineWidth = 13; c.beginPath(); c.arc(x, y, r - 11, -TAU / 4, -TAU / 4 + TAU * Math.max(0, Math.min(1, left / whole))); c.stroke();
  text(c, `${n}`, x, y + 4, late ? 84 : 68, late ? RED : INK);
}
// Tells how many of `n` are done.
export const dots = (c, n, on, x, y) => { for (let i = 0; i < n; i++) { seed('dots' + i); shape(c, oval(x + (i - (n - 1) / 2) * 44, y, 15, 15, 10), i < on ? YELLOW : PAPER, { w: 4 }); } };

// Nine small animals; at 8 the horse that also pulls Pharaoh's chariots, at 9 the ox, at 10 the donkey.
export function animal(c, x, y, kind, t, s = 1, face = 1, walk = 0) {
  seed('animal' + kind); c.save(); c.translate(x, y - Math.abs(Math.sin(walk)) * 4); c.scale(s * face, s);
  const legs = (col, xs, h = 16) => xs.forEach((X, i) => bar(c, [[X, -h], [X + Math.sin(walk + i * 2) * 5, -4]], 4.5, col, 3));
  const eye = (X, Y) => dot(c, X, Y, 2.6), o = { w: 4 };
  if (kind === 0) { legs('#57464a', [-14, -5, 7, 15]); shape(c, [[-26, -22], [-22, -38], [-8, -44], [8, -44], [21, -37], [25, -22], [14, -11], [-14, -11]], '#fbf7ec', o); shape(c, oval(26, -36, 10, 11, 9), '#6b5a5c', o); dot(c, 29, -38, 2.4, PAPER); }
  if (kind === 1) { legs('#e6b45f', [-18, -9, 6, 14]); line(c, [[-24, -26], [-36, -34], [-34, -44]], 4.5); shape(c, oval(-3, -25, 25, 13, 11), '#e6b45f', o); shape(c, oval(22, -38, 21, 21, 11), '#bf6f35', o); shape(c, oval(24, -37, 12, 12, 10), '#f0c873', { w: 2.6 }); eye(20, -40); eye(29, -40); dot(c, 25, -34, 3); }
  if (kind === 2) { legs('#9aa6b8', [-18, -7, 8, 18], 14); shape(c, [[-30, -22], [-26, -46], [0, -54], [24, -46], [28, -24], [16, -12], [-20, -12]], '#9aa6b8', o); bar(c, [[38, -42], [46, -30], [43, -14], [50, -10]], 7, '#9aa6b8', 3); shape(c, oval(26, -46, 17, 16, 11), '#9aa6b8', o); shape(c, oval(15, -46, 10, 14, 9), '#8592a6', { w: 3 }); eye(32, -50); }
  if (kind === 3) { legs('#efc665', [-14, -6, 5, 12], 26); bar(c, [[8, -36], [19, -66], [22, -92]], 11, '#efc665'); shape(c, oval(-2, -33, 21, 13, 10), '#efc665', o); shape(c, oval(28, -97, 14, 9, 9), '#efc665', o); for (const [X, Y] of [[-12, -34], [2, -28], [16, -58], [20, -78]]) dot(c, X, Y, 4, '#b9773a'); eye(29, -99); line(c, [[20, -104], [18, -114]], 3.6); }
  if (kind === 4) { legs('#d6a470', [-17, -8, 8, 16], 22); bar(c, [[20, -32], [34, -36], [36, -58]], 9, '#d6a470'); shape(c, [[-28, -24], [-22, -42], [-8, -58], [6, -42], [22, -38], [24, -24], [8, -19], [-16, -19]], '#d6a470', o); shape(c, oval(42, -62, 13, 8, 9), '#d6a470', o); eye(41, -64); }
  if (kind === 5) { legs('#8fb878', [-16, 16], 10); shape(c, oval(28, -20, 11, 9, 9), '#9cc487', o); shape(c, [[-27, -10], [-24, -30], [-6, -42], [12, -38], [25, -20], [24, -10], [0, -7]], GREEN, o); eye(31, -22); }
  if (kind === 6 || kind === 8) { const coat = kind === 6 ? '#fbf7ec' : '#a5673f'; legs(coat, [-17, -8, 7, 15], 20); shape(c, oval(-2, -30, 24, 14, 11), coat, o); if (kind === 6) for (const X of [-16, -6, 4, 14]) line(c, [[X, -41], [X + 2, -30], [X, -19]], 4); shape(c, [[14, -34], [20, -56], [30, -62], [42, -52], [40, -44], [28, -42], [22, -26]], coat, o); line(c, [[14, -42], [18, -58], [26, -65]], 6); eye(31, -54); }
  if (kind === 9) { legs('#7a5a48', [-17, -8, 8, 17], 15); shape(c, [[-28, -18], [-26, -40], [-4, -43], [16, -42], [24, -30], [18, -13], [-18, -13]], '#7a5a48', o); shape(c, oval(30, -38, 14, 14, 10), '#7a5a48', o); shape(c, oval(35, -31, 9, 7, 9), '#dcb794', { w: 3 }); for (const [a, b] of [[22, -1], [38, 1]]) line(c, [[a, -49], [a + b * 5, -56], [a + b * 3, -62]], 5, PENCIL); eye(29, -42); }
  if (kind === 10) { const coat = '#b3a294'; legs(coat, [-17, -8, 8, 16], 17); shape(c, oval(-2, -28, 25, 13, 11), coat, o); shape(c, [[14, -32], [20, -50], [30, -57], [43, -46], [42, -38], [30, -36], [22, -24]], coat, o); for (const X of [22, 31]) shape(c, [[X, -52], [X - 6, -70], [X + 1, -78], [X + 6, -56]], coat, { w: 3.4 }); eye(31, -48); line(c, [[-26, -32], [-34, -22]], 4.5); }
  if (kind === 7) { for (const X of [-4, 6]) line(c, [[X, -12], [X - 1, -1]], 3.6, '#e39a3a'); shape(c, [[-34, -22], [-34, -22], [-18, -22], [-6, -36], [10, -38], [16, -46], [27, -44], [28, -33], [16, -16], [-4, -10], [-18, -14]], '#ffffff', o); line(c, [[-12, -23], [0, -17], [10, -26]], 3.4); line(c, [[29, -39], [38, -36]], 4.5, '#e39a3a'); eye(21, -39); }
  c.restore();
}
export function rain(c, t, k) { c.strokeStyle = `rgba(110,125,145,${.55 * k})`; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i < 36; i++) { const x = (i * 197 + t * -160) % W, y = (i * 389 + t * 1100) % H, X = x < 0 ? x + W : x; c.moveTo(X, y); c.lineTo(X - 5, y + 32); } c.stroke(); }

export function meter(c, x, y, k, col) { seed('meter'); shape(c, box(x - 37, y - 9, 74, 18), PAPER, { w: 4 }); if (k > .06) { c.fillStyle = col; c.fillRect(x - 32, y - 4.5, 64 * k, 9); } }
export function chariots(c, x, y, t) {
  for (const [i, d] of [[1, 215], [0, 0]]) {
    const X = x - 120 - d, b = Math.abs(Math.sin(t * 9 + i)) * 6;
    animal(c, X + 72, y - b * .4, 8, t, 1.5, 1, t * 14); seed('chariot' + i);
    shape(c, [[X - 48, y - 100 - b], [X - 20, y - 100 - b], [X - 12, y - 48 - b], [X - 56, y - 48 - b]], '#fbf7ec', { w: 4 });
    shape(c, [[X - 66, y - 82 - b], [X - 66, y - 82 - b], [X - 58, y - 28 - b], [X + 8, y - 28 - b], [X + 14, y - 64 - b], [X - 24, y - 56 - b]], '#e0a94c', { w: 5 });
    shape(c, oval(X - 34, y - 112 - b, 17, 17, 11), '#c68c64', { w: 4 }); shape(c, [[X - 56, y - 104 - b], [X - 52, y - 132 - b], [X - 34, y - 140 - b], [X - 14, y - 132 - b], [X - 11, y - 104 - b], [X - 18, y - 122 - b], [X - 48, y - 122 - b]], '#5272bd', { w: 4 });
    line(c, [[X - 38, y - 116 - b], [X - 29, y - 112 - b]], 4); line(c, [[X - 24, y - 112 - b], [X - 16, y - 117 - b]], 4);
    shape(c, oval(X - 26, y - 24, 25, 25, 14), PAPER, { w: 5 }); for (let k = 0; k < 3; k++) { const a = t * 9 + k * 1.05; line(c, [[X - 26 + Math.cos(a) * 21, y - 24 + Math.sin(a) * 21], [X - 26 - Math.cos(a) * 21, y - 24 - Math.sin(a) * 21]], 3.4); }
  }
}
export function pillar(c, x, y, t) {
  seed('pillar'); glow(c, x, y - 330, 380, '240,140,60', .4);
  flames(c, x, y, t, 1);
}
// Two sides that sway, and three tongues on top.
function flames(c, x, y, t, wide) {
  const flame = (k, top, col, o) => {
    const side = s => Array.from({ length: 6 }, (_, i) => [x + s * k * wide * (40 + i * 5 + Math.sin(t * 4 + i * 1.3 + s) * 10), y - i * top / 6]), tip = (dx, h) => [x + dx * k + Math.sin(t * 5 + dx) * 8, y - top - h * k], T = [tip(-52, 70), tip(6, 150), tip(54, 50)];
    shape(c, [...side(-1), T[0], T[0], [x - 24 * k, y - top + 34 * k], T[1], T[1], [x + 32 * k, y - top + 30 * k], T[2], T[2], ...side(1).reverse()], col, o);
  };
  flame(1, 540, '#eb8a45', { w: 5 }); flame(.45, 430, '#f7d36b', { ink: null });
}
// A thin wash of blue, a black line on top and a blue one under it.
export function water(c, y, t, cam = 0) {
  const x0 = Math.floor(cam / 40) * 40 - 40, x1 = x0 + W + 120;
  const wave = d => { const q = new Path2D(); for (let x = x0; x <= x1; x += 40) { const Y = y + d + Math.sin(x * .013 + t * 1.6 + d * .05) * 7; x === x0 ? q.moveTo(x, Y) : q.lineTo(x, Y); } return q; };
  const fill = wave(0); fill.lineTo(x1, H + 10); fill.lineTo(x0, H + 10); c.fillStyle = 'rgba(203,226,238,.72)'; c.fill(fill);
  c.lineJoin = 'round'; for (const [d, w, col] of [[0, 5, INK], [40, 6, BLUE], [96, 4, BLUE]]) { c.strokeStyle = col; c.lineWidth = w; c.stroke(wave(d)); }
}
// Luke 2: Mary and Joseph, and the baby lying in the manger.
export function stable(c, x, y, t) {
  glow(c, x, y - 60, 260, undefined, .8); seed('stable');
  for (const s of [-1, 1]) shape(c, box(x + s * 118 - 8, y - 164, 16, 164), PAPER, { w: 4.5 });
  shape(c, [[x - 164, y - 150], [x - 164, y - 150], [x, y - 234], [x, y - 234], [x + 164, y - 150], [x + 164, y - 150], [x, y - 204], [x, y - 204]], PAPER, { w: 5 });
  hero(c, { x: x - 72, y, who: 8, t: 1, scale: 1.05, face: 1, mood: 'happy' }); folk(c, x + 76, y, 3, { s: 1.5, beard: true, robe: '#a9764a' }); seed('manger');
  for (const s of [-1, 1]) line(c, [[x - s * 22, y - 2], [x + s * 20, y - 30]], 6);
  shape(c, [[x - 36, y - 40], [x + 36, y - 40], [x + 27, y - 18], [x - 27, y - 18]], '#c08a5a', { w: 4 });
  shape(c, oval(x, y - 45, 22, 10, 10), '#ffffff', { w: 3.5 }); shape(c, oval(x - 15, y - 49, 8.5, 8, 9), '#d29a6e', { w: 3 }); line(c, [[x - 19, y - 49], [x - 16, y - 47]], 2);
}
// ---------- things to pick up and throw ----------
const bread = (c, x, y, s = 1) => { shape(c, oval(x, y, 21 * s, 13 * s, 11), '#dda456', { w: 4 }); for (const d of [-8, 1, 10]) line(c, [[x + (d - 3) * s, y - 6 * s], [x + (d + 2) * s, y + 3 * s]], 2.6); };
const FISH = [[21, 0], [10, -9], [-6, -8], [-14, -2], [-24, -9], [-21, 0], [-24, 9], [-14, 3], [-6, 8], [10, 8]], smallFish = (c, x, y, s = 1) => { shape(c, FISH.map(([a, b]) => [x + a * s, y + b * s]), '#6fa3cc', { w: 4 }); dot(c, x + 12 * s, y - 2 * s, 2.4); };
export const pebble = (c, x, y, r = 11) => { seed('pebble'); shape(c, oval(x, y, r, r * .85, 9), '#c9c5be', { w: 4 }); };
export function thing(c, o, t) {
  const x = o.x + o.w / 2, y = o.y + o.h, fast = o.thrown || (!o.ground && !o.by);
  if (o.inAt) return;
  c.save();
  if (THINGS[o.kind]) { if (o.thrown && o.kind !== 'net') { c.translate(x, y - o.h / 2); c.rotate(Math.sin(t * 9) * .3); c.translate(-x, o.h / 2 - y); } THINGS[o.kind](c, o, x, y, t); c.restore(); return; }
  if (fast && !['animal', 'jar', 'lamp'].includes(o.kind)) { c.translate(x, y - o.h / 2); c.rotate(t * (o.vx < 0 ? -11 : 11)); c.translate(-x, o.h / 2 - y); }
  if (o.kind === 'animal') { o.look = Math.abs(o.vx) > 20 ? Math.sign(o.vx) : o.look ?? 1; if (o.by) { c.translate(x, y); c.rotate(Math.sin(t * 26) * .12); c.translate(-x, -y); } animal(c, x, y, o.animal, t, .92, o.by?.face ?? o.look, o.by || Math.abs(o.vx) > 20 ? t * 15 : 0); }
  else if (o.kind === 'stone' && o.rough) { seed('rough'); shape(c, [[x - 17, y - 4], [x - 17, y - 4], [x - 12, y - 21], [x - 12, y - 21], [x - 1, y - 15], [x + 6, y - 27], [x + 6, y - 27], [x + 17, y - 12], [x + 17, y - 12], [x + 11, y], [x + 11, y]], '#8c8792', { w: 4 }); }
  else if (o.kind === 'stone' || o.kind === 'pebble') { if (o.kind === 'pebble' || !o.by) glow(c, x, y - 13, 46, undefined, .6); pebble(c, x, y - 13, 14); }
  else if (o.kind === 'rock') { seed('rock' + o.home); shape(c, box(x - 24, y - 36, 48, 36), '#ddd8cd', { w: 5 }); }
  else if (o.kind === 'jar') {
    seed('jar'); shape(c, [[x - 11, y - 50], [x + 11, y - 50], [x + 9, y - 41], [x + 21, y - 24], [x + 12, y - 1], [x - 12, y - 1], [x - 21, y - 24], [x - 9, y - 41]], '#cf7a4c', { w: 5 });
    if (o.full) { shape(c, oval(x, y - 50, 11 * o.full, 5, 9), '#7fb4d6', { w: 3 }); if (o.full < 1) meter(c, x, y - 80, o.full, BLUE); }
  } else if (o.kind === 'lamp') { seed('lamp'); shape(c, [[x - 20, y - 14], [x - 6, y - 19], [x + 12, y - 16], [x + 24, y - 20], [x + 14, y - 3], [x - 12, y - 1]], '#cf7a4c', { w: 4.5 }); shape(c, [[x + 18, y - 21], [x + 24, y - 36], [x + 24, y - 46], [x + 32, y - 32], [x + 29, y - 21]], YELLOW, { w: 3.5 }); }
  else if (o.kind === 'crate') { seed('crate' + o.home); shape(c, box(x - 29, y - 54, 58, 54), '#d3a26b', { w: 5 }); line(c, [[x - 22, y - 47], [x + 22, y - 7]], 4); line(c, [[x + 22, y - 47], [x - 22, y - 7]], 4); }
  else if (o.kind === 'staff') { seed('staff'); glow(c, x, y - 50, 110, undefined, .7); bar(c, [[x, y - 3], [x - 1, y - 58], [x + 4, y - 74], [x + 15, y - 72], [x + 14, y - 60]], 5.5, '#a06c44'); }
  else { seed(o.kind + o.born); (o.kind === 'bread' ? bread : smallFish)(c, x, y - 14); }
  c.restore();
}

// ---------- parts that several missions share ----------
// How many people are still missing.
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const missing = (c, o, x, y) => { if (o.want > 1 && o.n < o.want) { seed('missing'); shape(c, oval(x, y, 27, 27, 12), YELLOW, { w: 4 }); text(c, `${o.want - o.n}`, x, y + 2, 40); } };
export function part(c, s, sunk, L, t) {
  if (PARTS[s.kind]) { PARTS[s.kind](c, s, L, t); if (s.kind === 'wagon' && L.raft) missing(c, s, s.x + s.w / 2, s.y - 190); return; }
  const { x, y, w, h } = s; seed(s.kind + w + (s.x1 ?? s.lo ?? ''));
  if (s.kind === 'stone' && s.look === 'cart') {
    shape(c, [[x, y], [x, y], [x + w, y], [x + w, y], [x + w - 10, y + h - 34], [x + w - 10, y + h - 34], [x + 10, y + h - 34], [x + 10, y + h - 34]], '#d3a26b', { w: 5 }); line(c, [[x + 8, y + 26], [x + w / 2, y + 28], [x + w - 8, y + 26]], 3);
    for (const X of [x + 34, x + w - 34]) { shape(c, oval(X, y + h - 26, 26, 26, 14), PAPER, { w: 5 }); dot(c, X, y + h - 26, 5); }
  } else if (s.kind === 'stone') {
    const r = Math.min(26, w * .2); shape(c, [[x + r, y], [x + w / 2, y - 1], [x + w - r, y], [x + w, y + r], [x + w, y + h - r * .5], [x + w - r * .5, y + h], [x + r * .5, y + h], [x, y + h - r * .5], [x, y + r]], '#ddd8cd', { w: 6 });
    if (h > 80) { pencil(c, [[x + 18, y + h - 26], [x + w * .3, y + h * .55], [x + w * .34, y + h * .4]], 4); pencil(c, [[x + w - 26, y + 26], [x + w - 34, y + h * .3]], 4); }
  } else if (s.kind === 'door') {
    for (const X of [x - 20, x + s.w]) shape(c, box(X, y - 20, 20, h + 20), PAPER, { w: 5 }); shape(c, box(x - 34, y - 52, s.w + 68, 36), PAPER, { w: 5 });
    const H0 = h * (1 - s.up * .97); if (s.up < .98) { shape(c, box(x + 2, y - 16, s.w - 4, H0 + 14), '#c08a5a', { w: 5 }); if (H0 > 90) for (const k of [.3, .7]) line(c, [[x + 6, y + H0 * k], [x + s.w - 6, y + H0 * k]], 6, INK); }
    return;
  } else if (s.kind === 'ferry' || s.kind === 'lift') {
    shape(c, box(x, y, w, 26), '#d3a26b', { w: 5 }); for (let i = 1; i < w / 60; i++) line(c, [[x + i * 60, y + 5], [x + i * 60 + 2, y + 21]], 3);
    if (s.kind === 'lift') { if (!s.going) missing(c, s, x + w / 2, y - 190); } else arrow(c, x + w / 2, y + 62, s.dx < 0 ? 'left' : 'right', 0);
    return;
  }
  if (!sunk) missing(c, s, x + w / 2, y + (h > 110 ? h / 2 : -44));
}
// The two ropes a lift hangs on, and the frame it runs in.
export function hoist(c, s) { seed('hoist'); for (const X of [s.x + 8, s.x + s.w - 8]) line(c, [[X, s.hi - 250], [X, s.y]], 4, PENCIL); }
export function pad(c, q) { const d = q.on ? 9 : 0, w = q.w; seed('pad' + w); shape(c, [[q.x - w / 2, q.y + 2], [q.x - w / 2, q.y + 2], [q.x - w / 2 + 8, q.y - 14 + d], [q.x + w / 2 - 8, q.y - 14 + d], [q.x + w / 2, q.y + 2], [q.x + w / 2, q.y + 2]], q.on ? GREEN : RED, { w: 5 }); if (q.want > 1) missing(c, q, q.x, q.y - 150); }
// Somebody in the crowd: a round head on a small robe.
const TONES = ['#c98f66', '#9c6546', '#deab82', '#b67f5a'], ROBES = [RED, GREEN, YELLOW, PURPLE, BLUE];
export function folk(c, x, y, i, { s = 1, up = false, sad = false, beard = false, robe } = {}) {
  seed('folk' + i); c.save(); c.translate(x, y); c.scale(s, s);
  if (up) for (const q of [-1, 1]) line(c, [[q * 9, -28], [q * 20, -58]], 5);
  shape(c, [[-9, -38], [9, -38], [18, -2], [-18, -2]], robe ?? ROBES[i % 5], { w: 3.5 }); shape(c, oval(0, -50, 16, 14.5, 11), TONES[i % 4], { w: 3.5 });
  if (beard) shape(c, [[-13, -46], [0, -44], [13, -46], [8, -32], [0, -28], [-8, -32]], '#5b4138', { w: 3 });
  for (const q of [-5, 5]) dot(c, q, -51, 2.2); if (!beard) line(c, sad ? [[-4, -42], [0, -44], [4, -42]] : [[-4, -44], [0, -41], [4, -44]], 2.2); c.restore();
}

// ---------- through the sea ----------
// k: 0 is the calm sea, 1 the two walls of water; flood: how far it has come back.
export function seaWall(c, L, x0, x1, k) {
  const { A, B, Y } = L, a = Math.max(A, x0 - 40), b = Math.min(B, x1 + 40); if (a >= b) return;
  const top = Y - 18 - 420 * k, wave = (y, h, from = a, to = b) => { const q = new Path2D(); for (let x = Math.floor(from / 30) * 30; x <= to + 30; x += 30) { const X = clamp(x, from, to), Y = y + Math.sin(X * .021) * h + Math.sin(X * .0077) * h; x <= from ? q.moveTo(X, Y) : q.lineTo(X, Y); } return q; };
  const body = wave(top, 7); body.lineTo(b, Y + 3); body.lineTo(a, Y + 3); c.fillStyle = '#d5e7ef'; c.fill(body);
  c.save(); c.clip(body); c.lineCap = 'round';
  // short strokes of a blue pencil, always in the same places
  for (let i = Math.floor(a / 230) - 1; i * 230 < b; i++) for (const [dx, dy] of [[20, 80], [130, 170], [40, 265], [150, 350]]) if (k > .05) { seed(`w${i}${dy}`); const X = i * 230 + dx; line(c, [[X, top + dy], [X + 26, top + dy - 9], [X + 52, top + dy], [X + 78, top + dy - 9]], 4, BLUE); }
  for (const [x, y, s, col] of [[1010, 250, 1.6, RED], [1990, 140, 1.2, YELLOW], [2500, 270, 1.7, PURPLE], [3390, 160, 1.4, GREEN], [3990, 90, 1.8, RED], [4720, 240, 1.4, YELLOW]]) if (k > .9 && x > a - 90 && x < b + 90) { seed('swim' + x); shape(c, FISH.map(([p, q]) => [x + p * s, top + y + q * s]), col, { w: 4 }); dot(c, x + 12 * s, top + y - 2 * s, 3); }
  c.restore();
  c.strokeStyle = INK; c.lineWidth = 5; c.lineJoin = c.lineCap = 'round'; c.stroke(wave(top, 7)); for (const s of L.solids) if (s.kind === 'bed' && s.y === Y && s.x < b && s.x + s.w > a) { seed('floor' + s.x); line(c, [[s.x, Y], [s.x + s.w * .4, Y + 1.5], [s.x + s.w, Y]], 5); }
  if (k > .02) for (const X of [A, B]) if (X > a - 1 && X < b + 1) line(c, [[X, top], [X + 3, (top + Y) / 2], [X, Y]], 5);
}
// The water in front of everything: all of it at first, and again over the chariots.
export function seaFront(c, L, x0, x1, y) {
  const a = Math.max(L.A, x0 - 40), b = Math.min(L.B, x1 + 40); if (a >= b || y > H) return;
  const q = new Path2D(); q.moveTo(a, y); for (let x = Math.ceil(a / 30) * 30; x < b; x += 30) q.lineTo(x, y + Math.sin(x * .021) * 7 + Math.sin(x * .0077) * 7); q.lineTo(b, y); const f = new Path2D(q); f.lineTo(b, H + 10); f.lineTo(a, H + 10); f.closePath();
  c.fillStyle = 'rgba(190,217,231,.92)'; c.fill(f); c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 5; c.stroke(q);
  c.save(); c.translate(0, 46); c.strokeStyle = BLUE; c.stroke(q); c.restore(); c.strokeStyle = INK;
  for (const X of [L.A, L.B]) if (y < L.Y && X >= a && X <= b) line(c, [[X, y], [X + 2, L.Y]], 5);
}

// ---------- the hands of Moses ----------
export function moses(c, L, t) {
  const { X, Y, SPOTS } = L, foot = Y - (L.seat.fixed ? 46 : 0), s = 2.3, at = L.hands.map((h, i) => [SPOTS[i], Y - 36 - h * 92]);
  // the staff of God is in his hand
  const [hx, hy] = at[1]; seed('rod'); bar(c, [[hx + 6, Math.min(hy + 66, Y - 4)], [hx + 4, hy - 60], [hx + 10, hy - 84], [hx + 26, hy - 80], [hx + 24, hy - 64]], 8, '#a06c44');
  hero(c, { x: X, y: foot, who: 1, t: 1, scale: s, mood: L.wonAt !== null ? 'happy' : 'idle', reach: at.map(([x, y]) => [(x - X) / s, (y - foot) / s]) });
  if (L.wonAt === null) at.forEach(([x, y], i) => { if (!L.holder(i)) arrow(c, x, Y - 190, 'down', t, L.hands[i] < .5 ? RED : YELLOW); });
}
export function battle(c, L, t) {
  const x = L.line, push = L.begun && L.wonAt === null ? Math.sin(t * 9) * 3 : 0, flee = L.wonAt === null ? 0 : (t - L.wonAt) * 420;
  for (let i = 3; i >= 0; i--) folk(c, x - 60 - i * 52 - (i % 2) * 8, 900, i, { s: 1.25, robe: BLUE, beard: i % 2 > 0 });
  for (let i = 4; i >= 0; i--) folk(c, x + 64 + i * 54 + flee, 900, i + 1, { s: 1.25, robe: '#8c8792', beard: true, sad: L.up });
  for (const [d, col, f] of [[-1, YELLOW, 0], [1, '#8c8792', flee]]) { seed('shield' + d); shape(c, oval(x + d * 18 + push + f, 846, 17, 46, 12), col, { w: 5 }); dot(c, x + d * 18 + push + f, 846, 5); }
}
export function sun(c, x, y, r = 52) { seed('sun'); glow(c, x, y, r * 4, undefined, .4); shape(c, oval(x, y, r, r, 16), YELLOW, { w: 5 }); }

// ---------- jericho ----------
export function covenant(c, o) {
  seed('covenant'); c.save(); c.translate(o.x, o.y); c.rotate(o.tilt);
  for (const d of [-9, 5]) bar(c, [[-o.half - 26, d], [o.half + 26, d]], 7, '#a06c44');
  shape(c, box(-54, -46, 108, 54), YELLOW, { w: 5 }); shape(c, box(-62, -60, 124, 17), YELLOW, { w: 5 });
  for (const s of [-1, 1]) shape(c, [[s * 50, -62], [s * 46, -88], [s * 8, -102], [s * 18, -78], [s * 26, -62]], '#f9e3a3', { w: 4 });
  c.restore();
}
// Both ends of a load show whether enough shoulders are there.
export function ends(c, o, t) { if (o.up) return; for (const [i, d] of [[0, -1], [1, 1]]) { const n = o.want - o.ends[i]; if (n > 0) { arrow(c, o.x + d * (o.half + 40), o.y - 150, 'down', t); if (o.want > 1) text(c, `${n}`, o.x + d * (o.half + 84), o.y - 156, 46); } } }

// ---------- mount carmel ----------
export function altar(c, L, t) {
  const { X, stones, poured, fireAt } = L, lit = fireAt === null ? 0 : t - fireAt;
  seed('trench'); shape(c, oval(X, 908, 176, 19, 18), poured ? '#a9d0e2' : PAPER, { w: 5 });
  for (let i = 0; i < stones && lit < 1.1; i++) { const row = i >> 2, x = X - 108 + (i % 4) * 72 + (row % 2 ? 6 : -6); seed('altar' + i); shape(c, box(x - 34, 900 - (row + 1) * 37, 68, 36), poured > i ? '#b9cdd6' : '#ddd8cd', { w: 5 }); }
  if (stones === 12 && lit < .7) { for (const [d, y] of [[-46, 797], [0, 793], [46, 797]]) { seed('wood' + d); bar(c, [[X + d - 44, y], [X + d + 40, y - 8]], 15, '#a06c44', 4); } seed('meat'); shape(c, [[X - 62, 780], [X - 40, 752], [X, 746], [X + 46, 754], [X + 64, 780]], '#c4594c', { w: 5 }); }
  if (lit > 0 && lit < 2.6) { c.save(); c.globalAlpha = Math.min(1, (2.6 - lit) * 2); const drop = Math.min(1, lit / .22); c.translate(0, (drop - 1) * 900); flames(c, X, 902, t, 1.5); c.restore(); }
}
export function well(c, x) { seed('well'); shape(c, oval(x, 906, 84, 15, 16), '#a9d0e2', { w: 5 }); for (const d of [-1, 1]) line(c, [[x + d * 30, 904], [x + d * 44, 900]], 3, BLUE); }

// ---------- bethlehem ----------
export function house(c, d, t, near) {
  const { x, y } = d, open = d.openAt !== null; seed('house' + x);
  if (open && d.kind === 'baby') return stable(c, x, y, t);
  shape(c, box(x - 122, y - 236, 244, 236), PAPER, { w: 5 }); shape(c, box(x - 134, y - 258, 268, 26), PAPER, { w: 5 });
  shape(c, box(x - 62, y - 156, 124, 156), open ? '#f9e3a3' : '#c08a5a', { w: 5 });
  if (!open) { line(c, [[x, y - 150], [x + 1, y - 6]], 4); dot(c, x + 12, y - 74, 5); if (near && d.n < 2 && d.n) missing(c, { n: d.n, want: 2 }, x, y - 306); if (d.k) meter(c, x, y - 190, d.k, YELLOW); return; }
  if (d.kind === 'sleep') { [-22, 22].forEach((q, i) => { seed('nap' + i); shape(c, oval(x + q, y - 46, 17, 15, 11), TONES[i], { w: 3.5 }); for (const e of [-6, 6]) line(c, [[x + q + e - 4, y - 47], [x + q + e, y - 44], [x + q + e + 4, y - 47]], 2.4); }); shape(c, [[x - 54, y - 4], [x - 50, y - 34], [x, y - 40], [x + 50, y - 34], [x + 54, y - 4]], BLUE, { w: 4.5 }); text(c, 'Z', x + 40, y - 96, 34); text(c, 'Z', x + 18, y - 122, 26); }
  else if (d.kind === 'inn') [-34, 34, 0].forEach((q, i) => folk(c, x + q, y - 4 + (i === 2 ? 2 : -8), i + 1, { s: 1.15 }));
  else { animal(c, x - 22, y - 4, 0, t, .95, 1); animal(c, x + 26, y - 2, 0, t, .85, -1); }
}
// The dark, with a hole wherever there is light: [x, y, radius].
let dark = null;
export function night(c, holes, a) {
  dark ??= canvas(W, H, () => {}); const k = dark.getContext('2d'); k.globalCompositeOperation = 'source-over'; k.clearRect(0, 0, W, H); k.fillStyle = `rgba(38,44,84,${a})`; k.fillRect(0, 0, W, H);
  k.globalAlpha = Math.min(1, a * 2); for (let i = 0; i < 34; i++) dot(k, (i * 397 + 90) % W, 130 + (i * 157) % 430, 2 + i % 3, '#f9e3a3'); k.globalAlpha = 1;
  k.globalCompositeOperation = 'destination-out';
  for (const [x, y, r] of holes) { const g = k.createRadialGradient(x, y, r * .72, x, y, r); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = g; k.fillRect(x - r, y - r, r * 2, r * 2); }
  c.drawImage(dark, 0, 0);
}

// ---------- the roof in capernaum ----------
export function capernaum(c, L, t) {
  const { TOP, Y, HOLE, M, END, LEFT_EDGE, mat } = L, healed = L.downAt === null ? 0 : t - L.downAt; seed('room');
  c.fillStyle = '#fbf0d6'; c.fillRect(LEFT_EDGE + 26, TOP + 30, END - LEFT_EDGE, Y - TOP - 30); shape(c, box(LEFT_EDGE, TOP + 30, 26, Y - TOP - 30), PAPER, { w: 5 });
  [LEFT_EDGE + 70, LEFT_EDGE + 118, LEFT_EDGE + 164, END - 60, END - 106, END - 30].forEach((x, i) => folk(c, x, Y - 2 - (healed ? Math.abs(Math.sin(t * 7 + i)) * 10 : 0), i, { s: 1.2, up: healed > 0, beard: i % 3 === 1 }));
  hero(c, { x: HOLE[1] + 76, y: Y, who: 12, t: 1, scale: 1.25, face: -1, mood: healed ? 'happy' : 'idle' });
}
export function roofs(c, L, t) {
  for (const s of L.solids) if (s.kind === 'roof' || (s.kind === 'tiles' && s.on)) {
    seed('roof' + s.x); shape(c, box(s.x, s.y, s.w, 30), s.kind === 'tiles' ? '#e8c48f' : PAPER, { w: 5 });
    if (s.kind === 'tiles') { for (let i = 1; i < 4; i++) line(c, [[s.x + i * 50, s.y + 4], [s.x + i * 50, s.y + 26]], 4); for (let i = 0; i < L.dug / L.DIG * 9; i++) { seed('crack' + i); const X = s.x + 20 + (i * 67) % 165; line(c, [[X, s.y + 2], [X + 9, s.y + 12], [X - 3, s.y + 20], [X + 6, s.y + 29]], 4); } }
  }
}
export function sick(c, L, t) {
  const { mat, HOLE, TOP, M } = L, h = mat.half;
  if (L.downAt !== null) { const k = Math.min(1, (t - L.downAt) / .6); folk(c, M - 20, L.Y - 2, 2, { s: 1.5 * (.6 + .4 * k), up: k === 1 }); seed('roll'); shape(c, oval(M + 34, L.Y - 34, 13, 32, 11), '#d9bd95', { w: 5 }); return; }
  c.save(); c.translate(mat.x, mat.y); c.rotate(mat.tilt); seed('mat');
  shape(c, [[-h - 16, 2], [-h - 16, 2], [0, 12], [h + 16, 2], [h + 16, 2], [h + 10, 16], [0, 24], [-h - 10, 16]], '#d9bd95', { w: 5 });
  shape(c, [[-34, 4], [-30, -20], [30, -20], [62, -10], [66, 6]], BLUE, { w: 4.5 }); shape(c, oval(-50, -12, 18, 16, 11), TONES[2], { w: 4 }); for (const e of [-6, 5]) dot(c, -50 + e, -14, 2.3); line(c, [[-54, -4], [-50, -6], [-46, -4]], 2.3); c.restore();
  if (L.stage !== 'lower') return;
  const a = [Math.cos(mat.tilt), Math.sin(mat.tilt)];
  for (const [k, d] of [[0, -1], [1, 1]]) {
    const at = [mat.x + d * h * a[0], mat.y + d * h * a[1]], rim = [HOLE[k] + d * -4, TOP - 4], team = L.side(k).sort((p, q) => Math.abs(p.x - M) - Math.abs(q.x - M)).slice(0, 2);
    seed('line' + k); line(c, [at, rim], 6, '#a06c44'); for (const p of team) line(c, [rim, [p.x + 22, p.y + 52]], 6, '#a06c44');
    if (!team.length) arrow(c, HOLE[k] + d * 90, TOP - 130, 'down', t);
  }
}

// ---------- the sycamore ----------
export function sycamore(c, L) {
  const { TREE: x, Y: y, branch: b } = L, top = b.y; seed('tree');
  for (const d of [-1, 1]) bar(c, [[x, top + 110], [x + d * 60, top + 50], [x + d * 96, top + 14]], 20, '#a06c44', 5);
  bar(c, [[x, top - 60], [x - 60, top - 100], [x - 100, top - 130]], 20, '#a06c44', 5); bar(c, [[x, top - 60], [x + 60, top - 100], [x + 100, top - 130]], 20, '#a06c44', 5);
  shape(c, [[x - 48, y], [x - 48, y], [x - 26, y - 70], [x - 22, (y + top) / 2], [x - 20, top - 150], [x + 20, top - 150], [x + 22, (y + top) / 2], [x + 28, y - 70], [x + 50, y], [x + 50, y]], '#a06c44', { w: 5 });
  for (const [X, Y, r] of [[x - 120, top - 150, 92], [x + 124, top - 150, 92], [x, top - 220, 120]]) shape(c, Array.from({ length: 18 }, (_, i) => { const a = i / 18 * TAU, q = r * (i % 2 ? .9 : 1.06); return [X + Math.cos(a) * q, Y + Math.sin(a) * q * .82]; }), '#a9c98d', { w: 5 });
  seed('bough'); bar(c, [[b.x + 6, top + 11], [x, top + 15], [b.x + b.w - 6, top + 11]], 18, '#a06c44', 5);
}
export function procession(c, L, t) {
  const x = L.crowd, walk = L.calledAt === null || x < L.HOUSE - 61 ? t * 8 : 0;
  for (let i = 8; i >= 0; i--) folk(c, x - 96 - i * 44 - (i % 2) * 12, L.Y - Math.abs(Math.sin(walk + i)) * 5, i, { s: 1.3 + (i % 3) * .12, beard: i % 3 === 0 });
  hero(c, { x, y: L.Y, who: 12, t, scale: 1.3, walk, mood: L.open ? 'happy' : 'idle' });
}

// ---------- the ark: who is on board ----------
export function aboard(c, L, t) {
  const seen = {};
  for (const o of L.things) if (o.inAt !== null) {
    const second = seen[o.animal] = (seen[o.animal] ?? -1) + 1, x = 1562 + o.animal * (356 / (L.things.length / 2 - 1)) - o.animal * 2.6 + second * 20, single = L.pair(o).inAt === null, left = 1 - (t - o.inAt) / L.LONELY, hop = single ? Math.abs(Math.sin(t * 9 + o.animal)) * 9 : 0;
    animal(c, x, 756 - hop, o.animal, t, L.things.length > 16 ? .54 : .62, second ? -1 : 1);
    if (single && !L.open) { c.lineCap = 'butt'; c.strokeStyle = INK; c.lineWidth = 13; c.beginPath(); c.arc(x, 670, 15, 0, TAU); c.stroke(); c.strokeStyle = PAPER; c.lineWidth = 6; c.stroke(); c.strokeStyle = left < .35 ? RED : YELLOW; c.beginPath(); c.arc(x, 670, 15, -TAU / 4, -TAU / 4 + TAU * Math.max(0, left)); c.stroke(); }
  }
}

// ---------- babel ----------
export function mat(c, m, on) {
  seed('mat' + m.who); const { x, y } = m;
  if (on) glow(c, x, y - 40, 130, undefined, .8);
  shape(c, [[x - 66, y + 1], [x - 66, y + 1], [x, y - 5], [x + 66, y + 1], [x + 66, y + 1], [x + 58, y + 13], [x, y + 9], [x - 58, y + 13]], CAST[m.who].col, { w: 4 });
  badge(c, m.who, x, y - 172, 30); if (on) bar(c, [[x + 16, y - 160], [x + 26, y - 148], [x + 26, y - 148], [x + 44, y - 176]], 7, GREEN);
}

// ---------- jonah's ship ----------
export function ship(c, L, t) {
  const { x, y, w } = L.ship, m = x + w / 2, puff = Math.sin(t * 5) * 14; seed('ship');
  bar(c, [[m, y], [m, y - 470]], 14, PAPER, 5);
  shape(c, [[m - 230, y - 440], [m - 230, y - 440], [m, y - 452], [m + 230, y - 440], [m + 230, y - 440], [m + 250 + puff, y - 330], [m + 205, y - 215], [m, y - 236 + puff * .5], [m - 205, y - 215], [m - 190 + puff, y - 330]], PAPER, { w: 5 });
  for (const d of [-1, 1]) line(c, [[m + d * 78, y - 440], [m + d * 80 + puff, y - 330], [m + d * 70, y - 228]], 3);
  bar(c, [[m - 240, y - 442], [m + 240, y - 442]], 9, PAPER, 5); shape(c, box(m - 90, y - 130, 180, 24), PAPER, { w: 5 });
}
export function shipHull(c, L) {
  const { x, y, w } = L.ship; seed('shiphull');
  shape(c, [[x - 6, y], [x - 6, y], [x + w / 2, y + 4], [x + w + 6, y], [x + w + 6, y], [x + w - 34, y + 120], [x + w - 130, y + 215], [x + 130, y + 215], [x + 34, y + 120]], PAPER, { w: 6 });
  shape(c, box(x - 8, y - 2, w + 16, 20), '#d3a26b', { w: 5 }); line(c, [[x + 30, y + 66], [x + w / 2, y + 72], [x + w - 30, y + 66]], 3); line(c, [[x + 52, y + 120], [x + w / 2, y + 126], [x + w - 52, y + 120]], 3);
}
export function whale(c, x, y, k) {
  const h = Math.sin(Math.min(1, k) * Math.PI) * 120; seed('whale');
  shape(c, [[x - 105, y + 150], [x - 108, y + 60 - h], [x - 66, y + 8 - h], [x - 40, y + 44 - h], [x + 40, y + 44 - h], [x + 66, y + 8 - h], [x + 108, y + 60 - h], [x + 105, y + 150]], '#6f8fc0', { w: 6 });
  shape(c, [[x - 58, y + 40 - h], [x, y + 58 - h], [x + 58, y + 40 - h], [x + 44, y + 92 - h], [x - 44, y + 92 - h]], '#c4566a', { w: 4 }); for (const s of [-1, 1]) { dot(c, x + s * 82, y + 74 - h, 8, PAPER); dot(c, x + s * 82, y + 74 - h, 4); }
}

// ---------- the hungry crowd ----------
export function seat(c, s, t, patience) {
  const happy = t - s.happyAt < 1.4, cross = t - s.angryAt < .8, tones = ['#c98f66', '#9c6546', '#deab82', '#b67f5a'], robes = [RED, GREEN, YELLOW, PURPLE, BLUE];
  [-48, 0, 48].forEach((d, i) => {
    seed('folk' + s.i + i); const x = s.x + d, y = s.y - (happy ? Math.abs(Math.sin(t * 11 + i)) * 12 : 0), h = i % 3 === 1 ? 26 : 36, Y = y - h - 11;
    if (happy || s.want) for (const q of [-1, 1]) line(c, [[x + q * 9, y - h + 10], [x + q * 20, y - h - (happy ? 20 : 2) + (happy ? Math.sin(t * 9 + i) * 3 : 0)]], 5);
    shape(c, [[x - 8, y - h], [x + 8, y - h], [x + 16, y - 2], [x - 16, y - 2]], robes[(s.i + i) % 5], { w: 3.5 }); shape(c, oval(x, Y, 15, 13.5, 11), tones[(s.i * 2 + i) % 4], { w: 3.5 });
    for (const q of [-5, 5]) dot(c, x + q, Y, 2); if (cross) line(c, [[x - 8, Y - 7], [x, Y - 4], [x + 8, Y - 7]], 2.4); else line(c, [[x - 3, Y + 5], [x, Y + 7], [x + 3, Y + 5]], 2);
  });
  if (!s.want) return;
  const left = 1 - (t - s.at) / patience, y = s.y - 148, x = s.x + (cross ? Math.sin(t * 60) * 5 : 0);
  card(c, x - 52, y - 42, 104, 78, cross ? '#f4b3a6' : PAPER, [0 + x, 22]); (s.want === 'bread' ? bread : smallFish)(c, x, y - 10, 1.15);
  c.fillStyle = '#e4dfd4'; c.fillRect(x - 32, y + 15, 64, 8); c.fillStyle = left < .3 ? RED : GREEN; c.fillRect(x - 32, y + 15, 64 * Math.max(0, left), 8);
}
export function basket(c, x, y) { seed('basket'); glow(c, x, y - 40, 150, undefined, .7); bread(c, x - 17, y - 48); smallFish(c, x + 17, y - 50); shape(c, [[x - 50, y - 44], [x, y - 36], [x + 50, y - 44], [x + 38, y - 2], [x - 38, y - 2]], '#d3a26b', { w: 5 }); for (const d of [-20, 0, 20]) line(c, [[x + d * 1.2, y - 36], [x + d, y - 8]], 3); }

// ---------- goliath ----------
export function goliath(c, L, t) {
  const { X, TOP, face: f } = L, a = t - L.actAt, dead = L.fellAt === null ? 0 : Math.min(1, (t - L.fellAt) / .9), hurt = t - L.hitAt < .5, up = L.act === 'lift' ? Math.min(1, a / .5) : 0, aim = L.act === 'aim' ? Math.min(1, a / .5) : 0, hit = L.act === 'strike' && L.waves.length === 0 ? Math.max(0, 1 - a / .4) : 0;
  // where the next blow lands
  if (L.act === 'aim' || L.act === 'lift') {
    c.fillStyle = `rgba(217,87,74,${Math.sin(t * 24) > -.3 ? .4 : .2})`;
    if (L.act === 'aim') { const x0 = f > 0 ? X + 60 : X - 540; c.fillRect(x0, 790, 480, 108); shout(c, '!', x0 + 240, 750, 90); }
    else { c.fillRect(0, 868, W, 30); for (const x of [X - 300, X + 300]) arrow(c, x, 800, 'up', t, RED); }
  }
  for (const w of L.waves) { seed('gust'); shape(c, [[w.x - w.d * 50, 899], [w.x - w.d * 24, 870], [w.x + w.d * 6, 846], [w.x + w.d * 30, 868], [w.x + w.d * 14, 880], [w.x + w.d * 34, 899]], '#d9bd95', { w: 5 }); }
  seed('goliath'); const skin = '#c68c64', robe = '#c4594c', gold = '#e0b04e';
  c.save(); c.translate(X, 900); c.rotate(dead * dead * 1.45 * f); c.translate(Math.sin(t * 40) * (hurt ? 5 : 0), 0);
  for (const s of [-1, 1]) { const y = s === f ? -up * 46 : 0; bar(c, [[s * 34, -130], [s * 40, -20 + y]], 33, skin, 5); shape(c, oval(s * 44, -13 + y, 34, 14, 11), '#8a5a3c', { w: 5 }); shape(c, box(s * 38 - 22, -84 + y, 44, 46), gold, { w: 5 }); }
  shape(c, [[-74, -300], [0, -312], [74, -300], [84, -180], [70, -108], [0, -100], [-70, -108], [-84, -180]], robe, { w: 6 });
  bar(c, [[-76, -142], [0, -134], [76, -142]], 9, '#8a5a3c', 4);
  // the spear is on the side he looks at, and so is the shield
  const hy = -240 - aim * 70 + hit * 110, tip = [f * (190 + hit * 260), hy + 26 + hit * 70 - aim * 50]; bar(c, [[-f * 70, hy + 4], tip], 6, '#a06c44'); shape(c, [[tip[0], tip[1] - 17], [tip[0] + f * 52, tip[1] + 6], [tip[0], tip[1] + 17]], '#d8dce2', { w: 5 });
  bar(c, [[f * 70, -285], [f * 104, hy + 14]], 26, skin, 5);
  shape(c, oval(0, -372, 60, 58, 16), skin, { w: 6 });
  shape(c, [[-50, -356], [-46, -318], [-18, -290], [0, -284], [18, -290], [46, -318], [50, -356], [24, -340], [0, -344], [-24, -340]], '#5b4138', { w: 5 });
  const ex = f * 10, ey = -378;
  for (const s of [-1, 1]) { const x = ex + s * 20; if (dead || hurt) { line(c, [[x - 8, ey - 8], [x + 8, ey + 8]], 6); line(c, [[x + 8, ey - 8], [x - 8, ey + 8]], 6); } else { dot(c, x, ey, 8); dot(c, x + 2, ey - 3, 3, PAPER); line(c, [[x - 13, ey - 13 + s * 7], [x + 13, ey - 13 - s * 7]], 6); } }
  shape(c, [[-64, -392], [-58, -432], [0, -452], [58, -432], [64, -392], [30, -404], [0, -408], [-30, -404]], gold, { w: 6 }); shape(c, [[-10, -446], [-16, -480], [0, -494], [16, -480], [10, -446]], robe, { w: 5 });
  c.restore();
  // his shield bearer goes before him; after a blow the great shield is down for a moment
  if (!dead) {
    const blocked = t - L.blockAt < .3 ? 10 : 0, low = L.bare ? Math.min(1, (t - L.openTill + 1.2) / .12) : 0, x = X + f * (150 + blocked), y = 560 + low * 225;
    folk(c, x - f * 34, 900, 6, { s: 1.5, robe: '#8c8792' }); seed('great shield'); shape(c, oval(x, y, 27, 128 - low * 40, 18), '#a06c44', { w: 6 }); shape(c, oval(x + f * 3, y, 11, 60 - low * 20, 12), gold, { w: 5 }); if (!low) bar(c, [[x - f * 6, 840], [x, 686]], 8, '#a06c44', 4);
    if (L.sling && L.bare) arrow(c, X + f * 118, TOP + 46, f > 0 ? 'left' : 'right', t);
  }
}
// The shepherd's bag hangs on a peg above the ledge.
export function bag(c, L) { const [x, y] = L.BAG; seed('bag'); if (!L.sling) glow(c, x, y - 60, 120, undefined, .5); bar(c, [[x + 44, y], [x + 42, y - 128]], 8, '#a06c44', 4); line(c, [[x + 40, y - 122], [x + 12, y - 112], [x + 16, y - 78]], 5); line(c, [[x + 40, y - 122], [x - 18, y - 108], [x - 18, y - 78]], 5); shape(c, [[x - 30, y - 80], [x + 26, y - 80], [x + 32, y - 40], [x + 14, y - 22], [x - 18, y - 22], [x - 36, y - 40]], '#d3a26b', { w: 5 }); for (let i = 0; i < (L.sling ? L.left : L.bag); i++) pebble(c, x - 20 + i * 9, y - 84 - (i % 2) * 5, 9); }
export function stream(c, x) {
  seed('stream' + x); shape(c, oval(x, 906, 78, 14, 16), '#a9d0e2', { w: 5 });
  for (const [d, h] of [[-34, 0], [-6, 5], [26, 0]]) shape(c, oval(x + d, 902 + h, 13, 9, 8), '#c9c5be', { w: 4 });
}

// ---------- the cord ----------
export function rope(c, a, b, len, floor) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), sag = Math.sqrt(Math.max(0, len * len - d * d)) * .5, tight = d > len - 6;
  const p = off => Array.from({ length: 13 }, (_, i) => { const k = i / 12, w = Math.sin(k * 25 + off) * 4; return [a[0] + (b[0] - a[0]) * k, Math.min(floor - 6, a[1] + (b[1] - a[1]) * k + Math.sin(k * Math.PI) * sag) + w]; });
  seed('rope'); line(c, p(0), 18); [[RED, 0], [YELLOW, 2.1], [BLUE, 4.2]].forEach(([col, o]) => line(c, p(o), 5.5, tight ? RED : col));
}

// ---------- the lions' den ----------
export function lion(c, x, y, i, L, t) {
  const awake = L.mood === 'awake', stir = L.mood === 'stir', s = i % 2 ? -1 : 1, br = Math.sin(t * (awake ? 6 : 1.6) + i) * 3, hy = y - 52 - (awake ? 22 : stir ? 8 + Math.sin(t * 30) * 2 : 0);
  seed('lion' + i); shape(c, [[x - 130, y], [x - 130, y], [x, y - 3], [x + 130, y], [x + 130, y], [x + 104, y + 24], [x, y + 38], [x - 100, y + 26]], PAPER, { w: 5 });
  bar(c, [[x - s * 88, y - 14], [x - s * 126, y - 30], [x - s * 116, y - 66 + br * 2]], 7, '#e6b45f'); shape(c, oval(x - s * 116, y - 70 + br * 2, 12, 13, 8), '#bf6f35', { w: 4 });
  shape(c, [[x - 96, y], [x - 92, y - 48], [x - 30, y - 72 - br], [x + 50, y - 62], [x + 92, y - 30], [x + 92, y]], '#e6b45f', { w: 5 });
  const X = x + s * 56; shape(c, Array.from({ length: 24 }, (_, k) => { const a = k / 24 * TAU, r = k % 2 ? 46 : 64; return [X + Math.cos(a) * r, hy + Math.sin(a) * r]; }), awake ? RED : '#bf6f35', { w: 5 });
  shape(c, oval(X, hy + 2, 36, 34, 13), '#f0c873', { w: 5 }); shape(c, oval(X, hy + 17, 17, 12, 10), '#fbe6bb', { w: 3.5 }); shape(c, [[X - 8, hy + 7], [X + 8, hy + 7], [X, hy + 15]], INK, { w: 2 });
  for (const e of [-15, 15]) if (awake) { shape(c, oval(X + e, hy - 6, 10, 12, 10), '#ffffff', { w: 4 }); dot(c, X + e, hy - 5, 5); } else line(c, stir ? [[X + e - 8, hy - 5], [X + e + 8, hy - 5]] : [[X + e - 8, hy - 7], [X + e, hy - 2], [X + e + 8, hy - 7]], stir ? 7 : 4.5);
  if (L.mood === 'sleep') [0, 1, 2].forEach(k => { const a = (t * .6 + k / 3 + i * .2) % 1; c.globalAlpha = Math.sin(a * Math.PI); text(c, 'Z', X + s * (46 + a * 46), hy - 40 - a * 70, 28 + k * 8); c.globalAlpha = 1; });
  if (stir) shout(c, '?', X, hy - 100, 76, YELLOW); if (awake) shout(c, '!', X, hy - 104, 90);
}
export function lever(c, { x, y }, on, t) {
  const tip = [x + (on ? 34 : -34), y - 78]; seed('lever'); bar(c, [[x, y - 18], tip], 7, '#a06c44'); shape(c, box(x - 30, y - 24, 60, 24), '#c9c5be', { w: 5 }); shape(c, oval(...tip, 14, 14, 10), on ? GREEN : RED, { w: 5 });
  if (!on) arrow(c, x, y - 140, 'down', t);
}

// ---------- words on the screen ----------
export function wrap(c, str, width, size) {
  c.font = `${size}px ${FONT}`; const lines = [''];
  for (const w of str.split(' ')) { const next = `${lines.at(-1)} ${w}`.trim(); if (c.measureText(next).width > width) lines.push(w); else lines[lines.length - 1] = next; }
  return lines;
}
const wide = (c, str, size) => { c.font = `${size}px ${FONT}`; return c.measureText(str).width; };
export const fit = (c, str, size, room) => size * Math.min(1, room / wide(c, str, size));
// Always says what to do now; it turns yellow for a moment whenever that changes.
export function banner(c, str, since) {
  const size = fit(c, str, 52, 1560), w = wide(c, str, size) + 100, k = 1 + .06 * Math.max(0, 1 - since / .5);
  c.save(); c.translate(W / 2, 64); c.scale(k, k); card(c, -w / 2, -42, w, 82, since < 1.2 ? YELLOW : PAPER); text(c, str, 0, 2, size); c.restore();
}

// Says out loud who did it.
export function blame(c, who, str, since) {
  if (since > 2.2) return;
  const k = Math.min(1, since / .14), size = fit(c, str, 68, 1300), w = wide(c, str, size) + 220;
  c.save(); c.translate(W / 2, 222); c.scale(k * (1 + .12 * Math.max(0, 1 - since / .35)), k); if (since > 1.8) c.globalAlpha = (2.2 - since) / .4;
  card(c, -w / 2, -54, w, 108, '#f4b3a6'); badge(c, who, -w / 2 + 64, 0, 46); text(c, str, 48, 3, size); c.restore();
}
/** list: [{ who, title, detail }]: a card for each prize, one after the other */
export function prizes(c, list, since, t) {
  list.forEach((p, i) => {
    const k = Math.min(1, Math.max(0, (since - 1 - i * .55) / .3)); if (!k) return;
    const x = W / 2 + (i - (list.length - 1) / 2) * 470; c.save(); c.translate(x, 690); c.scale(k * (2 - k) * (1 + .14 * Math.sin(k * Math.PI)), k);
    card(c, -210, -220, 420, 440); hero(c, { x: 0, y: 60, who: p.who, t, scale: 2, mood: 'happy' });
    text(c, p.title, 0, 120, fit(c, p.title, 48, 350)); text(c, p.detail, 0, 170, fit(c, p.detail, 34, 350), RED); c.restore();
  });
}

// ---------- the story page ----------
/** words: { from, name, story, task, how: [2 lines], ready }; k: how far the card has come in */
export function story(c, words, key, k, players, t) {
  c.fillStyle = PAPER; c.fillRect(0, 0, W, H); seed('story'); line(c, [[-20, 950], [800, 952], [1940, 949]], 5);
  const lines = wrap(c, words.story, 1340, 46), x = 290, top = 452 + (lines.length - 1) * 58;
  c.save(); c.translate(0, (1 - k) * 900); card(c, 230, 54, 1460, 744);
  text(c, words.from, x, 122, 38, RED, 'left'); text(c, words.name, x, 200, fit(c, words.name, 96, 1300), INK, 'left');
  lines.forEach((l, i) => text(c, l, x, 292 + i * 58, 46, SOFT, 'left'));
  text(c, words.task, x, top - 66, 40, RED, 'left');
  words.how.forEach((s, i) => {
    const y = top + 32 + i * 138, l = wrap(c, s, 1200, 50); seed('how' + i); shape(c, oval(x + 36, y, 36, 36, 12), [YELLOW, '#a9cfe4'][i], { w: 5 }); text(c, `${i + 1}`, x + 36, y + 2, 46);
    l.forEach((row, j) => text(c, row, x + 104, y + 2 + (j - (l.length - 1) / 2) * 58, 50, INK, 'left'));
  });
  c.restore();
  players.forEach((p, i) => hero(c, { x: W / 2 + (i - (players.length - 1) / 2) * 150, y: 948, who: p.who, t, scale: 1.1, mood: p.ready ? 'happy' : 'idle' }));
  players.forEach((p, i) => { if (p.ready) text(c, '✓', W / 2 + (i - (players.length - 1) / 2) * 150 + 62, 868, 50, '#3f7f46'); });
  const w = wide(c, words.ready, 42) + 90; card(c, W / 2 - w / 2, 974, w, 76, YELLOW); text(c, words.ready, W / 2, 1013, 42);
}

// ---------- the start screen ----------
// One letter after the other, each a little crooked.
export function logo(c, str, x, y, size, col = YELLOW) {
  c.font = `${size}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = c.lineCap = 'round'; seed('logo');
  const gap = size * .035, room = [...str].map(l => c.measureText(l).width + gap); let X = x - room.reduce((a, b) => a + b) / 2;
  const all = [...str].map((l, i) => { const o = { l, x: X + room[i] / 2, y: y + [-1, 1.4, -.4, 1, -1.5][i % 5] * size * .012, r: [.02, -.025, .03, -.015][i % 4] }; X += room[i]; return o; });
  for (const ink of [true, false]) for (const o of all) { c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.strokeStyle = ink ? INK : col; c.lineWidth = size * (ink ? .1 : .025); c.strokeText(o.l, 0, 0); if (!ink) { c.fillStyle = col; c.fillText(o.l, 0, 0); } c.restore(); }
}
// The heroes who speak the menu: who, x, size. Their bubbles are the buttons of menu.js. Painted once: it all stands still.
export const SPEAKERS = [[12, 230, 3.3], [4, 565, 2.05], [1, 765, 2.05], [0, 965, 2.05], [9, 1165, 2.05]], STAGE = 772;
let front = null;
export function title(c, speak) {
  if (!front && lettered()) front = [false, true].map(all => canvas(W, STAGE + 20, c => {
    logo(c, 'BIBLE BUDDIES', 670, 116, 192); if (!all) return;
    seed('stage'); line(c, [[70, STAGE], [600, STAGE + 2], [1300, STAGE - 1]], 5);
    SPEAKERS.forEach(([who, x, scale], i) => hero(c, { x, y: STAGE, who, t: 1, scale, mood: i % 4 ? 'idle' : 'happy' }));
  }));
  if (front) c.drawImage(front[+speak], 0, 0);
}
export function qrFrame(c, x, y, size) { seed('qr'); shape(c, box(x, y, size, size), '#ffffff', { w: 5 }); }
// The hand-drawn edge of a button, a picture of its own.
export const button = (w, h, col, tail = 0) => canvas(Math.ceil(w) + 16, Math.ceil(h + tail) + 16, c => { seed('button' + Math.round(w)); shape(c, frame(8, 8, w, h, tail && [8 + w * .5, tail]), col, { w: 5 }); });
