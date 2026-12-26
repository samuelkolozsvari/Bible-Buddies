// Makes public/hand.ttf, the hand lettering of the game, from the pen strokes below. Run after a change: node build/font.js
// Small letters are the capitals drawn smaller, so words in capitals still stand out.
import { writeFileSync } from 'node:fs';

// A letter is 100 high and `width` wide: [width, ...strokes]; a stroke that starts with 1 is curved, with 0 it has corners.
const B1 = [1, [2, 3], [36, 3], [44, 24], [30, 44], [6, 47]], O = [1, [36, 0], [10, 16], [2, 54], [18, 94], [42, 98], [61, 66], [56, 20], [34, 0]], U = [1, [4, 0], [4, 58], [14, 92], [34, 99], [51, 82], [55, 40], [55, 0]];
const LETTERS = {
  A: [60, [0, [0, 100], [29, 0], [60, 100]], [0, [11, 64], [50, 62]]], B: [54, [0, [4, 0], [5, 100]], B1, [1, [6, 47], [42, 52], [52, 76], [36, 97], [3, 99]]], C: [56, [1, [54, 15], [32, 0], [8, 22], [3, 58], [18, 93], [40, 99], [56, 84]]],
  D: [58, [0, [5, 0], [5, 100]], [1, [2, 2], [34, 6], [56, 40], [48, 80], [26, 97], [3, 99]]], E: [48, [0, [46, 1], [5, 3], [4, 99], [48, 97]], [0, [5, 49], [38, 47]]], F: [46, [0, [46, 1], [5, 3], [4, 101]], [0, [5, 49], [37, 47]]],
  G: [62, [1, [54, 15], [32, 0], [8, 22], [3, 58], [18, 93], [42, 98], [59, 80]], [0, [35, 60], [61, 58], [60, 98]]], H: [58, [0, [4, 0], [4, 100]], [0, [55, 0], [54, 100]], [0, [4, 51], [54, 47]]], I: [8, [0, [4, 0], [5, 100]]],
  J: [42, [1, [38, 0], [40, 50], [36, 88], [18, 100], [2, 80]]], K: [54, [0, [4, 0], [5, 100]], [0, [50, 0], [6, 56]], [0, [20, 42], [54, 100]]], L: [44, [0, [5, 0], [4, 98], [45, 97]]], M: [76, [0, [2, 100], [12, 0], [38, 66], [64, 0], [75, 100]]],
  N: [58, [0, [4, 100], [5, 0], [54, 98], [55, 0]]], O: [64, O], P: [50, [0, [4, 0], [5, 100]], [1, [2, 3], [36, 4], [48, 28], [34, 52], [6, 55]]], Q: [66, O, [0, [38, 70], [66, 106]]], R: [54, [0, [4, 0], [5, 100]], [1, [2, 3], [36, 4], [46, 26], [32, 48], [6, 51]], [0, [22, 51], [54, 100]]],
  S: [50, [1, [47, 13], [28, 0], [7, 13], [10, 38], [32, 52], [48, 72], [38, 95], [16, 99], [1, 84]]], T: [56, [0, [0, 3], [56, 1]], [0, [28, 2], [28, 100]]], U: [58, U], V: [58, [0, [0, 0], [29, 100], [58, 0]]], W: [82, [0, [0, 0], [20, 100], [41, 30], [61, 100], [82, 0]]],
  X: [54, [0, [2, 0], [54, 100]], [0, [52, 0], [0, 100]]], Y: [54, [0, [0, 0], [27, 50], [54, 0]], [0, [27, 50], [26, 100]]], Z: [52, [0, [2, 2], [50, 1], [2, 98], [52, 97]]],
};
const SIGNS = {
  0: [54, [1, [28, 0], [6, 24], [4, 66], [24, 99], [48, 76], [48, 24], [27, 0]]], 1: [24, [0, [2, 22], [18, 0], [18, 100]]], 2: [50, [1, [3, 24], [22, 0], [46, 16], [38, 52], [3, 97]], [0, [3, 97], [50, 96]]], 3: [48, [1, [3, 12], [28, 0], [44, 20], [32, 44], [16, 47]], [1, [16, 47], [40, 54], [46, 78], [26, 99], [1, 86]]],
  4: [54, [0, [38, 100], [38, 0], [0, 66], [54, 65]]], 5: [48, [0, [44, 1], [9, 3], [6, 44]], [1, [6, 44], [30, 38], [47, 62], [36, 94], [14, 99], [1, 86]]], 6: [50, [1, [40, 0], [14, 28], [3, 68], [18, 98], [42, 92], [47, 66], [28, 48], [6, 62]]], 7: [48, [0, [0, 3], [47, 1], [16, 100]]],
  8: [50, [1, [26, 48], [6, 24], [24, 0], [44, 20], [26, 48], [4, 74], [24, 99], [48, 76], [26, 48]]], 9: [50, [1, [44, 30], [28, 50], [5, 34], [16, 4], [40, 6], [45, 38], [34, 100]]],
  ' ': [30], '.': [8, [0, [3, 96], [5, 99]]], ',': [10, [0, [6, 92], [2, 113]]], ':': [8, [0, [3, 36], [5, 38]], [0, [3, 88], [5, 90]]], '!': [10, [0, [5, 0], [5, 68]], [0, [4, 96], [6, 99]]], '?': [46, [1, [2, 18], [18, 0], [42, 12], [38, 38], [22, 52], [20, 70]], [0, [19, 96], [21, 99]]],
  '-': [36, [0, [2, 55], [34, 53]]], '−': [40, [0, [2, 52], [38, 50]]], '+': [44, [0, [2, 52], [42, 50]], [0, [22, 30], [22, 72]]], '/': [44, [0, [42, -4], [2, 106]]], "'": [8, [0, [5, 0], [3, 24]]], '"': [24, [0, [5, 0], [3, 24]], [0, [21, 0], [19, 24]]], '(': [24, [1, [22, -6], [5, 26], [4, 74], [22, 108]]], ')': [24, [1, [2, -6], [19, 26], [20, 74], [2, 108]]],
  '%': [64, [0, [58, 0], [6, 100]], [1, [16, 6], [4, 18], [14, 32], [26, 20], [16, 6]], [1, [50, 68], [38, 80], [48, 95], [60, 82], [50, 68]]], '&': [64, [1, [62, 98], [14, 36], [20, 2], [42, 8], [36, 38], [6, 66], [10, 96], [36, 98], [60, 58]]], '✓': [66, [0, [2, 56], [24, 92], [64, 8]]], '☰': [76, [0, [2, 20], [74, 18]], [0, [3, 51], [73, 50]], [0, [2, 83], [74, 81]]],
};
const MARKS = { Á: ['A', 'acute'], É: ['E', 'acute'], Í: ['I', 'acute'], Ó: ['O', 'acute'], Ö: ['O', 'dots'], Ő: ['O', 'long'], Ú: ['U', 'acute'], Ü: ['U', 'dots'], Ű: ['U', 'long'] };
const mark = (kind, m) => ({ acute: [[0, [m - 3, -14], [m + 11, -34]]], dots: [-13, 13].map(d => [0, [m + d - 1, -22], [m + d + 1, -24]]), long: [-9, 13].map(d => [0, [m + d - 4, -14], [m + d + 8, -34]]) }[kind]);

