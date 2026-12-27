// The engine of Bible Buddies: players, movement and the order of play. No drawing, no network, so test.js can play it in Node.
import { W, H, PW, PH, DT, LEFT, RIGHT, JUMP, SING, GRAVITY, clamp, cx, cy, run, root } from './kit.js';
import { MISSIONS, lobby } from './missions.js';
import { say } from './text.js';
import { filmTime } from './voice.js';
export { W, H, PW, PH, DT, LEFT, RIGHT, JUMP, SING, MISSIONS };
export const MAX = 8, MIN = 2, HEROES = 14, WON_TIME = 7;
const LOOSE = ['pit', 'lift', 'ferry', 'wagon', 'plank', 'deck'];   // no place to come back to
const SPEED = 330, JUMPV = 800, GRACE = 8;

export class Game {
  constructor(rnd = Math.random) {
    Object.assign(this, { rnd, t: 0, players: [], events: [], index: -1, lang: 'en' });
    this.toLobby();
  }

  say(path, vars) { return say(this.lang, path, vars); }

  emit(k, x = W / 2, y = H / 2, who = 0) { this.events.push({ k, x, y, who }); }

  // What people did, for the prizes after a mission; and who is to blame right now, for all to see.
  stat(p, k) { if (p?.stats && this.phase === 'play') p.stats[k] = (p.stats[k] ?? 0) + 1; }

  blame(p, key) { this.L.blame = { who: p.who, key, at: this.t }; this.stat(p, 'blame'); }

  get here() { return this.players.filter(p => p.gone === null); }

  get crew() { return this.players.filter(p => p.crew); }

  join(id) {
    const old = this.players.find(p => p.id === id);
    if (old) { old.gone = null; return true; }
    if (this.players.length >= MAX) return false;
    let slot = 0;
    while (this.players.some(p => p.slot === slot)) slot++;
    let who = 0;
    while (this.players.some(p => p.who === who)) who++;
    const p = { id, slot, who, ready: false, bits: 0, pressed: 0, gone: null, crew: false, w: PW, h: PH, raw: 0, holds: null, by: null, stats: {} };
    this.players.push(p);
    this.players.sort((a, b) => a.slot - b.slot);
    this.reset(p, this.L.spawn(slot));
    p.crew = this.phase === 'lobby';
    if (p.crew) this.emit('join', cx(p), cy(p), who);
    return true;
  }

  // Step to the next hero that nobody else has.
  pick(id, d) {
    const p = this.players.find(p => p.id === id);
    if (!p || this.phase !== 'lobby') return;
    do p.who = (p.who + d + HEROES) % HEROES; while (this.players.some(q => q !== p && q.who === p.who));
    this.emit('join', cx(p), cy(p), p.who);
  }

  leave(id) {
    const p = this.players.find(p => p.id === id);
    if (p) { p.gone = this.t; p.raw = 0; (this.L.body?.get(id) ?? p).bits = 0; }
  }

  input(id, bits) {
    const p = this.players.find(p => p.id === id);
    if (!p) return;
    p.raw = bits;
    const b = this.L.body?.get(id) ?? p;   // at Babel a phone moves somebody else
    b.pressed |= bits & ~b.bits;   // a tap shorter than one step still counts
    b.bits = bits;
  }

  reset(p, at) {
    if (p.by) this.release(p);
    if (p.holds) this.release(p.holds);
    Object.assign(p, { x: at.x, y: at.y, vx: 0, vy: 0, dx: 0, dy: 0, face: 1, ground: null, push: null, coyote: 0, buffer: 0, songAt: -9, dipAt: -9, landAt: -9, home: false, homeAt: 0, stun: 0, fly: false, from: null, freeAt: -9, heldAt: 0, wet: 0 });
  }

  // Knocked off their feet: drops everything and tumbles until the next landing.
  knock(p, vx, vy, time = .5) {
    if (p.by) this.release(p);
    if (p.holds) this.release(p.holds);
    Object.assign(p, { stun: this.t + time, vx, vy, ground: null, fly: true, from: null });
    this.emit('ouch', cx(p), p.y, p.who);
  }

