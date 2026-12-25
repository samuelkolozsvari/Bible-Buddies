// The rules of Muki: movement and the six levels. No drawing, no network, so test.js can play it in Node.
export const W = 1920, H = 1080, PW = 54, PH = 58, DT = 1 / 120;
export const LEFT = 1, RIGHT = 2, JUMP = 4, SING = 8;
export const MAX = 8, MIN = 2;
const SPEED = 330, JUMPV = 760, GRAVITY = 2100, GRACE = 8;

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const cx = p => p.x + PW / 2;
const cy = p => p.y + PH / 2;
const earth = (x, y, w) => ({ x, y, w, h: H + 200 - y, kind: 'earth', dx: 0, dy: 0, on: true });
const shelf = (x, y, w) => ({ x, y, w, h: 26, kind: 'shelf', one: true, dx: 0, dy: 0, on: true });
const spread = (x0, gap, y) => i => ({ x: x0 + i * gap, y: y - PH });
const ordinal = n => n + (['th', 'st', 'nd', 'rd'][n] ?? 'th');

function shuffle(a, rnd) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

function lobby() {
  return { key: 'lobby', name: 'Muki', hint: 'Walk around, jump, sing!', solids: [earth(0, 930, W), shelf(120, 815, 220)], spawn: spread(420, 80, 930) };
}

// 1. Everyone has a flower in their own colour. The first one sits too high to reach alone.
function buds(g) {
  const spots = [[960, 728], [220, 790], [1500, 790], [405, 680], [560, 900], [1240, 900], [700, 900], [1110, 900]];
  const L = {
    key: 'buds', name: 'Wake the Garden', hint: 'Find the flower in your colour and SING to it',
    solids: [earth(0, 900, W), shelf(860, 728, 200), shelf(120, 790, 200), shelf(330, 680, 150), shelf(1420, 790, 160)],
    spawn: spread(660, 78, 900), goal: { x: 1660, y: 900 },
    buds: g.crew.map((p, i) => ({ id: p.id, slot: p.slot, x: spots[i][0], y: spots[i][1], open: false })),
    drop(id) { L.buds = L.buds.filter(b => b.id !== id); },
    sang(p) {
      const b = L.buds.find(b => b.id === p.id);
      if (!b.open && Math.abs(b.x - cx(p)) < 75 && Math.abs(b.y - 30 - cy(p)) < 60) { b.open = true; g.emit('bloom', b.x, b.y - 60, p.slot); }
    },
    after() { L.open = L.buds.every(b => b.open); },
  };
  return L;
}

// 2. The gourd only rolls while enough Mukis push at once. It becomes the step up the cliff.
function gourd(g) {
  const G = { x: 520, y: 780, w: 150, h: 120, kind: 'gourd', pushable: true, dx: 0, dy: 0, on: true };
  const L = {
    key: 'gourd', name: 'The Lazy Gourd', hint: 'It only rolls if you push TOGETHER',
    solids: [earth(0, 900, 1300), earth(1300, 670, 620), G], gourd: G, pushers: 0,
    spawn: spread(40, 55, 900), goal: { x: 1650, y: 670 },
    get need() { const n = g.crew.length; return n <= 3 ? n : Math.ceil(n * .75); },
    step(dt) {
      L.pushers = g.crew.filter(p => p.push === G && p.bits & RIGHT && !(p.bits & LEFT) && cx(p) < G.x).length;
      const x = L.open ? G.x : clamp(G.x + (L.pushers >= L.need ? 95 : -22) * dt, 520, 1150);
      G.dx = x - G.x; G.x = x;
      if (!L.open && x >= 1150) { L.open = true; g.emit('thud', 1225, 900); }
    },
  };
  return L;
}

