// The drawings of ten missions: the well, Egypt, the desert, the camp, the Jordan, the lost sheep, the road to Jerusalem, the garden tomb, the lake and Malta.
import { W, H } from './game.js';
import { TAU, INK, PAPER, PENCIL, RED, YELLOW, GREEN, BLUE, seed, line, bar, shape, oval, box, dot } from './pen.js';
import { CAST, hero } from './heroes.js';
import { animal, arrow, card, folk, glow, meter, text, water } from './art.js';

const pencil = (c, p, w = 3) => line(c, p, w, PENCIL), left = (c, x, y, n) => { seed('left'); shape(c, oval(x, y, 27, 27, 12), YELLOW, { w: 4 }); text(c, `${n}`, x, y + 2, 40); }, WOOD = '#a06c44', PLANK = '#d3a26b', STONE = '#ddd8cd';

// ---------- small parts, also for the films ----------
export function fire(c, x, y, t, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); glow(c, 0, -30, 130, '240,150,60', .5); seed('fire');
  for (const d of [-1, 1]) bar(c, [[d * -30, -3], [d * 30, -12]], 9, WOOD, 3.5);
  const f = (k, col, o) => shape(c, [[-24 * k, -10], [-28 * k, -34 * k], [-12 * k + Math.sin(t * 7) * 3, -62 * k], [-12 * k + Math.sin(t * 7) * 3, -62 * k], [-4 * k, -44 * k], [6 * k + Math.sin(t * 9 + 1) * 4, -88 * k], [6 * k + Math.sin(t * 9 + 1) * 4, -88 * k], [22 * k, -40 * k], [22 * k, -10]], col, o);
  f(1, '#eb8a45', { w: 4.5 }); f(.55, '#f7d36b', { ink: null }); c.restore();
}
export function palmTree(c, x, y, h, s = 1) {
  seed('palm' + x); bar(c, [[x - 6, y], [x + 8, y - h * .5], [x, y - h]], 15 * s, WOOD, 4.5);
  for (const [a, b] of [[-150, 26], [-120, -46], [-52, -84], [52, -84], [120, -46], [150, 26]]) leaf(c, x, y - h, x + a * s, y - h + b * s);
}
function leaf(c, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, n = Math.hypot(dx, dy), px = -dy / n * 17, py = dx / n * 17; shape(c, [[x0, y0], [x0 + dx * .4 + px, y0 + dy * .4 - 14 + py], [x1, y1], [x1, y1], [x0 + dx * .4 - px, y0 + dy * .4 - 14 - py]], GREEN, { w: 4.5 }); }
export function sheaf(c, x, y, s = 1) {
  c.save(); c.translate(x, y); c.scale(s, s); seed('sheaf');
  shape(c, [[-13, 0], [-7, -26], [-24, -58], [-24, -58], [-10, -52], [0, -66], [0, -66], [10, -52], [24, -58], [24, -58], [7, -26], [13, 0]], '#f2cf5e', { w: 4.5 }); bar(c, [[-9, -27], [9, -27]], 5, RED, 2.6); c.restore();
}
export function jar(c, x, y, lit, t) {
  seed('jar'); if (lit) { glow(c, x, y - 52, 60, '250,190,80', .7); shape(c, [[x - 7, y - 48], [x - 9, y - 60], [x + Math.sin(t * 8) * 3, y - 76], [x + 8, y - 60], [x + 6, y - 48]], YELLOW, { w: 3 }); }
  shape(c, [[x - 11, y - 50], [x + 11, y - 50], [x + 9, y - 41], [x + 21, y - 24], [x + 12, y - 1], [x - 12, y - 1], [x - 21, y - 24], [x - 9, y - 41]], '#cf7a4c', { w: 5 });
}
export function torch(c, x, y, t) { seed('torch'); bar(c, [[x, y], [x, y - 44]], 7, WOOD, 3); glow(c, x, y - 66, 150, '250,190,80', .7); shape(c, [[x - 12, y - 44], [x - 15, y - 62], [x + Math.sin(t * 9 + x) * 4, y - 96], [x + Math.sin(t * 9 + x) * 4, y - 96], [x + 15, y - 62], [x + 12, y - 44]], '#f29b45', { w: 4 }); }
export function tent(c, x, y, s = 1, col = PAPER, ink = INK) { seed('tent' + x); const p = (a, b) => [x + a * s, y + b * s]; shape(c, [p(-110, 0), p(-110, 0), p(0, -140), p(0, -140), p(110, 0), p(110, 0)], col, { w: 4.5, ink }); shape(c, [p(-26, 0), p(-26, 0), p(0, -74), p(0, -74), p(26, 0), p(26, 0)], ink === INK ? '#8a7a6a' : PAPER, { w: 3.5, ink }); }
export const donkey = (c, x, y, t, s = 1, face = 1, walk = 0) => animal(c, x, y, 10, t, s, face, walk);
// Jesus on the colt
export function rider(c, x, y, t, walk, face = 1) { donkey(c, x, y, t, 2.05, face, walk); hero(c, { x: x - 6 * face, y: y - 62 - Math.abs(Math.sin(walk)) * 7, who: 12, t, scale: 1.12, face, mood: 'happy' }); }
export function spear(c, x, y, h = 150) { seed('spear'); bar(c, [[x, y], [x, y - h]], 5, WOOD, 3); shape(c, [[x - 9, y - h], [x, y - h - 28], [x, y - h - 28], [x + 9, y - h]], '#d8dce2', { w: 3.5 }); }
export function soldier(c, x, y, i, { s = 1.35, col = '#8c8792', arms = true } = {}) {
  folk(c, x, y, i, { s, robe: col, beard: true }); seed('helmet'); shape(c, [[x - 17 * s, y - 54 * s], [x - 12 * s, y - 68 * s], [x, y - 73 * s], [x + 12 * s, y - 68 * s], [x + 17 * s, y - 54 * s]], '#e0b04e', { w: 4 }); if (arms) spear(c, x + 26 * s, y);
}
export function pot(c, x, y, full = 0) {
  seed('pot'); for (const d of [-1, 1]) line(c, [[x + d * 30, y - 8], [x + d * 40, y]], 6);
  if (full) shape(c, oval(x, y - 84, 42, 9 + 12 * full, 12), '#ffffff', { w: 4 });
  shape(c, [[x - 48, y - 84], [x, y - 78], [x + 48, y - 84], [x + 60, y - 42], [x + 36, y - 6], [x - 36, y - 6], [x - 60, y - 42]], '#8c8792', { w: 5.5 });
}
export const wafer = (c, x, y, worms, t) => { seed('wafer' + Math.round(x / 90)); if (!worms) glow(c, x, y - 11, 42, undefined, .5); shape(c, oval(x, y - 12, 19, 12, 11), worms ? '#c9cf9a' : '#ffffff', { w: 4 }); if (worms) for (const d of [-9, 2, 11]) line(c, [[x + d, y - 14], [x + d + Math.sin(t * 8 + d) * 4, y - 26], [x + d + 4, y - 34]], 4.5, '#8a5a6a'); else { dot(c, x - 6, y - 14, 1.6, PENCIL); dot(c, x + 5, y - 10, 1.6, PENCIL); } };
// A boat seen from the side: deck from x to x + w at height y.
export function boat(c, x, y, w, { mast = 0 } = {}) {
  seed('boat'); if (mast) { bar(c, [[x + w * .5, y], [x + w * .5, y - mast]], 10, PAPER, 4.5); shape(c, [[x + w * .5 + 8, y - mast + 10], [x + w * .5 + 8, y - mast + 10], [x + w * .5 + mast * .55, y - 50], [x + w * .5 + mast * .55, y - 50], [x + w * .5 + 8, y - 60], [x + w * .5 + 8, y - 60]], PAPER, { w: 4.5 }); }
  shape(c, [[x - 34, y - 22], [x - 34, y - 22], [x + w * .2, y - 2], [x + w * .8, y - 2], [x + w + 34, y - 22], [x + w + 34, y - 22], [x + w - 10, y + 90], [x + w - 70, y + 140], [x + 70, y + 140], [x + 10, y + 90]], PLANK, { w: 6 });
  for (const d of [36, 76]) line(c, [[x - 6 + d * .3, y + d], [x + w / 2, y + d + 5], [x + w + 6 - d * .3, y + d]], 3);
}
const small = (c, x, y, s = 1, col = '#6fa3cc') => { shape(c, [[21, 0], [10, -9], [-6, -8], [-14, -2], [-24, -9], [-21, 0], [-24, 9], [-14, 3], [-6, 8], [10, 8]].map(([a, b]) => [x + a * s, y + b * s]), col, { w: 4 }); dot(c, x + 12 * s, y - 2 * s, 2.4); };
export { small as fishy };
export function net(c, x, y, r, fish = 0) {
  seed('net'); for (let i = 0; i < fish; i++) small(c, x - r * .6 + (i * 53) % (r * 1.2), y - r * .25 + (i * 31) % (r * .6), 1, [BLUE, '#8fb7c9', YELLOW][i % 3]);
  shape(c, oval(x, y, r, r * .62, 14), 'rgba(211,162,107,.32)', { w: 0, ink: null }); line(c, [...oval(x, y, r, r * .62, 14), [x + r, y]], 5, WOOD);
  for (const d of [-.5, 0, .5]) { const k = Math.sqrt(1 - d * d); line(c, [[x + d * r, y - k * r * .62], [x + d * r * 1.1, y + k * r * .62]], 2.6, WOOD); line(c, [[x - k * r, y + d * r * .62], [x + k * r, y + d * r * .62 + 3]], 2.6, WOOD); }
}
export function garden(c, x, y, open = true) {   // the tomb: x is the middle of the opening
  seed('tomb'); shape(c, [[x - 330, y], [x - 330, y], [x - 290, y - 150], [x - 170, y - 268], [x, y - 306], [x + 190, y - 262], [x + 310, y - 130], [x + 350, y], [x + 350, y]], PAPER, { w: 6 });
  pencil(c, [[x - 250, y - 110], [x - 200, y - 190]], 4); pencil(c, [[x + 230, y - 60], [x + 262, y - 130]], 4);
  if (open) glow(c, x, y - 80, 200, undefined, .7);
  shape(c, [[x - 58, y], [x - 58, y], [x - 60, y - 90], [x, y - 152], [x + 60, y - 90], [x + 58, y], [x + 58, y]], open ? '#f9e3a3' : INK, { w: 5 });
  const X = open ? x + 150 : x; shape(c, oval(X, y - 72, 74, 73, 16), STONE, { w: 6 }); pencil(c, [[X - 34, y - 50], [X - 20, y - 98]], 4);
}
export const cloths = (c, x, y) => { seed('cloths'); shape(c, [[x - 60, y], [x - 50, y - 16], [x - 10, y - 22], [x + 40, y - 14], [x + 62, y]], '#ffffff', { w: 4 }); line(c, [[x - 30, y - 10], [x + 10, y - 12]], 2.6); shape(c, oval(x + 100, y - 10, 20, 10, 10), '#ffffff', { w: 4 }); };
export function cloak(c, x, y, i, isLeaf, by) {
  seed('cloak' + i);
  if (isLeaf) { for (const s of [-1, 1]) leaf(c, x, y - 6, x + s * 84, y - 6); return; }
  const col = CAST[(i * 3 + 2) % 12].col; if (by) shape(c, [[x - 46, y - 2], [x - 50, y - 24], [x, y - 32], [x + 50, y - 24], [x + 46, y - 2]], col, { w: 5 }); else shape(c, [[x - 85, y], [x - 78, y - 12], [x - 30, y - 9], [x + 20, y - 15], [x + 80, y - 10], [x + 86, y], [x + 80, y + 9], [x - 80, y + 9]], col, { w: 4.5 });
}
export function naamanMan(c, x, y, s, clean, happy) {
  folk(c, x, y, 2, { s, robe: '#7a86a0', beard: true, up: happy }); seed('naaman');
  shape(c, [[-17, -56], [-12, -69], [0, -74], [12, -69], [17, -56]].map(([a, b]) => [x + a * s, y + b * s]), '#e0b04e', { w: 4.5 }); if (!clean) for (const [a, b] of [[-9, -45], [10, -47], [3, -56], [-12, -30], [8, -22], [-3, -14]]) dot(c, x + a * s, y + b * s, 2.1 * s, '#fff4f0');
}