let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const PEN = 13;   // how thick the pen is, next to a letter of 100
// The points along a stroke, with the shake of a hand; cut into pieces wherever the pen turns a corner.
function pieces([curved, ...p]) {
  const at = i => p[Math.max(0, Math.min(p.length - 1, i))], runs = [], q = [0, 0, 0, 0].map(() => rnd() * 7); let s = 0;
  const shake = ([x, y]) => [x + Math.sin(s / 27 + q[0]) * 1.3 + Math.sin(s / 11 + q[1]) * .5, y + Math.sin(s / 24 + q[2]) * 1.3 + Math.sin(s / 10 + q[3]) * .5];
  const run = []; let last = null;
  for (let i = 0; i < p.length - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)], n = Math.max(1, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / 9));
    for (let j = i ? 1 : 0; j <= n; j++) {
      const t = j / n, f = m => (curved ? .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3) : b[m] + (c[m] - b[m]) * t), z = [f(0), f(1)];
      if (last) s += Math.hypot(z[0] - last[0], z[1] - last[1]); last = z; run.push(shake(z));
    }
    if (!curved) { runs.push(run.splice(0)); run.push(runs.at(-1).at(-1)); }
  }
  return curved ? [run] : runs;
}
// A piece becomes one closed outline: there on the left of the pen, back on the right, round at both ends.
function outline(p, w) {
  const a = rnd() * 7, r = i => w / 2 * (.95 + .1 * Math.sin(i * .9 + a)), dir = i => { const [m, n] = [p[Math.max(0, i - 1)], p[Math.min(p.length - 1, i + 1)]]; return Math.atan2(n[1] - m[1], n[0] - m[0]); };
  const cap = (i, from) => [1, 2, 3, 4].map(k => { const q = from + k / 5 * Math.PI; return [p[i][0] + Math.cos(q) * r(i), p[i][1] + Math.sin(q) * r(i)]; }), side = d => p.map((z, i) => [z[0] + Math.cos(dir(i) + d) * r(i), z[1] + Math.sin(dir(i) + d) * r(i)]);
  const n = p.length - 1; return [...side(-Math.PI / 2), ...cap(n, dir(n) - Math.PI / 2), ...side(Math.PI / 2).reverse(), ...cap(0, dir(0) + Math.PI / 2)];
}
const EM = 1000, CAP = 7, SIDE = 9;   // 7 units for each of the 100, and the room beside a letter
function glyph([wide, ...strokes], k = 1) {
  const up = (rnd() - .5) * 4, tilt = (rnd() - .5) * .04;
  const put = ([x, y]) => [Math.round((x * k + SIDE + (50 - y) * tilt) * CAP), Math.round((100 - (100 - (100 - y) * k) - up * k) * CAP)];
  return { wide: Math.round((wide * k + SIDE * 2) * CAP), lines: strokes.flatMap(pieces).map(p => outline(p, PEN / k * (k < 1 ? .92 : 1)).map(put)) };
}