// 3. Lily pads bloom when the whole crew sings at the same moment, then sink again.
function choir(g) {
  const pads = [440, 630, 1180, 1370].map(x => ({ x, y: 850, w: 110, h: 22, kind: 'lily', one: true, dx: 0, dy: 0, on: false }));
  const banks = [earth(0, 860, 360), earth(820, 860, 280), earth(1560, 860, 360)];
  const L = {
    key: 'choir', name: 'Choir Pond', hint: 'All SING at the same moment to raise the lilies',
    solids: [...banks, ...pads], pads, water: 945, left: 0,
    goal: { x: 1660, y: 860 },
    spawn: spread(20, 38, 860),
    respawn: p => ({ x: (p.bank ?? banks[0]).x + 40 + p.slot * 20, y: 740 }),
    sang() {
      if (!g.crew.every(p => g.t - p.songAt < .6)) return;
      g.crew.forEach(p => { p.songAt = -9; });
      L.left = 6; L.open = true; g.emit('chord');
    },
    step(dt) { L.left = Math.max(0, L.left - dt); pads.forEach(s => { s.on = L.left > 0; }); },
    after() { g.crew.forEach(p => { if (banks.includes(p.ground)) p.bank = p.ground; }); },
  };
  return L;
}

// 4. The raft drifts to whichever side the crew leans on. Gusts push back.
function raft(g) {
  const R = { x: 270, y: 820, w: 420, h: 34, kind: 'raft', one: true, dx: 0, dy: 0, on: true, vx: 0, lean: 0 };
  const L = {
    key: 'raft', name: 'Leaf Raft', hint: 'Lean together to steer, and catch every firefly',
    solids: [earth(0, 820, 260), earth(1660, 820, 260), R], raft: R, water: 880, wind: 0, windT: 7,
    flies: [[560, 640], [780, 562], [1000, 640], [1220, 562], [1420, 640]].map(([x, y]) => ({ x, y, got: false })),
    spawn: spread(10, 27, 820), goal: { x: 1690, y: 820 },
    respawn: () => ({ x: R.x + R.w / 2 - PW / 2, y: 560 }),
    step(dt) {
      const out = g.crew.filter(p => !p.home);
      const ashore = out.filter(p => cx(p) < R.x || cx(p) > R.x + R.w);
      L.windT -= dt;
      if (L.windT <= 0) { L.wind = L.wind ? 0 : g.rnd() < .5 ? -1 : 1; L.windT = L.wind ? 1.8 : 6; if (L.wind) g.emit('wind'); }
      const lean = out.length && !ashore.length ? out.reduce((s, p) => s + cx(p) - R.x - R.w / 2, 0) / out.length / (R.w / 2) : 0;
      // Anyone left on a bank makes the raft come back for them.
      const want = ashore.length ? Math.sign(cx(ashore[0]) - R.x - R.w / 2) * 130 : lean * 300 + L.wind * 110;
      R.vx += (want - R.vx) * 1.6 * dt;
      R.lean += (lean - R.lean) * 5 * dt;
      const x = clamp(R.x + R.vx * dt, 270, 1230);
      if (x === 270 || x === 1230) R.vx = 0;
      R.dx = x - R.x; R.x = x;
    },
    after() {
      for (const f of L.flies) {
        if (!f.got && g.crew.some(p => !p.home && Math.hypot(cx(p) - f.x, cy(p) - f.y) < 48)) { f.got = true; g.emit('fly', f.x, f.y); }
      }
      L.open = L.flies.every(f => f.got);
    },
  };
  return L;
}

