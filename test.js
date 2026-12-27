// Bots play every mission through the same inputs a phone sends, with 2 to 8 players.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { SCALE } from './public/tunes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { Game, MISSIONS, HEROES, DT, PW, PH, LEFT, RIGHT, JUMP, SING } from './public/game.js';
import { most, root, third } from './public/kit.js';
import { T } from './public/text.js';
import { CAST } from './public/art.js';
import { FILMED, film } from './public/film.js';
import { SHOTS, filmTime } from './public/voice.js';
import { startServer, lanAddresses } from './server.js';

const mid = p => p.x + PW / 2, mid0 = o => o.x + o.w / 2, close = (p, o) => Math.abs(mid0(o) - mid(p)) < 55 && Math.abs(o.y + o.h - feet(p)) < 90, feet = p => p.y + PH;
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const go = (p, x, tol = 12) => (mid(p) < x - tol ? RIGHT : mid(p) > x + tol ? LEFT : 0);
const tick = (g, every = .3) => Math.floor(g.t / DT) % Math.round(every / DT) < 6;
const at = key => MISSIONS.findIndex(m => m.key === key);

const go1 = (g, i) => { if (g.phase === 'lobby') for (const p of g.players) if (!p.ready) g.ready(p.id); return g.start(i); };   // everybody READY, then START

function newGame(n, level, seed = 1) {
  const g = new Game(rng(n * 97 + level * 7 + seed));
  for (let i = 0; i < n; i++) assert.ok(g.join('bot' + i));
  go1(g, level);
  assert.equal(g.phase, 'story');
  g.begin();
  assert.equal(g.phase, 'play');
  return g;
}

// Walk to x; jump at walls, and hop up when the target is above.
function walk(g, p, x, y = feet(p)) {
  const above = y < feet(p) - 20;
  let bits = go(p, x);
  if (p.ground) p.aim = x;
  if (p.ground && ((p.push && p.push.own !== p.id) || (above && Math.abs(mid(p) - x) < 150))) bits |= JUMP;
  if (!p.ground && p.vy < 0) bits |= JUMP;
  return bits;
}
// In the air a bot keeps heading for the place it chose when it jumped.
const fly = p => (p.aim ? go(p, p.aim, 20) : 0) | (p.vy < 0 ? JUMP : 0);
// Stand in the right place on one platform, then jump to the next.
function hop(p, from, to) {
  if (!p.ground) return fly(p);
  const l = Math.max(from.x, to.x), r = Math.min(from.x + from.w, to.x + to.w), centre = to.x + to.w / 2;
  const spot = r - l > 60 ? (l + r) / 2 : centre > from.x + from.w / 2 ? from.x + from.w - 8 : from.x + 8, there = Math.abs(mid(p) - spot) < 14;
  p.aim = there ? centre : spot;
  return there ? go(p, centre, 40) | JUMP : go(p, spot, 6) | (p.push ? JUMP : 0);
}

// Long missions: run right, jump holes and blocks, push stones, climb on a friend, hold gates and ride lifts together.
const BOOST = { sea: 2700, shepherds: 1550 }, PUSH = { lions: 1500, zacchaeus: 1720 };
function course(g, p, i) {
  const L = g.L, S = L.solids, x = mid(p), crew = g.crew, up = !p.ground && p.vy < 0 ? JUMP : 0, block = p.push && p.push.kind !== 'stone' ? JUMP : 0;
  const walkTo = (t, tol = 10) => go(p, t, tol) | (p.push ? JUMP : 0) | up;
  const wx = BOOST[L.key], rock = wx && S.find(s => s.kind === 'stone' && s.h < 150);
  if (rock && rock.x + rock.w > wx + 1 && x > wx - 500 && x < wx + 420) {
    const base = crew.at(-1), top = rock.y + rock.h;
    if (feet(p) < top - 20 && x > rock.x + rock.w - 20) return x < rock.x + rock.w + 40 ? RIGHT : 0;   // let go of the air until the feet are down behind the stone
    if (feet(p) <= top + 2) return (x < rock.x + rock.w + 10 && x > rock.x - 60 && !(p.ground && p.push === rock && p.face < 0) ? (p.ground && x > rock.x + rock.w ? LEFT : RIGHT | (p.push || up ? JUMP : 0)) : x < rock.x ? RIGHT | JUMP : LEFT);
    if (p === base) return walkTo(wx - 24, 4);
    if (p !== crew[0] || Math.abs(mid(base) - wx + 24) > 12) return walkTo(wx - 260 - i * 20, 20);
    return !p.ground || (x > wx - 90 && tick(g)) ? RIGHT | JUMP : RIGHT;
  }
  const d = S.find(s => s.kind === 'door' && x > s.x - 420 && x < s.x + 520 && crew.some(q => mid(q) < s.x + 60));
  if (d) {
    const [A, B] = L.plates.filter(q => Math.abs(q.x - d.x) < 220).sort((a, b) => a.x - b.x), k = A.want, last = crew.slice(-k), first = crew.slice(0, k), off = (l) => (l.indexOf(p) - (k - 1) / 2) * 46;
    if (x < d.x + 60) return last.includes(p) ? (B.n >= k ? RIGHT | up : walkTo(A.x + off(last), 6)) : d.on ? walkTo(A.x - 120 - i * 12, 14) : RIGHT | block | up;
    return first.includes(p) ? walkTo(B.x + off(first), 6) : walkTo(B.x + 170 + i * 20, 20);
  }
  const l = S.find(s => s.kind === 'lift' && x > s.x - 90 && x < s.x + s.w && feet(p) > s.hi + 2);
  if (l) return p.ground !== l && l.y < l.lo - 8 && x < l.x ? go(p, l.x - 70 - i * 8) : go(p, l.x + 60 + i * 46, 8) | up;
  if (!p.ground) return RIGHT | up;
  if (p.push?.kind === 'stone') return RIGHT | (p.push.h < 150 && p.push.x + p.push.w > (PUSH[L.key] ?? -1) - 3 ? JUMP : 0);
  const edge = p.ground.x + p.ground.w, on = S.some(s => s.on && s !== p.ground && s.x <= edge + 25 && s.x + s.w > edge + 25 && s.y >= p.ground.y - 260 && s.kind !== 'pit');
  if (p.ground.id) {   // from a friend's head it is a long step down: over a hole, jump
    const low = root(p) ?? p.ground, end = low.x + low.w, far = S.some(s => s.on && s.x <= end + 25 && s.x + s.w > end + 25 && s.y >= low.y - 260 && s.kind !== 'pit');
    return RIGHT | (block || (!far && x > end - 150) ? JUMP : 0);
  }
  return RIGHT | (block || (!on && x > edge - 22) ? JUMP : 0);
}
// Two ends of one load: the front goes ahead over a hole, the back follows once the load is across.
function bear(g, p, i, o) {
  const x = mid(p), front = i % 2 === 0, k = i >> 1, S = g.L.solids, up = p.ground ? 0 : p.vy < 0 ? JUMP : 0;
  const edge = p.ground ? p.ground.x + p.ground.w : 0, hole = p.ground && !p.ground.id && edge < g.L.width && !S.some(s => s.on && s !== p.ground && s.x <= edge + 25 && s.x + s.w > edge + 25 && s.kind !== 'pit');
  if (p.ground) { p.aim = x; p.back = false; }
  if (!p.ground) return p.back ? LEFT | up : (x > p.aim + 180 && front ? 0 : RIGHT) | up;
  const t = o.x + (front ? 212 - k * 14 : -60 - k * 14);
  if (hole && t > x && x > edge - 50) return x > edge || o.x > edge + (front ? -110 : 150) ? RIGHT | JUMP : go(p, edge - 25, 4);
  // the way back over a hole
  const left = p.ground.x; if (t < x - 8 && !p.ground.id && x < left + 22 && left > 0 && !S.some(s => s.on && s !== p.ground && s.x <= left - 25 && s.x + s.w > left - 25 && s.kind !== 'pit')) { p.back = true; return LEFT | JUMP; }
  return go(p, t, 8) | (p.push ? JUMP : 0);
}