const glyphs = [[0, glyph([50, [0, [2, 0], [48, 0], [48, 100], [2, 100], [2, 0]]])]];
const add = (ch, g, k) => glyphs.push([ch.codePointAt(0), glyph(g, k)]);
for (const [ch, g] of Object.entries(SIGNS)) add(ch, g);
add('’', SIGNS["'"]); add('–', SIGNS['−']); add('\u00a0', SIGNS[' ']);
for (const [ch, g] of [...Object.entries(LETTERS), ...Object.entries(MARKS).map(([ch, [base, kind]]) => [ch, [...LETTERS[base], ...mark(kind, LETTERS[base][0] / 2)]])]) { add(ch, g); add(ch.toLowerCase(), g, .8); }
glyphs.sort((a, b) => a[0] - b[0]);

// ---------- the TrueType file ----------
const u16 = (...v) => { const b = Buffer.alloc(v.length * 2); v.forEach((n, i) => b.writeUInt16BE(n & 0xffff, i * 2)); return b; }, u32 = (...v) => { const b = Buffer.alloc(v.length * 4); v.forEach((n, i) => b.writeUInt32BE(n >>> 0, i * 4)); return b; }, join = (...b) => Buffer.concat(b);
const pad = b => join(b, Buffer.alloc((4 - b.length % 4) % 4)), sum = b => { let n = 0; for (let i = 0; i < b.length; i += 4) n = (n + b.readUInt32BE(i)) >>> 0; return n; };
const bounds = p => [Math.min(...p.map(z => z[0])), Math.min(...p.map(z => z[1])), Math.max(...p.map(z => z[0])), Math.max(...p.map(z => z[1]))];
const shapes = glyphs.map(([, { lines }]) => {
  if (!lines.length) return Buffer.alloc(0);
  const all = lines.flat(); let n = -1, x = 0, y = 0;
  const flags = Buffer.alloc(all.length, 1); flags[0] |= 0x40;   // 0x40: the outlines overlap
  return pad(join(u16(lines.length, ...bounds(all)), u16(...lines.map(l => (n += l.length))), u16(0), flags, u16(...all.map(z => { const d = z[0] - x; x = z[0]; return d; })), u16(...all.map(z => { const d = z[1] - y; y = z[1]; return d; }))));
});
const every = glyphs.flatMap(([, g]) => g.lines.flat()), [x0, y0, x1, y1] = bounds(every), count = glyphs.length, UP = 980, DOWN = 220, widest = Math.max(...glyphs.map(g => g[1].wide));
const coded = glyphs.map(([code], i) => [code, i]).slice(1), segs = [...coded.map(([code, i]) => [code, code, i - code]), [0xffff, 0xffff, 1]], half = 2 ** Math.floor(Math.log2(segs.length));
const map = join(u16(segs.length * 2, half * 2, Math.log2(half), (segs.length - half) * 2), u16(...segs.map(s => s[1])), u16(0), u16(...segs.map(s => s[0])), u16(...segs.map(s => s[2])), u16(...segs.map(() => 0)));
const names = [[1, 'Buddies Hand'], [2, 'Regular'], [3, 'Buddies Hand 1'], [4, 'Buddies Hand'], [6, 'BuddiesHand']].map(([id, s]) => [id, Buffer.from(s, 'utf16le').swap16()]); let off = 0;
const name = join(u16(0, names.length, 6 + names.length * 12), ...names.map(([id, b]) => { const r = u16(3, 1, 0x409, id, b.length, off); off += b.length; return r; }), ...names.map(n => n[1]));
let at = 0; const loca = u32(...shapes.map(b => { const a = at; at += b.length; return a; }), shapes.reduce((n, b) => n + b.length, 0));
const tables = {
  'OS/2': join(u16(4, Math.round(glyphs.reduce((n, g) => n + g[1].wide, 0) / count), 400, 5, 0, 650, 600, 0, 75, 650, 600, 0, 350, 50, 300, 0), Buffer.alloc(10), u32(7, 0, 0, 0), Buffer.from('BUDS'), u16(0x40, coded[0][0], coded.at(-1)[0], UP, -DOWN, 0, UP, DOWN), u32(1, 0), u16(560, 700, 0, 32, 2)),
  cmap: join(u16(0, 1, 3, 1), u32(12), u16(4, map.length + 6, 0), map), glyf: join(...shapes),
  head: join(u16(1, 0, 1, 0), u32(0, 0x5f0f3cf5), u16(3, EM), u32(0, 0, 0, 0), u16(x0, y0, x1, y1, 0, 8, 2, 1, 0)),
  hhea: u16(1, 0, UP, -DOWN, 0, widest, x0, 0, x1, 1, 0, 0, 0, 0, 0, 0, 0, count),
  hmtx: u16(...glyphs.flatMap(([, g]) => [g.wide, g.lines.length ? bounds(g.lines.flat())[0] : 0])), loca,
  maxp: u16(1, 0, count, Math.max(...glyphs.map(g => g[1].lines.flat().length)), Math.max(...glyphs.map(g => g[1].lines.length)), 0, 0, 2, 0, 0, 0, 0, 0, 0, 0, 0), name, post: join(u32(0x30000, 0), u16(-100, 50), u32(0, 0, 0, 0, 0)),
};
const list = Object.entries(tables), pow = 2 ** Math.floor(Math.log2(list.length)); let pos = 12 + list.length * 16;
const file = join(u32(0x10000), u16(list.length, pow * 16, Math.log2(pow), (list.length - pow) * 16), ...list.map(([tag, b]) => { const r = join(Buffer.from(tag), u32(sum(pad(b)), pos, b.length)); pos += pad(b).length; return r; }), ...list.map(([, b]) => pad(b)));
const headAt = file.readUInt32BE(12 + list.findIndex(([t]) => t === 'head') * 16 + 8); file.writeUInt32BE((0xb1b0afba - sum(file)) >>> 0, headAt + 8);
writeFileSync(new URL('../public/hand.ttf', import.meta.url), file); console.log(`public/hand.ttf: ${count} signs, ${Math.round(file.length / 1024)} KB`);