// 5. Each phone secretly shows when its owner must ring. The big screen never says, so people must talk.
function bells(g) {
  const n = g.crew.length, ids = g.crew.map(p => p.id);
  const seq = shuffle([...ids], g.rnd);
  if (n <= 4) {
    const second = shuffle([...ids], g.rnd);
    if (second[0] === seq[n - 1]) second.reverse();
    seq.push(...second);
  }
  const list = g.crew.map((p, i) => ({ id: p.id, slot: p.slot, x: 170 + i * (1300 / (n - 1)), y: i % 2 ? 785 : 900, rang: -9 }));
  const L = {
    key: 'bells', name: 'Secret Bells', hint: 'Your phone knows your turn. Talk to each other!',
    solids: [earth(0, 900, W), ...list.filter(b => b.y < 900).map(b => shelf(b.x - 75, b.y, 150))],
    bells: list, seq, at: 0, spawn: spread(560, 80, 900), goal: { x: 1660, y: 900 },
    drop(id) {
      L.at = L.seq.slice(0, L.at).filter(s => s !== id).length;
      L.seq = L.seq.filter(s => s !== id); L.bells = L.bells.filter(b => b.id !== id);
    },
    secret(p) {
      const turns = L.seq.flatMap((id, i) => (id === p.id ? [ordinal(i + 1)] : []));
      return `You ring ${turns.join(' and ')}`;
    },
    sang(p) {
      const b = L.bells.find(b => b.id === p.id);
      if (L.at >= L.seq.length || Math.abs(b.x - cx(p)) > 70 || Math.abs(b.y - cy(p)) > 70) return;
      b.rang = g.t;
      if (L.seq[L.at] === p.id) { L.at++; g.emit('bell', b.x, b.y - 190, p.slot); } else { L.at = 0; g.emit('wrong', b.x, b.y - 190); }
    },
    after() { L.open = L.at >= L.seq.length; },
  };
  return L;
}

// 6. Two teams take turns. A team's beat counts only if all of it sings and the other team keeps quiet.
function moon(g) {
  const PERIOD = 1.6, WINDOW = .42, NOTCHES = 8;
  const L = {
    key: 'moon', name: 'Raise the Moon', hint: 'Two teams, one lullaby. Sing only on your ring',
    solids: [earth(0, 900, 800), earth(1120, 900, 800), { ...earth(800, 960, 320), kind: 'pit' }],
    PERIOD, NOTCHES, notch: 0, beat: 0, beatAt: g.t + 5, last: null,
    team: new Map(g.crew.map((p, i) => [p.id, i % 2])),
    // The middle belongs to the moon, so nobody can be on both sides.
    spawn: i => ({ x: (i % 2 ? 1180 : 420) + (i >> 1) * 80, y: 900 - PH }),
    drop(id) {
      L.team.delete(id);
      const sizes = [0, 1].map(k => [...L.team.values()].filter(v => v === k).length);
      const empty = sizes.indexOf(0);
      if (empty >= 0) L.team.set([...L.team.keys()][0], empty);
    },
    secret: p => (L.team.get(p.id) ? 'Team RIGHT' : 'Team LEFT'),
    after() {
      if (L.open || g.t < L.beatAt + WINDOW) return;
      const now = L.beat % 2;
      const sang = p => Math.abs(p.songAt - L.beatAt) <= WINDOW;
      const inPlace = p => (L.team.get(p.id) ? cx(p) > 960 : cx(p) < 960);
      const ok = g.crew.every(p => (L.team.get(p.id) === now ? sang(p) && inPlace(p) : !sang(p)));
      L.notch = clamp(L.notch + (ok ? 1 : -1), 0, NOTCHES);
      L.last = { ok, team: now, at: g.t };
      g.emit(ok ? 'lift' : 'wrong', now ? 1620 : 300, 420);
      L.beat++; L.beatAt += PERIOD;
      if (L.notch === NOTCHES) { L.open = true; g.crew.forEach(p => { p.home = true; }); }
    },
  };
  return L;
}

export const LEVELS = [buds, gourd, choir, raft, bells, moon];
export const NAMES = ['Wake the Garden', 'The Lazy Gourd', 'Choir Pond', 'Leaf Raft', 'Secret Bells', 'Raise the Moon'];

export class Game {
  constructor(rnd = Math.random) {
    Object.assign(this, { rnd, t: 0, players: [], events: [], index: -1 });
    this.toLobby();
  }