const bots = {
  sea(g, p, i) {
    const L = g.L, o = L.staff, up = !p.ground && p.vy < 0 ? JUMP : 0;
    if (L.closedAt !== null) return 0;
    if (!o.by && p === g.crew[0] && Math.abs(mid0(o) - mid(p)) < 400) return walk(g, p, mid0(o)) | (close(p, o) && tick(g) ? SING : 0);
    if (L.partedAt === null) return go(p, (o.by === p ? L.A - 60 : L.A - 200) - (o.by === p ? 0 : i * 10));
    if (mid(p) > L.B + 90) return (o.by === p ? 0 : go(p, L.B + 220 + i * 40, 20)) | up;
    return course(g, p, i);
  },
  hands(g, p, i) {
    const L = g.L, up = !p.ground && p.vy < 0 ? JUMP : 0;
    if (i === 0 && !L.seat.fixed) return mid(p) > L.seat.x - 10 && feet(p) > L.seat.y ? (p.push ? LEFT | JUMP : mid(p) > L.seat.x + 60 ? LEFT | up : LEFT | JUMP) : p.ground === L.seat || !p.ground ? LEFT | up : RIGHT;
    if (i < 2) return go(p, L.SPOTS[i], 8) | (p.push ? JUMP : 0) | up;
    return RIGHT;
  },
  jericho(g, p, i) {
    const L = g.L, a = L.ark;
    if (L.open) return mid(p) < L.goal.x - 200 ? course(g, p, i) : walk(g, p, L.goal.x + 110);
    if (L.lap === L.LAPS) return tick(g) ? SING : 0;
    const s = L.solids.find(s => s.kind === 'stone' && s.y + s.h < L.Y + 2 && s.x > a.x && s.x - a.x < 460);
    return s ? course(g, p, i) : bear(g, p, i, a);
  },
  giant(g, p, i) {
    const L = g.L, S = L.solids, [step, ledge] = [S[1], S[2]], wave = L.waves.some(w => Math.abs(w.x + w.d * 40 - mid(p)) < 70), aimed = L.act === 'aim' && g.t - L.actAt > .55, dodge = aimed || wave ? JUMP : 0, o = p.holds;
    const toBag = t => (!p.ground ? fly(p) : feet(p) === ledge.y ? go(p, t, 8) : hop(p, feet(p) === step.y ? step : S[0], feet(p) === step.y ? ledge : step) | dodge);
    if (o?.id) return tick(g) ? SING : 0;
    if (!L.sling) {
      if (o) return o.rough ? (tick(g) ? SING : 0) : toBag(L.BAG[0]);
      const list = L.things.filter(o => !o.by && !o.rough && o.ground).sort((a, b) => Math.abs(mid0(a) - mid(p)) - Math.abs(mid0(b) - mid(p))), t = list[i % Math.max(1, list.length)];
      const rough = L.things.find(o => o.rough && !o.by && Math.abs(mid0(o) - mid(p)) < 90);
      return t ? go(p, mid0(t)) | (close(p, t) && tick(g) ? SING : 0) | dodge : rough && tick(g) ? SING : go(p, i % 2 ? 1840 : 80) | dodge;
    }
    if (i > 1) return go(p, 60 + i * 20) | dodge;
    if (i === 1) return go(p, 640) | dodge | (!p.ground && p.vy < 0 ? JUMP : 0);
    if (!o) return toBag(L.BAG[0]) | (L.things[0] && close(p, L.things[0]) && tick(g) ? SING : 0);
    if (feet(p) !== ledge.y) return toBag(L.BAG[0]);
    return L.bare && L.face === -1 && L.openTill - g.t > .7 ? RIGHT | (Math.abs(p.vx) > 60 ? SING : 0) : go(p, 480, 8);
  },
  carmel(g, p, i) {
    const L = g.L, S = L.solids, o = p.holds, side = mid(p) < 960 ? -1 : 1, throwIt = () => { const x = 960 + side * 215; if (feet(p) < 890) return go(p, 960 + side * 130); return Math.abs(mid(p) - x) > 12 || feet(p) < 890 ? walk(g, p, x) : p.face === side ? (side > 0 ? LEFT : RIGHT) : p.ground && Math.abs(p.vx) < 5 && tick(g) ? SING : 0; };
    if (o?.id) return tick(g) ? SING : 0;
    if (L.stage === 'back' || L.stage === 'go') return go(p, 960 + (i % 2 ? 1 : -1) * (400 + i * 20));
    if (o) return o.kind === 'jar' && o.full < 1 ? go(p, side < 0 ? 90 : 1830, 30) : throwIt();
    const list = L.things.filter(o => !o.by && o.ground).sort((a, b) => Math.abs(mid0(a) - mid(p)) - Math.abs(mid0(b) - mid(p))), t = list[i % Math.max(1, list.length)];
    if (!t) return go(p, 960 + side * 400);
    if (!p.ground) return fly(p) | (close(p, t) && tick(g) ? SING : 0);
    const r = mid0(t) < 960 ? 0 : 1, way = [S[0], S[1 + r], S[3 + r]], here = way.findIndex(s => s === p.ground), want = way.findIndex(s => Math.abs(s.y - t.y - t.h) < 5 && mid0(t) > s.x && mid0(t) < s.x + s.w);
    const grab = close(p, t) && tick(g) ? SING : 0;
    return grab | (here < 0 ? RIGHT | JUMP : here === want ? go(p, mid0(t)) : here > want ? go(p, r ? 1900 : 20) : hop(p, way[here], way[here + 1]));
  },
  cord(g, p, i) {
    const L = g.L, F = L.floors, on = q => (q.home ? 99 : F.findIndex(s => feet(q) <= s.y + 1 && feet(q) > s.y - 90 && mid(q) > s.x - 27 && mid(q) < s.x + s.w + 27));
    // the last floor where everybody stood together
    L.check = F.find(s => g.crew.every(q => q.home || (q.x + PW > s.x && q.x < s.x + s.w && feet(q) <= s.y + 1 && feet(q) > s.y - 90)) && g.crew.some(q => q.ground === s)) ?? L.check ?? F[0];
    const low = F.indexOf(L.check), from = F[low], to = F[low + 1], f = L.solids.find(s => s.kind === 'ferry'), jump1 = !p.ground && p.vy < 0 ? JUMP : 0;
    if (L.hanging.has(p.id)) return (tick(g) ? JUMP : 0) | go(p, g.crew.filter(q => q.ground).map(mid).sort((a, b) => Math.abs(a - mid(p)) - Math.abs(b - mid(p)))[0] ?? L.check.x + L.check.w / 2);
    if (!to) return walk(g, p, L.goal.x + 110);
    if (low === 3 && on(p) < 4) {
      const aboard = q => root(q) === f;
      if (!aboard(p)) return f.x < f.x0 + 14 && g.t % 7 > .2 ? RIGHT : go(p, 1600 + i * 47, 8);
      return f.x > f.x1 - 14 && g.crew.every(q => aboard(q) || on(q) === 4) ? RIGHT : go(p, f.x + 60 + i * 47, 8);
    }
    if (low === 3) return go(p, F[4].x + 60 + i * 20) | jump1;
    if (low === 4) return course(g, p, i);
    if (!p.ground) return fly(p);
    if (on(p) > low) return 0;
    const jump = hop(p, from, to), ready = q => q.ground && (on(q) > low || hop(q, from, to) & JUMP);
    return jump & JUMP && !p.push && !g.crew.every(ready) ? 0 : jump;
  },
  lions(g, p, i) { return p.ground && g.L.mood !== 'sleep' ? 0 : course(g, p, i); },
  wall(g, p, i) {
    const L = g.L, n = g.crew.length, o = p.holds, up = !p.ground && p.vy < 0 ? JUMP : 0, x = mid(p), wall = p.push ? JUMP : 0;
    if (L.wonAt !== null) return 0;
    if (o?.id) return tick(g) ? SING : 0;
    if (L.horn) return go(p, L.horn.x + (i - n / 2) * 20, 30) | up | wall;
    let k = 0; for (const q of L.posts) { k += q.need; if (i >= k - q.need && i < k) return walk(g, p, q.x, 770); }
    const [a, b] = [0, 3].map(j => L.gaps[j]), stones = L.solids.filter(s => s.kind === 'stone'), mine = stones.length === 2 && n > 3 ? stones[i % 2] : stones[0];
    if (mine) { const left = mine.x < 960 && !a.base, side = left ? mine.x + mine.w : mine.x; return (left ? x > side + 10 : x < side - 10) ? (left ? LEFT : RIGHT) | up : go(p, side + (left ? 90 : -90), 6) | up | wall; }
    const gap = L.gaps.filter(L.open4).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0]; if (!gap) return 0;
    if (o) return !L.guard ? go(p, gap.x, 20) | up : Math.abs(x - gap.x) > 30 ? go(p, gap.x, 20) | up : Math.abs(p.vx) < 5 && p.ground && tick(g) ? SING : 0;
    const t = nearFirst(L.things.filter(o => !o.by && o.ground), p)[i % 2]; return t ? go(p, mid0(t)) | up | (close(p, t) && tick(g) ? SING : 0) : 0;
  },
  shepherds(g, p, i) {
    const L = g.L, o = L.lamp, n = g.crew.length;
    if (L.foundAt !== null) return go(p, L.baby.x + (i - n / 2) * 40);
    if (!o.by && p === g.crew[0]) return walk(g, p, mid0(o)) | (close(p, o) && tick(g) ? SING : 0);
    if (mid(p) < 2900) return course(g, p, i);
    return go(p, L.doors.find(d => d.openAt === null).x - 40 + i * 12, 20);
  },
  roof(g, p, i) {
    const L = g.L, up = !p.ground && p.vy < 0 ? JUMP : 0;
    if (L.stage === 'carry') return bear(g, p, i, L.mat);
    if (p.ground && feet(p) > L.TOP + 4 && mid(p) < L.HOLE[0]) return RIGHT | (p.push ? JUMP : 0);
    if (L.stage === 'dig') return !p.ground ? go(p, L.HOLE[0] + 28 + (i % 4) * 46) | up : go(p, L.HOLE[0] + 28 + (i % 4) * 46) || JUMP;
    if (i % 2 && mid(p) < L.HOLE[1] + 40) return !p.ground ? RIGHT | up : RIGHT | (mid(p) > L.HOLE[0] - 25 || p.push ? JUMP : 0);
    if (!(i % 2) && mid(p) > L.HOLE[0] - 20) return !p.ground ? LEFT | up : LEFT | (mid(p) < L.HOLE[1] + 25 && mid(p) > L.HOLE[0] + 40 ? JUMP : 0);
    const k = i % 2; return L.ropes[k] <= L.ropes[1 - k] + .03 ? SING : 0;
  },
  zacchaeus(g, p, i) {
    const L = g.L, small = L.man, rest = g.crew.filter(q => q !== small), T = rest[0], B = g.crew.length > 3 ? rest[1] : null, X = L.TREE - 90;
    if (L.open) return walk(g, p, L.HOUSE + 110);
    if (small.ground === L.branch) return 0;
    if (p.by) return 0;
    if (mid(p) < 2900 || g.crew.some(q => mid(q) < 2790)) return mid(p) < 3150 ? course(g, p, i) : 0;
    if (p === B) return go(p, X, 6) | (p.push ? JUMP : 0) | (!p.ground && p.vy < 0 ? JUMP : 0);
    if (p === T) {
      if (B && p.ground !== B) return !p.ground ? go(p, X, 6) | (p.vy < 0 ? JUMP : 0) : Math.abs(mid(B) - X) > 14 ? 0 : mid(p) < X - 72 || mid(p) > X + 72 ? walk(g, p, X - 60, 900) : go(p, X, 6) | JUMP;
      if (!B && Math.abs(mid(p) - X) > 14) return walk(g, p, X);
      if (p.holds) return p.face < 0 ? RIGHT : Math.abs(p.vx) < 5 && tick(g) ? SING : 0;
      return Math.abs(mid(small) - mid(p)) < 66 && p.ground && small.ground && tick(g) ? SING : 0;
    }
    return p === small ? walk(g, p, X - 58) : walk(g, p, X - 330 - i * 20);
  },
  ark(g, p, i) {
    const L = g.L, o = p.holds;
    if (L.open) return go(p, L.goal.x + 110);
    if (o) {
      if (o.id) return tick(g) ? SING : 0;
      if (g.t - o.heldAt > 2.8 && mid(p) < 1300) return RIGHT | (tick(g) ? SING : 0);   // before it wriggles free
      return mid(p) < 1450 ? walk(g, p, 1475) : p.face < 0 ? RIGHT : tick(g) ? SING : 0;
    }
    const loose = L.things.filter(o => o.inAt === null && !o.by).sort((a, b) => (L.pair(b).inAt !== null) - (L.pair(a).inAt !== null) || Math.abs(mid0(a) - mid(p)) - Math.abs(mid0(b) - mid(p)));
    const target = loose[loose.length > g.crew.length ? 0 : i % Math.max(1, loose.length)];
    return target ? walk(g, p, mid0(target), target.y + target.h) | (close(p, target) && tick(g) ? SING : 0) : 0;
  },
  babel(g, p) {
    const L = g.L, b = L.body?.get(p.id) ?? p, m = L.mats.find(m => m.id === b.id), S = L.solids;
    if (!b.ground) return fly(b);
    if (L.on(m)) return go(b, m.x, 30);
    const side = m.x < 960 || (m.x === 960 && mid(b) < 960) ? 0 : 1, way = [S[0], S[side ? 2 : 1], S[side ? 4 : 3], S[5]], here = way.indexOf(b.ground), want = way.findIndex(s => s.y === m.y);
    if (here < 0) return b.ground.id ? RIGHT | JUMP : go(b, m.x);
    return here === want ? walk(g, b, m.x) : here > want ? go(b, side ? 1900 : 20) : hop(b, way[here], way[here + 1]);
  },
  jonah(g, p, i) {
    const L = g.L, o = p.holds, { ship } = L, l = ship.x, r = l + ship.w, m = l + ship.w / 2, x = mid(p), way = x < m ? -1 : 1, rail = way < 0 ? x - l : r - x, out = way < 0 ? LEFT : RIGHT;
    // whoever stands at the rail of a rolling ship steps back first
    if (rail < 80) return way < 0 ? RIGHT : LEFT;
    if (!p.ground && !o) return fly(p);
    if (L.lot === p.id && !o) return go(p, m, 60);
    if (o) return o.id && L.lot !== o.id ? go(p, m, 200) || (tick(g) ? SING : 0) : out | (rail < 260 && tick(g) ? SING : 0);
    const chosen = g.crew.find(q => q.id === L.lot), loose = L.things.filter(o => !o.by && o.ground).sort((a, b) => Math.abs(mid0(a) - x) - Math.abs(mid0(b) - x));
    const target = chosen ? (chosen.by ? null : i < 3 && chosen) : loose[i % Math.max(1, loose.length)];
    return target ? go(p, Math.max(l + 100, Math.min(r - 100, mid0(target))), 20) | (close(p, target) && tick(g) ? SING : 0) | (p.push ? JUMP : 0) : go(p, m, 200);
  },
  feed(g, p, i) {
    const L = g.L, o = p.holds, rush = [...L.seats].filter(s => s.want).sort((a, b) => a.at - b.at);
    if (o?.id) return tick(g) ? SING : 0;
    if (!o) {
      const food = L.things.filter(o => !o.by && rush.some(s => s.want === o.kind)).sort((a, b) => Math.abs(mid0(a) - mid(p)) - Math.abs(mid0(b) - mid(p))), f = food[i % Math.max(1, food.length)];
      return f ? go(p, mid0(f)) | (close(p, f) && tick(g) ? SING : 0) : go(p, 960 + (i - 3) * 40);
    }
    const s = rush.filter(s => s.want === o.kind)[0]; if (!s) return tick(g) ? SING : 0;
    const from = s.x + (mid(p) < s.x && s.x > 300 || s.x > 1600 ? -1 : 1) * (s.y === 620 ? 130 : 195), face = Math.sign(s.x - from);
    return Math.abs(mid(p) - from) > 14 ? walk(g, p, from) : p.face !== face ? (face < 0 ? LEFT : RIGHT) : p.ground && Math.abs(p.vx) < 5 && tick(g, .5) ? SING : 0;
  },
};