// ---------- behind the players ----------
export const PAINT = {   // painted once, with the ground
  grain(c) { pencil(c, [[-20, 318], [500, 300], [1100, 322], [1940, 304]]); for (let x = 30; x < W; x += 74) for (const d of [-9, 0, 9]) pencil(c, [[x, 312], [x + d, 276 + (x * 7) % 16]]); },
  manna(c) { for (const [x, s] of [[170, 1], [420, .8], [1510, .8], [1760, 1.05]]) tent(c, x, 900, s, PAPER, PENCIL); },
  gideon(c, L) { for (const [x, s] of [[L.X - 150, 1.1], [L.X + 150, 1.1], [L.X, 1.35]]) tent(c, x, 900, s, '#efe6d6', INK); },
  sheep(c) { for (let i = 0; i < 16; i++) animal(c, 90 + (i * 61) % 560, 896 - (i % 3) * 9, 0, 0, .8, i % 2 ? 1 : -1); for (let x = 20; x < 730; x += 58) bar(c, [[x, 900], [x, 838]], 6, WOOD, 3); for (const y of [852, 876]) line(c, [[10, y], [360, y + 2], [720, y]], 5, INK); },
  palm(c, L) {
    for (let x = 220; x < L.GATE - 260; x += 460) for (const d of [0, 54]) folk(c, x + d, 896, (x / 20 + d) | 0, { s: 1.25, up: true, beard: d > 0 });
    for (const x of [1560, 2900]) palmTree(c, x + 85, 898, 250, 1);
    const g = L.GATE; for (let x = g - 60; x < L.width; x += 128) for (let y = 0; y < 5; y++) if (!(x >= g + 60 && x < g + 200 && y < 3)) shape(c, box(x + (y % 2) * 14, 900 - (y + 1) * 78, 122, 76), PAPER, { w: 4 });
    shape(c, [[g + 52, 900], [g + 52, 900], [g + 52, 720], [g + 135, 640], [g + 218, 720], [g + 218, 900], [g + 218, 900]], '#f9e3a3', { w: 6 });
  },
  naaman(c, L) {   // Elisha's house, where he did not come out
    const x = L.O - 560; seed('elisha'); shape(c, box(x, 700, 250, 200), PAPER, { w: 4, ink: PENCIL }); shape(c, box(x - 14, 678, 278, 26), PAPER, { w: 4, ink: PENCIL }); shape(c, box(x + 90, 780, 74, 120), PAPER, { w: 4, ink: PENCIL });
  },
  wall(c, L) {   // what still stands of the wall
    let x = -20; for (const q of [...L.gaps, { x: W + 90 }]) { const x1 = q.x - 66; seed('stands' + x); shape(c, box(x, 560, x1 - x, 340), '#f1ede3', { w: 4, ink: PENCIL }); for (let y = 0; y < 5; y++) for (let X = x + 30 + (y % 2) * 60; X < x1 - 40; X += 130) pencil(c, [[X, 610 + y * 62], [X + 56, 611 + y * 62]]); x = q.x + 66; }
  },
  tomb(c, L) { garden(c, L.goal.x + 110, L.Y); for (let x = 700; x < L.width - 1400; x += 780) { seed('olive' + x); pencil(c, [[x, L.Y - 4], [x + 6, L.Y - 90]], 6); pencil(c, [...oval(x + 4, L.Y - 140, 70, 52, 12), [x + 74, L.Y - 140]]); } },
};
export const SCENES = {
  well(c, L, t) {
    for (const d of [-1, 1]) { const x = L.X + d * L.NEAR; seed('stake' + d); bar(c, [[x, 900], [x, 800]], 7, WOOD, 3.5); shape(c, [[x, 802], [x - d * 58, 818], [x - d * 58, 818], [x, 838]], L.gathered ? GREEN : YELLOW, { w: 4 }); }
    seed('wellhole'); shape(c, oval(L.X, 905, 128, 18, 18), STONE, { w: 5 }); shape(c, oval(L.X, 904, 92, 11, 16), L.openAt === null ? '#7d8a94' : '#a9d0e2', { w: 4.5 });
    if (L.openAt === null && L.gathered) arrow(c, L.X, 700, 'down', t);
  },
  manna(c, L, t) {
    const fast = L.shown > L.day, k = fast ? ((t - L.doneAt - .6) / .7) % 1 : Math.min(1, (t - L.dayAt) / L.noon), hot = L.day < 7 && !fast && (L.day === 2 || k > .7); seed('sunny'); const x = 260 + k * 1400, y = 520 - Math.sin(k * Math.PI * .5) * 280; glow(c, x, y, 260, undefined, .35 + k * .3); shape(c, oval(x, y, 54, 54, 16), hot ? '#eb8a45' : YELLOW, { w: 5 });
    pot(c, L.X, 900, L.day === 7 ? 1 : L.full / L.need);
  },
  gideon(c, L, t) {
    L.posts.forEach((q, i) => { const on = !!L.at(q); seed('post' + i); if (L.wonAt === null) { shape(c, oval(q.x, q.y + 1, 50, 10, 14), on ? GREEN : YELLOW, { w: 4.5 }); if (!on) arrow(c, q.x, q.y - 128, 'down', t); } else torch(c, q.x - 34, q.y, t); });
    const f = L.wonAt === null ? 0 : (t - L.wonAt) * 480; L.watch.forEach((m, i) => { const x = m.x + (m.x < L.X ? -f : f); soldier(c, x, 898 - (f ? Math.abs(Math.sin(t * 14 + i)) * 12 : 0), i + 1); });
    if (f) for (let i = 0; i < 6; i++) { const d = i % 2 ? 1 : -1; soldier(c, L.X + d * (20 + i * 26 + f * (1 + i * .07)), 898 - Math.abs(Math.sin(t * 14 + i)) * 12, i, { arms: false }); }
    fire(c, L.X, 900, t, 1.1);
  },
  wall(c, L, t) {
    for (const q of L.gaps) {   // the big stone below, then what everybody carries, and later the upper half
      seed('gap' + q.x); let y = 900; const row = h => { y -= h; shape(c, box(q.x - 64, y, 128, h), STONE, { w: 4 }); };
      if (q.base) row(96); for (let i = 0; i < q.n; i++) row(104 / L.CAP); for (let i = 0; i < q.up; i++) row(140 / L.MORE);
      if (L.wonAt === null && !L.horn) { if (!q.base) arrow(c, q.x, 690, 'down', t); else if (L.open4(q)) left(c, q.x, y - 46, L.guard ? L.MORE - q.up : L.CAP - q.n); }
    }
    for (const q of L.posts) { if (q.on < q.need && L.wonAt === null) { arrow(c, q.x, 590, 'down', t, RED); if (q.need > 1) left(c, q.x + 74, 590, q.need - q.on); } if (q.risk > 0) meter(c, q.x, 640, q.risk, RED); }
    const age = L.horn ? t - L.horn.at : t - L.repelledAt, k = L.horn ? age / L.TIME : 1 - age / 1.5;   // they come from both sides, and turn back
    if (k > 0) { const x = L.horn?.x ?? L.lastHorn ?? 960; for (const d of [-1, 1]) for (let i = 0; i < 4; i++) { const from = d < 0 ? -60 : W + 60, X = from + (x + d * 200 - from) * k + d * i * 44; soldier(c, X, 898 - Math.abs(Math.sin(t * 12 + i)) * 8, i, { s: 1.2, col: '#6d6a78' }); } L.lastHorn = x; }
    if (L.horn) { const { x } = L.horn; seed('horn'); for (const d of [-1, 1]) { bar(c, [[x + d * 170, 900], [x + d * 170, 800]], 7, WOOD, 3.5); shape(c, [[x + d * 170, 802], [x + d * 112, 818], [x + d * 112, 818], [x + d * 170, 838]], YELLOW, { w: 4 }); } folk(c, x, 898, 1, { s: 1.35, beard: true }); shape(c, [[x + 16, 832], [x + 44, 812], [x + 60, 780], [x + 86, 772], [x + 86, 772], [x + 76, 812], [x + 50, 838], [x + 18, 842]], '#f3e3bd', { w: 4 }); arrow(c, x, 650, 'down', t); }
  },
  naaman(c, L, t) {
    for (const d of [0, 74]) animal(c, 60 + d, 899, 8, t, 1.7, 1);   // his horses, and the way home
    [[110, 0], [186, 3], [1740, 1]].forEach(([x, i]) => folk(c, L.O + x, 898, i, { s: 1.35, beard: i === 1, up: L.healedAt !== null }));
    for (const d of [-1, 1]) { const x = L.X + d * L.WIDE; seed('reed' + d); for (const q of [-12, 0, 13]) { line(c, [[x + q, 960], [x + q * 1.5, 800 + Math.abs(q) * 2]], 5, GREEN); } }
    if (L.stage !== 'river') {
      const { x } = L.man; naamanMan(c, x, 898 - Math.abs(Math.sin(L.man.walk)) * 8, 2.1, false, false);
      if (L.stage === 'angry') { c.font = '40px "Buddies Hand", system-ui, sans-serif'; const w = c.measureText(L.says).width + 80, X = Math.max(L.cam + 20, Math.min(L.cam + W - w - 20, x - w / 2)); card(c, X, 520, w, 84, PAPER, [x, 60]); text(c, L.says, X + w / 2, 564, 40, RED); arrow(c, x - 170, 700, 'left', t, RED); }
      return;
    }
    const age = t - (L.dipAt ?? -9), down = L.under !== null ? 130 : age < .9 ? Math.sin(age / .9 * Math.PI) * 130 : 0; naamanMan(c, L.X, 962 + down, 2.35, L.healedAt !== null, L.healedAt !== null && !down);
    if (L.dips > 1 && L.healedAt === null) arrow(c, L.X + L.WIDE + 70, 880, 'right', t, BLUE);
    if (L.under !== null) meter(c, L.X, 560, 1 - (t - L.under) / L.HOLD, GREEN);
    else if (L.beatAt !== null && L.healedAt === null) {
      const rest = L.beatAt - t, r = 58 + Math.max(-6, rest / L.beat * 170), ok = Math.abs(rest) < L.OK; c.lineWidth = 15; c.strokeStyle = INK; c.beginPath(); c.arc(L.X, 560, 58, 0, TAU); c.stroke(); c.lineWidth = 8; c.strokeStyle = ok ? GREEN : YELLOW; c.stroke();
      c.lineWidth = 13; c.strokeStyle = INK; c.beginPath(); c.arc(L.X, 560, r, 0, TAU); c.stroke(); c.lineWidth = 6; c.strokeStyle = ok ? GREEN : RED; c.stroke();
    }
  },
  sheep(c, L, t) {
    for (const s of L.hide) {
      seed('hide' + s.x); const h = s.open ? .45 : 1, shake = s.k > 0 && !s.open ? Math.sin(t * 30) * 4 : 0;
      shape(c, [[-66, 0], [-72, -38], [-36, -72], [8, -60], [46, -76], [72, -34], [64, 0]].map(([a, b]) => [s.x + a + shake, s.y + b * h]), s.open ? '#dfe8cf' : '#b9d49c', { w: 5 });
      if (s.k > 0 && !s.open) meter(c, s.x, s.y - 170, s.k, YELLOW);
    }
    [[-150, 0], [-96, 1], [330, 2], [384, 3]].forEach(([d, i]) => folk(c, L.HOME + d, L.Y - 2 - (L.open ? Math.abs(Math.sin(t * 7 + i)) * 10 : 0), i, { s: 1.35, up: L.open, beard: i % 2 > 0 }));
    if (L.lost && !L.lost.by) arrow(c, L.lost.x + 28, L.lost.y - 60, 'down', t);
  },
  palm(c, L, t) { const go = L.walking || L.arrivedAt !== null; rider(c, L.colt, 900, t, go ? t * 7 : 0); },
  tomb(c, L, t) { const k = L.far; seed('dawn'); const x = L.cam + 1560, y = 820 - k * 560; glow(c, x, y, 330, undefined, .4); shape(c, oval(x, y, 58, 58, 16), YELLOW, { w: 5 }); },
  fish(c, L, t) {
    const n = L.net, F = L.FIRE; if (L.stage !== 'night') { fire(c, F, 860, t, .8); for (let i = 0; i <= L.served; i++) small(c, F - 24 + (i % 3) * 24, 838 - Math.floor(i / 3) * 16, .8); hero(c, { x: F + 112, y: 860, who: 12, t, scale: 1.35, face: -1, mood: L.landedAt === null ? 'idle' : 'happy' }); if (L.landedAt !== null && L.ateAt === null) arrow(c, F, 700, 'down', t); }
    if (L.stage !== 'row' && L.stage !== 'haul' && L.castAt !== null) net(c, n.x + 32, 922, 60, 0);
  },
  malta(c, L, t) { fire(c, L.SHORE + 620, 830, t, 1.1); [[520, 0], [730, 2], [790, 3]].forEach(([d, i]) => folk(c, L.SHORE + d, 828, i, { s: 1.35, up: i === 2 })); },
};
export const FRONT = {
  grain(c, L, t) {
    L.fed.forEach((x, i) => folk(c, x, 898 - Math.abs(Math.sin(t * 7 + i)) * 6, i, { s: 1.35, up: true }));
    const m = L.lean; if (m && L.given < 7) { folk(c, m.x, 898, L.given, { s: 1.35, sad: true, beard: L.given % 2 > 0 }); arrow(c, m.x, 640, 'down', t); if (m.k) meter(c, m.x, 780, m.k, GREEN); }
    for (const o of L.things) if (t - o.born < 1) arrow(c, o.x + o.w / 2, 420, 'down', t);
  },
  naaman(c, L, t) { c.save(); c.beginPath(); c.rect(L.O + 332, 780, 1256, 320); c.clip(); water(c, 908, t, L.cam); c.restore(); },
  fish(c, L, t) {
    c.save(); c.beginPath(); c.rect(0, 700, L.SHORE + 2, 400); c.clip(); water(c, L.water, t); c.restore();
    const n = L.net, S = L.SHORE;
    if (L.stage === 'row' || L.stage === 'haul') { const y = L.landedAt === null ? 930 - 40 * L.count / L.ALL : 850; seed('haul'); net(c, n.x, y, 104, 9); if (L.landedAt === null) line(c, [[n.x + 90, y - 20], [(n.x + S) / 2 + 60, 880], [S + 110, 830]], 6, WOOD); }
    if (L.stage !== 'haul' || L.landedAt !== null) return;
    // the wave on the beach shows when to pull
    const k = L.calm ? Math.min(1, L.beat / .5) : Math.max(0, 1 - (L.beat - L.IN) / .5), x = L.SHORE, w = 330 * k; if (w < 8) return;
    seed('wave'); shape(c, [[x - 6, 864], [x - 6, 864], [x + w * .5, 846], [x + w, 858], [x + w, 866], [x + w * .5, 884], [x - 6, 900], [x - 6, 900]], '#a9d0e2', { w: 5 });
  },
  malta(c, L, t) { c.save(); c.beginPath(); c.rect(L.cam, 700, Math.max(0, Math.min(W, L.SHORE + 2 - L.cam)), 400); c.clip(); water(c, L.water, t, L.cam); c.restore(); },
};