  emit(k, x = W / 2, y = H / 2, slot = 0) { this.events.push({ k, x, y, slot }); }

  get crew() { return this.players.filter(p => p.crew); }

  join(id) {
    const old = this.players.find(p => p.id === id);
    if (old) { old.gone = null; return true; }
    if (this.players.length >= MAX) return false;
    let slot = 0;
    while (this.players.some(p => p.slot === slot)) slot++;
    const p = { id, slot, bits: 0, pressed: 0, gone: null, crew: false, w: PW };
    this.players.push(p);
    this.players.sort((a, b) => a.slot - b.slot);
    this.reset(p, this.L.spawn(slot));
    p.crew = this.phase === 'lobby';
    if (p.crew) this.emit('join', cx(p), cy(p), slot);
    return true;
  }

  leave(id) {
    const p = this.players.find(p => p.id === id);
    if (p) { p.gone = this.t; p.bits = 0; }
  }

  input(id, bits) {
    const p = this.players.find(p => p.id === id);
    if (!p) return;
    p.pressed |= bits & ~p.bits;   // a tap shorter than one step still counts
    p.bits = bits;
  }

  reset(p, at) {
    Object.assign(p, { x: at.x, y: at.y, vx: 0, vy: 0, dx: 0, dy: 0, face: 1, ground: null, push: null, coyote: 0, buffer: 0, songAt: -9, landAt: -9, home: false, homeAt: 0, bank: null });
  }

  load(make, phase, index) {
    this.players.forEach(p => { p.crew = true; p.pressed = 0; });
    Object.assign(this, { phase, index, since: this.t });
    this.L = make(this);
    this.crew.forEach((p, i) => this.reset(p, this.L.spawn(i)));
    this.emit('level');
  }

  toLobby() { this.load(lobby, 'lobby', -1); }

  start(index = 0) {
    if (LEVELS[index] && this.players.filter(p => p.gone === null).length >= MIN) this.load(LEVELS[index], 'play', index);
  }

  remove(p) {
    this.players = this.players.filter(q => q !== p);
    this.players.forEach(q => { if (q.ground === p) q.ground = null; });
    if (p.crew) this.L.drop?.(p.id);
  }

  step(dt = DT) {
    this.t += dt;
    const L = this.L;
    this.players.filter(p => p.gone !== null && this.t - p.gone > GRACE).forEach(p => this.remove(p));
    if (this.phase !== 'lobby' && this.crew.length < MIN) return this.toLobby();
    if (this.phase === 'won' && this.t - this.since > 3) return LEVELS[this.index + 1] ? this.load(LEVELS[this.index + 1], 'play', this.index + 1) : this.finish();
    if (this.phase === 'end' && this.t - this.since > 14) return this.toLobby();

    L.step?.(dt);
    const crew = this.crew;
    // Lowest first, so whoever is being stood on has already moved.
    for (const p of [...crew].sort((a, b) => b.y - a.y)) this.move(p, dt);
    for (const p of crew) {
      if (p.pressed & SING) {
        p.songAt = this.t;
        this.emit('sing', cx(p), p.y, p.slot);
        if (this.phase === 'play') L.sang?.(p);
      }
      p.pressed = 0;
    }
    if (this.phase !== 'play') return;
    L.after?.();
    if (L.open && L.goal) {
      for (const p of crew) {
        if (!p.home && p.ground && cx(p) > L.goal.x + 50 && cx(p) < L.goal.x + 170 && Math.abs(p.y + PH - L.goal.y) < 8) {
          p.home = true; p.homeAt = this.t; this.emit('home', cx(p), cy(p), p.slot);
        }
      }
    }
    if (crew.every(p => p.home)) { this.phase = 'won'; this.since = this.t; this.emit('win'); }
  }

  finish() { this.phase = 'end'; this.since = this.t; }

