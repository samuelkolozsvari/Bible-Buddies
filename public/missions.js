// The missions, in the order of the Bible. Each function builds one level: its ground, its toy, and when it is solved. No drawing here.
import { W, H, PW, PH, LEFT, RIGHT, SING, clamp, cx, cy, feet, solid, earth, shelf, block, thing, spread, holding, headed, nearest, shuffle, roam, all, half, most, third, grow, stone, door, lift, ferry, plate, wagon, plank, root, load, carry } from './kit.js';

const home = g => g.crew.forEach(p => { p.home = true; });
const pit = (x, y, w = 210) => solid('pit', x, y + 230, w, 600);   // fits one big stone, 190 wide and 230 high
const boulder = (x, y, need) => stone(x, y, 190, 230, need);

export function lobby(g) {
  const L = {
    key: 'lobby', solids: [earth(0, 985, W), shelf(1480, 855, 220)], spawn: spread(330, 108, 985),
    things: [thing('animal', 1590, 855, 56, 50, { animal: 0, shy: 0 }), thing('animal', 1800, 985, 56, 50, { animal: 0, shy: 0 })],
    after() { L.things.forEach(o => roam(g, o)); },
  };
  return L;
}

// Genesis 6-8. Catch the animals and throw them over the side of the ark. One without its partner gets lonely and jumps out.
function ark(g) {
  const k = 2 + g.crew.length, TIME = 85, RIM = 750, hull = solid('hull', 1520, RIM, 400, 150);
  const L = {
    solids: [earth(0, 900, W), shelf(230, 770, 230), shelf(780, 770, 230), hull], RIM, LONELY: grow(g, 14, 10), spawn: spread(560, 50, 900), goal: { kind: 'ark', x: 1660, y: 900 }, flood: 1090,
    things: Array.from({ length: k * 2 }, (_, i) => thing('animal', 120 + (i * 379) % 1180, 900, 56, 50, { animal: i >> 1, shy: [130, 150, 90, 160, 120, 50, 190, 170, 140, 110][i >> 1], inAt: null })),
    may: (p, o) => cx(o) < hull.x,   // over the ark it is on its way in
    pair: o => L.things.find(q => q !== o && q.animal === o.animal),
    task: () => (L.open ? ['go'] : ['find', { n: L.things.filter(o => o.inAt !== null && L.pair(o).inAt !== null).length / 2, of: k }]),
    after(dt) {
      for (const o of L.things) {
        if (o.inAt !== null) {
          if (L.pair(o).inAt === null && g.t - o.inAt > L.LONELY) { Object.assign(o, { inAt: null, fixed: false, x: 1440, y: 560, vx: -320, vy: -520 }); g.emit('wrong', 1500, 620); }
          continue;
        }
        if (o.by && g.t - o.heldAt > 4) { const p = o.by; g.release(o); o.vx = -p.face * 260; o.vy = -520; g.emit('ouch', cx(o), o.y, p.who); }   // wriggles free
        else if (o.ground === hull) {
          Object.assign(o, { inAt: g.t, fixed: true }); g.emit('bloom', cx(o), o.y);
          if (L.pair(o).inAt !== null) g.emit('bell', cx(o), o.y);
        } else roam(g, o);
      }
      if (!L.open && L.things.every(o => o.inAt !== null)) { L.open = true; hull.on = false; }
      L.flood -= 190 / TIME * dt;
      if (L.flood < 900) g.fail();
    },
  };
  return L;
}

// Genesis 11. Every few seconds the phones trade heroes. Get everybody onto their own mat at the same moment.
function babel(g) {
  const spots = [[350, 770], [1570, 770], [620, 640], [1300, 640], [960, 510], [120, 900], [1800, 900], [960, 900]], EVERY = 10, few = g.crew.length < 4, ROUNDS = few ? 2 : 1, KEEP = few ? 0 : (g.crew.length - 3) * 1.2;   // two or three do it twice; for more, a mat stays lit for a moment
  const mix = () => {
    // The first time, and for the second round, the mats fly off to new places as well.
    if (L.fly) { const n = L.mats.length, far = L.done ? spots.slice(4, 4 + n) : n > 4 ? [...spots.slice(1), spots[0]].slice(0, n) : spots.slice(8 - n); L.mats.forEach((m, i) => { [m.x, m.y] = far[i]; m.till = -9; }); L.fly = false; }
    const ids = shuffle([...g.crew], g.rnd);
    L.body = new Map(ids.map((p, i) => [p.id, ids[(i + 1) % ids.length]]));
    g.crew.forEach(p => { p.bits = p.pressed = 0; }); g.crew.forEach(p => { L.body.get(p.id).bits = p.raw ?? 0; });
    L.swaps++; L.nextAt = g.t + EVERY; g.emit('swap'); g.emit('fall', 960, 400);
  };
  const L = {
    solids: [earth(0, 900, W), shelf(230, 770, 240), shelf(1450, 770, 240), shelf(510, 640, 230), shelf(1180, 640, 230), shelf(850, 510, 220)],
    spawn: spread(960 - g.crew.length * 30, 60, 900), mats: g.crew.map((p, i) => ({ id: p.id, who: p.who, x: spots[i][0], y: spots[i][1], till: -9 })),
    swaps: 0, done: 0, fly: true, EVERY, nextAt: g.t + EVERY, heldFor: 0, body: null,
    on: m => { const p = g.crew.find(p => p.id === m.id); return !!p?.ground && Math.abs(cx(p) - m.x) < 62 && Math.abs(p.y + PH - m.y) < 6; },
    lit: m => L.on(m) || g.t < m.till,
    drop(id) { L.mats = L.mats.filter(m => m.id !== id); if (L.body) mix(); },
    task: () => (L.swaps ? ['mats', { n: L.mats.filter(L.lit).length, of: L.mats.length }] : ['first']),
    secret: () => [L.swaps ? 'who' : 'mine'],
    after(dt) {
      if (g.t > L.nextAt) mix();
      if (L.swaps) for (const m of L.mats) if (L.on(m)) m.till = g.t + KEEP;
      L.heldFor = L.swaps && L.mats.every(L.lit) ? L.heldFor + dt : 0;
      if (L.heldFor > .8 && ++L.done < ROUNDS) { L.heldFor = 0; L.fly = true; g.emit('bell', 960, 400); mix(); }
      else if (L.heldFor > .8) { L.body = null; L.open = true; g.crew.forEach(p => { p.home = true; }); }
    },
  };
  return L;
}

// Genesis 29. Bring all the sheep to the well; only then is the great stone rolled away. They run from whoever comes too close.
function well(g) {
  const X = 960, NEAR = grow(g, 330, 430), k = 2 + Math.floor(g.crew.length / 3), rock = stone(X - 85, 900, 170, 120, most);
  const flock = f => Array.from({ length: k }, (_, i) => thing('animal', (i + f) % 2 ? 1740 - i * 45 : 180 + i * 45, 900, 56, 50, { animal: 0, shy: 145 + (i * 37 + f * 23) % 65 }));
  const L = {
    solids: [earth(0, 900, W), rock], X, NEAR, rock, flocks: 1, together: 0, gathered: false, openAt: null, spawn: spread(X - g.crew.length * 30, 60, 760), may: () => false,
    things: flock(0),
    at: o => Math.abs(cx(o) - X) < NEAR,
    task: () => (L.openAt !== null ? ['drink'] : L.gathered ? ['roll'] : ['herd', { n: L.things.filter(L.at).length, of: k * L.flocks, f: L.flocks }]),
    after(dt) {
      if (L.openAt !== null) { L.things.forEach((o, i) => { const to = X + (i - (L.things.length - 1) / 2) * 50; o.walk = Math.abs(cx(o) - to) > 8 ? Math.sign(to - cx(o)) * 150 : 0; }); if (g.t - L.openAt > 3.2) home(g); return; }
      for (const o of L.things) {
        const p = nearest(g, o), d = p ? cx(o) - cx(p) : 999;
        if (L.gathered) o.walk = 0;
        else if (Math.abs(d) < 165) o.walk = Math.sign(d || 1) * o.shy;
        else o.walk = L.at(o) ? (Math.abs(cx(o) - X) > 190 ? Math.sign(X - cx(o)) * 70 : 0) : Math.sin(g.t * .7 + o.shy) * 34;
        // there is always room to walk around behind them
        if (o.x < 140) { o.x = 140; o.walk = Math.max(0, o.walk); } else if (o.x > W - 196) { o.x = W - 196; o.walk = Math.min(0, o.walk); }
      }
      if (!L.gathered) { L.together = L.things.every(L.at) ? L.together + dt : 0; rock.fixed = true; if (L.together > .6 && L.flocks < 3) { L.things.push(...flock(L.flocks++)); L.together = 0; g.emit('swap'); } else if (L.together > .6) { L.gathered = true; rock.fixed = false; g.emit('lift', X, 760); } }
      else if (Math.abs(cx(rock) - X) > 190) { rock.fixed = true; rock.dx = 0; L.openAt = g.t; g.emit('part', X, 880); g.emit('bell', X, 800); }
    },
  };
  return L;
}

// Genesis 41. Seven full years: everybody on one wagon that rolls to the side they lean to. Then seven lean years to share it out.
function grain(g) {
  const w = 170 + g.crew.length * 46, YEAR = 7, NEED = Math.round(grow(g, 13, 20)), cart = wagon(W / 2 - w / 2, 800, w, 60, W - 60 - w), X = () => cx(cart);
  const L = {
    solids: [earth(0, 900, W), cart], cart, YEAR, NEED, things: [], stored: 0, given: 0, fed: [], dropAt: g.t + 2, lastX: W / 2, lean: null, from: g.t + 1, spawn: spread(W / 2 - g.crew.length * 23, 46, 800),
    get year() { return L.lean ? Math.min(7, L.given + 1) : Math.min(7, 1 + Math.max(0, Math.floor((g.t - L.from) / YEAR))); },
    task: () => (L.given >= 7 ? ['go'] : L.lean ? ['share', { y: L.year }] : ['full', { y: L.year, n: L.stored, of: NEED }]),
    secret: p => (root(p) === cart ? null : ['on']),
    after(dt) {
      if (L.given >= 7) { if (g.t - L.lean.at > 1.6) home(g); return; }
      if (!L.lean) {
        const over = g.t - L.from > YEAR * 7;
        if (!over && g.t > L.dropAt) {
          L.dropAt = g.t + grow(g, 2.4, 1.75); const d = 260 + g.rnd() * 380, x = L.lastX + (L.lastX > 1400 ? -d : L.lastX < 520 ? d : g.rnd() < .5 ? d : -d); L.lastX = x;
          L.things.push(thing('sheaf', x, 250, 50, 62, { fixed: true, born: g.t }));
        }
        for (const o of L.things) {
          if (g.t - o.born < 1) continue;   // the reaper lifts it up first
          o.y += 300 * dt;
          if (o.y + o.h > cart.y - 10 && o.y + o.h < cart.y + 40 && Math.abs(cx(o) - X()) < w / 2 + 18) { o.gone = true; L.stored++; g.emit('bloom', cx(o), cart.y - 30, g.crew[0].who); }
          else if (o.y > 850) { o.gone = true; g.emit('wrong', cx(o), 880); }
        }
        L.things = L.things.filter(o => !o.gone);
        if (over && !L.things.length) { if (L.stored < NEED) return g.fail(); L.lean = { x: X() < W / 2 ? 1560 : 360, k: 0, at: g.t }; g.emit('swap'); }
        return;
      }
      const m = L.lean; m.k = clamp(m.k + (Math.abs(X() - m.x) < 105 ? 1 / .8 : -1) * dt, 0, 1);
      if (m.k === 1) { L.given++; L.stored--; L.fed.push(m.x); g.emit('bell', m.x, 780); const d = 420 + g.rnd() * 560; L.lean = { x: m.x > W / 2 ? Math.max(330, m.x - d) : Math.min(1590, m.x + d), k: 0, at: g.t }; }
    },
  };
  return L;
}