// ---------- moving parts ----------
export const PARTS = {
  wagon(c, s, L, t) {
    const { x, y, w } = s; seed('wagon');
    if (L.raft) { for (let i = 0; i < 3; i++) bar(c, [[x + 6, y + 9 + i * 12], [x + w / 2, y + 11 + i * 12], [x + w - 6, y + 9 + i * 12]], 11, WOOD, 3.6); for (const X of [x + 40, x + w - 40]) line(c, [[X, y + 2], [X + 2, y + 44]], 6); return; }
    for (let i = 0; i < Math.min(14, L.stored); i++) sheaf(c, x + 26 + (i % 7) * (w - 52) / 6, y + 2 - (i > 6 ? 26 : 0), .8);
    shape(c, box(x, y, w, 46), PLANK, { w: 5 }); line(c, [[x + 8, y + 22], [x + w / 2, y + 24], [x + w - 8, y + 22]], 3);
    for (const X of [x + 46, x + w - 46]) { shape(c, oval(X, y + 66, 33, 33, 16), PAPER, { w: 5 }); for (let k = 0; k < 3; k++) { const a = x / 33 + k * 1.05; line(c, [[X + Math.cos(a) * 28, y + 66 + Math.sin(a) * 28], [X - Math.cos(a) * 28, y + 66 - Math.sin(a) * 28]], 3.4); } }
  },
  plank(c, s) {
    const { x, y, w, n, cap } = s, over = n > cap; seed('plank' + w + x); shape(c, box(x, y, w, 24), over ? '#e79a86' : PLANK, { w: 5 }); line(c, [[x + 14, y + 12], [x + w - 14, y + 13]], 3);
    shape(c, oval(x + w / 2, y - 150, 29, 29, 12), over ? RED : n === cap ? GREEN : YELLOW, { w: 4.5 }); text(c, `${Math.max(0, cap - n)}`, x + w / 2, y - 148, 42);
  },
  deck(c, s, L, t) {
    const i = Math.round(s.x / 190), k = s.on ? 0 : t - s.fell; if (k > 1.6) return; const shake = s.on && s.at - t < 1.6 ? Math.sin(t * 45) * 3 : 0;
    c.save(); c.translate(s.x + s.w / 2 + shake, s.y + 260 * k * k); c.rotate(k * .5 * (i % 2 ? 1 : -1)); c.translate(-s.w / 2, 0); seed('deck' + i);
    if (i === 2) { bar(c, [[40, 0], [34, -330]], 13, PAPER, 5); shape(c, [[-120, -300], [-120, -300], [40, -318], [190, -290], [190, -290], [176, -200], [110, -150], [60, -190], [-30, -150], [-110, -190]], PAPER, { w: 5 }); }
    shape(c, [[0, 0], [0, 0], [s.w, 0], [s.w, 0], [s.w - 6, 60], [s.w + 4, 110], [s.w - 10, 170], [6, 170], [-6, 110], [8, 60]], PLANK, { w: 5.5 }); for (const y of [40, 84, 126]) line(c, [[8, y], [s.w - 10, y + 3]], 3); c.restore();
  },
  boat(c, s, L) { if (!L.tip) boat(c, s.x, s.y, s.w); },   // while it rolls, host.js draws it
};
export const THINGS = {
  sheaf: (c, o, x, y) => sheaf(c, x, y), manna(c, o, x, y, t) { const k = o.by ? 1 : Math.max(.3, Math.min(1, (o.meltAt - t) / 3)); c.translate(x, y); c.scale(1, k); c.translate(-x, -y); wafer(c, x, y, o.worms, t); }, bigfish: (c, o, x, y) => small(c, x, y - 15, 1.45, BLUE), brick(c, o, x, y) { seed('brick' + o.born); shape(c, box(x - 25, y - 34, 50, 34), STONE, { w: 5 }); }, torch: (c, o, x, y, t) => { if (!o.broken) jar(c, x, y, true, t); }, cloak: (c, o, x, y) => cloak(c, x, y, o.i, o.leaf, !!o.by),
  net: (c, o, x, y) => { if (!o.fixed) net(c, x, y - 24, 44); },
};