  // ---------- grab and throw: things and friends alike ----------
  release(o) { o.by.holds = null; o.by = null; o.vx = o.vy = 0; o.freeAt = this.t; o.ground = null; }

  // On solid ground, or on top of friends who are.
  firm(p) { return !!p.ground && (!p.ground.id || this.firm(p.ground)); }

  // Friends can only be lifted with firm footing, or two could throw each other up through the sky.
  grab(p) {
    const { L } = this;
    const far = o => { const dx = Math.abs(cx(o) - cx(p)), dy = Math.abs(o.y + o.h - p.y - PH); return dx < (o.w + PW) / 2 + 28 && dy < 130 ? dx + dy * .5 : Infinity; };
    const free = o => o !== p && !o.by && (!o.fixed || o.leaf) && this.t - o.freeAt > .25;
    const list = [...(L.things ?? []).filter(o => free(o) && (L.may?.(p, o) ?? true)).map(o => [far(o) - 40, o]), ...(this.firm(p) ? this.crew : []).filter(q => free(q) && q !== p.ground && !q.home && q.gone === null).map(q => [far(q), q])];
    const [d, o] = list.sort((a, b) => a[0] - b[0])[0] ?? [Infinity];
    if (d === Infinity) return false;
    this.emit(o.thrown || o.fly ? 'catch' : 'grab', cx(o), o.y, p.who);
    if (o.id) this.stat(p, 'lift');
    Object.assign(o, { by: p, heldAt: this.t, thrown: false, fly: false, ground: null, vx: 0, vy: 0 }); p.holds = o;
    return true;
  }

  // Running throws far, standing still throws high.
  hurl(p) {
    const o = p.holds, dir = (p.bits & RIGHT ? 1 : 0) - (p.bits & LEFT ? 1 : 0);
    this.release(o);
    Object.assign(o, { vx: dir ? dir * 760 : p.face * 240, vy: dir ? -620 : -980, from: p });
    if (o.id) { o.fly = true; this.stat(o, 'flown'); this.stat(p, 'hurl'); } else o.thrown = true;
    this.emit('sling', cx(o), o.y, p.who);
  }

  // Whatever flies fast knocks over whoever it meets.
  bump(o) {
    if (Math.hypot(o.vx, o.vy) < 280) return;
    const q = this.crew.find(q => q !== o && !q.by && !q.home && !q.fly && this.t > q.stun && !(q === o.from && this.t - o.freeAt < .4) && Math.abs(cx(q) - cx(o)) < (PW + o.w) / 2 - 6 && Math.abs(cy(q) - cy(o)) < (PH + o.h) / 2 - 10);
    if (!q) return;
    this.stat(o.from, 'bonk'); this.emit('bonk', cx(q), q.y, q.who);
    this.knock(q, o.vx * .55, -300, .45); o.vx *= -.25;
  }

  // Loose things fall, bounce, roll and stroll.
  drift(o, dt) {
    if (o.by && this.L.width && o.by.last) o.home = [o.by.last.x, o.by.last.y];
    if (o.by || o.fixed) return;
    const { solids, wide } = this.L, over = s => o.x + o.w > s.x && o.x < s.x + s.w;
    if (o.ground) { o.x += o.ground.dx; const v = o.walk ?? 0, a = 2200 * dt; o.vx += clamp(v - o.vx, -a, a); }
    o.vy = Math.min(o.vy + GRAVITY * dt, 1100);
    const x0 = o.x; o.x += o.vx * dt;
    if (solids.some(s => s.on && !s.one && over(s) && o.y + o.h > s.y + .5 && o.y < s.y + s.h)) { o.x = x0; o.vx *= -.35; if (o.walk) o.walk *= -1; }
    const end = this.L.width ?? W;
    if (!wide && (o.x < 0 || o.x > end - o.w)) { o.x = clamp(o.x, 0, end - o.w); o.vx *= -.35; if (o.walk) o.walk *= -1; }
    const before = o.y + o.h, had = o.ground; o.y += o.vy * dt; o.ground = null;
    if (o.vy >= 0) for (const s of solids) if (s.on && over(s) && before <= s.y + 4 && o.y + o.h >= s.y && (!o.ground || s.y < o.ground.y)) o.ground = s;
    if (o.ground) { if (!had && o.vy > 300) this.emit('land', cx(o), o.ground.y); o.y = o.ground.y - o.h; o.vy = 0; o.thrown = false; }
    if (o.thrown && o.hard) this.bump(o);
    if ((o.y > H + 60 || o.ground?.kind === 'pit') && !this.L.water) { [o.x, o.y] = o.home; o.vx = o.vy = 0; }
  }