// Exodus 14. Raise the staff and the sea opens; bring it across with the chariots behind you; raise it again and the sea comes back.
function sea(g) {
  const A = 520, B = 5000, Y = 880, bed = (x, w, y = Y) => earth(x, y, w, 'bed'), staff = thing('staff', 330, Y, 16, 76, { light: true });
  const shut = solid('sea', A, 0, 90, Y);
  const L = {
    width: 5760, A, B, Y, staff, things: [staff], shut, partedAt: null, closedAt: null, hold: 0, chase: -420, chaseAt: Infinity,
    solids: [earth(0, Y, A), bed(A, 980), pit(1500, Y), bed(1710, 990), bed(2700, 380, Y - 205), bed(3080, 420), bed(3680, 570), pit(4250, Y), bed(4460, B - 4460), earth(B, Y, 760),
      block(960, Y, 64, 64), block(2130, Y, 64, 70), block(3860, Y, 64, 70), boulder(1290, Y, half), stone(2830, Y - 205, 100, 102, 1), boulder(4020, Y, most), shut],
    spawn: spread(40, 34, Y),
    get over() { return L.partedAt !== null && g.crew.every(p => cx(p) > B + 20); },
    task: () => [L.closedAt !== null ? 'go' : L.partedAt === null ? (staff.by ? 'open' : 'take') : L.over ? 'close' : 'run'],
    secret: p => (staff.by === p ? ['hold'] : null),
    after(dt) {
      if (L.closedAt !== null) { if (g.t - L.closedAt > 3) home(g); return; }
      const p = staff.by, edge = p && p.ground && (L.partedAt === null ? cx(p) > A - 190 : L.over && cx(p) < B + 330);
      L.hold = edge ? L.hold + dt : 0;
      if (L.hold > .8) {
        L.hold = 0; g.emit('part', cx(p), Y);
        if (L.partedAt === null) { L.partedAt = g.t; L.chaseAt = g.t + 7; shut.on = false; } else { L.closedAt = g.t; g.emit('fall', B - 500, 700); return; }
      }
      if (g.t > L.chaseAt) L.chase = Math.min(L.chase + grow(g, 78, 64) * dt, L.over ? B - 160 : Infinity);
      if (!L.over && g.crew.some(p => cx(p) < L.chase)) g.fail();
      if (!staff.by && cx(staff) < L.chase + 60) { const q = nearest(g, staff); if (q) Object.assign(staff, { x: q.x, y: q.y - 200, vx: 0, vy: 0 }); }   // the staff is never lost
    },
  };
  return L;
}

// Exodus 16. One omer for each of you and nothing kept back; what lies in the sun melts. On the sixth day two for everybody; on the seventh day, rest.
function manna(g) {
  const X = 960, spots = [[300, 770], [380, 770], [460, 770], [600, 640], [680, 640], [1240, 640], [1320, 640], [1460, 770], [1540, 770], [1620, 770], [120, 900], [260, 900], [420, 900], [580, 900], [1340, 900], [1500, 900], [1660, 900], [1800, 900], [720, 900], [1200, 900]].filter(([x]) => g.crew.length > 3 || Math.abs(x - 960) > 340);   // two or three have further to go
  const morning = () => {
    Object.assign(L, { full: 0, dayAt: g.t, doneAt: null, still: 0 }); L.brought.clear(); L.things.forEach(o => { if (o.by) g.release(o); });
    const k = Math.min(spots.length, L.need + (L.day === 2 ? 3 : g.crew.length < 4 ? 2 : 1));
    L.things = L.day === 7 ? [] : shuffle([...spots], g.rnd).slice(0, k).map(([x, y], i) => thing('manna', x, y, 40, 26, { light: true, meltAt: L.day === 2 ? g.t + L.noon * (.3 + .7 * i / k) : Infinity }));
  };
  const L = {
    solids: [earth(0, 900, W), shelf(260, 770, 240), shelf(1420, 770, 240), shelf(560, 640, 200), shelf(1160, 640, 200)], X, day: 1, full: 0, dayAt: g.t, doneAt: null, still: 0, REST: grow(g, 5, 3.5), things: [], brought: new Map(), spawn: spread(X - g.crew.length * 32, 64, 900),
    get need() { return g.crew.length * (L.day === 6 ? 2 : 1); }, get noon() { return grow(g, 13, 20) + L.need * 1.5; },
    // the third, fourth and fifth day go by while everybody watches
    get shown() { return L.day === 2 && L.doneAt !== null && !L.again ? clamp(2 + Math.floor((g.t - L.doneAt - .6) / .7), 2, 5) : L.day; },
    left: p => (L.day === 6 && L.doneAt === null ? 2 - (L.brought.get(p.id) ?? 0) : null),
    task: () => (L.day === 7 ? ['rest'] : L.shown > L.day ? ['pass', { d: L.shown }] : L.doneAt !== null ? [L.again ? 'again' : 'enough'] : [{ 1: 'gather', 2: 'melt', 6: 'double' }[L.day], { n: L.full, of: L.need }]),
    secret: p => (L.day < 7 && L.doneAt === null ? (L.left(p) === 0 ? ['help'] : p.holds?.kind === 'manna' ? ['have'] : null) : null),
    after(dt) {
      if (L.day === 7) {
        const p = g.t - L.dayAt > 1.2 && g.crew.find(p => !p.by && (!p.ground || Math.abs(p.vx) > 30));
        if (p) { if (L.still > .4) { g.blame(p, 'moved'); g.emit('wrong', cx(p), p.y, p.who); } L.still = 0; } else if (g.t - L.dayAt > 1.2) L.still += dt;
        if (L.still > L.REST) home(g);
        return;
      }
      if (L.doneAt !== null) { if (g.t - L.doneAt > (L.day === 2 && !L.again ? 3.4 : 1.5)) { if (!L.again) L.day = { 1: 2, 2: 6, 6: 7 }[L.day]; L.again = false; morning(); g.emit('page2'); } return; }
      for (const o of L.things) if (Math.abs(cx(o) - X) < 62 && cy(o) > 720 && L.full < L.need && g.t > (o.noAt ?? 0)) {
        const p = o.by ?? o.from; if (o.by) g.release(o);
        // on the sixth day it is two for each: nobody can bring the bread of the others
        if (L.day === 6 && p && L.left(p) < 1) { Object.assign(o, { noAt: g.t + 1, vx: (cx(o) < X ? -1 : 1) * 300, vy: -480 }); g.emit('wrong', X, 780); continue; }
        if (p) L.brought.set(p.id, (L.brought.get(p.id) ?? 0) + 1);
        o.gone = true; L.full++; g.stat(o.from, 'aim'); g.emit('bell', X, 800, p?.who);
      }
      for (const o of L.things) if (!o.by && o.ground && g.t > o.meltAt) o.gone = true;
      L.things = L.things.filter(o => !o.gone);
      if (L.full >= L.need) {
        const greedy = g.crew.find(p => p.holds?.kind === 'manna'); L.doneAt = g.t;
        // what is kept until the morning is full of worms, and the day begins again
        if (greedy) { L.again = true; greedy.holds.worms = true; g.blame(greedy, 'kept'); g.emit('wrong', cx(greedy), greedy.y, greedy.who); } else g.emit('lift', X, 760);
      } else if (g.t - L.dayAt > L.noon || L.full + L.things.length < L.need) { L.again = true; L.doneAt = g.t; L.things.forEach(o => { if (o.by) g.release(o); }); L.things = []; g.emit('wrong', X, 700); }
    },
  };
  morning(); return L;
}

// Exodus 17. While both hands of Moses are up, Israel wins. They are heavy: hold them, take turns, and push in the valley.
function hands(g) {
  const Y = 520, X = 500, FROM = 1300, WIN = 1840, LOSE = 1170, seat = stone(140, Y, 92, 56, 1);
  const L = {
    solids: [earth(0, Y, 960), earth(960, 900, 960), shelf(960, 650, 120), shelf(1010, 775, 170), seat], seat, X, Y, FROM, WIN, LOSE, SPOTS: [X - 118, X + 118], hands: [0, 0], tired: new Map(), line: FROM, begun: false, pushers: 0, wonAt: null,
    spawn: spread(240, 60, Y),
    get up() { return L.hands.every(h => h > .4); },
    holder: i => g.crew.find(p => p.ground && !p.by && Math.abs(cx(p) - L.SPOTS[i]) < 44 && Math.abs(feet(p) - Y) < 5 && !L.tired.get(p.id)?.rest),
    tire: p => L.tired.get(p.id)?.k ?? 0,
    task: () => (L.wonAt !== null ? ['go'] : !L.begun ? ['lift'] : L.up ? ['push'] : ['down']),
    secret: p => (L.tired.get(p.id)?.rest ? ['tired'] : [0, 1].some(i => L.holder(i) === p) ? ['hold'] : null),
    after(dt) {
      if (L.wonAt !== null) { if (g.t - L.wonAt > 2) home(g); return; }
      if (!seat.fixed && Math.abs(cx(seat) - X) < 5) { seat.fixed = true; seat.dx = 0; g.emit('bell', X, Y - 40); }
      const now = [0, 1].map(L.holder);
      for (const p of g.crew) {
        const s = L.tired.get(p.id) ?? { k: 0, rest: false }; L.tired.set(p.id, s);
        s.k = clamp(s.k + (now.includes(p) ? 1 / (seat.fixed ? grow(g, 9, 6.5) : 3.5) : -1 / 3) * dt, 0, 1);
        if (s.k >= 1 && !s.rest) { s.rest = true; g.emit('ouch', cx(p), p.y, p.who); } else if (s.k < .4) s.rest = false;
      }
      L.hands = L.hands.map((h, i) => clamp(h + (now[i] ? 2 : -.42) * dt, 0, 1));
      if (L.up) L.begun = true;
      const low = g.crew.filter(p => feet(p) > 700 && !p.by), need = Math.max(1, Math.ceil((g.crew.length - 2) * .6));
      L.pushers = low.filter(p => p.ground && headed(p) === 1 && cx(p) > L.line - 150).length;
      if (L.begun) L.line = L.line + (L.up ? 9 + 10 * Math.min(1, g.crew.length < 3 ? .7 : L.pushers / need) : -22) * dt;
      for (const p of low) if (p.x + PW > L.line - 14) g.nudge(p, L.line - 14 - PW - p.x, 0);
      if (L.line < LOSE) g.fail();
      if (L.line > WIN) { L.wonAt = g.t; g.emit('lift', X, Y - 200); }
    },
  };
  return L;
}