// The ground, two ledges on the left, two on the right and one on top: the way to a place on one of them.
function reach(p, S, x, y) {
  if (!p.ground) return fly(p);
  const r = x < 960 ? 0 : 1, way = [S[0], S[1 + r], S[3 + r], ...(S[5] ? [S[5]] : [])], here = way.indexOf(p.ground), want = way.findIndex(s => Math.abs(s.y - y) < 5 && x > s.x && x < s.x + s.w);
  return here < 0 ? (p.ground.id ? RIGHT | JUMP : go(p, x)) : here === want ? go(p, x) : here > want ? go(p, r ? 1900 : 20) : hop(p, way[here], way[here + 1]);
}
const nearFirst = (list, p) => list.sort((a, b) => Math.abs(mid0(a) - mid(p)) - Math.abs(mid0(b) - mid(p)));

Object.assign(bots, {
  well(g, p, i) {
    const L = g.L, X = L.X, up = !p.ground && p.vy < 0 ? JUMP : 0, wall = p.push ? JUMP : 0;
    if (L.openAt !== null) return 0;
    if (L.gathered) return p.ground && feet(p) < 890 ? LEFT : mid(p) < L.rock.x ? RIGHT : LEFT | wall | up;
    const out = L.things.filter(o => !L.at(o)).sort((a, b) => Math.abs(mid0(b) - X) - Math.abs(mid0(a) - X)), side = out.filter(o => (mid0(o) < X) === (i % 2 === 0)), loose = side.length ? side : out, o = loose[(i >> 1) % Math.max(1, loose.length)];
    if (!o) return Math.abs(mid(p) - X) < L.NEAR + 200 ? (mid(p) < X ? LEFT : RIGHT) | wall | up : 0;
    const s = mid0(o) < X ? -1 : 1, d = (mid(p) - mid0(o)) * s;
    return (d > 30 ? go(p, X) : go(p, mid0(o) + s * 110)) | wall | up | (d < 20 && d > -150 && p.ground ? JUMP : 0);
  },
  grain(g, p, i) {
    const L = g.L, w = L.cart, c = mid0(w); if (root(p) !== w) return walk(g, p, c, w.y);
    const next = L.things.filter(o => !o.gone).sort((a, b) => b.y - a.y)[0], x = L.lean ? L.lean.x : next ? mid0(next) : c, d = x - c;
    return go(p, c + Math.sign(d) * (Math.abs(d) < 40 ? 0 : Math.min(1, .35 + Math.abs(d) / 300)) * w.w * .36, 8);
  },
  manna(g, p, i) {
    const L = g.L, o = p.holds, held = g.crew.filter(q => q.holds?.kind === 'manna').length;
    if (L.day === 7) return 0;
    if (o?.id) return tick(g) ? SING : 0;
    if (o && L.left(p) !== 0) return go(p, L.X, 20) | (!p.ground && p.vy < 0 ? JUMP : 0);
    const free = nearFirst(L.things.filter(o => !o.by && o.ground), p), t = free.includes(p.goal) ? p.goal : p.goal = free[i % Math.max(1, free.length)];
    if (!t || L.full + held >= L.need || L.doneAt !== null || L.left(p) === 0) return go(p, i % 2 ? 1300 + i * 40 : 600 - i * 40);
    return reach(p, L.solids, mid0(t), t.y + t.h) | (close(p, t) && Math.floor(g.t / .1) % g.crew.length === i ? SING : 0);
  },
  gideon(g, p, i) {
    const L = g.L, X = L.X, o = p.holds, q = L.posts[i], jar = o ? null : nearFirst(L.things.filter(o => !o.by && !o.broken), p)[0], to = !q ? 0 : !o ? Math.sign((jar ? mid0(jar) : 0) - mid(p)) : Math.sign((q.y > 800 ? q.x : q.x < X ? 375 : 1545) - mid(p)), ahead = m => (m.x - mid(p)) * to, m = L.watch.find(m => ahead(m) > 0 && ahead(m) < 130);
    if (to && p.ground && feet(p) > 850 && L.watch.some(m => ahead(m) > 0 && ahead(m) < 300) && Math.abs(L.watch[0].x - L.watch[1].x) < 330) return go(p, mid(p) - to * 200);
    if (L.wonAt !== null || !q) return 0;
    if (o?.id) return tick(g) ? SING : 0;
    if (!o) { const t = jar; if (m && p.ground && feet(p) > 850) { p.aim = mid(p) + to * 400; return go(p, p.aim) | JUMP; } if (!p.ground) return fly(p); return t ? reach(p, L.solids, mid0(t), t.y + t.h) | (close(p, t) && tick(g) ? SING : 0) : 0; }
    if (L.at(q) === p) return L.set || L.windowAt !== null ? SING : 0;
    if (m && p.ground && feet(p) > 850) { p.aim = mid(p) + to * 400; return go(p, p.aim) | JUMP; }
    return reach(p, L.solids, q.x, q.y);
  },
  naaman(g, p, i) {
    const L = g.L, n = g.crew.length, up = p.push || (!p.ground && p.vy < 0) ? JUMP : 0;
    if (L.stage !== 'river') return go(p, L.man.x - 60 - i * 20, 14) | up | (L.stage === 'angry' && L.near(p) && !L.spoken.has(p.id) && Math.floor(g.t / .4) % n === i && g.t / .4 % 1 < .1 ? SING : 0);
    const late = L.beatAt === null ? -9 : g.t - L.beatAt;
    return go(p, L.X + (i - (n - 1) / 2) * 44, 10) | up | (L.under !== null || (L.kind === 'hold' ? late > -.03 : Math.abs(late) < .04) ? SING : 0);
  },
  sheep(g, p, i) {
    const L = g.L, o = L.lost, base = g.crew.at(-1), up = !p.ground && p.vy < 0 ? JUMP : 0, x = mid(p);
    if (L.open) return walk(g, p, L.HOME + 110);
    if (!o) {
      const s = L.hide.find(s => !s.open), X = s.y < L.Y ? s.x - 70 : s.x;
      if (x < s.x - 240) return course(g, p, i);
      if (s.y === L.Y) return p === g.crew[0] ? go(p, s.x, 16) | up | (p.push ? JUMP : 0) : go(p, s.x - 100 - i * 10, 16) | up;
      if (p === base) return go(p, X, 5) | up;
      if (p !== g.crew[0]) return go(p, X - 130 - i * 4, 14) | up;
      if (p.ground?.y === s.y) return go(p, s.x);
      if (Math.abs(mid(base) - X) > 10) return go(p, X - 150, 14) | up;
      return p.ground === base ? JUMP | go(p, X + 20, 8) : !p.ground ? go(p, X + (feet(p) < L.Y - 90 ? 20 : 0), 8) | up : x < X - 72 ? RIGHT : go(p, X, 6) | JUMP;
    }
    if (o.by === p) {
      if (x < 5640 && x > 5570 && feet(p) > 800) return p.ground && Math.abs(p.vx) < 5 && p.face > 0 ? (tick(g, .8) ? SING : 0) : p.push ? 0 : x < 5585 ? RIGHT : 0;
      return course(g, p, i);
    }
    if (!o.by) {
      const near = nearFirst(g.crew.filter(q => L.may(q)).map(q => ({ x: q.x, w: PW, q })), { x: mid0(o) - PW / 2 }).slice(0, 2).some(v => v.q === p);
      if (near) return Math.abs(x - mid0(o)) > 160 && x < mid0(o) ? course(g, p, i) : walk(g, p, mid0(o), o.y + o.h) | (close(p, o) && tick(g) ? SING : 0);
      return Math.abs(x - mid0(o)) < 300 || x > mid0(o) ? up : course(g, p, i);
    }
    return x > mid0(o) + 300 ? up : course(g, p, i);
  },
  palm(g, p, i) {
    const L = g.L, o = p.holds, list = L.things.filter(o => !o.by && o.ground?.kind === 'earth').sort((a, b) => a.x - b.x), up = !p.ground && p.vy < 0 ? JUMP : 0;
    if (L.arrivedAt !== null) return 0;
    if (o?.id) return tick(g) ? SING : 0;
    let end = L.colt + 84; const road = new Set(); for (const c of list) if (c.x - 24 <= end && c.x + c.w > end) { end = c.x + c.w; road.add(c); }
    const x = mid(p);
    if (o) {
      const to = end + 85 + L.things.filter(o => o.thrown).length * 165 - 240, d = x - to;   // a throw from standing lands 240 further on
      if (Math.abs(d) < 16) return p.face < 0 ? RIGHT : Math.abs(p.vx) < 5 && p.ground ? (tick(g) ? SING : 0) : 0;
      return go(p, d > 0 ? to - 60 : to, 8) | up | (p.push ? JUMP : 0);
    }
    const behind = L.things.filter(o => !o.by && o.ground && !road.has(o) && (o.x + o.w < L.colt - 62 || o.x > end + 20) ), t = nearFirst(behind, p)[i % Math.max(1, behind.length)];
    return t ? walk(g, p, mid0(t), t.y + t.h) | up | (close(p, t) && Math.abs(mid0(t) - x) < 90 && tick(g) ? SING : 0) : go(p, L.colt - 260 - i * 30, 30);
  },
  tomb: (g, p, i) => (mid(p) > g.L.width - 500 ? go(p, g.L.goal.x + 110) : course(g, p, i)),
  fish(g, p, i) {
    const L = g.L, o = p.holds, b = L.boat, up = !p.ground && p.vy < 0 ? JUMP : 0;
    if (o?.id) return tick(g) ? SING : 0;
    if (L.stage === 'night' || L.stage === 'dawn') {
      if (o) { const right = L.stage === 'dawn' || L.tries === 1; return right ? (mid(p) > b.x + b.w - 190 ? RIGHT | SING : RIGHT) : mid(p) < b.x + 190 ? LEFT | SING : LEFT; }
      if (p === g.crew[0] && !L.net.fixed) return go(p, Math.max(b.x + 60, Math.min(b.x + b.w - 60, mid0(L.net))), 20) | up | (close(p, L.net) && tick(g) ? SING : 0);
      return go(p, b.x + 200 + i * 26, 20) | up;
    }
    if (L.stage === 'row') return go(p, b.x + b.w / 2 + (-(g.t > L.pullAt ? L.pull * .6 : 0) - L.tip * .9) * b.w / 2, 14) | up;
    if (L.landedAt !== null) { const f = nearFirst(L.things.filter(o => !o.by), p)[i % 2]; return o ? RIGHT | (mid(p) > L.FIRE - 480 && tick(g) || g.t - o.heldAt > .6 ? SING : 0) : f ? go(p, mid0(f)) | up | (close(p, f) && tick(g) ? SING : 0) : 0; }
    return go(p, L.SHORE + 90 + i * 60, 14) | up | (p.push ? JUMP : 0) | (L.ashore(p) && L.beat > .15 && L.beat < L.IN - .15 ? SING : 0);
  },
  malta(g, p, i) {
    const L = g.L, S = L.solids.filter(s => s.on && s.kind !== 'deck').sort((a, b) => a.x - b.x), here = root(p), up = !p.ground && p.vy < 0 ? JUMP : 0, raft = L.raft;
    if (!p.ground || !here) return fly(p);
    if (L.safe(p)) return go(p, L.SHORE + 200 + i * 40, 20) | up;
    if (here === raft) return raft.x > raft.x1 - 3 ? (p.aim = L.SHORE + 200, RIGHT) | (mid(p) > raft.x + raft.w - 30 ? JUMP : 0) : go(p, raft.x + raft.w * .55 + i * 26, 10);
    const to = S.find(s => s.x > (here.kind === 'deck' ? 759 : here.x)); if (!to) return RIGHT;
    const from = here.kind === 'deck' ? { x: 0, w: 760 } : here, ahead = g.crew.some(q => q !== p && root(q) === here && mid(q) > mid(p)) && here.kind !== 'earth' ? 1 : 0;
    if (to === raft) return raft.x > raft.x0 + 3 ? 0 : go(p, raft.x + 60 + i * 40);
    const going = g.crew.filter(q => q !== p && !q.ground && q.goal === to).length;
    if (to.kind === 'plank' && (to.n + going >= to.cap || to.y > to.y0 + 20)) return go(p, Math.min(from.x + from.w - 40 - i * 24, from.x + from.w - 14), 10);
    if (mid(p) > L.cam + 1560) return go(p, from.x + from.w / 2, 30);   // nobody can jump out of the picture
    p.goal = to; return hop(p, from, to);
  },
});