  // Everyone who is carried sits on top of their carrier, tower and all.
  stack(p) {
    const o = p.holds; if (!o) return;
    o.x = p.x + (PW - o.w) / 2; o.y = p.y - o.h; o.face = p.face;
    if (o.id) this.stack(o);
  }

  // Long missions have a halfway point: whoever falls after it takes the team back there, not to the start.
  mark(part = 1) { if (part > this.half) { Object.assign(this, { half: part, markAt: this.t, upTo: this.spent + this.t - this.since }); this.emit('half'); } }

  load({ key, make }, phase, index, half = -1) {
    this.players.forEach(p => { p.crew = true; p.pressed = p.bits = 0; p.holds = p.by = null; if (half < 0) p.stats = {}; });   // the prizes count every try
    Object.assign(this, { phase, index, since: this.t, half: Math.max(0, half), markAt: -9 }); this.spent = half < 1 ? 0 : this.upTo;
    this.L = make(this, this.half); this.L.key = key; this.L.cam = 0;
    this.crew.forEach((p, i) => this.reset(p, this.L.spawn(i))); this.follow(0, true);
    this.emit('level');
  }

  toLobby() { this.load({ key: 'lobby', make: lobby }, 'lobby', -1); this.players.forEach(p => { p.ready = false; }); }

  // The one button besides the controller: READY in the lobby and on the story page, SKIP in a film. It only counts when everybody has pressed it.
  ready(id) {
    const p = this.players.find(p => p.id === id);
    if (!p || !['lobby', 'story', 'film'].includes(this.phase)) return;
    p.ready = !p.ready; if (p.ready && this.phase !== 'film') this.emit('bell', cx(p), cy(p), p.who);
  }

  get allReady() { return this.here.length >= MIN && this.here.every(p => p.ready); }

  // The story page comes first; begin() opens the mission itself.
  start(index = 0) {
    if (!MISSIONS[index] || this.here.length < MIN || (this.phase === 'lobby' && !this.allReady)) return false;
    this.players.forEach(p => { p.ready = false; p.pressed = 0; });
    Object.assign(this, { phase: 'story', index, since: this.t });
    this.emit('page');
    return true;
  }

  begin() { if (this.phase === 'story') this.load(MISSIONS[this.index], 'play', this.index); }

  retry(half = 0) { if (this.index >= 0 && this.phase !== 'story') this.load(MISSIONS[this.index], 'play', this.index, half); }

  // After the film: the next mission, or the end of the journey.
  next() { if (this.phase === 'film') MISSIONS[this.index + 1] && this.here.length >= MIN ? this.start(this.index + 1) : this.finish(); }

  // The whole team has to try again.
  fail() { if (this.phase === 'play') { this.phase = 'lost'; this.since = this.t; this.emit('lost'); } }

  // Whoever falls or is caught ends the try for everybody. A phone that has lost its connection does not.
  die(p, key) {
    if (this.phase !== 'play' || p.gone !== null) return false;
    this.blame(p, key); this.fail(); return true;
  }

  fall(p) {
    this.emit('splash', cx(p), Math.min(this.L.water ?? H, H - 40), p.who); this.stat(p, 'splash');
    if (!this.L.fell?.(p) && !this.die(p, 'fell') && this.phase !== 'lost') this.reset(p, this.L.width ? this.beside(p) : this.L.spawn(p.slot));
  }

  // Why the mission starts again: somebody's name, or what went wrong.
  get why() { const b = this.L.blame; return b?.at === this.since ? this.say(`blame.${b.key}`, { who: this.say(`heroes.${b.who}.0`) }) : this.say(`m.${this.L.key}.lost`); }