// Joshua 6. The whole team carries the ark of the covenant around the city, seven times and without a word. Then one shout from everyone.
function jericho(g) {
  const Y = 900, LAPS = 7, post = k => 330 + k * 596, ark = load(250, Y), GATE = 4590;
  const L = {
    width: 5100, Y, LAPS, lap: 0, ark, post, yell: true, fellAt: null, GATE,
    solids: [earth(0, Y, 1180), earth(1290, Y, 610), pit(1900, Y), earth(2110, Y, 330), earth(2440, Y - 110, 260), earth(2700, Y, 160), earth(2970, Y, 730), pit(3700, Y), earth(3910, Y, 320), earth(4340, Y, 760),
      block(620, Y, 76, 62), block(4060, Y, 76, 62), boulder(1690, Y, half), boulder(3490, Y, most)],
    spawn: spread(130, 34, Y), goal: { kind: 'gate', x: GATE, y: Y },
    task: () => (L.open ? ['go'] : L.lap === LAPS ? ['shout'] : [ark.up ? 'march' : 'carry', { n: L.lap + 1 }]),
    secret: () => (L.open ? null : [L.lap === LAPS ? 'now' : 'hush']),
    after(dt) {
      if (L.lap < LAPS || !ark.up) carry(g, ark, dt);
      ark.x = Math.min(ark.x, GATE + 40);
      if (ark.up && !L.began) { L.began = true; g.emit('lap', ark.x, ark.y - 60); }
      if (L.lap < LAPS && ark.x > post(L.lap + 1)) { L.lap++; g.emit('lap', ark.x, ark.y - 60); }
    },
    sang(p) {
      if (L.open) return;
      if (L.lap === LAPS) { if (g.crew.every(p => g.t - p.songAt < grow(g, .7, 1.4))) { L.open = true; L.fellAt = g.t; g.emit('fall', GATE + 110, 700); } return; }
      // one word, and everybody walks the last round again
      L.lap = Math.max(0, L.lap - 1); g.blame(p, 'shout'); g.emit('wrong', cx(p), p.y, p.who);
      const x = post(L.lap) + 60; Object.assign(ark, { x, y: Y - 24, safe: x, up: false });
      g.crew.forEach((q, i) => g.reset(q, { x: x - 130 + i * 34, y: Y - PH - 160 })); g.follow(0, true);
    },
  };
  return L;
}

// Judges 7. Sneak around the camp of Midian with a torch hidden in every jar. When all are in place, break the jars at the same moment.
function gideon(g) {
  const X = 960, posts = [[960, 510], [1840, 900], [620, 640], [1570, 770], [1300, 640], [350, 770], [1500, 770], [420, 770]];
  const jar = i => thing('torch', 70 + (i % 4) * 58, 900, 40, 50, { light: true });
  const L = {
    solids: [earth(0, 900, W), shelf(250, 770, 250), shelf(1420, 770, 250), shelf(510, 640, 230), shelf(1180, 640, 230), shelf(850, 510, 220)], X, posts: posts.slice(0, g.crew.length).map(([x, y]) => ({ x, y })), things: g.crew.map((_, i) => jar(i)),
    watch: [{ x: 700, d: 1 }, { x: 1250, d: -1 }], windowAt: null, setAt: -9, wonAt: null, spawn: spread(60, 40, 900),
    at: q => g.crew.find(p => p.holds?.kind === 'torch' && p.ground && Math.abs(cx(p) - q.x) < 62 && Math.abs(feet(p) - q.y) < 6),
    drop() { L.posts.pop(); const o = L.things.find(o => !o.by) ?? L.things[0]; if (o.by) g.release(o); L.things = L.things.filter(q => q !== o); },
    get set() { return L.posts.every(L.at); },
    task: () => (L.wonAt !== null ? ['go'] : L.set ? ['now'] : ['sneak', { n: L.posts.filter(L.at).length, of: L.posts.length }]),
    secret: p => (L.wonAt !== null ? null : L.set ? ['now'] : p.holds?.kind === 'torch' ? ['jar'] : null),
    step() { if (L.set) L.setAt = g.t; if (L.windowAt === null) L.ready = g.t - L.setAt < grow(g, .1, .6); },   // looked at before anybody throws; one step aside at the last moment is forgiven
    after(dt) {
      if (L.wonAt !== null) { if (g.t - L.wonAt > 3.4) home(g); return; }
      for (const m of L.watch) {
        m.x += m.d * 135 * dt; if (m.x < 470) m.d = 1; if (m.x > 1450) m.d = -1;
        for (const p of g.crew) if (!p.by && feet(p) > 850 && Math.abs(cx(p) - m.x) < grow(g, 52, 34) && g.t > p.stun && !p.fly) { g.emit('warn', m.x, 800); g.die(p, 'seen'); }
      }
      for (const o of L.things) if (o.thrown && !o.broken) {
        if (!L.ready) { g.blame(o.from, 'early'); g.emit('smash', cx(o), o.y); back(o); continue; }
        L.windowAt ??= g.t; o.broken = o.fixed = true; g.emit('smash', cx(o), o.y);
      }
      if (L.windowAt === null) return;
      if (L.things.every(o => o.broken)) { L.wonAt = g.t; L.things = []; g.emit('lap', X, 400); g.emit('fall', X, 760); }
      else if (g.t - L.windowAt > grow(g, .7, 1.6)) { const late = L.things.find(o => !o.broken); if (late.by) g.blame(late.by, 'late'); g.emit('warn', X, 700); L.windowAt = null; L.things.filter(o => o.broken).forEach(back); }
    },
  };
  // A big team gets the jars back where they stood; two or three have to fetch them again.
  function back(o) { const p = g.crew.length > 3 && o.from; if (o.by) g.release(o); Object.assign(o, { x: p ? cx(p) - o.w / 2 : o.home[0], y: p ? feet(p) - o.h - 4 : o.home[1], vx: 0, vy: 0, thrown: false, broken: false, fixed: false, freeAt: g.t }); }
  return L;
}

// 1 Samuel 17. Five smooth stones from the brook into the shepherd's bag. Then lure him into a blow, and sling at his forehead before the shield is back.
function giant(g) {
  const X = 960, TOP = 470, BAG = [465, 650];
  const L = {
    solids: [earth(0, 900, W), shelf(190, 780, 150), shelf(370, 650, 190), shelf(1360, 650, 190), shelf(1580, 780, 150)],
    X, TOP, BAG, face: -1, turnAt: 0, act: 'wait', actAt: g.t + 2.5, bag: 0, sling: false, left: 0, openTill: -9, fellAt: null, waves: [], hitAt: -9, blockAt: -9,
    streams: [70, 1850], things: [], stoneAt: 0, spawn: spread(120, 60, 900),
    get bare() { return g.t < L.openTill; },
    task: () => (L.fellAt !== null ? ['won'] : L.sling ? ['hit'] : ['pick', { n: L.bag }]),
    secret: p => (L.fellAt !== null ? null : p.holds?.kind === 'stone' ? [p.holds.rough ? 'rough' : 'have'] : p.holds?.kind === 'pebble' ? ['aim'] : null),
    smite(p) { if (g.t > p.stun) g.knock(p, Math.sign(cx(p) - X) * 620, -560, 1); },
    step(dt) {
      if (L.fellAt !== null) return;
      const near = nearest(g, { x: X, w: 0 }), want = Math.sign(cx(near) - X) || 1;
      if (want === L.face || L.act === 'strike' || L.bare) L.turnAt = g.t; else if (g.t - L.turnAt > .35) { L.face = want; L.turnAt = g.t; }
      const low = p => feet(p) > 850 && !p.by, front = p => low(p) && (cx(p) - X) * L.face > 0 && Math.abs(cx(p) - X) < 540, since = g.t - L.actAt;
      if (L.act === 'wait' && since > 0) {
        if (!g.crew.some(front)) L.actAt = g.t + .3;   // nobody to hit: he waits behind his shield
        else { L.act = (L.sling || L.bag > 2) && g.rnd() < .4 ? 'lift' : 'aim'; L.actAt = g.t; g.emit('warn', X, TOP); }
      } else if (L.act === 'aim' && since > .85) {
        L.act = 'strike'; L.actAt = g.t; L.openTill = g.t + 1.2; g.emit('spear', X + L.face * 300, 860); g.crew.filter(front).forEach(L.smite);
      } else if (L.act === 'lift' && since > .85) {
        L.act = 'strike'; L.actAt = g.t; L.openTill = g.t + 1.2; g.emit('thud', X, 900);
        for (const d of [-1, 1]) L.waves.push({ x: X + d * 90, d });
      } else if (L.act === 'strike' && since > 1.2) { L.act = 'wait'; L.actAt = g.t + grow(g, 1.5, .9); }
      for (const w of L.waves) { w.x += w.d * 560 * dt; g.crew.filter(p => feet(p) > 872 && !p.by && Math.abs(cx(p) - w.x) < 30).forEach(L.smite); }
      L.waves = L.waves.filter(w => w.x > -40 && w.x < W + 40);
    },
    after() {
      if (L.fellAt !== null) { if (g.t - L.fellAt > 2.4) home(g); return; }
      if (!L.sling) {
        // the brook: some stones are smooth, some are not
        if (g.t > L.stoneAt) for (const x of L.streams) if (L.things.filter(o => !o.by && Math.abs(cx(o) - x) < 80).length < (g.crew.length > 4 ? 3 : 2)) { L.stoneAt = g.t + grow(g, 1.3, .8); L.things.push(thing('stone', x + (g.rnd() - .5) * 60, 900, 30, 26, { light: true, hard: true, rough: g.rnd() < .45 })); break; }
        for (const o of L.things) if (Math.abs(cx(o) - BAG[0]) < 62 && Math.abs(cy(o) - BAG[1] + 45) < 75 && g.t > (o.noAt ?? 0)) {
          if (o.rough) { o.noAt = g.t + 1; if (o.by) g.release(o); o.vx = 380; o.vy = -420; g.emit('wrong', ...BAG); continue; }
          if (o.by) g.release(o);
          o.gone = true; L.bag++; g.stat(o.from, 'aim'); g.emit('bell', BAG[0], BAG[1] - 60);
        }
        if (L.bag >= 5) { L.sling = true; L.left = 5; L.things.forEach(o => { if (o.by) g.release(o); o.gone = true; }); g.emit('lift', BAG[0], BAG[1] - 60); }
      } else if (!L.things.length) {
        if (L.left) { L.left--; L.things.push(thing('pebble', BAG[0], BAG[1], 30, 26, { light: true, hard: true })); }
        else { L.sling = false; L.bag = 2; }   // all five are gone: back to the brook
      }
      for (const o of [...L.things.filter(o => o.thrown), ...g.crew.filter(p => p.fly && p.from)]) {
        if (Math.abs(cx(o) - X) > 72 || cy(o) < TOP - 30 || cy(o) > TOP + 160 || g.t < (o.hitAt ?? 0)) continue;
        o.hitAt = g.t + .5;
        if (o.kind === 'pebble' && L.bare && Math.sign(o.vx) === -L.face) { o.gone = true; g.stat(o.from, 'aim'); L.hitAt = L.fellAt = g.t; L.waves = []; g.emit('bonk', X, TOP); g.emit('fall', X, 700); }
        else { L.blockAt = g.t; g.emit('clank', cx(o), cy(o), o.from?.who); o.vx *= -.7; o.vy = -420; }
      }
      L.things = L.things.filter(o => !o.gone && (o.by || !o.ground || L.streams.some(x => Math.abs(cx(o) - x) < 80) || Math.abs(cx(o) - BAG[0]) < 95 || g.t - o.freeAt < 5));
    },
  };
  return L;
}