function play(g, limit, bot = bots[g.L.key]) {
  const end = g.t + limit;
  g.fails = 0;
  while ((g.phase === 'play' || g.phase === 'lost') && g.t < end) {
    g.crew.forEach((p, i) => { if (p.gone === null) g.input(p.id, bot(g, p, i)); });
    g.step(); if (Math.random() < .03) { g.phoneView('bot1'); void g.task; }   // every text has to exist
    g.fails += g.events.filter(e => e.k === 'lost').length;
    g.events.length = 0;
    for (const p of g.players) assert.ok(Number.isFinite(p.x + p.y) && p.x >= 0 && p.x <= (g.L.width ?? 1920) - PW, 'player left the world');
  }
  return g.phase;
}

for (let level = 0; level < MISSIONS.length; level++) {
  for (let n = 2; n <= 8; n++) {
    test(`${MISSIONS[level].key}: ${n} players can finish`, () => {
      const g = newGame(n, level), from = g.t;
      assert.equal(play(g, 240), 'won');
      if (process.env.TIMES) console.log(`# ${MISSIONS[level].key} ${n}: ${Math.round(g.t - from)} s, ${g.fails} retries`);
    });
  }
}

const HALVES = MISSIONS.filter(m => String(m.make).includes('later')).map(m => m.key);
test('a long mission starts again from halfway, a restart from the menu from the beginning', () => {
  assert.deepEqual(HALVES, ['cord', 'carmel', 'naaman', 'wall', 'feed', 'sheep', 'fish']);
  for (const key of HALVES) {
    for (const n of [2, 3, 5, 8]) { const g = newGame(n, at(key)); g.load(MISSIONS[at(key)], 'play', at(key), 1); assert.equal(play(g, 200), 'won', `${key}, second half, ${n} players`); }
    const g = newGame(3, at(key)); play(g, 200, (g, p, i) => (g.half ? 0 : bots[key](g, p, i))); if (g.phase === 'won') continue;
    assert.equal(g.half, 1, key); g.mark(); g.step(); g.die(g.crew[0], 'fell'); assert.ok(g.phoneView('bot0').hint.endsWith(T.en.fromhalf), key);
    for (let t = 0; t < 3; t += DT) g.step(); assert.equal(g.phase, 'play'); assert.equal(g.half, 1); assert.ok(g.t - g.markAt > 3, 'no notice again'); assert.ok(g.spent > 0);
    g.retry(); assert.equal(g.half, 0); assert.equal(g.spent, 0);
  }
  const g = newGame(2, at('jericho')); g.fail(); for (let t = 0; t < 3; t += DT) g.step(); assert.equal(g.half, 0); assert.equal(g.phoneView('bot0').hint, g.task);
});

