// Bots play every level through the same inputs a phone sends, with 2 to 8 players.
import test from 'node:test';
import assert from 'node:assert/strict';
import { WebSocket } from 'ws';
import { Game, LEVELS, NAMES, DT, PW, LEFT, RIGHT, JUMP, SING } from './public/game.js';
import { startServer, lanAddresses } from './server.js';

const mid = p => p.x + PW / 2;
const rng = seed => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const go = (p, x, tol = 12) => (mid(p) < x - tol ? RIGHT : mid(p) > x + tol ? LEFT : 0);
const tick = (g, every = .3) => Math.floor(g.t / DT) % Math.round(every / DT) < 6;

function newGame(n, level) {
  const g = new Game(rng(n * 97 + level + 1));
  for (let i = 0; i < n; i++) assert.ok(g.join('bot' + i));
  g.start(level);
  assert.equal(g.phase, 'play');
  return g;
}

// Walk to x; jump at walls, and hop up when the target is above.
function walk(g, p, x, y = p.y + 58) {
  const above = y < p.y + 58 - 20;
  let bits = go(p, x);
  if (p.ground && ((p.push && !p.push.pushable) || (above && Math.abs(mid(p) - x) < 150))) bits |= JUMP;
  if (!p.ground && p.vy < 0) bits |= JUMP;
  return bits;
}

const bots = {
  buds(g, p, i) {
    const L = g.L, b = L.buds.find(b => b.id === p.id);
    if (L.open) return walk(g, p, L.goal.x + 110, L.goal.y);
    const high = L.buds.find(b => b.y === 728);
    const first = g.crew.find(q => q.id === high?.id), second = g.crew.find(q => q !== first);
    if (high && !high.open && p === second) return go(p, 830, 4);          // be the step
    if (p === first && !b.open) {
      if (p.y + 58 <= 730) return go(p, b.x) | (tick(g) ? SING : 0);
      if (p.ground === second) return RIGHT | JUMP;
      return walk(g, p, mid(second), second.y);
    }
    if (b.open) return go(p, 1240, 60);
    if (Math.abs(b.x - mid(p)) < 40 && Math.abs(b.y - p.y - 58) < 10) return tick(g) ? SING : 0;
    if (b.y === 680 && p.y + 58 > 795) return walk(g, p, 220, 790);
    return walk(g, p, b.x, b.y);
  },
  gourd(g, p) {
    const L = g.L;
    if (!L.open) return RIGHT;
    if (p.y + 58 <= 671) return go(p, L.goal.x + 110);
    return RIGHT | (p.ground && (p.push || p.ground === L.gourd) ? JUMP : p.vy < 0 ? JUMP : 0);
  },
  choir(g, p) {
    const L = g.L, foot = mid(p);
    const bankEnd = foot < 360 ? 330 : foot > 820 && foot < 1100 ? 1070 : null;
    if (p.home) return tick(g) ? SING : 0;
    if (foot > 1560) return go(p, L.goal.x + 110) | (tick(g) ? SING : 0);
    if (L.left < 3 && p.ground?.kind === 'earth') return go(p, bankEnd) | (tick(g) && L.left < .1 ? SING : 0);
    const s = p.ground;
    const edge = s && !s.id && foot > s.x + s.w - 25;
    return RIGHT | (edge || (s?.id && !tick(g)) || (!s && p.vy < 0) ? JUMP : 0);
  },
  raft(g, p, i) {
    const L = g.L, R = L.raft, centre = R.x + R.w / 2;
    if (L.open && p.ground?.kind === 'earth' && mid(p) > 1660) return go(p, L.goal.x + 110);
    if (L.open && R.x > 1200) return walk(g, p, 1800);
    const next = L.flies.find(f => !f.got) ?? { x: 1500, y: 900 };
    if (mid(p) < R.x + 30) return RIGHT;
    // Everyone leans to steer; the first bot hunts from the second one's head.
    const lean = Math.max(-150, Math.min(150, (next.x - centre) * .5 - R.vx * .5 - L.wind * 50));
    const [first, second] = g.crew;
    if (p === first && Math.abs(next.x - centre) < 60 && next.y < 800) {
      if (next.y > 600 || p.ground === second) return go(p, next.x, 8) | (p.ground ? (Math.abs(mid(p) - next.x) < 45 ? JUMP : 0) : p.vy < 0 ? JUMP : 0);
      return walk(g, p, mid(second), second.y);
    }
    if (p === second && Math.abs(next.x - centre) < 60 && next.y < 600) return go(p, next.x, 8);
    return go(p, centre + lean, 10);
  },
  bells(g, p) {
    const L = g.L;
    if (L.open) return walk(g, p, L.goal.x + 110, L.goal.y);
    const b = L.bells.find(b => b.id === p.id);
    if (Math.abs(b.x - mid(p)) > 30 || Math.abs(b.y - p.y - 58) > 10) return walk(g, p, b.x, b.y);
    return L.seq[L.at] === p.id && tick(g) ? SING : 0;
  },
  moon(g, p) {
    const L = g.L;
    return L.team.get(p.id) === L.beat % 2 && Math.abs(g.t - L.beatAt) < .1 ? SING : 0;
  },
};