// Ecclesiastes 4. Neighbours are tied together; a gap wider than the cord needs a jump at the same moment.
function cord(g, later) {
  const team = 120 + g.crew.length * 48, F = 1980 + team + 520, D = F + 330, U = F + 800, T = U + team;   // ferry, floor with the gate, lift, top
  const floors = [earth(0, 900, 430), earth(600, 900, 300), earth(1110, 900, 240), earth(1580, 900, 400), earth(F, 900, U - F), earth(T, 560, 460), earth(T + 650, 560, 150), earth(T + 990, 560, 150), earth(T + 1330, 560, 260), earth(T + 1590, 900, 700)];
  const L = {
    width: T + 2290, plates: [plate(D - 52, 900, 1, { w: 84 }), plate(D + 92, 900, 1, { w: 84 })],
    solids: [...floors, ferry(1990, F - team - 10, 900, team, 7), door(D, 900, 420, () => L.plates.some(q => q.on)), lift(U, 900, 560, team)],
    ROPE: grow(g, 170, 200), open: true, hanging: new Set(), floors,
    spawn: spread(later ? F + 40 : 60, 34, 900), goal: { kind: 'tent', x: T + 2010, y: 900 },
    task() { const x = Math.max(...g.crew.map(cx)); return [x > U - 100 && x < T ? 'lift' : x > D - 260 && x < D + 60 ? 'gate' : 'go']; }, secret: p => (L.hanging.has(p.id) ? ['hang'] : null),
    links: () => g.crew.slice(1).map((p, i) => [g.crew[i], p]).filter(([a, b]) => !a.home && !b.home),
    after() {
      if (g.crew.every(p => p.home || (p.ground && p.x > F + 10))) g.mark();   // across the water
      // The cord only pulls. Someone standing still holds firm; someone in the air gives way.
      L.hanging.clear();
      // Standing on the head of somebody who hangs is no foothold: the two would climb each other into the sky.
      const hold = p => (!p.ground && !p.by ? 1 : holding(p, LEFT) || holding(p, RIGHT) ? .3 : .03);
      for (let k = 0; k < 4; k++) for (const [a, b] of L.links()) {
        const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), far = d - L.ROPE;
        if (far <= 0) continue;
        const nx = dx / d, ny = dy / d, sum = hold(a) + hold(b);
        for (const [p, q, s] of [[a, b, 1], [b, a, -1]]) {
          const pull = far * hold(p) / sum;
          if (p.by) continue;
          g.nudge(p, s * nx * pull, p.ground ? 0 : s * ny * pull);
          if (p.ground) continue;
          const out = -s * (p.vx * nx + p.vy * ny);   // speed away from the other one
          if (out > 0) { p.vx += s * nx * out; p.vy += s * ny * out; }
          if (p.y > q.y + 60 && (g.firm(q) || L.hanging.has(q.id))) { L.hanging.add(p.id); p.fly = false; }
        }
      }
      for (const p of g.crew) if (L.hanging.has(p.id) && p.buffer > 0) { p.vy = -930; p.buffer = 0; p.climb = true; g.emit('jump', cx(p), p.y, p.who); }
    },
  };
  return L;
}

// 1 Kings 18. Twelve stones make the altar. Four jars of water, three times over. Then step back, and look up.
function carmel(g, later) {
  const X = 960, TIME = 100 + 320 / g.crew.length, spots = [[340, 770], [400, 770], [620, 640], [690, 640], [1230, 640], [1300, 640], [1520, 770], [1580, 770], [130, 900], [480, 900], [1440, 900], [1790, 900]], jars = () => [190, 270, 1650, 1730].map(x => thing('jar', x, 900, 40, 50, { full: 0 }));
  const L = {
    solids: [earth(0, 900, W), shelf(260, 770, 230), shelf(1430, 770, 230), shelf(560, 640, 200), shelf(1160, 640, 200)], X, WELLS: [90, 1830], stones: later ? 12 : 0, poured: 0, farFor: 0, fireAt: null, left: later ? TIME * .6 : TIME, TIME,
    things: later ? jars() : spots.map(([x, y]) => thing('rock', x, y, 48, 36)), spawn: spread(X - g.crew.length * 32, 64, 900),
    get stage() { return L.fireAt !== null ? 'go' : L.stones < 12 ? 'stones' : L.poured < 12 ? 'water' : 'back'; },
    task: () => [L.stage, { n: L.stage === 'stones' ? L.stones : L.poured }],
    secret: p => (L.stage === 'water' && p.holds?.kind === 'jar' ? [p.holds.full < 1 ? 'empty' : 'full'] : L.stage === 'back' && Math.abs(cx(p) - X) < 290 ? ['near'] : null),
    after(dt) {
      if (L.fireAt !== null) { if (g.t - L.fireAt > 3) home(g); return; }
      const on = o => !o.by && Math.abs(cx(o) - X) < 140 && feet(o) > 660;
      if (L.stage === 'stones') {
        for (const o of L.things) if (on(o)) { o.gone = true; L.stones++; g.stat(o.from, 'aim'); g.emit('land', cx(o), 860); g.emit('bell', X, 820); }
        L.things = L.things.filter(o => !o.gone);
        if (L.stones === 12) { L.things = jars(); g.mark(); }
      } else if (L.stage === 'water') for (const o of L.things) {
        if (o.by) { if (o.full < 1 && L.WELLS.some(x => Math.abs(cx(o) - x) < 95)) { o.full = Math.min(1, o.full + dt / grow(g, .6, 1)); if (o.full === 1) g.emit('part', cx(o), o.y); } }
        else if (o.full >= 1 && on(o)) { o.full = 0; L.poured++; o.vx = (g.rnd() < .5 ? -1 : 1) * 330; o.vy = -420; g.stat(o.from, 'aim'); g.emit('splash', X, 760); g.emit('bell', X, 800); }
        else if (o.full && o.ground) { o.full = 0; g.emit('splash', cx(o), 890); if (o.from) g.blame(o.from, 'spilled'); }
      }
      if (L.stage === 'back') {
        if (L.things.length) { L.things.forEach(o => { if (o.by) g.release(o); }); L.things = []; }
        L.farFor = g.crew.every(p => Math.abs(cx(p) - X) > 290) ? L.farFor + dt : 0;
        if (L.farFor > 1.2) { L.fireAt = g.t; g.emit('fire', X, 600); g.emit('fall', X, 700); }
      } else if ((L.left -= dt) < 0) g.fail();
    },
  };
  return L;
}

// 2 Kings 5. Naaman is angry and goes away; his servants talk to him, one at a time. Then seven times under water in the Jordan, all at the same moment.
function naaman(g, later) {
  const O = 1970, X = O + 960, WIDE = 190 + g.crew.length * 34, KIND = ['ring', 'ring', 'flow', 'flow', 'hold', 'fast', 'hold'];
  // never quite the same wait: watch the ring, do not count
  const next = () => { L.beat = L.pace * (.8 + g.rnd() * .7); L.beatAt = g.t + L.beat; L.under = null; L.good.clear(); };
  const L = {
    width: O + W, solids: [earth(0, 900, O + 330), earth(O + 330, 965, 1260), earth(O + 1590, 900, 330)], O, X, WIDE, yell: true, dips: 0, beatAt: null, beat: 0, good: new Set(), under: null, healedAt: null, OK: grow(g, .3, .44), HOLD: 1.4,
    man: { x: later ? X : 1150, walk: 0, face: -1 }, stage: later ? 'river' : 'angry', mood: 0, angryAt: g.t + 3, away: 130, spoken: new Set(), lastWord: null,
    spawn: later ? i => ({ x: O + 40 + i * 34, y: 816 }) : spread(430, 54, 900),
    get focus() { return L.stage === 'river' ? undefined : L.man.x; }, get verb() { return L.stage === 'river' ? 'act' : 'speak'; },
    get kind() { return KIND[Math.min(6, L.dips)]; }, get says() { return L.stage === 'angry' ? g.say(`m.naaman.grumble${L.mood}`) : ''; },
    near: p => Math.abs(cx(p) - L.man.x) < 250, inside: p => Math.abs(cx(p) - X) < WIDE && !p.by,
    get pace() { return L.kind === 'fast' ? 1.5 : 3 - .16 * L.dips; },
    task: () => (L.healedAt !== null ? ['go'] : L.stage !== 'river' ? [L.stage] : !g.crew.every(L.inside) ? ['in'] : [L.kind === 'ring' ? 'dip' : L.kind, { n: L.dips }]),
    secret: p => (L.healedAt !== null || L.stage === 'walk' ? null : L.stage === 'angry' ? [L.spoken.has(p.id) ? 'said' : L.near(p) ? 'turn' : 'closer'] : L.inside(p) ? [L.kind === 'hold' ? 'long' : 'wait'] : ['in']),
    land(dt) {
      const m = L.man;
      if (L.stage === 'angry') {
        if (g.t > L.angryAt) { m.x -= grow(g, 50, 42) * dt; m.walk += dt * 6; m.face = -1; }
        if (g.crew.every(p => L.spoken.has(p.id))) { L.stage = 'walk'; g.emit('lift', m.x, 720); } else if (m.x < L.away) g.fail();
        return;
      }
      const to = L.mood ? X : 1800; m.face = 1; m.walk += dt * 9; m.x = Math.min(to, m.x + 250 * dt);
      if (m.x < to) return;
      if (L.mood) { L.stage = 'river'; g.mark(); } else { Object.assign(L, { mood: 1, stage: 'angry', angryAt: g.t + 2.5, away: 860 }); m.face = -1; L.spoken.clear(); g.emit('warn', m.x, 760); }
    },
    after(dt) {
      if (L.healedAt !== null) { if (g.t - L.healedAt > 3) home(g); return; }
      if (L.stage !== 'river') return L.land(dt);
      if (L.dips > 1) for (const p of g.crew) if (p.ground?.y === 965) g.nudge(p, (L.kind === 'flow' ? 120 : 60) * dt, 0);   // the current
      if (!g.crew.every(L.inside)) { L.beatAt = null; return; }
      if (L.beatAt === null) next();
      if (L.under !== null) {   // everybody stays down until it is over
        const up = g.crew.find(p => !holding(p, SING));
        if (up) { g.blame(up, 'up'); g.emit('wrong', cx(up), up.y, up.who); next(); return; }
        g.crew.forEach(p => { p.dipAt = g.t - .35; });
        if (g.t - L.under > L.HOLD) L.done(); return;
      }
      if (g.t < L.beatAt + L.OK) return;
      const late = g.crew.find(p => !L.good.has(p.id));
      if (!late) { if (L.kind === 'hold') { L.under = g.t; g.emit('splash', X, 880); } else L.done(); return; }
      if (L.good.size) { g.blame(late, 'late'); g.emit('wrong', cx(late), late.y, late.who); }
      next();
    },
    done() { L.dips++; L.dipAt = g.t; g.emit('splash', X, 880); g.emit('bell', X, 700); if (L.dips === 7) { L.healedAt = g.t; L.under = null; g.emit('lift', X, 640); } else next(); },
    sang(p) {
      if (L.stage !== 'river') {
        if (L.stage !== 'angry' || L.spoken.has(p.id) || !L.near(p)) return;
        // when two talk at once he hears neither of them
        const w = L.lastWord; L.lastWord = { p, at: g.t };
        if (w && w.p !== p && g.t - w.at < grow(g, .35, .22)) { L.spoken.delete(w.p.id); g.blame(p, 'talk'); g.emit('wrong', cx(p), p.y, p.who); } else { L.spoken.add(p.id); g.emit('bell', cx(p), p.y - 40, p.who); }
        return;
      }
      p.dipAt = g.t; if (L.healedAt !== null || L.beatAt === null || L.under !== null || L.good.has(p.id)) return;
      if (Math.abs(g.t - L.beatAt) <= L.OK) L.good.add(p.id);
      else { if (g.crew.length < 4) L.dips = Math.max(0, L.dips - 1); g.blame(p, 'early'); g.emit('wrong', cx(p), p.y, p.who); next(); }
    },
  };
  return L;
}