test('the rebuilt missions cannot be won by standing still', () => {
  for (const [key, half] of [['naaman', 0], ['wall', 0], ['wall', 1]]) for (const n of [2, 8]) { const g = newGame(n, at(key)); g.load(MISSIONS[at(key)], 'play', at(key), half); for (let t = 0; t < 60 && g.phase === 'play'; t += DT) g.step(); assert.equal(g.phase, 'lost', key); assert.equal(g.why, T.en.m[key].lost); }
  const g = newGame(3, at('fish')); g.L.stage = 'row'; for (let t = 0; t < 30 && g.phase === 'play'; t += DT) g.step(); assert.equal(g.phase, 'lost');
  // Naaman hears nobody when two speak at once
  const h = newGame(3, at('naaman')), { L } = h; h.crew.forEach((p, i) => { p.x = L.man.x + i * 50; }); L.sang(h.crew[0]); L.sang(h.crew[1]); assert.equal(L.spoken.size, 0); assert.equal(L.blame.key, 'talk');
  for (const p of h.crew) { for (let t = 0; t < .5; t += DT) h.step(); p.x = L.man.x; L.sang(p); } h.step(); assert.equal(L.stage, 'walk');
  // the sheep gets too heavy for one person alone
  const s = newGame(2, at('sheep')); s.load(MISSIONS[at('sheep')], 'play', at('sheep'), 1); const o = s.L.lost, p = s.crew[0]; Object.assign(o, { x: p.x + 30, y: p.y + 30 }); s.grab(p); assert.equal(o.by, p); for (let t = 0; t < 12 && o.by; t += DT) s.step(); assert.equal(o.by, null); assert.equal(s.L.may(p), false);
});

test('missions stay finishable when a player leaves for good', () => {
  for (let level = 0; level < MISSIONS.length; level++) {
    for (const quitter of ['bot0', 'bot2']) {
      const g = newGame(3, level);
      play(g, 1);
      g.leave(quitter);
      assert.equal(play(g, 240), 'won', `${MISSIONS[level].key} without ${quitter}`);
      assert.equal(g.crew.length, 2);
    }
  }
});

test('joining: 8 at most, no solo start, latecomers wait, returning phones keep their hero', () => {
  const g = new Game(rng(5));
  g.join('a'); go1(g, 0);
  assert.equal(g.phase, 'lobby');
  g.join('b'); assert.equal(g.start(0), false, 'b is not ready'); go1(g, 0); g.begin();
  assert.equal(g.phase, 'play');
  g.join('c');
  assert.equal(g.crew.length, 2);
  g.start(1); g.begin();
  assert.equal(g.crew.length, 3);
  g.leave('b');
  for (let t = 0; t < 4; t += DT) g.step();
  g.join('b');
  for (let t = 0; t < 8; t += DT) g.step();
  assert.equal(g.players.find(p => p.id === 'b').slot, 1);
  for (const id of 'defgh') assert.ok(g.join(id));
  assert.equal(g.join('i'), false);
  assert.equal(g.phoneView('i').full, true);
});

test('heroes: each has a drawing, a name in both languages and a voice', () => {
  for (const list of [CAST, SCALE, T.en.heroes, T.hu.heroes]) assert.equal(list.length, HEROES);
});