  remove(p) {
    if (p.by) this.release(p);
    if (p.holds) this.release(p.holds);
    this.players = this.players.filter(q => q !== p);
    this.players.forEach(q => { if (q.ground === p) q.ground = null; });
    if (p.crew && this.crew.length) this.L.drop?.(p.id);
  }

  step(dt = DT) {
    this.t += dt;
    const L = this.L, age = this.t - this.since;
    this.players.filter(p => p.gone !== null && this.t - p.gone > GRACE).forEach(p => this.remove(p));
    if (this.phase === 'story') {
      if (this.players.length < MIN) return this.toLobby();
      this.players.forEach(p => { p.pressed = 0; });
      if (this.allReady) this.begin();
      return;
    }
    if (this.phase !== 'lobby' && this.crew.length < MIN) return this.toLobby();
    if (this.phase === 'won' && age > WON_TIME) { this.players.forEach(p => { p.ready = false; p.pressed = 0; }); this.phase = 'film'; this.since = this.t; this.emit('film'); return; }
    if (this.phase === 'film') {
      this.players.forEach(p => { p.pressed = 0; });
      if (age > filmTime(this.L.key) || this.allReady) this.next();
      return;
    }
    if (this.phase === 'end' && age > 20) return this.toLobby();
    if (this.phase === 'lost') { if (age > 2.6) this.retry(this.half); return; }

    if (this.phase !== 'won') { L.step?.(dt); if (this.phase === 'play') run(this, dt); }
    this.follow(dt);
    // Lowest first, so whoever is being stood on has already moved.
    for (const p of [...this.crew].sort((a, b) => b.y - a.y)) this.move(p, dt);
    for (const p of this.crew) {
      if (p.pressed & SING && this.t > p.stun && !p.by && !p.home) {
        if (p.holds) this.hurl(p);
        else if ((L.yell || !this.grab(p)) && !L.mute) {
          p.songAt = this.t;
          this.emit('sing', cx(p), p.y, p.who);
          if (this.phase === 'play') L.sang?.(p);
        }
      }
      p.pressed = 0;
    }
    for (const p of this.crew) if (p.fly) this.bump(p);
    L.things?.forEach(o => this.drift(o, dt));
    for (const p of this.crew) if (!p.by) this.stack(p);
    if (this.phase === 'lobby') L.after(dt);
    if (this.phase !== 'play') return;
    L.after?.(dt);
    const crew = this.crew;
    if (L.open && L.goal) {
      for (const p of crew) {
        // Walking in, being carried in and being thrown in all count.
        if (!p.home && cx(p) > L.goal.x + 50 && cx(p) < L.goal.x + 170 && p.y + PH > L.goal.y - 150 && p.y < L.goal.y) {
          if (p.by) this.release(p);
          if (p.holds) this.release(p.holds);
          p.home = true; p.homeAt = this.t;
          this.emit('home', cx(p), cy(p), p.who);
        }
      }
    }
    if (crew.every(p => p.home)) { this.took = this.spent + this.t - this.since; this.prizes = this.judge(); this.phase = 'won'; this.since = this.t; this.emit('win'); }
  }

  // Long missions scroll: the picture stays with the middle of the team, and nobody can walk out of it.
  follow(dt, now = false) {
    const { L } = this, xs = this.crew.filter(p => !p.home && !p.fly).map(cx); if (L.scroll !== undefined) { L.cam = L.scroll; return; } if (!L.width || !xs.length) return;
    if (L.focus !== undefined) xs.push(L.focus);
    L.cam += (clamp((Math.min(...xs) + Math.max(...xs)) / 2 - W / 2, 0, L.width - W) - L.cam) * (now ? 1 : Math.min(1, dt * 5));
  }

  // Where someone who fell comes back: from above, next to a friend on firm ground.
  beside(p) {
    const q = this.crew.filter(q => q !== p && !q.home && !q.by && q.ground && root(q) && !LOOSE.includes(root(q).kind)).sort((a, b) => Math.abs(a.x - p.x) - Math.abs(b.x - p.x))[0];
    return q ? { x: q.x, y: q.y - 260 } : p.last ?? this.L.spawn(p.slot);
  }