// Jonah 1. Throw the cargo off the rolling ship, load after load; then the lot falls on somebody, and over the side they go.
function jonah(g) {
  const X0 = 380, X1 = 1540, Y = 760, ship = solid('ship', X0, Y, X1 - X0, 500, { lean: 0 }), ROUNDS = 3;
  const load = () => {
    L.lot = null; const k = Math.min(10, g.crew.length + 1 + L.round); L.most = Math.max(6, k);
    for (let i = 0; i < k; i++) L.things.push(thing('crate', (i % 2 ? 1100 : 450) + g.rnd() * 370, -60 - i * 90, 58, 54, { hard: true }));
    g.emit('wind');
  };
  const draw = () => { L.lot = g.crew[Math.floor(g.rnd() * g.crew.length)].id; g.emit('warn'); };
  const L = {
    solids: [ship, { ...shelf(870, 630, 180), kind: 'nest' }], ship, things: [], round: 0, ROUNDS, lot: null, calmAt: null, sink: 0, gulp: null, wide: true,
    get water() { return 905 - L.sink * 105; }, spawn: spread(760, 50, Y),
    drop(id) { if (L.lot === id) draw(); },
    task() { if (L.calmAt) return ['calm']; const p = g.crew.find(p => p.id === L.lot); return p ? ['lot', { who: g.say(`heroes.${p.who}.0`) }] : ['cargo', { n: L.things.length }]; },
    secret: p => (L.lot === p.id ? ['you'] : null),
    step(dt) {
      const calm = L.calmAt ? Math.max(0, 1 - (g.t - L.calmAt) / 1.2) : 1; ship.lean = Math.sin((g.t - g.since) * .95) * (.45 + Math.min(2, L.round) * .3) * calm;
      const slide = ship.lean * 130 * dt;
      g.crew.filter(p => p.ground === ship && !p.home).forEach(p => g.nudge(p, slide, 0));
      L.things.filter(o => o.ground === ship && !o.by).forEach(o => { o.x += slide * .7; });
      L.sink = clamp(L.sink + dt * (L.calmAt ? -.3 : L.lot ? .02 : L.things.length ? .006 + .021 * L.things.length / L.most : -.02), 0, 1);
      if (L.sink >= 1) g.fail();
    },
    // Only the one who was thrown belongs in the sea. Once it is calm, the great fish brings back everybody else.
    fell(p) {
      const sent = p.id === L.lot && p.from; L.gulp = { x: cx(p), at: g.t };
      if (!sent && !L.calmAt && g.die(p, p.id === L.lot ? 'alone' : 'fell')) return true;
      const side = cx(p) < W / 2 ? 1 : -1; g.reset(p, { x: side > 0 ? clamp(p.x, 150, X0 - PW - 20) : clamp(p.x, X1 + 20, W - 194), y: L.water - 20 });
      p.fly = true; p.vy = -1180; p.vx = side * 520; p.from = null;
      if (!sent) return true;
      L.lot = null; L.calmAt = g.t; L.round++; g.crew.filter(q => q.holds).forEach(q => g.release(q.holds)); g.reset(p, { x: 0, y: H + 400 }); p.home = true; g.emit('lift');   // the fish has him, and the sea is calm at once
      return true;
    },
    after() {
      const n = L.things.length;
      L.things = L.things.filter(o => { if (o.by || o.y < L.water) return true; g.emit('splash', cx(o), L.water); g.stat(o.from, 'aim'); L.sink = Math.max(0, L.sink - .02); return false; });
      if (L.calmAt) { if (g.t - L.calmAt > 2) g.crew.forEach(q => { q.home = true; }); }
      else if (!L.lot && n && !L.things.length) { if (L.round < ROUNDS - 1) { L.round++; load(); } else draw(); }
    },
  };
  load();
  return L;
}

// Daniel 6. Move while the lions sleep, freeze while they look. In the morning the king has everyone lifted out of the den.
function lions(g) {
  const team = 120 + g.crew.length * 48, UP = 690, OUT = 3520 + team;
  const L = {
    width: OUT + 420, lions: [[290, 640], [760, 560], [1230, 640], [1830, 440], [2470, 380], [3190, 440]], mood: 'sleep', nextAt: g.t + 4, awakeAt: 0, open: true, OUT,
    solids: [earth(0, 900, 1500), earth(1500, UP, 560), earth(2230, UP, 570), pit(2800, UP), earth(3010, UP, 510), earth(OUT, 330, 420),
      block(430, 900, 80, 75), stone(800, 900, 104, 104, half), block(1720, UP, 80, 80), boulder(2560, UP, most), lift(3520, UP, 330, team)],
    spawn: spread(30, 30, 900), goal: { kind: 'den', x: OUT + 160, y: 330 },
    task() { const x = Math.max(...g.crew.map(cx)); return [L.mood === 'awake' ? 'freeze' : L.mood === 'stir' ? 'stir' : x > 3440 ? 'lift' : x > 640 && x < 1520 ? 'step' : x > 2380 && x < 3000 ? 'stone' : 'walk']; },
    secret: () => (L.mood === 'sleep' ? null : [L.mood === 'awake' ? 'freeze' : 'stir']),
    after() {
      if (g.t > L.nextAt) {
        if (L.mood === 'sleep') { L.mood = 'stir'; L.nextAt = g.t + grow(g, .7, .95) + g.rnd() * .4; g.emit('stir'); }
        else if (L.mood === 'stir') { L.mood = 'awake'; L.awakeAt = g.t; L.nextAt = g.t + 1.4 + g.rnd(); g.emit('wake'); }
        else { L.mood = 'sleep'; L.nextAt = g.t + 2.4 + g.rnd() * 2.8; g.emit('sleep'); }
      }
      // Being carried or shoved is not your own fault; being thrown is your friend's.
      if (L.mood === 'awake' && g.t - L.awakeAt > grow(g, .3, .5)) for (const p of g.crew) if (!p.home && !p.by && !p.fly && g.t > p.stun && (!p.ground || Math.abs(p.vx) > 30)) {
        g.emit('roar', cx(p), cy(p), p.who); g.die(p, 'moved');
      }
    },
    // A song wakes them, and they catch whoever sings while they look.
    sang(p) { if (L.mood === 'sleep') L.nextAt = g.t; else if (L.mood === 'awake') { g.emit('roar', cx(p), cy(p), p.who); g.die(p, 'sang'); } },
  };
  return L;
}

// Nehemiah 2-6. Everybody builds a piece of the wall. "Where you hear the trumpet, gather there." When it is half as high, one half keeps watch and the others go on, "from the first light of dawn till the stars came out".
function wall(g, later) {
  const Y = 900, n = g.crew.length, GAPS = [330, 750, 1170, 1590], builders = n - Math.max(1, Math.floor(n / 2)), CAP = n + (n < 4 ? 1 : 2), MORE = Math.min(4, builders * 2 - 1), team = k => (k < 4 ? k : Math.ceil(k / 2));
  const big = [stone(700, Y, 120, 96, team), stone(1100, Y, 120, 96, team)], from = big.map(s => s.x), post = (x, i) => ({ x, i, risk: -1.2, on: 0, get need() { return Math.max(1, Math.floor((Math.floor(g.crew.length / 2) + 1 - i) / 2)); } });
  const L = {
    solids: [earth(0, Y, W), shelf(30, 770, 190), shelf(1700, 770, 190), ...(later ? [] : big)], Y, CAP, MORE, HEAPS: [540, 960, 1380], things: [], horn: null, hornAt: g.t + 11, wonAt: null, guardAt: null, repelledAt: -9, spawn: spread(960 - n * 23, 46, Y),
    gaps: GAPS.map((x, i) => ({ x, n: later ? CAP : 0, up: 0, base: later || i === 1 || i === 2 })), posts: [], TIME: grow(g, 8, 9.5),
    get guard() { return L.guardAt !== null; }, get share() { const sum = k => L.gaps.reduce((a, q) => a + q[k], 0) / 4; return sum('n') / CAP * .55 + sum('up') / MORE * .45; }, get day() { return Math.min(52, 1 + Math.floor(51 * L.share)); },
    open4: q => q.base && (L.guard ? q.up < MORE : q.n < CAP),
    watch() { Object.assign(L, { guardAt: g.t, horn: null, hornAt: g.t + 15 }); L.things.forEach(o => { if (o.by) g.release(o); }); L.things = []; L.posts = n < 4 ? [post(125, 0)] : [post(125, 0), post(1795, 1)]; },
    task: () => (L.wonAt !== null ? ['go'] : L.horn ? ['horn'] : L.guard ? [L.posts.some(q => q.on < q.need) ? 'guard' : 'high', { d: L.day }] : [L.gaps.some(q => !q.base) ? 'base' : 'build', { d: L.day }]),
    secret: p => (L.wonAt !== null ? null : L.horn ? ['run'] : p.holds?.kind === 'brick' ? [L.guard ? 'up' : 'put'] : L.guard && L.posts.some(q => L.on(q, p)) ? ['watch'] : null),
    on: (q, p) => !p.by && !!p.ground && feet(p) < Y - 60 && Math.abs(cx(p) - q.x) < 125,
    after(dt) {
      if (L.wonAt !== null) { if (g.t - L.wonAt > 3.4) home(g); return; }
      // the great stones go in first, below everything else
      big.forEach((s, i) => {
        const q = L.gaps[i ? 3 : 0]; if (q.base) return; s.x = i ? Math.max(s.x, from[1]) : Math.min(s.x, from[0]);
        if (Math.abs(cx(s) - q.x) < 6) { q.base = true; L.solids = L.solids.filter(o => o !== s); g.emit('thud', q.x, Y); g.emit('bell', q.x, 800); }
      });
      for (const x of L.HEAPS) if (L.things.filter(o => !o.by && Math.abs(cx(o) - x) < 70).length < 2 && L.things.length < n + 6) L.things.push(thing('brick', x + (g.rnd() - .5) * 70, Y, 50, 34, { light: true, born: g.t }));
      for (const o of L.things) {
        const q = L.gaps.find(q => L.open4(q) && Math.abs(cx(o) - q.x) < (L.guard ? 105 : 72)); if (!q || !(L.guard ? o.thrown && o.y + o.h < 700 : o.by || o.thrown)) continue;
        if (o.by) g.release(o); o.gone = true; g.stat(o.from, 'aim'); if (L.guard) q.up++; else q.n++; g.emit('land', q.x, 860); g.emit('bell', q.x, L.guard ? 640 : 800, o.from?.who);
      }
      L.things = L.things.filter(o => !o.gone && (o.by || g.t - o.freeAt < 6 || L.HEAPS.some(x => Math.abs(cx(o) - x) < 90)));
      if (!L.gaps.some(L.open4) && L.gaps.every(q => q.base)) { if (!L.guard) { L.watch(); g.mark(); } else { L.wonAt = g.t; L.horn = null; L.things.forEach(o => { if (o.by) g.release(o); }); L.things = []; g.emit('lift', 960, 560); g.emit('lap', 960, 500); } return; }
      if (L.horn) {
        if (g.crew.every(p => Math.abs(cx(p) - L.horn.x) < 170)) {   // together they are too many for the enemy
          L.horn = null; L.repelledAt = g.t; L.hornAt = g.t + 15 + g.rnd() * 5; L.posts.forEach(q => { q.risk = -1; if (L.posts.length === 1) q.x = 1920 - q.x; }); g.emit('lift', 960, 700);
        } else if (g.t > L.horn.at + L.TIME) g.fail();
        return;
      }
      if (g.t > L.hornAt) { const mean = g.crew.reduce((a, p) => a + cx(p), 0) / g.crew.length, list = [230, 640, 1280, 1690].filter(x => Math.abs(x - mean) > 330); L.horn = { x: list[Math.floor(g.rnd() * list.length)], at: g.t }; g.emit('horn', L.horn.x, 700); return; }
      for (const q of L.posts) { q.on = g.crew.filter(p => L.on(q, p)).length; q.risk = q.on >= q.need ? Math.max(-.3, q.risk - dt * .5) : q.risk + dt / 6; if (q.risk >= 1) g.fail(); }
    },
  };
  if (later) L.watch(); return L;
}