test('heroes: everyone has a different one, and picking skips the taken ones', () => {
  const g = new Game(rng(5));
  for (const id of 'abcdefgh') g.join(id);
  const unique = () => new Set(g.players.map(p => p.who)).size === 8 && g.players.every(p => p.who >= 0 && p.who < HEROES);
  assert.ok(unique());
  for (let i = 0; i < 40; i++) { g.pick('abcdefgh'[i % 8], i % 3 ? 1 : -1); assert.ok(unique()); }
  const before = g.players[0].who;
  go1(g, 0); g.pick('a', 1);
  assert.equal(g.players[0].who, before);
});

test('story page: opens only when everyone is ready', () => {
  const g = new Game(rng(5)), wait = () => { for (let t = 0; t < 40; t += DT) g.step(); };
  g.join('a'); g.join('b'); go1(g, 0); assert.equal(g.phase, 'story'); assert.equal(g.phoneView('a').ready, false);
  g.input('a', JUMP); g.input('b', JUMP); wait(); assert.equal(g.phase, 'story', 'JUMP is not READY');
  g.ready('a'); wait(); assert.equal(g.phase, 'story', 'b has not read it yet'); assert.equal(g.phoneView('a').ready, true);
  g.ready('b'); g.step(); assert.equal(g.phase, 'play');
});

test('story film: comes after every mission, and leads on when somebody skips it, or by itself', () => {
  assert.deepEqual([...FILMED].sort(), MISSIONS.map(m => m.key).sort());
  for (const { key } of MISSIONS) {
    const shape = f => f.map(p => p.length); assert.deepEqual(shape(T.hu.m[key].film), shape(T.en.m[key].film), key); assert.deepEqual(shape(SHOTS[key]), shape(T.en.m[key].film), key);
    for (const lang of [T.en, T.hu]) for (const s of lang.m[key].film.flat()) assert.ok(s.length > 15 && s.length < 131, s);
  }
  const g = new Game(rng(5)); g.join('a'); g.join('b');
  const wait = s => { for (let t = 0; t < s; t += DT) g.step(); }, show = i => { go1(g, i); g.begin(); g.phase = 'film'; g.since = g.t; for (const p of g.players) { p.ready = false; p.pressed = 0; } };
  show(0); for (const id of ['a', 'b']) { g.input(id, JUMP); assert.ok(g.phoneView(id).skip); } wait(2); assert.equal(g.phase, 'film', 'JUMP does not skip');
  g.ready('nobody'); g.ready('b'); wait(2); assert.equal(g.phase, 'film', 'one SKIP is not enough'); assert.equal(g.phoneView('b').hint, '1 of 2 want to skip');
  g.ready('b'); g.ready('a'); wait(1); assert.equal(g.phase, 'film', 'b took it back'); g.ready('b'); g.step(); assert.equal(g.phase, 'story', 'everybody'); assert.equal(g.index, 1); assert.ok(!g.phoneView('a').skip);
  assert.ok(g.players.every(p => !p.ready), 'SKIP is not READY'); show(0); g.ready('a'); g.leave('b'); g.join('c'); g.ready('c'); g.step(); assert.equal(g.phase, 'story', 'a lost phone holds nobody up');
  g.join('b'); g.next(); assert.equal(g.phase, 'story', 'the button on the big screen only ends films');
  g.input('a', 0); g.input('b', 0); show(0); wait(filmTime('ark') - 1); assert.equal(g.phase, 'film');
  wait(1.5); assert.equal(g.phase, 'story');
  show(MISSIONS.length - 1); g.next(); assert.equal(g.phase, 'end');
});

test('story film: the narrator has time for every caption, and so have the readers', () => {
  for (const { key } of MISSIONS) {
    assert.ok(existsSync(`public/voice/${key}.mp3`), key);
    for (const lang of [T.en, T.hu]) lang.m[key].film.forEach((p, i) => p.forEach((s, j) => { const long = SHOTS[key][i][j]; assert.ok(long >= 2 && long < 12 && s.length / long < 18, `${key} ${s} ${long}`); }));
  }
});

test('story film: every picture starts on a clean page', () => {
  const calls = [], c = new Proxy({}, { get: (_, k) => (...a) => { calls.push([k, ...a]); }, set: () => true });
  try { film(c, 'ark', { ...T.en.m.ark, lines: T.en.m.ark.film }, 1); } catch { /* Node has no Path2D: only the first stroke matters */ }
  assert.deepEqual(calls[0], ['fillRect', 0, 0, 1920, 1080]);
});

test('the missions follow the Bible from Noah to Paul', () => {
  assert.equal(MISSIONS.length, 25);
  assert.equal(MISSIONS.map(m => m.key).join(' '), 'ark babel well grain sea manna hands jericho gideon giant cord carmel naaman jonah lions wall shepherds roof feed sheep zacchaeus palm tomb fish malta');
});

test('balance: more people get more to do and more time to do it together', () => {
  const L = (key, n) => newGame(n, at(key)).L;
  assert.deepEqual([2, 3, 4, 6, 8].map(most), [2, 3, 3, 5, 6]); assert.deepEqual([2, 3, 4, 6, 8].map(third), [1, 1, 2, 2, 3]);
  for (const [key, k] of [['grain', 'NEED'], ['shepherds', 'NEED'], ['feed', 'NEED'], ['naaman', 'OK'], ['shepherds', 'LIGHT'], ['cord', 'ROPE']]) assert.ok(L(key, 2)[k] < L(key, 4)[k] || key === 'shepherds' && L(key, 4)[k] === 2, key), assert.ok(L(key, 4)[k] < L(key, 8)[k], key);
  // a big team at the Jordan loses no dip to one hasty finger; two people do
  for (const [n, left] of [[2, 2], [5, 3]]) { const g = newGame(n, at('naaman')); g.load(MISSIONS[at('naaman')], 'play', at('naaman'), 1); Object.assign(g.L, { dips: 3, beatAt: g.t + 2, beat: 2 }); g.L.sang(g.crew[0]); assert.equal(g.L.dips, left); }
  // at Babel the mats of a big team stay lit for a moment, those of a pair do not, and a pair does it twice
  for (const n of [2, 6]) { const g = newGame(n, at('babel')), m = g.L.mats[0]; g.L.swaps = 1; g.L.nextAt = g.t + 99; g.crew[0].x = m.x - 22; g.crew[0].y = m.y - 84; for (let i = 0; i < 40; i++) g.step(); assert.ok(g.L.lit(m)); g.crew[0].x += 200; g.step(); assert.equal(g.L.lit(m), n === 6); }
});

test('Jericho: a word too early costs a round', () => {
  const g = newGame(2, at('jericho'));
  g.L.lap = 3;
  g.input('bot0', SING); g.step();
  assert.equal(g.L.lap, 2);
});

test('grab and throw: friends fly, bump others, and can hop off', () => {
  const g = newGame(3, at('giant')), [a, b, c] = g.crew, wait = s => { for (let t = 0; t < s; t += DT) g.step(); }, tap = (p, bit) => { g.input(p.id, bit); g.step(); g.input(p.id, 0); };
  g.L.actAt = g.t + 99; g.L.stoneAt = g.t + 99; g.L.things = [];
  g.L.smite = () => {}; a.x = 620; b.x = 660; c.x = 1400; wait(.3); a.face = 1;
  tap(a, SING); assert.equal(a.holds, b); assert.equal(b.by, a); wait(.1); assert.equal(feet(b), a.y);
  assert.equal(g.phoneView('bot0').act, T.en.phone.throw);
  wait(.4); tap(b, JUMP); assert.equal(a.holds, null); assert.equal(b.by, null);
  wait(1); a.x = 620; b.x = 660; c.x = 1150; wait(.1); a.face = 1; tap(a, SING); assert.equal(a.holds, b);
  tap(a, SING | RIGHT); assert.ok(b.fly && b.vx > 600);
  wait(1.5); assert.equal(b.fly, false); assert.equal(a.stats.bonk, 1); assert.equal(b.stats.flown, 1); assert.ok(b.x > 900);
});

test('a carrier who leaves lets go, and so does one who is knocked over', () => {
  const g = newGame(3, at('giant')), [a, b] = g.crew;
  a.x = 400; b.x = 430; for (let i = 0; i < 40; i++) g.step();
  g.grab(a); assert.equal(b.by, a); g.remove(a); assert.equal(b.by, null);
  const h = newGame(3, at('giant')), [d, e] = h.crew;
  d.x = 400; e.x = 430; for (let i = 0; i < 40; i++) h.step();
  h.grab(d); h.knock(d, 100, -300); assert.equal(e.by, null); assert.equal(d.holds, null);
});

test('ark: a lonely animal jumps out again', () => {
  const g = newGame(2, at('ark')), o = g.L.things[0];
  o.x = 1600; o.y = 650; for (let t = 0; t < 1; t += DT) g.step(); assert.notEqual(o.inAt, null);
  for (let t = 0; t < g.L.LONELY; t += DT) g.step(); assert.equal(o.inAt, null);
});