  // Up to three prizes, each for somebody else: whoever did most of something.
  judge() {
    const won = [];
    for (const k of ['flown', 'splash', 'blame', 'bonk', 'aim', 'lift', 'hurl']) {
      const p = this.crew.filter(p => p.stats[k] && !won.some(w => w.who === p.who)).sort((a, b) => b.stats[k] - a.stats[k])[0];
      if (p) won.push({ k, who: p.who, n: p.stats[k] });
    }
    const calm = this.crew.find(p => !won.some(w => w.who === p.who));
    if (won.length < 3 && calm) won.push({ k: 'calm', who: calm.who, n: 0 });
    return won.slice(0, 3);
  }

  finish() { this.phase = 'end'; this.since = this.t; this.emit('end'); }

  // Shift a player without walking, stopping at walls.
  nudge(p, dx, dy) {
    const blocked = () => this.L.solids.some(s => s.on && !s.one && p.x + PW > s.x && p.x < s.x + s.w && p.y + PH > s.y + .5 && p.y < s.y + s.h);
    const { x, y } = p;
    p.x = clamp(x + dx, this.L.cam, this.L.cam + W - PW); if (blocked()) p.x = x;
    p.y = y + dy; if (blocked()) p.y = y;
  }

  move(p, dt) {
    if (p.home && this.L.goal) { p.dx = p.dy = 0; p.ground = null; return; }
    if (p.by) {   // carried: JUMP hops off
      p.dx = p.dy = 0; p.ground = null;
      if (p.pressed & JUMP && this.t - p.heldAt > .3) { this.release(p); p.vy = -560; this.emit('jump', cx(p), p.y, p.who); }
      return;
    }
    const { solids } = this.L;
    const ox = p.x, oy = p.y, free = this.t > p.stun && !p.fly, heavy = p.holds && !p.holds.light, bits = free ? p.bits : 0;
    const dir = (bits & RIGHT ? 1 : 0) - (bits & LEFT ? 1 : 0);
    if (dir) p.face = dir;
    const acc = (p.ground ? 3200 : free ? 2200 : 60) * dt, top = SPEED * (heavy ? .74 : 1);
    p.vx += clamp(dir * top - p.vx, -acc, acc);
    p.buffer = free && p.pressed & JUMP ? .12 : p.buffer - dt;
    p.coyote = p.ground ? .1 : p.coyote - dt;
    if (p.ground) { p.x += p.ground.dx; p.y += p.ground.dy; }
    if (p.buffer > 0 && p.coyote > 0) {
      p.vy = -JUMPV * (heavy ? .86 : 1); p.buffer = p.coyote = 0;
      this.emit('jump', cx(p), p.y + PH, p.who);
    }
    if (p.ground || p.vy > 0) p.climb = false;
    if (p.vy < -420 && free && !p.climb && !(bits & JUMP)) p.vy = -420;   // let go early for a short hop; a climb up the cord goes all the way
    p.vy = Math.min(p.vy + GRAVITY * dt, 1100);

    p.x += p.vx * dt;
    p.push = null;
    // Walking into a friend shoves them along; two who walk at each other slip past.
    if (dir) for (const q of this.crew) {
      const gap = (q.x - p.x) * dir;
      if (q === p || q.by || q.home || q.bits & (dir > 0 ? LEFT : RIGHT) || gap < PW * .3 || gap > PW - 2 || Math.abs(q.y - p.y) > PH * .6) continue;
      this.nudge(q, dir * Math.min(PW - 2 - gap, SPEED * .7 * dt), 0); p.vx = clamp(p.vx, -SPEED * .62, SPEED * .62);
    }
    const walls = solids.filter(s => s.on && !s.one);
    const inside = s => p.x + PW > s.x && p.x < s.x + s.w && p.y + PH > s.y + .5 && p.y < s.y + s.h;
    for (const s of walls) {
      if (!inside(s)) continue;
      const side = cx(p) < s.x + s.w / 2 ? 1 : -1;
      p.x = side > 0 ? s.x - PW : s.x + s.w;
      if (dir === side) { p.vx = 0; p.push = s; }
    }
    p.x = clamp(p.x, this.L.cam, this.L.cam + W - PW);
    // Squeezed between two walls: pop out on top.
    const stuck = walls.find(inside);
    if (stuck) { p.y = stuck.y - PH; p.vy = 0; }

    const before = p.y + PH, falling = !p.ground;
    p.y += p.vy * dt;
    p.ground = null;
    if (p.vy >= 0) {
      const heads = p.fly ? [] : this.crew.filter(q => q !== p && !q.home && !q.by);
      for (const s of [...solids.filter(s => s.on), ...heads]) {
        const over = Math.min(p.x + PW, s.x + s.w) - Math.max(p.x, s.x);
        if (over > (s.id ? 12 : 0) && before <= s.y + 4 && p.y + PH >= s.y && (!p.ground || s.y < p.ground.y)) p.ground = s;
      }
      if (p.ground) {
        if (falling && p.vy > 250) { p.landAt = this.t; this.emit('land', cx(p), p.ground.y, p.who); }
        p.y = p.ground.y - PH; p.vy = 0;
        if (p.fly) { p.fly = false; p.from = null; p.vx *= .4; p.stun = Math.max(p.stun, this.t + .22); }
      }
    } else {
      const roof = walls.find(inside);
      if (roof) { p.y = roof.y + roof.h; p.vy = 0; }
    }
    if (p.y > (this.L.water ?? H + 60)) return this.fall(p);
    if (this.L.width && p.ground?.w > 150 && !p.ground.dx && !LOOSE.includes(p.ground.kind)) p.last = { x: clamp(p.x, p.ground.x + 50, p.ground.x + p.ground.w - 94), y: p.ground.y - PH };
    p.dx = p.x - ox; p.dy = p.y - oy;
  }