// Luke 2. Out of the dark fields to Bethlehem with one lamp, from door to door, until the sign is found: a baby in a manger.
function shepherds(g) {
  const n = g.crew.length, lamp = thing('lamp', 330, 900, 30, 46, { light: true }), inside = shuffle(['sleep', 'inn', 'sheep', 'sleep', 'inn'], g.rnd), baby = 2 + Math.floor(g.rnd() * 4);
  inside.splice(baby, 0, 'baby');
  const L = {
    width: 4900, lamp, things: [lamp], LIGHT: grow(g, 340, 430), NEED: Math.max(2, half(n)), foundAt: null, near: 0, doors: inside.map((kind, i) => ({ kind, x: 3080 + i * 300, y: 900, k: 0, openAt: null })),
    solids: [earth(0, 900, 720), earth(890, 900, 660), earth(1550, 695, 420), earth(1970, 900, 440), earth(2590, 900, 2310), block(480, 900, 64, 60), block(1160, 900, 70, 75), stone(1700, 695, 100, 102, 1), block(2200, 900, 70, 75)],
    spawn: spread(120, 40, 900),
    lit: x => Math.abs(cx(lamp) - x) < 120,
    get baby() { return L.doors.find(d => d.kind === 'baby'); },
    task() { const x = Math.max(...g.crew.map(cx)); return L.foundAt !== null ? ['found'] : !lamp.by && !L.foundAt && Math.min(...g.crew.map(p => Math.abs(cx(p) - cx(lamp)))) > 130 ? ['lamp'] : x > 2900 ? ['knock', { k: Math.min(L.NEED, g.crew.length), n: L.doors.filter(d => d.openAt !== null).length, of: L.doors.length }] : ['go']; },
    secret: p => (lamp.by === p ? ['light'] : null),
    after(dt) {
      const friend = nearest(g, lamp); if (!lamp.by && friend && Math.abs(cx(friend) - cx(lamp)) > 800) Object.assign(lamp, { x: friend.x, y: friend.y - 160, vx: 0, vy: 0 });   // the light is never left behind
      if (L.foundAt !== null) {
        L.near = g.crew.every(p => Math.abs(cx(p) - L.baby.x) < 300 && p.ground) ? L.near + dt : 0;
        if (L.near > 1.5) home(g);
        return;
      }
      for (const d of L.doors) {
        if (d.openAt !== null) continue;
        const here = g.crew.filter(p => p.ground && !p.by && Math.abs(cx(p) - d.x) < 105 && feet(p) > 850).length;
        d.n = here; d.want = Math.min(L.NEED, g.crew.length); d.k = clamp(d.k + (L.lit(d.x) && here >= d.want ? 1 / 1.1 : -1) * dt, 0, 1);
        if (d.k < 1) continue;
        d.openAt = g.t; g.emit(d.kind === 'baby' ? 'bell' : 'pick', d.x, 780);
        if (d.kind === 'baby') { L.foundAt = g.t; g.emit('lift', d.x, 760); }
      }
    },
  };
  return L;
}

// Mark 2. Carry him to the house, up the stairs, through the roof, and let him down on ropes. Both sides together.
function roof(g) {
  const Y = 900, TOP = 500, LEFT_EDGE = 2270, HOLE = [2520, 2720], END = 3000, mat = load(300, Y, 80);
  const tiles = solid('tiles', HOLE[0], TOP, HOLE[1] - HOLE[0], 30), M = (HOLE[0] + HOLE[1]) / 2;
  const L = {
    width: END, Y, TOP, HOLE, END, M, mat, tiles, LEFT_EDGE, stage: 'carry', dug: 0, DIG: 6 + 2 * g.crew.length, ropes: [0, 0], slipAt: -9, downAt: null, SLIP: .2,
    solids: [earth(0, Y, 820), earth(930, Y, END - 930), block(520, Y, 76, 62), block(1180, Y, 76, 62), block(1330, Y, 76, 90), ...[0, 1, 2, 3].map(i => solid('stair', 1790 + i * 120, Y - 80 * (i + 1), 120, 80 * (i + 1))),
      solid('roof', LEFT_EDGE, TOP, HOLE[0] - LEFT_EDGE, 30), tiles, solid('roof', HOLE[1], TOP, END - HOLE[1], 30), solid('house', LEFT_EDGE, TOP + 30, 26, Y - TOP - 30)],
    get yell() { return L.stage === 'lower'; }, get mute() { return L.yell; }, spawn: spread(160, 36, Y),
    side: k => g.crew.filter(p => p.ground && !p.by && Math.abs(feet(p) - TOP) < 90 && (k ? cx(p) > HOLE[1] - 4 : cx(p) < HOLE[0] + 4 && cx(p) > LEFT_EDGE)),
    task: () => [L.downAt !== null ? 'go' : L.stage === 'lower' ? ([0, 1].some(k => !L.side(k).length) ? 'sides' : 'lower') : L.stage === 'dig' ? 'dig' : mat.up ? 'walk' : 'carry', { n: L.dug, of: L.DIG }],
    secret(p) { if (L.stage !== 'lower' || L.downAt !== null) return null; const k = cx(p) > M ? 1 : 0, d = L.ropes[k] - L.ropes[1 - k]; return [d > .06 ? 'wait' : 'now']; },
    after(dt) {
      if (L.downAt !== null) { if (g.t - L.downAt > 3) home(g); return; }
      if (L.stage === 'carry') {
        carry(g, mat, dt);
        if (mat.x > LEFT_EDGE + 90 && mat.y < TOP) { L.stage = 'dig'; g.emit('bell', mat.x, mat.y); }
      } else if (L.stage === 'dig') {
        mat.up = false; mat.x += (LEFT_EDGE + 110 - mat.x) * Math.min(1, dt * 6); mat.y += (TOP - 24 - mat.y) * Math.min(1, dt * 9); mat.tilt *= .9;
        for (const p of g.crew) if (p.landAt === g.t && p.ground === tiles) { L.dug++; g.emit('crack', cx(p), TOP); }
        if (L.dug >= L.DIG) { L.stage = 'lower'; tiles.on = false; g.emit('fall', M, TOP); }
      } else {
        const team = [0, 1].map(L.side), slack = g.t - L.slipAt > .8;
        if (slack) L.ropes = L.ropes.map((r, k) => (team.every(l => l.length) ? Math.min(1, r + .15 * dt * team[k].filter(p => holding(p, SING)).length / team[k].length) : r));
        if (Math.abs(L.ropes[0] - L.ropes[1]) > L.SLIP) { const r = Math.max(0, Math.min(...L.ropes) - .08); L.ropes = [r, r]; L.slipAt = g.t; g.emit('wrong', M, TOP); }
        const deep = r => TOP + 10 + r * (Y - 24 - TOP - 10), [a, b] = L.ropes.map(deep);
        Object.assign(mat, { x: mat.x + (M - mat.x) * Math.min(1, dt * 6), y: (a + b) / 2, tilt: Math.atan2(b - a, mat.half * 2) });
        if (L.ropes.every(r => r > .995)) { L.downAt = g.t; mat.tilt = 0; g.emit('lift', M, Y - 60); }
      }
      // who falls into the house climbs back up
      for (const p of g.crew) if (cx(p) > LEFT_EDGE + 26 && feet(p) > TOP + 120 && !p.by) { g.emit('splash', cx(p), 700, p.who); g.stat(p, 'splash'); g.reset(p, { x: cx(p) < M ? HOLE[0] - 90 : HOLE[1] + 60, y: TOP - 300 }); }
    },
  };
  return L;
}