test('babel: ten seconds to look, then every phone moves somebody else', () => {
  const g = newGame(4, at('babel')); for (let t = 0; t < 9.5; t += DT) g.step();
  assert.equal(g.L.body, null); for (let t = 0; t < 1; t += DT) g.step();
  assert.equal(new Set(g.L.body.values()).size, 4);
  for (const p of g.crew) assert.notEqual(g.L.body.get(p.id), p);
  g.input('bot0', RIGHT); assert.equal(g.L.body.get('bot0').bits, RIGHT); assert.equal(g.crew[0].bits, 0);
});

test('cord: two in the air cannot climb each other', () => {
  const g = newGame(2, at('cord')), [a, b] = g.crew;
  Object.assign(b, { x: 460, y: 500, vy: 0, ground: null }); Object.assign(a, { x: 460, y: 500 - 84, vy: 0, ground: b });
  g.L.after(DT); assert.equal(g.L.hanging.size, 0);
  for (let t = 0; t < 4; t += DT) { g.input('bot1', JUMP); g.step(); g.input('bot1', 0); g.step(); assert.ok(b.y > -100); }
});

test('friends can not be lifted in mid-air', () => {
  const g = newGame(2, at('giant')), [a, b] = g.crew;
  Object.assign(a, { x: 620, y: 400, ground: null }); Object.assign(b, { x: 650, y: 400, ground: null });
  assert.equal(g.grab(a), false); assert.equal(b.by, null);
});

test('jonah: once the sea is calm, two in the water together both come back', () => {
  const g = newGame(3, at('jonah')), L = g.L, [a, b] = g.crew; L.things = []; L.calmAt = g.t + 3;
  Object.assign(a, { x: 200, y: 900 }); Object.assign(b, { x: 190, y: 900 });
  for (let t = 0; t < 3; t += DT) g.step();
  for (const p of [a, b]) assert.ok(!p.fly && p.x > 380, `${p.x},${p.y}`);
});

test('sea: only the staff opens it, only a whole team closes it, and the chariots catch the slow', () => {
  const g = newGame(2, at('sea')), L = g.L, [a, b] = g.crew, wait = s => { for (let t = 0; t < s; t += DT) g.step(); };
  a.x = b.x = L.A - 100; wait(1.5); assert.equal(L.partedAt, null);
  g.input('bot1', RIGHT); wait(1); g.input('bot1', 0); assert.ok(b.x < L.A);   // the water is a wall
  a.x = 325; wait(.2); g.input('bot0', SING); g.step(); g.input('bot0', 0); assert.equal(L.staff.by, a);
  a.x = L.A - 100; wait(1.2); assert.notEqual(L.partedAt, null);
  a.x = L.B + 200; wait(1.5); assert.equal(L.closedAt, null);
  a.x = L.B + 150; b.x = L.B + 200; g.follow(0, true); wait(1.5); assert.notEqual(L.closedAt, null);
  const h = newGame(2, at('sea')); Object.assign(h.L, { partedAt: h.t, chaseAt: h.t }); h.L.shut.on = false; for (let t = 0; t < 12 && h.phase === 'play'; t += DT) h.step(); assert.equal(h.phase, 'lost');
});

test('Goliath: the shield is down only after a blow, and only a smooth stone on the forehead counts', () => {
  const shoot = (kind, bare, vx = 760) => {
    const g = newGame(2, at('giant')), L = g.L; g.crew.forEach(p => { p.x = 300; }); Object.assign(L, { face: -1, sling: true, left: 3, actAt: g.t + 99, openTill: bare ? g.t + 9 : -9 });
    L.things.push({ kind, x: vx > 0 ? L.X - 190 : L.X + 160, y: L.TOP - 60, w: 30, h: 26, vx, vy: -160, by: null, from: g.crew[0], ground: null, hard: true, thrown: true, freeAt: g.t, born: g.t, home: [0, 0] });
    for (let t = 0; t < 1; t += DT) g.step(); return L.fellAt !== null;
  };
  assert.equal(shoot('pebble', true), true); assert.equal(shoot('pebble', false), false); assert.equal(shoot('stone', true), false); assert.equal(shoot('pebble', true, -760), false);
});

test('lions: moving while they look starts the mission again, standing still does not', () => {
  const g = newGame(2, at('lions')), [a, b] = g.crew;
  a.x = b.x = 620; for (let i = 0; i < 60; i++) g.step();
  g.L.mood = 'awake'; g.L.awakeAt = g.t; g.L.nextAt = g.t + 2;
  for (let i = 0; i < 60; i++) g.step(); assert.equal(g.phase, 'play');
  g.input('bot0', RIGHT); for (let i = 0; i < 60; i++) g.step(); g.input('bot0', 0);
  assert.equal(g.phase, 'lost'); assert.equal(g.L.blame.who, a.who); assert.equal(g.why, 'Noah moved!');
});

test('lions: a song wakes them, and singing while they look starts the mission again', () => {
  const g = newGame(2, at('lions')), [a, b] = g.crew, song = () => { g.input('bot0', SING); g.step(); g.input('bot0', 0); };
  a.x = 200; b.x = 500; for (let i = 0; i < 60; i++) g.step(); assert.equal(g.L.mood, 'sleep');
  song(); g.step(); g.step(); assert.equal(g.L.mood, 'stir'); song(); assert.equal(g.phase, 'play');
  while (g.L.mood === 'stir') g.step(); for (let i = 0; i < 30; i++) g.step(); song();
  assert.equal(g.phase, 'lost'); assert.equal(g.L.blame.who, a.who); assert.equal(g.why, 'Noah sang!');
});

test('jonah: whoever jumps starts the mission again, but the chosen one who is thrown calms the sea', () => {
  let g = newGame(3, at('jonah')), { L } = g, [a, b] = g.crew; L.round = 2; L.things = []; L.lot = b.id;
  b.x = 200; b.y = 940; g.step(); assert.equal(L.calmAt, null); assert.equal(g.phase, 'lost'); assert.equal(L.blame.key, 'alone');
  g = newGame(3, at('jonah')); ({ L } = g); [a, b] = g.crew; L.round = 2; L.things = [];
  L.lot = b.id; b.from = a; b.fly = true; b.x = 200; b.y = 940; g.step(); assert.notEqual(L.calmAt, null); assert.equal(g.phase, 'play');
  for (let t = 0; t < 4; t += DT) g.step(); assert.equal(g.phase, 'won');
});

test('jonah: the lot falls once, after the last load', () => {
  const g = newGame(3, at('jonah')), L = g.L;
  for (const round of [0, 1, 2]) { assert.equal(L.round, round); assert.equal(L.lot, null); for (const o of L.things) o.y = 1200; g.step(); }
  assert.ok(g.crew.some(p => p.id === L.lot));
});

test('lobby: a phone says ready and takes it back, but does not start the game', () => {
  const g = new Game(rng(5)); g.join('a'); g.join('b');
  g.ready('a'); g.ready('b'); g.input('a', JUMP); for (let t = 0; t < 2; t += DT) g.step(); assert.equal(g.phase, 'lobby');
  assert.equal(g.phoneView('a').ready, true); g.ready('a'); assert.equal(g.phoneView('a').ready, false);
  go1(g, 0); g.toLobby(); assert.equal(g.phoneView('a').ready, false);
});

test('a big stone does not wait for whoever is across already', () => {
  const g = newGame(2, at('jericho')), [a, b] = g.crew, s = g.L.solids.findLast(s => s.kind === 'stone');
  a.x = b.x = s.x - 300; for (let i = 0; i < 30; i++) g.step(); assert.equal(s.want, 2);
  b.x = s.x + s.w + 300; g.step(); assert.equal(s.want, 1);
});

test('cord: a short tap is a full climb', () => {
  const g = newGame(2, at('cord')), [a, b] = g.crew; for (let i = 0; i < 60; i++) g.step();
  Object.assign(a, { x: 380, y: 816, ground: null }); Object.assign(b, { x: 470, y: 950, ground: null, vy: 0 });
  for (let i = 0; i < 200 && !g.L.hanging.has('bot1'); i++) g.step(); const low = b.y;
  g.input('bot1', JUMP); g.step(); g.input('bot1', 0); let top = low; for (let i = 0; i < 80; i++) { g.step(); top = Math.min(top, b.y); } assert.ok(low - top > 150, `${low} ${top}`);
});

test('shepherds: the lamp is never left behind', () => {
  const g = newGame(2, at('shepherds')); g.crew.forEach(p => { p.x = 2800; }); for (let t = 0; t < 1; t += DT) g.step();
  assert.ok(Math.abs(g.L.lamp.x - g.crew[0].x) < 300);
});

