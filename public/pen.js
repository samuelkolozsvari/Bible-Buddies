// One pen for the whole game: every line shakes a little, like a hand does. The shake comes from a fixed seed, so a drawing stands still.
export const TAU = Math.PI * 2;
export const INK = '#25222b', PAPER = '#fffdf7', SOFT = '#6a6570', PENCIL = '#aaa59d';
export const RED = '#d9574a', YELLOW = '#f2c24f', GREEN = '#6fa86a', BLUE = '#6a9fcb', PURPLE = '#9474bd';

let s = 1;
export const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
export function seed(key) { let h = 2166136261; for (const c of `${key}|0`) h = Math.imul(h ^ c.charCodeAt(0), 16777619); s = (h >>> 1) % 2147483646 + 1; }
export const mix = (a, b, k) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - k) + parseInt(b.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export function canvas(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); return c; }

const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], far = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
// Points become a shaky line. Normally the points pull at the line, and one given twice makes a corner; `thru` runs the line through them.
export function trace(p, { closed = false, thru = false, wob = 1 } = {}) {
  const n = p.length, out = [], at = i => (closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  const bend = (a, q, b) => { const k = Math.max(1, Math.ceil((far(a, q) + far(q, b)) / 9)); for (let j = 1; j <= k; j++) { const t = j / k, u = 1 - t; out.push([u * u * a[0] + 2 * u * t * q[0] + t * t * b[0], u * u * a[1] + 2 * u * t * q[1] + t * t * b[1]]); } };
  if (thru) {
    out.push(at(0));
    for (let i = 0; i < (closed ? n : n - 1); i++) {
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], k = Math.max(2, Math.ceil(far(b, c) / 2)), f = (m, t) => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3);
      for (let j = 1; j <= k; j++) out.push([f(0, j / k), f(1, j / k)]);
    }
  } else if (closed) { out.push(mid(at(-1), at(0))); for (let i = 0; i < n; i++) bend(out.at(-1), at(i), mid(at(i), at(i + 1))); }
  else { out.push(p[0]); for (let i = 1; i < n - 1; i++) bend(out.at(-1), p[i], mid(p[i], p[i + 1])); const a = out.at(-1); bend(a, mid(a, p[n - 1]), p[n - 1]); }
  let long = 0; for (let i = 1; i < out.length; i++) long += far(out[i - 1], out[i]);
  const u = Math.max(.25, Math.min(1, long / 420)) * wob, q = [0, 0, 0, 0].map(() => rnd() * 7); let l = 0;   // small things get a small shake
  return out.map(([x, y], i) => { if (i) l += far(out[i - 1], out[i]); const d = l / u; return [x + u * (Math.sin(d / 41 + q[0]) * 1.1 + Math.sin(d / 15 + q[1]) * .5), y + u * (Math.sin(d / 37 + q[2]) * 1.1 + Math.sin(d / 14 + q[3]) * .5)]; });
}
export function path(p, closed) { const q = new Path2D(); p.forEach((a, i) => (i ? q.lineTo(a[0], a[1]) : q.moveTo(a[0], a[1]))); if (closed) q.closePath(); return q; }
const pull = (c, q, w, col) => { c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.lineWidth = w; c.stroke(q); };
export const line = (c, p, w = 4, col = INK) => pull(c, path(trace(p)), w, col);
// A coloured bar with ink around it: arms, legs, poles.
export function bar(c, p, w, col, edge = 3.4, o) { const q = path(trace(p, o)); pull(c, q, w + edge * 2, INK); pull(c, q, w, col); }
// Colour never quite meets the line, as with a felt pen.
export function shape(c, p, col, { w = 4, ink = INK } = {}) {
  const q = path(trace(p, { closed: true }), true); c.fillStyle = ink ? PAPER : col; c.fill(q);
  if (ink && col !== PAPER) { const d = Math.min(3, w * .55); c.save(); c.translate(d, d * .8); c.fillStyle = col; c.fill(q); c.restore(); }
  if (ink) pull(c, q, w, ink);
}
// For what is drawn once and kept: the pen presses harder here and softer there.
export function brush(c, p, w, col = INK) {
  c.strokeStyle = col; c.lineCap = 'round'; const a = rnd() * 7, b = rnd() * 7;
  for (let i = 1; i < p.length; i++) { c.lineWidth = w * (.92 + .15 * Math.sin(i * .16 + a) + .08 * Math.sin(i * .47 + b)); c.beginPath(); c.moveTo(...p[i - 1]); c.lineTo(...p[i]); c.stroke(); }
}
export const oval = (x, y, rx, ry = rx, n = 12, rot = 0) => Array.from({ length: n }, (_, i) => { const a = rot + i / n * TAU; return [x + Math.cos(a) * rx, y + Math.sin(a) * ry]; });
// Corners stay crisp because each one is given twice.
export const box = (x, y, w, h) => [[x, y], [x + w / 2, y], [x + w, y], [x + w, y], [x + w, y + h / 2], [x + w, y + h], [x + w, y + h], [x + w / 2, y + h], [x, y + h], [x, y + h], [x, y + h / 2], [x, y]];
export function dot(c, x, y, r, col = INK) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
// A round-cornered frame of any size; `tail` makes it a speech bubble: [where it points, how far down].
export function frame(x, y, w, h, tail) {
  const r = Math.min(h * .42, w * .3, 60), e = 5;
  return [[x + r, y + e], [x + w / 2, y - 2], [x + w - r, y + e], [x + w - e, y + 3], [x + w, y + r], [x + w + 1, y + h / 2], [x + w - 1, y + h - r], [x + w - e, y + h - 2], [x + w - r, y + h - e / 2],
    ...(tail ? [[tail[0] + 34, y + h], [tail[0] + 17, y + h], [tail[0] + 17, y + h], [tail[0] + 5, y + h + tail[1] * .4], [tail[0] + 1, y + h + tail[1]], [tail[0] - 3, y + h + tail[1]], [tail[0] - 9, y + h + tail[1] * .4], [tail[0] - 17, y + h], [tail[0] - 17, y + h], [tail[0] - 34, y + h]] : [[x + w / 2, y + h + 2]]), [x + r, y + h - e / 2], [x + e, y + h - 2], [x, y + h - r], [x - 1, y + h / 2], [x, y + r], [x + e, y + 3]];
}