// John 6. Bread and fish keep coming out of one small basket. Throw everyone what they ask for; the wrong food comes flying back.
function feed(g, later) {
  const n = g.crew.length, NEED = 8 + 2 * n, TIME = 115, PATIENCE = grow(g, 26, 18);
  const seats = [[960, 620], [420, 770], [1500, 770], [170, 900], [1750, 900]].slice(0, n < 4 ? n + 1 : Math.min(5, n)).map(([x, y], i) => ({ x, y, i, want: null, at: 0, nextAt: g.t + 1.5 + i * .8, happyAt: -9, angryAt: -9 }));
  const L = {
    solids: [earth(0, 900, W), shelf(310, 770, 220), shelf(850, 620, 220), shelf(1390, 770, 220)], seats, NEED, PATIENCE, fed: later ? NEED / 2 : 0, left: later ? TIME * .6 : TIME, TIME,
    things: [], popAt: g.t + 1, spawn: spread(960 - n * 32, 64, 900),
    task: () => (L.open ? ['go'] : ['feed', { n: L.fed, of: NEED }]),
    after(dt) {
      if (L.open) return;
      const wanted = k => seats.filter(s => s.want === k).length - L.things.filter(o => o.kind === k).length;
      if (g.t > L.popAt && L.things.length < 3 + Math.ceil(n / 2)) {
        L.popAt = g.t + .7; const d = wanted('bread') - wanted('fish'), kind = d > 0 ? 'bread' : d < 0 ? 'fish' : g.rnd() < .5 ? 'bread' : 'fish';
        L.things.push(thing(kind, 960, 850, 44, 30, { light: true, vx: (g.rnd() - .5) * 560, vy: -480, born: g.t })); g.emit('pick', 960, 830);
      }
      for (const s of seats) {
        if (!s.want) { if (g.t > s.nextAt) { s.want = g.rnd() < .5 ? 'bread' : 'fish'; s.at = g.t; } continue; }
        if (g.t - s.at > PATIENCE) { s.want = null; s.nextAt = g.t + 1.5; s.angryAt = g.t; L.fed = Math.max(0, L.fed - 1); g.emit('wrong', s.x, s.y - 100); continue; }
        const o = L.things.find(o => o.thrown && !o.by && g.t > (o.wildAt ?? -1) && Math.abs(cx(o) - s.x) < 100 && cy(o) < s.y && cy(o) > s.y - 135);
        if (!o) continue;
        if (o.kind === s.want) { o.gone = true; s.want = null; s.happyAt = g.t; s.nextAt = g.t + 1.6 + g.rnd(); if (++L.fed >= NEED / 2) g.mark(); g.stat(o.from, 'aim'); g.emit('bell', s.x, s.y - 80, o.from?.who); }
        else {   // no thank you!
          const p = o.from ?? nearest(g, o), d = Math.sign(cx(p) - s.x) || 1;
          Object.assign(o, { vx: d * 560, vy: -430, hard: true, wildAt: g.t + 1.2, freeAt: g.t, from: null }); s.angryAt = g.t; g.emit('wrong', s.x, s.y - 100);
        }
      }
      // whatever lies about too long, the birds take
      L.things = L.things.filter(o => !o.gone && (o.by || !o.ground || g.t - Math.max(o.born, o.freeAt) < 9));
      if (L.fed >= NEED) { L.open = true; g.crew.forEach(p => { p.home = true; }); return; }
      if ((L.left -= dt) < 0) g.fail();
    },
  };
  return L;
}

// Luke 15. Ninety-nine are there and one is missing. Look behind every bush until it is found, and carry it all the way home. It is heavy, so take turns.
function sheep(g, later) {
  const Y = 900, UP = 770, DUSK = 3440, HOME = 7250, T = grow(g, 9, 6), bush = (x, y) => ({ x, y, k: 0, open: false });
  const hide = [bush(980, Y), bush(1640, Y - 225), bush(2130, Y), bush(2780, Y - 225), bush(3230, Y)], where = hide[2 + Math.floor(g.rnd() * 3)], lamb = (x, y) => thing('animal', x, y, 56, 50, { animal: 0, shy: 130 });
  const L = {
    width: 7760, Y, DUSK, HOME, hide, where, things: later ? [lamb(DUSK + 260, Y)] : [], found: !!later, darkAt: later ? g.t - 9 : null, load: new Map(), baaAt: g.t + 2, goal: { kind: 'house', x: HOME, y: Y },
    solids: [earth(0, Y, 1180), earth(1310, Y, 1080), earth(2520, Y, 1540), earth(4150, Y, 550), earth(4790, Y, 830), earth(5620, UP, 460), earth(6080, Y, 460), earth(6630, Y, 1130), shelf(1510, Y - 225, 250), shelf(2650, Y - 225, 250),
      block(620, Y, 76, 66), block(1960, Y, 76, 66), block(3760, Y, 76, 66), block(5380, Y, 76, 60), block(6880, Y, 76, 66)],
    spawn: later ? spread(DUSK + 30, 34, Y) : spread(330, 40, Y),
    get lost() { return L.things[0]; }, weight: p => L.load.get(p.id) ?? 0,
    may: p => L.weight(p) < 1 && !(L.resting === p.id),
    task() { const x = Math.max(...g.crew.map(cx)), o = L.lost, s = hide.find(s => !s.open); return [L.open ? 'go' : !L.found ? (o ? 'catch' : s && s.y < Y && x > s.x - 420 ? 'climb' : 'seek') : !o.by ? 'catch' : x > 5300 && cx(o) < 5640 ? 'ledge' : L.darkAt !== null ? 'dark' : 'carry']; },
    secret(p) {
      if (L.open) return null; if (L.found) return L.lost.by === p ? [L.weight(p) > .55 ? 'heavy' : 'have'] : L.resting === p.id ? ['rest'] : null;
      if (L.lost) return null; const d = Math.abs(cx(p) - where.x); return [d < 230 ? 'near' : d < 900 ? 'warm' : 'far'];
    },
    after(dt) {
      if (L.open) return;
      if (!L.things.length) {
        if (g.t > L.baaAt) { const d = Math.min(...g.crew.map(p => Math.abs(cx(p) - where.x))); L.baaAt = g.t + 2.8; g.emit('baa', 0, 0, d < 300 ? 0 : d < 900 ? 1 : 2); }
        for (const s of hide) {
          if (s.open) continue; const p = g.crew.find(p => !p.by && p.ground && Math.abs(cx(p) - s.x) < 60 && Math.abs(feet(p) - s.y) < 6 && Math.abs(p.vx) < 20);
          s.k = clamp(s.k + (p ? dt / .9 : -dt), 0, 1); if (s.k < 1) continue;
          s.open = true; s.openAt = g.t; g.emit('grab', s.x, s.y - 40, p.who); if (s === where) { const o = lamb(s.x, s.y - 30); o.vy = -520; o.home = [s.x - 28, s.y - 50]; L.things = [o]; g.emit('baa', s.x, s.y, 0); g.emit('lift', s.x, s.y - 60); }
        }
        return;
      }
      const o = L.lost, friend = nearest(g, o), by = o.by;
      if (by && !L.found) { L.found = true; g.emit('lift', cx(o), o.y); }
      if (L.found && L.darkAt === null && cx(o) > DUSK) { L.darkAt = g.t; g.mark(); }
      for (const p of g.crew) { const w = clamp(L.weight(p) + (p === by ? dt / T : -dt / 5), 0, 1); L.load.set(p.id, w); if (w < .35 && L.resting === p.id) L.resting = null; }
      if (by && L.weight(by) >= 1) { L.resting = by.id; g.release(o); o.vy = -300; g.emit('baa', cx(o), o.y, 0); }
      if (!o.by && friend && Math.abs(cx(friend) - cx(o)) > 800) Object.assign(o, { x: friend.x, y: friend.y - 160, vx: 0, vy: 0 });
      if (!o.by) { if (g.t - o.freeAt > 1.2) roam(g, o); else o.walk = 0; }
      if (cx(o) > HOME - 60) { if (o.by) g.release(o); L.things = []; L.open = true; g.emit('lift', HOME + 110, 700); }
    },
  };
  return L;
}

// Luke 19. Run ahead of the crowd, and get one short man up into the sycamore tree before Jesus comes by.
function zacchaeus(g) {
  const n = g.crew.length, Y = 900, TREE = 3420, branch = Object.assign(shelf(TREE - 150, Y - 84 * Math.min(half(n), 3) - 125, 300), { kind: 'branch' }), HOUSE = 4060;
  const two = [plate(2540, Y, third, { w: 130 }), plate(2760, Y, third, { w: 130 })];
  const L = {
    width: 4480, Y, TREE, branch, HOUSE, plates: two, crowd: -520, called: false, small: g.crew[Math.floor(g.rnd() * n)].id, calledAt: null,
    solids: [earth(0, Y, 4480), block(520, Y, 76, 66), block(900, Y, 76, 66), Object.assign(stone(1290, Y, 150, 102, half), { look: 'cart' }), block(1720, Y - 0, 330, 205), door(2630, Y, 430, () => two.some(q => q.on)), block(3000, Y, 76, 66), branch],
    spawn: spread(240, 40, Y), goal: { kind: 'house', x: HOUSE, y: Y },
    get man() { return g.crew.find(p => p.id === L.small); },
    drop(id) { if (id === L.small) L.small = g.crew[0].id; },
    task() { const x = Math.max(...g.crew.map(cx)), who = g.say(`heroes.${L.man.who}.0`); return L.open ? ['go'] : L.man.ground === branch ? ['wait'] : x > 2950 ? ['tree', { who }] : x > 2300 && x < 2760 ? ['gate'] : x > 1200 && x < 1720 ? ['cart'] : ['run']; },
    secret: p => (p.id === L.small && !L.open ? ['small'] : null),
    after(dt) {
      if (L.open) { L.crowd = Math.min(L.crowd + 150 * dt, HOUSE - 60); return; }
      const up = L.man.ground === branch;
      L.crowd = Math.min(L.crowd + (up ? 520 : grow(g, 55, 45)) * dt, TREE - 40);
      if (L.crowd < TREE - 60) return;
      if (up) { L.open = true; L.calledAt = g.t; g.emit('lift', TREE, Y - 300); } else g.fail();
    },
  };
  return L;
}

// Luke 19. The colt only walks on cloaks and branches. Take them up behind it, and lay them down again in front.
function palm(g) {
  const Y = 900, GATE = 4300, k = 3 + Math.ceil(g.crew.length / 2), cloak = (x, y, i) => thing('cloak', x, y, 170, 14, { light: true, i });
  const L = {
    width: 4960, Y, GATE, colt: 330, bare: 0, WAIT: grow(g, 16, 11), walking: false, things: [...Array.from({ length: k }, (_, i) => cloak(400 + i * 172, Y, i)), ...[1560, 2900].map((x, i) => Object.assign(cloak(x, 750, 8 + i), { leaf: true, fixed: true }))], arrivedAt: null,
    solids: [earth(0, Y, 4960)], spawn: spread(520, 60, Y),
    get focus() { return L.colt + 260; },
    may: (p, o) => o.kind !== 'cloak' || !(o.ground && o.x < L.colt + 84 && o.x + o.w > L.colt - 60),   // not from under its feet
    task: () => (L.arrivedAt !== null ? ['go'] : L.walking ? ['lay'] : ['bare']),
    secret: p => (p.holds?.kind === 'cloak' ? ['have'] : null),
    after(dt) {
      if (L.arrivedAt !== null) { if (g.t - L.arrivedAt > 2.6) home(g); return; }
      const nose = L.colt + 84; L.walking = L.things.some(o => !o.by && o.ground?.kind === 'earth' && o.x - 30 < nose && o.x + o.w + 30 > nose);
      if (L.walking) { L.colt += grow(g, 64, 124) * dt; L.bare = Math.max(0, L.bare - dt * .5); } else if ((L.bare += dt) > L.WAIT) g.fail();
      for (const o of L.things) if (o.by) o.fixed = false; else if (!o.fixed && (cx(o) < L.colt - 900 || cx(o) > L.colt + 1500)) Object.assign(o, { x: L.colt - 330, y: 600, vx: 0, vy: 0 });
      if (L.colt > GATE - 40) { L.arrivedAt = g.t; g.emit('lift', GATE + 110, 640); }
    },
  };
  return L;
}