test('Jericho: the ark needs somebody at both ends, and falls when all shout together', () => {
  const g = newGame(2, at('jericho')), L = g.L, [a, b] = g.crew, o = L.ark;
  a.x = o.x - 200; b.x = o.x - 150; for (let i = 0; i < 120; i++) g.step(); assert.equal(o.up, false);
  b.x = o.x + 150; for (let i = 0; i < 60; i++) g.step(); assert.equal(o.up, true);
  L.lap = 7; g.input('bot0', SING); for (let t = 0; t < 1; t += DT) g.step(); g.input('bot0', 0); assert.ok(!L.open);
  for (const p of g.crew) g.input(p.id, SING); g.step(); assert.equal(L.open, true);
});

test('feeding: right food counts, wrong food flies back', () => {
  const g = newGame(2, at('feed')), L = g.L, s = L.seats[0];
  const give = kind => { const o = { kind, x: s.x - 22, y: s.y - 60, w: 44, h: 30, vx: 0, vy: 0, by: null, from: g.crew[0], thrown: true, freeAt: g.t, born: g.t, home: [0, 0] }; L.things.push(o); L.after(DT); return o; };
  s.want = 'fish'; s.at = g.t; const no = give('bread'); assert.equal(L.fed, 0); assert.ok(no.vy < 0 && no.hard);
  give('fish'); assert.equal(L.fed, 1); assert.equal(s.want, null);
});

test('a fall or a guard starts the mission again for everybody, with the name of who it was', () => {
  for (const key of ['sea', 'jericho', 'cord', 'jonah', 'lions', 'wall', 'shepherds', 'roof', 'sheep', 'tomb', 'fish', 'malta']) {
    const g = newGame(3, at(key)), { L } = g, b = g.crew[1]; g.step();
    b.ground = null; b.y = 1500; g.step();
    assert.equal(g.phase, 'lost', key); assert.equal(g.why, `${T.en.heroes[b.who][0]} fell!`); assert.equal(g.phoneView('bot0').hint, g.why);
    for (let t = 0; t < 3; t += DT) g.step();
    assert.equal(g.phase, 'play'); assert.notEqual(g.L, L); assert.equal(b.stats.splash, 1, 'the prizes count every try');
  }
  const g = newGame(2, at('gideon')); g.step(); g.crew[0].x = 678; g.step(); assert.equal(g.phase, 'lost'); assert.equal(g.L.blame.key, 'seen');
});

test('a phone that has lost its connection does not start the mission again', () => {
  const g = newGame(3, at('wall')), b = g.crew[1]; g.step(); g.leave('bot1'); b.ground = null; b.y = 1500; g.step();
  assert.equal(g.phase, 'play'); assert.ok(b.y < 900);
});

test('every mission that can be lost without a culprit says why', () => {
  const source = readFileSync(new URL('./public/missions.js', import.meta.url), 'utf8').split(/^function /m);
  for (const { key } of MISSIONS) if (source.find(s => s.startsWith(`${key}(`)).includes('g.fail()')) for (const lang of ['en', 'hu']) assert.ok(T[lang].m[key].lost, `${lang} ${key}`);
});

test('prizes: at most three, each for somebody else', () => {
  const g = newGame(4, at('ark')); g.crew[0].stats = { flown: 3, splash: 9, bonk: 2 }; g.crew[1].stats = { bonk: 1 };
  const won = g.judge(); assert.ok(won.length <= 3); assert.equal(new Set(won.map(w => w.who)).size, won.length); assert.equal(won[0].k, 'flown');
});

test('both languages have the same texts, with the same blanks', () => {
  const flat = (o, at = '') => Object.entries(o).flatMap(([k, v]) => (typeof v === 'string' ? [`${at}${k} ${[...new Set(v.match(/\{\w+\}/g))].sort()}`] : flat(v, `${at}${k}.`)));
  assert.deepEqual(flat(T.hu), flat(T.en));
  assert.equal(T.en.heroes.length, HEROES);
});

test('all music and all sounds are there', () => {
  for (const key of [...MISSIONS.map(m => m.key), 'lobby', 'end', ...readFileSync('public/host.js', 'utf8').match(/QUIET = \{([^}]+)/)[1].match(/quiet\w+/g)]) assert.ok(existsSync(`public/music/${key}.mp3`), `${key}: build/music.py`);
  const SFX = readFileSync('public/sound.js', 'utf8').match(/SFX = '([^']+)'/)[1].split(' ');   // not imported: its timer would never let the tests end
  for (const k of SFX) assert.ok(existsSync(`public/sfx/${k}.mp3`), k); assert.equal(readdirSync('public/sfx').length, SFX.length);
});

test('a tap shorter than one step still jumps', () => {
  const g = new Game(rng(5));
  g.join('a');
  for (let i = 0; i < 60; i++) g.step();
  g.input('a', JUMP); g.input('a', 0); g.step();
  assert.ok(g.players[0].vy < 0);
});

test('server relays phones to the big screen and refuses strangers', async () => {
  const s = await startServer(4900);
  const url = `ws://127.0.0.1:${s.port}`;
  const open = (path, opt) => new Promise((ok, no) => {
    const ws = new WebSocket(url + path, opt);
    ws.log = []; ws.on('message', m => ws.log.push(JSON.parse(m)));
    ws.on('open', () => ok(ws)); ws.on('error', no);
  });
  const until = async f => { for (let i = 0; i < 100 && !f(); i++) await new Promise(r => setTimeout(r, 10)); assert.ok(f()); };
  try {
    const host = await open('/ws-host'), phone = await open('/ws?id=abcdefgh1');
    phone.send('not json'); phone.send('null'); phone.send(JSON.stringify({ t: 'in', b: 'x' }));
    phone.send(JSON.stringify({ t: 'in', b: 255 }));
    await until(() => host.log.length >= 2);
    assert.deepEqual(host.log, [{ t: 'join', id: 'abcdefgh1' }, { t: 'in', id: 'abcdefgh1', b: 15 }]);
    phone.send(JSON.stringify({ t: 'menu' }));
    await until(() => host.log.at(-1).t === 'menu');
    host.send(JSON.stringify({ id: 'abcdefgh1', m: { title: 'hi' } }));
    await until(() => phone.log.length);
    assert.deepEqual(phone.log, [{ title: 'hi' }]);
    phone.close();
    await until(() => host.log.at(-1).t === 'leave');
    await assert.rejects(open('/ws-host', { origin: 'http://evil.example' }));
    await assert.rejects(open('/ws?id=NOPE'));
    // Everything the two pages ask for must be on the server's list.
    const files = [...readdirSync('public').filter(f => /\.(js|mp3|ttf)$/.test(f)), ...['voice', 'music'].flatMap(d => readdirSync(`public/${d}`).map(f => `${d}/${f}`))];
    for (const f of files) assert.equal((await fetch(`http://127.0.0.1:${s.port}/${f}`)).status, 200, f);
    assert.equal((await fetch(`http://127.0.0.1:${s.port}/server.js`)).status, 404);
    assert.equal((await fetch(`http://127.0.0.1:${s.port}/..%2fserver.js`)).status, 404);
    const [lan] = lanAddresses();
    if (lan) {   // two tabs on one phone are one player, and the second one takes over
      const tab = id => new Promise((ok, no) => { const w = new WebSocket(`ws://${lan}:${s.port}/ws?id=${id}`); w.on('open', () => ok(w)); w.on('error', no); w.on('close', c => { w.code = c; }); });
      const one = await tab('phonetab1'), two = await tab('phonetab2'); await until(() => one.code);
      assert.equal(one.code, 4000); two.send(JSON.stringify({ t: 'ready' })); await until(() => host.log.at(-1).t === 'ready');
      assert.deepEqual(host.log.at(-1), { t: 'ready', id: 'phonetab1' }); assert.ok(!host.log.some(m => m.id === 'phonetab2')); two.close();
    }
    if (lan) await assert.rejects(new Promise((ok, no) => { const w = new WebSocket(`ws://${lan}:${s.port}/ws-host`); w.on('open', ok); w.on('error', no); }));
  } finally { s.close(); }
});

test('wifi address wins over virtual adapters', () => {
  const a = (address, internal = false) => [{ family: 'IPv4', address, internal }];
  assert.deepEqual(lanAddresses({ lo0: a('127.0.0.1', true), utun3: a('10.8.0.2'), 'vEthernet (WSL)': a('192.168.99.1'), en0: a('10.0.0.5'), en5: a('169.254.1.1') }), ['10.0.0.5', '192.168.99.1', '10.8.0.2']);
});