function play(g, limit, bot = bots[g.L.key]) {
  const end = g.t + limit;
  while (g.phase === 'play' && g.t < end) {
    g.crew.forEach((p, i) => { if (p.gone === null) g.input(p.id, bot(g, p, i)); });
    g.step();
    g.events.length = 0;
    for (const p of g.players) assert.ok(Number.isFinite(p.x + p.y) && p.x >= 0 && p.x <= 1920 - PW, 'player left the world');
  }
  return g.phase;
}

for (let level = 0; level < LEVELS.length; level++) {
  for (let n = 2; n <= 8; n++) {
    test(`${NAMES[level]}: ${n} players can finish`, () => {
      const g = newGame(n, level);
      assert.equal(g.L.name, NAMES[level]);
      assert.equal(play(g, 180), 'won');
    });
  }
}

test('one idle player blocks the levels that need everyone', () => {
  for (const level of [1, 2, 3, 5]) {
    const g = newGame(2, level), bot = bots[g.L.key];
    assert.equal(play(g, 60, (g, p, i) => (i ? 0 : bot(g, p, i))), 'play', NAMES[level]);
  }
});

test('levels stay finishable when a player leaves for good', () => {
  for (let level = 0; level < LEVELS.length; level++) {
    for (const quitter of ['bot0', 'bot2']) {
      const g = newGame(3, level);
      play(g, 1);
      g.leave(quitter);
      assert.equal(play(g, 190), 'won', `${NAMES[level]} without ${quitter}`);
      assert.equal(g.crew.length, 2);
    }
  }
});

test('joining: 8 at most, no solo start, latecomers wait, returning phones keep their Muki', () => {
  const g = new Game(rng(5));
  g.join('a'); g.start(0);
  assert.equal(g.phase, 'lobby');
  g.join('b'); g.start(0);
  assert.equal(g.phase, 'play');
  g.join('c');
  assert.equal(g.crew.length, 2);
  g.start(1);
  assert.equal(g.crew.length, 3);
  g.leave('b');
  for (let t = 0; t < 4; t += DT) g.step();
  g.join('b');
  for (let t = 0; t < 8; t += DT) g.step();
  assert.equal(g.players.find(p => p.id === 'b').slot, 1);
  for (const id of 'defgh') assert.ok(g.join(id));
  assert.equal(g.join('i'), false);
  assert.deepEqual(g.phoneView('i'), { full: true });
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
    host.send(JSON.stringify({ id: 'abcdefgh1', m: { title: 'hi' } }));
    await until(() => phone.log.length);
    assert.deepEqual(phone.log, [{ title: 'hi' }]);
    phone.close();
    await until(() => host.log.at(-1).t === 'leave');
    await assert.rejects(open('/ws-host', { origin: 'http://evil.example' }));
    await assert.rejects(open('/ws?id=NOPE'));
    assert.equal((await fetch(`http://127.0.0.1:${s.port}/server.js`)).status, 404);
    assert.equal((await fetch(`http://127.0.0.1:${s.port}/..%2fserver.js`)).status, 404);
    const [lan] = lanAddresses();
    if (lan) await assert.rejects(new Promise((ok, no) => { const w = new WebSocket(`ws://${lan}:${s.port}/ws-host`); w.on('open', ok); w.on('error', no); }));
  } finally { s.close(); }
});

test('wifi address wins over virtual adapters', () => {
  const a = (address, internal = false) => [{ family: 'IPv4', address, internal }];
  assert.deepEqual(lanAddresses({ lo0: a('127.0.0.1', true), utun3: a('10.8.0.2'), 'vEthernet (WSL)': a('192.168.99.1'), en0: a('10.0.0.5'), en5: a('169.254.1.1') }), ['10.0.0.5', '192.168.99.1', '10.8.0.2']);
});