// John 20. "They both ran together." The picture runs too, and nobody may stay behind.
function tomb(g) {
  const Y = 880, land = [], hedge = []; let x = 0;
  const run = (w, ...blocks) => { land.push(earth(x, Y, w)); blocks.forEach(([dx, h, bw = 70]) => hedge.push(block(x + dx, Y, bw, h))); x += w; }, gap = w => { x += w * grow(g, 1, .75); }, step = (dy, w) => { w *= grow(g, 1, 1.5); land.push(shelf(x, Y - dy, w)); x += w; };
  run(1500, [1080, 60]); gap(140); run(640, [330, 66]); gap(160); run(420); run(480, [120, 78], [330, 78]); gap(120); step(70, 210); gap(120); step(130, 210); gap(120); step(40, 210); gap(110);
  run(620, [340, 88]); gap(180); run(260); gap(170); run(280); gap(180); run(560, [180, 70], [400, 90]); gap(110); step(80, 170); gap(130); step(140, 170); gap(140); run(500, [260, 90]); gap(190); run(1700);
  const END = x, L = {
    width: END, Y, solids: [...land, ...hedge], scroll: 0, startAt: g.t + 2.6, goal: { kind: 'tomb', x: END - 560, y: Y }, open: true, spawn: spread(180, 60, Y),
    get far() { return clamp(L.scroll / (END - W), 0, 1); },
    task: () => [g.t < L.startAt ? 'ready' : L.far < 1 ? 'run' : 'go'],
    after(dt) {
      if (g.t > L.startAt) L.scroll = Math.min(END - W, L.scroll + (215 + 55 * L.far) * dt);
      if (L.far > 0 && L.far < 1) for (const p of g.crew) if (!p.by && !p.home && p.x < L.scroll + 2 && !g.die(p, 'slow')) g.reset(p, g.beside(p));
    },
  };
  return L;
}

// John 21. A whole night for nothing; then the net on the right side of the boat, a boat to keep level, 153 big fish to haul ashore between the waves, and breakfast.
function fish(g, later) {
  const Y = 790, SHORE = 1240, IN = 2.5, OUT = 1.6, ALL = 153, w = 560, boat = solid('boat', 200, Y, w, 60), net = thing('net', 480, Y, 64, 44, { light: true }), FIRE = 1740, MEAL = g.crew.length + (g.crew.length < 4 ? 2 : 1), SLIP = grow(g, 1.3, .95);
  const L = {
    solids: [boat, earth(SHORE, 860, W - SHORE)], boat, net, things: [net], water: 900, stage: 'night', tries: 0, castAt: null, side: 0, count: 0, ALL, waveAt: 0, slipAt: -9, landedAt: null, wide: true, SHORE, FIRE, MEAL, served: 0, ateAt: null, tip: 0, pull: 1, pullAt: 0, NEXT: 4.2,
    spawn: i => (later ? { x: SHORE + 70 + i * 44, y: 860 - PH } : { x: boat.x + 70 + i * 52, y: Y - PH }),
    get yell() { return L.stage === 'haul' && L.landedAt === null; }, get mute() { return L.yell; },
    get calm() { return (g.t - L.waveAt) % (IN + OUT) < IN; }, get beat() { return (g.t - L.waveAt) % (IN + OUT); }, IN, OUT,
    ashore: p => !!p.ground && !p.by && cx(p) > SHORE + 20,
    task: () => [L.ateAt !== null ? 'go' : L.landedAt !== null ? (g.t - L.landedAt < 2 ? 'landed' : 'meal') : L.stage === 'night' ? 'night' : L.stage === 'dawn' ? 'right' : L.stage === 'row' ? 'row' : !g.crew.every(L.ashore) ? 'shore' : L.calm ? 'pull' : 'hold', { n: L.landedAt !== null ? L.served : Math.round(L.count), of: MEAL }],
    secret: p => (L.stage === 'row' ? [L.pull > 0 ? 'left' : 'right2'] : L.stage === 'haul' && L.landedAt === null ? [L.ashore(p) ? (L.calm ? 'pull' : 'hold') : 'shore'] : null),
    after(dt) {
      if (L.ateAt !== null) { if (g.t - L.ateAt > 3) home(g); return; }
      if (L.landedAt !== null) {   // "Bring some of the fish you have just caught." They are wet, and slip out of every hand.
        for (const o of L.things) {
          if (o.by && g.t - o.heldAt > SLIP) { const p = o.by; g.release(o); Object.assign(o, { vy: -560, vx: (headed(p) || p.face) * 210, thrown: true, from: p }); g.emit('catch', cx(o), o.y, p.who); }
          if (o.y > 880 || cx(o) < SHORE + 10) { if (o.by) g.release(o); Object.assign(o, { x: SHORE + 60, y: 700, vx: 60, vy: 0 }); }
          if (o.ground && g.rnd() < .006) o.vy = -260;
          if (Math.abs(cx(o) - FIRE) < 58 && cy(o) > 700) { if (o.by) g.release(o); o.gone = true; L.served++; g.stat(o.from, 'aim'); g.emit('bell', FIRE, 780, o.from?.who); }
        }
        L.things = L.things.filter(o => !o.gone);
        if (L.served >= MEAL) { L.ateAt = g.t; g.emit('lift', FIRE, 760); }
        return;
      }
      if (L.stage === 'night' || L.stage === 'dawn') {
        net.vx = clamp(net.vx, -400, 400); if (net.ground?.kind === 'earth') Object.assign(net, { x: cx(boat) - 32, y: Y - 260, vx: 0, vy: 0 });
        if (L.castAt === null) { if (!net.by && net.y + net.h > L.water) { L.castAt = g.t; L.side = cx(net) > cx(boat) ? 1 : -1; net.fixed = true; net.y = L.water - 10; g.emit('splash', cx(net), L.water); } return; }
        if (g.t - L.castAt < 1.5) return;
        if (L.stage === 'dawn' && L.side > 0) { L.stage = 'row'; L.pullAt = g.t + 1.5; g.emit('lift', cx(net), 780); return; }
        L.castAt = null; Object.assign(net, { fixed: false, thrown: false, x: cx(boat) - 32, y: Y - 260, vx: 0, vy: 0 }); g.emit('wrong', cx(boat), 700);
        if (L.stage === 'night' && ++L.tries >= 2) { L.stage = 'dawn'; L.dawnAt = g.t; g.emit('bell', 1500, 700); }
      } else if (L.stage === 'row') {
        // the fish pull the boat over to one side, and everybody leans to the other
        if (g.t > L.pullAt + L.NEXT) { L.pullAt = g.t; L.pull *= -1; g.emit('part', cx(boat) + L.pull * 200, 860); }
        const lean = g.crew.reduce((a, p) => a + clamp((cx(p) - cx(boat)) / (w / 2), -1, 1), 0) / g.crew.length;
        L.tip += ((g.t > L.pullAt ? L.pull * .6 : 0) + lean - L.tip * .25) * .55 * dt; if (Math.abs(L.tip) > 1) return g.fail();
        const x = Math.min(SHORE - w, boat.x + 40 * (1 - .8 * Math.abs(L.tip)) * dt); boat.dx = x - boat.x; boat.x = x; net.x += (cx(boat) - 32 + L.pull * 200 - net.x) * Math.min(1, dt * 3);
        if (x === SHORE - w) { boat.dx = L.tip = 0; L.stage = 'haul'; L.waveAt = g.t; g.emit('thud', SHORE, 860); g.mark(); }
      } else {
        const team = g.crew.filter(p => L.ashore(p) && holding(p, SING)), out = L.beat - IN;
        if (L.calm) L.count = Math.min(ALL, L.count + 24 * team.length / g.crew.length * dt);
        else if (out > grow(g, .45, .85) && team.length && g.t - L.slipAt > 1.5) { L.slipAt = g.t; L.count = Math.max(0, L.count - 18); g.blame(team[0], 'pulled'); g.emit('wrong', cx(team[0]), team[0].y, team[0].who); }
        net.x += (boat.x + 60 + (SHORE - boat.x - 60) * L.count / ALL - net.x) * Math.min(1, dt * 6);
        if (L.count >= ALL) { L.landedAt = g.t; L.things = Array.from({ length: MEAL }, (_, i) => thing('bigfish', SHORE + 50 + i * 26, 860, 62, 30, { light: true })); g.emit('lift', SHORE + 60, 760); }
      }
    },
  };
  if (later) { boat.x = SHORE - w; net.x = boat.x + 60; net.fixed = true; Object.assign(L, { stage: 'haul', waveAt: g.t }); }
  return L;
}

// Acts 27. The ship breaks up in the surf. Some swim, the others come ashore on planks: everybody, all of them safe.
function malta(g) {
  const n = g.crew.length, SEA = 905, team = 150 + n * 48, cap = Math.ceil(n / 2.5), slim = Math.ceil(n / 4), deck = i => solid('deck', i * 190, 760, 190, 90, { at: g.t + grow(g, 9, 13) + i * 3.2 }), R = 3560, SHORE = R + team + 1150;
  const wide = grow(g, 1, 1.3), float = (x, w, c = cap) => plank(x - w * (wide - 1) / 2, 850, w * wide, c);
  const L = {
    width: SHORE + 900, water: SEA, wide: true, SHORE, raft: wagon(R, 852, team, R, SHORE - team - 8, { need: all, top: 300 }), gust: 0,
    solids: [...[0, 1, 2, 3].map(deck), float(850, 230), float(1190, 200), float(1500, 200, slim), float(1800, 230), earth(2130, 830, 380), float(2610, 170, slim), float(2880, 170, slim), float(3150, 200), earth(R - 130, 840, 130), earth(SHORE, 830, 900)],
    spawn: spread(150, 50, 760),
    safe: p => cx(p) > SHORE + 10,
    task() { const x = Math.max(...g.crew.map(cx)), k = g.crew.filter(L.safe).length; return k ? ['shore', { n: k, of: g.crew.length }] : x < 780 ? ['ship'] : x > R - 130 ? ['raft'] : ['plank']; },
    after(dt) {
      L.solids.forEach(s => { if (s.kind === 'deck' && s.on && g.t > s.at) { s.on = false; s.fell = g.t; g.emit('crack', cx(s), 780); g.emit('thud', cx(s), 800); } });
      if (g.crew.every(p => L.safe(p) && p.ground)) { L.ashore = (L.ashore ?? 0) + dt; if (L.ashore > 1.4) home(g); } else L.ashore = 0;
    },
  };
  L.solids.push(L.raft); return L;
}

// In the order in which it all happened. Ecclesiastes stands with its king: after David, before Elijah.
export const MISSIONS = Object.entries({ ark, babel, well, grain, sea, manna, hands, jericho, gideon, giant, cord, carmel, naaman, jonah, lions, wall, shepherds, roof, feed, sheep, zacchaeus, palm, tomb, fish, malta }).map(([key, make]) => ({ key, make }));
