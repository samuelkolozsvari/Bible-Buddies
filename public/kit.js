// The building kit of all missions: sizes, ground, things to throw, and the moving parts that several missions share. No drawing here.
export const W = 1920, H = 1080, PW = 44, PH = 84, DT = 1 / 120;
export const LEFT = 1, RIGHT = 2, JUMP = 4, SING = 8;
export const GRAVITY = 2100;

export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const cx = p => p.x + p.w / 2;
export const cy = p => p.y + p.h / 2;
export const feet = p => p.y + p.h;
export const solid = (kind, x, y, w, h, more) => ({ x, y, w, h, kind, dx: 0, dy: 0, on: true, ...more });
export const earth = (x, y, w, kind = 'earth') => solid(kind, x, y, w, H + 200 - y);
export const shelf = (x, y, w) => solid('shelf', x, y, w, 26, { one: true });
export const block = (x, y, w, h) => solid('block', x, y - h, w, h);
// Something to pick up and throw. x is its middle, y the ground it stands on.
export const thing = (kind, x, y, w, h, more) => ({ kind, x: x - w / 2, y: y - h, w, h, vx: 0, vy: 0, by: null, from: null, ground: null, thrown: false, freeAt: -9, home: [x - w / 2, y - h], ...more });
export const spread = (x0, gap, y) => i => ({ x: x0 + i * gap, y: y - PH });
export const holding = (p, bit) => (p.bits & bit) !== 0;
export const nearest = (g, o) => [...g.crew].sort((a, b) => Math.abs(cx(a) - cx(o)) - Math.abs(cx(b) - cx(o)))[0];
export const headed = p => (p.bits & RIGHT ? 1 : 0) - (p.bits & LEFT ? 1 : 0);
export function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// An animal strolls about, and runs from anyone who comes close.
export function roam(g, o) {
  if (o.by || !o.ground) return;
  const p = nearest(g, o), d = p ? cx(o) - cx(p) : 999, scared = o.shy && Math.abs(d) < 150 && Math.abs(p.y + PH - o.y - o.h) < 90;
  if (scared) { o.walk = Math.sign(d || 1) * o.shy; if (g.rnd() < .012) o.vy = -430; }
  else if (g.t > (o.turnAt ?? 0)) { o.turnAt = g.t + 1 + g.rnd() * 2; o.walk = [-60, 0, 60][Math.floor(g.rnd() * 3)]; }
}

// ---------- moving parts ----------
// `need` says how many people it takes: a number, or a function of how many play.
// With four or more, a big stone does without the slowest; a gate needs a third of the team, so that nobody just stands about.
export const all = n => n, half = n => Math.ceil(n / 2), most = n => (n < 4 ? n : Math.ceil(n * .75)), third = n => Math.ceil(n / 3);
// The balance of a mission: one value for 2 players, another for 8, and evenly in between.
export const grow = (g, two, eight) => two + (eight - two) * clamp((g.crew.length - 2) / 6, 0, 1);
export const stone = (x, y, w, h, need = half) => solid('stone', x, y - h, w, h, { need, from: y - h, vy: 0, n: 0, want: 1 });
export const door = (x, y, h, open) => solid('door', x, y - h, 40, h, { open, up: 0 });
export const lift = (x, lo, hi, w, need = all) => ({ ...shelf(x, lo, w), kind: 'lift', lo, hi, need, n: 0, want: 1, going: false });
export const ferry = (x0, x1, y, w, time) => ({ ...shelf(x0, y, w), kind: 'ferry', x0, x1, time });
// Rolls to the side where the weight is. With `need` it waits until that many are on it.
export const wagon = (x, y, w, x0, x1, more) => ({ ...shelf(x, y, w), kind: 'wagon', x0, x1, v: 0, top: 430, need: 1, n: 0, want: 1, ...more });
// Floating wood carries `cap` people; one more, and it goes under.
export const plank = (x, y, w, cap) => ({ ...shelf(x, y, w), kind: 'plank', y0: y, cap, n: 0, bob: x });
export const plate = (x, y, need = 1, more) => ({ x, y, w: 110, need, n: 0, want: 1, on: false, ...more });