  // One short line that always says what to do now.
  get task() { const [key, vars] = this.L.task(); return this.say(`m.${this.L.key}.${key}`, vars); }

  // The yellow button says what it would do.
  act(p) { return this.say(this.L.yell ? `m.${this.L.key}.${this.L.verb ?? 'act'}` : p.holds && !this.L.body ? 'phone.throw' : 'phone.grab'); }

  // What a phone should show. The big screen never sees `secret`.
  phoneView(id) {
    const p = this.players.find(p => p.id === id), { lang } = this, ph = (k, vars) => this.say(`phone.${k}`, vars);
    if (!p) return { lang, full: true };
    const enough = this.here.length >= MIN, me = { lang, who: p.who };
    if (this.phase === 'lobby') return { ...me, start: true, ready: p.ready, pick: true, hint: ph(!p.ready ? 'choose' : this.allReady ? 'ready' : enough ? 'others' : 'wait'), act: this.act(p) };
    const m = `m.${MISSIONS[this.index].key}`, title = this.say(`${m}.name`);
    if (this.phase === 'story') return { ...me, title, hint: ph(p.ready ? 'others' : 'read'), start: true, ready: p.ready };
    if (this.phase === 'film') return { ...me, title, hint: p.ready ? ph('skips', { n: this.here.filter(p => p.ready).length, of: this.here.length }) : ph('watch'), start: true, skip: true, ready: p.ready };
    if (!p.crew) return { ...me, title: ph('hold'), hint: ph('later') };
    if (this.phase === 'won') return { ...me, title: this.say('won'), hint: '' };
    if (this.phase === 'lost') return { ...me, title: ph('again'), hint: this.half ? `${this.why} ${this.say('fromhalf')}` : this.why };
    if (this.phase === 'end') return { ...me, title: this.say('end'), hint: ph('fire') };
    const secret = this.L.secret?.(p);
    return { ...me, title, hint: this.task, act: this.act(p), secret: p.by ? ph('carried', { who: this.say(`heroes.${p.by.who}.0`) }) : secret ? this.say(`${m}.${secret[0]}`, secret[1]) : '' };
  }
}