  move(p, dt) {
    if (p.home && this.L.goal) { p.dx = p.dy = 0; p.ground = null; return; }
    const { solids } = this.L;
    const ox = p.x, oy = p.y;
    const dir = (p.bits & RIGHT ? 1 : 0) - (p.bits & LEFT ? 1 : 0);
    if (dir) p.face = dir;
    const acc = (p.ground ? 3200 : 2200) * dt;
    p.vx += clamp(dir * SPEED - p.vx, -acc, acc);
    p.buffer = p.pressed & JUMP ? .12 : p.buffer - dt;
    p.coyote = p.ground ? .1 : p.coyote - dt;
    if (p.ground) { p.x += p.ground.dx; p.y += p.ground.dy; }
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -JUMPV; p.buffer = p.coyote = 0;
      this.emit('jump', cx(p), p.y + PH, p.slot);
    }
    if (p.vy < -420 && !(p.bits & JUMP)) p.vy = -420;   // let go early for a short hop
    p.vy = Math.min(p.vy + GRAVITY * dt, 1100);

    p.x += p.vx * dt;
    p.push = null;
    const walls = solids.filter(s => s.on && !s.one);
    const inside = s => p.x + PW > s.x && p.x < s.x + s.w && p.y + PH > s.y + .5 && p.y < s.y + s.h;
    for (const s of walls) {
      if (!inside(s)) continue;
      const side = cx(p) < s.x + s.w / 2 ? 1 : -1;
      p.x = side > 0 ? s.x - PW : s.x + s.w;
      if (dir === side) { p.vx = s.pushable ? dir * 130 : 0; p.push = s; }
    }
    p.x = clamp(p.x, 0, W - PW);
    // Squeezed between two walls: pop out on top.
    const stuck = walls.find(inside);
    if (stuck) { p.y = stuck.y - PH; p.vy = 0; }

    const before = p.y + PH, falling = !p.ground;
    p.y += p.vy * dt;
    p.ground = null;
    const heads = this.crew.filter(q => q !== p && !q.home);
    if (p.vy >= 0) {
      for (const s of [...solids.filter(s => s.on), ...heads]) {
        const over = Math.min(p.x + PW, s.x + s.w) - Math.max(p.x, s.x);
        if (over > (s.id ? 12 : 0) && before <= s.y + 4 && p.y + PH >= s.y && (!p.ground || s.y < p.ground.y)) p.ground = s;
      }
      if (p.ground) {
        if (falling && p.vy > 250) { p.landAt = this.t; this.emit('land', cx(p), p.ground.y, p.slot); }
        p.y = p.ground.y - PH; p.vy = 0;
      }
    } else {
      const roof = walls.find(inside);
      if (roof) { p.y = roof.y + roof.h; p.vy = 0; }
    }
    if (p.y > (this.L.water ?? H + 60)) {
      this.emit('splash', cx(p), this.L.water ?? H, p.slot);
      const { songAt, bank } = p;
      this.reset(p, this.L.respawn?.(p) ?? this.L.spawn(p.slot));
      Object.assign(p, { songAt, bank });
      return;
    }
    p.dx = p.x - ox; p.dy = p.y - oy;
  }

  // What a phone should show. The big screen never sees `secret`.
  phoneView(id) {
    const p = this.players.find(p => p.id === id);
    if (!p) return { full: true };
    const enough = this.players.filter(q => q.gone === null).length >= MIN;
    if (this.phase === 'lobby') return { slot: p.slot, start: enough, title: 'You are in!', hint: enough ? 'Everyone here? Press START' : 'Waiting for one more player' };
    if (!p.crew) return { slot: p.slot, title: 'Hold on', hint: 'You join in the next level' };
    if (this.phase === 'won') return { slot: p.slot, title: 'Hooray!', hint: '' };
    if (this.phase === 'end') return { slot: p.slot, title: 'The moon is up!', hint: 'Thank you for singing' };
    return { slot: p.slot, title: this.L.name, hint: this.L.hint, secret: this.L.secret?.(p) };
  }
}