const over = (a, b) => a.x + a.w > b.x && a.x < b.x + b.w;
// What somebody stands on in the end, through friends and carriers.
export function root(p) { for (let i = 0; i < 20 && p; i++) { if (p.by) p = p.by; else if (p.ground?.id) p = p.ground; else return p.ground; } return null; }

export function run(g, dt) {
  const { L } = g, here = g.crew.filter(p => p.gone === null), need = (o, past = 0) => Math.max(1, Math.min(here.length - past, typeof o.need === 'function' ? o.need(here.length) : o.need)), beyond = s => here.filter(p => p.home || cx(p) > s.x + s.w + 10).length;   // whoever is across already is not waited for
  for (const s of L.solids) {
    if (s.kind === 'stone' && !s.fixed) push(g, s, dt, need(s, beyond(s)));
    else if (s.kind === 'door') { s.up = clamp(s.up + (s.open() || here.some(p => p.x + PW > s.x - 4 && p.x < s.x + s.w + 4 && feet(p) > s.y && s.up > .6) ? 3 : -3) * dt, 0, 1);   // never on somebody's head
      s.on = s.up < .7; }
    else if (s.kind === 'ferry') { const x = s.x0 + (s.x1 - s.x0) * clamp(.75 - .5 * Math.cos((g.t - g.since) / s.time * Math.PI * 2) * 1.6 - .25, 0, 1); s.dx = x - s.x; s.x = x; }
    else if (s.kind === 'wagon') {
      const on = here.filter(p => root(p) === s), lean = on.reduce((a, p) => a + cx(p) - cx(s), 0) / (on.length || 1) / (s.w / 2); s.want = need(s, beyond(s)); s.n = on.length;
      const v = on.length < s.want || Math.abs(lean) < .1 ? 0 : clamp(lean * 1.7, -1, 1) * s.top; s.v += clamp(v - s.v, -620 * dt, 620 * dt);
      const x = clamp(s.x + s.v * dt, s.x0, s.x1); if (x === s.x0 || x === s.x1) s.v = 0; s.dx = x - s.x; s.x = x;
    } else if (s.kind === 'plank') {
      s.n = here.filter(p => root(p) === s).length; const to = s.y0 + (s.n > s.cap ? 170 : Math.sin(g.t * 1.3 + s.bob) * 5), y = s.y + clamp(to - s.y, -160 * dt, 130 * dt); s.dy = y - s.y; s.y = y;
    } else if (s.kind === 'lift') {
      // It waits for everyone who is not across yet, and comes down again once it is empty.
      const on = here.filter(p => root(p) === s).length; s.want = need(s, beyond(s)); s.n = on;
      if (on >= s.want && !s.going) { s.going = true; g.emit('lever', s.x + s.w / 2, s.y); } else if (!on) s.going = false;
      const y = clamp(s.y + (s.going ? -190 : 260) * dt, s.hi, s.lo); s.dy = y - s.y; s.y = y;
    }
  }
  for (const p of here) if (p.ground?.kind === 'pit') g.fall(p);
  for (const q of L.plates ?? []) {
    const on = here.filter(p => !p.by && p.ground && Math.abs(feet(p) - q.y) < 5 && Math.abs(cx(p) - q.x) < q.w / 2 + 8).length + L.solids.filter(s => s.kind === 'stone' && Math.abs(s.y + s.h - q.y) < 5 && Math.abs(cx(s) - q.x) < s.w / 2).length * 9;
    q.n = on; q.want = need(q); const now = on >= q.want || (q.latch && q.on);
    if (now !== q.on) { q.on = now; g.emit(now ? 'lever' : 'pick', q.x, q.y); }
  }
}
// A stone moves when enough people push it the same way; those who push the pushers count too. Over a pit it falls in and becomes the road.
function push(g, s, dt, want) {
  const { L } = g, team = d => {
    const list = g.crew.filter(p => headed(p) === d && !p.by && p.ground && feet(p) > s.y + 12 && p.y < s.y + s.h - 4 && Math.abs(d > 0 ? s.x - p.x - PW : p.x - s.x - s.w) < 7);
    for (const p of list) for (const q of g.crew) if (!list.includes(q) && headed(q) === d && !q.by && q.ground && Math.abs(q.y - p.y) < 40 && (p.x - q.x) * d >= 0 && (p.x - q.x) * d < PW + 8) list.push(q);
    return list.length;
  };
  const r = team(1), l = team(-1), d = r >= want && r > l ? 1 : l >= want && l > r ? -1 : 0, walls = L.solids.filter(o => o !== s && o.on && (!o.one || o.kind === 'lift'));
  s.want = want; s.n = Math.max(r, l); s.dx = s.dy = 0;
  if (d) {
    const x = s.x + d * 150 * dt, next = { ...s, x };
    if (!walls.some(o => !o.one && over(next, o) && s.y + s.h > o.y + .5 && s.y < o.y + o.h)) { s.dx = x - s.x; s.x = x; }
  }
  s.vy = Math.min(1100, s.vy + GRAVITY * dt);
  const under = walls.filter(o => over(s, o) && o.y >= s.y + s.h - 4).sort((a, b) => a.y - b.y)[0], y = s.y + s.vy * dt;
  if (under && y + s.h >= under.y) { if (s.vy > 300) g.emit('thud', cx(s), under.y); s.dy = under.y - s.h - s.y; s.y = under.y - s.h; s.vy = 0; } else { s.dy = y - s.y; s.y = y; }
}

// Something long that a team carries on its shoulders. It goes where the people at both ends go; with too few at an end it is set down.
export const load = (x, y, halfWidth = 92) => ({ x, y: y - 24, half: halfWidth, tilt: 0, up: false, upTill: -9, safe: x, road: y, ends: [0, 0], want: 1 });
export function carry(g, o, dt, level = o.road) {
  const n = g.crew.filter(p => p.gone === null).length, mean = l => l.reduce((a, b) => a + b, 0) / l.length;
  const end = d => g.crew.filter(p => !p.by && !p.home && (cx(p) - o.x) * d > 8 && (cx(p) - o.x) * d < o.half + 170 && Math.abs(feet(p) - o.y - 60) < 190);
  const [a, b] = [end(-1), end(1)]; o.ends = [a.length, b.length]; o.want = Math.ceil(n / 4);
  // a moment of grace: whoever jumps ahead has not let go yet
  if (a.length >= o.want && b.length >= o.want) o.upTill = g.t + .6;
  const up = g.t < o.upTill; if (up !== o.up) { o.up = up; g.emit(up ? 'grab' : 'land', o.x, o.y, (a[0] ?? b[0])?.who); }
  const ease = k => Math.min(1, dt * k); let { y } = o, tilt = 0;
  if (up && a.length && b.length) {
    const fa = mean(a.map(feet)), fb = mean(b.map(feet)); y = (fa + fb) / 2 - PH - 12; tilt = Math.atan2(fb - fa, o.half * 2);
    o.x += clamp((mean(a.map(cx)) + mean(b.map(cx))) / 2 - o.x, -300 * dt, 300 * dt);
  } else if (!up) {
    const floor = Math.min(H + 90, ...g.L.solids.filter(s => s.on && o.x + 30 > s.x && o.x - 30 < s.x + s.w && s.y > o.y - 20).map(s => s.y)); y = floor - 24;
    if (floor <= level && Math.abs(o.y - y) < 6) o.safe = o.x;
    if (o.y > level + 60) { o.x = o.safe; o.y = level - 160; g.emit('wrong', o.x, o.y); }   // fallen into a pit: back to where it stood
  }
  o.y += (y - o.y) * ease(up ? 14 : 9); o.tilt += (tilt - o.tilt) * ease(14);
}
