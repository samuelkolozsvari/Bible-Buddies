import { Game, MISSIONS, W, H, DT, PW, PH, RIGHT, LEFT, MIN, WON_TIME } from './game.js';
import * as art from './art.js';
import * as places from './places.js';
import { film } from './film.js';
import { T } from './text.js';
import { play, unlock, volume, duck, music, tell } from './sound.js';
import { createMenu, saved, keep } from './menu.js';

document.fonts.load(`40px ${art.FONT}`).finally(() => menu.draw());   // the buttons fit their words
const c = document.getElementById('c').getContext('2d', { alpha: false });
const game = globalThis.buddies = new Game();
let info = null, ws = null, online = false, painted = null, back = null, openedAt = null, fx = [], record = false;
const seen = new Map();   // phone id -> last view sent
const out = new Set();    // phones that were removed; they may come back with their own button
const pose = new Map();   // player id -> drawing state

// ---------- menu ----------
const menu = createMenu(game, {
  onSound: play,
  onChange() {
    game.lang = document.documentElement.lang = saved.lang;
    volume('music', (saved.music / 10) ** 1.5 * 1.6); volume('sounds', (saved.sounds / 10) ** 1.5);
    game.players.forEach(p => { p.bits = p.pressed = 0; });
  },
  remove(p) { out.add(p.id); game.remove(p); },
});
const go = i => { if (game.phase === 'lobby') menu.choose(i); else if (game.start(i)) menu.close(); };

// ---------- network ----------
function connect() {
  ws = new WebSocket(`ws://${location.host}/ws-host`);
  ws.onopen = () => { online = true; seen.clear(); };
  ws.onmessage = e => {
    const m = JSON.parse(e.data), playing = game.players.some(p => p.id === m.id);
    if (m.t === 'join') { if (!out.has(m.id)) game.join(m.id); seen.set(m.id, ''); }
    else if (m.t === 'leave') { game.leave(m.id); seen.delete(m.id); }
    else if (m.t === 'in') {
      if (!menu.open) game.input(m.id, m.b);
    }
    else if (m.t === 'menu') { if (playing && game.phase !== 'lobby') menu.toggle(); }   // a phone can pause, but the menu is steered here
    else if (m.t === 'ready') { if (out.delete(m.id)) game.join(m.id); else game.ready(m.id); }
    else if (m.t === 'pick') game.pick(m.id, m.d);
  };
  ws.onclose = e => {
    online = false;
    [...seen.keys()].forEach(id => game.leave(id));
    if (e.code !== 4000) setTimeout(connect, 1000);   // 4000: another window took over
  };
}
connect();
function view(id) {
  if (out.has(id)) return { lang: game.lang, out: true };
  const v = game.phoneView(id);
  return menu.open && !v.full ? { lang: v.lang, who: v.who, title: game.say('phone.paused'), hint: game.say('phone.nav'), act: v.act, secret: '' } : v;
}
let roster = '';
setInterval(() => {
  const now = [game.phase, game.players.map(p => [p.id, p.who, p.gone === null, p.ready])].join();
  if (now !== roster) { roster = now; menu.draw(); }
  if (!online) return;
  for (const [id, last] of seen) {
    if (!out.has(id) && !game.players.some(p => p.id === id)) game.join(id);   // a waiting phone gets the next free place
    const m = view(id), text = JSON.stringify(m);
    if (text !== last) { ws.send(JSON.stringify({ id, m })); seen.set(id, text); }
  }
}, 100);
async function refresh() { try { info = await (await fetch('/info')).json(); } catch { /* server restarting */ } }
refresh(); setInterval(() => { if (game.phase === 'lobby') refresh(); }, 4000);

addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  unlock();
  const button = document.activeElement?.tagName === 'BUTTON', step = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key];
  if (e.key === 'f' || e.key === 'F11') { e.preventDefault(); menu.fullscreen(); }
  else if (e.key === 'Escape') { if (menu.page !== 'main') menu.back(); else if (menu.open || game.phase !== 'lobby') menu.toggle(); }
  else if (step && (menu.open || game.phase === 'lobby')) { e.preventDefault(); menu.move(step); }
  else if (e.key === 'Enter' && !button) { if (game.phase === 'lobby') menu.start(); else game.next(); }   // next() only ever ends a film
  else if (e.key === 'r' && !menu.open) game.retry();
  else if (/^[0-9]$/.test(e.key)) go((+e.key + 9) % 10);
});
addEventListener('pointerdown', unlock);

// ---------- music ----------
let quiet = 1;
const QUIET = { jericho: 'quietday', gideon: 'quietnight', lions: 'quietden', shepherds: 'quiethills' };
function score() {
  const { phase, L, t } = game, age = t - game.since;
  if (phase === 'won' || (phase === 'end' && age < 9)) music(null);
  else {   // where the players must be quiet, only nature is heard, until it is done
    const key = phase === 'story' ? MISSIONS[game.index].key : phase === 'end' ? 'end' : L.key, done = phase === 'film' || (phase !== 'story' && (key === 'jericho' ? L.open : (L.wonAt ?? L.foundAt ?? null) !== null));
    music(QUIET[key] && !done ? QUIET[key] : key);
  }
  if (phase === 'won') tell(L.key, -1); else tell(phase === 'film' && !menu.open ? L.key : null, age);
  let want = L.mood === 'awake' && phase === 'play' ? 0 : menu.open || phase === 'lost' ? .3 : phase === 'story' ? .5 : L.key === 'sheep' && phase === 'play' && !L.found ? .22 : 1;   // the lost sheep must be heard
  // A film's music belongs to its narrator: it keeps up with the sounds, even if the music of the game is turned down.
  if (phase === 'film' && saved.music) want *= .16 * (Math.max(saved.music, saved.sounds) / saved.music) ** 1.5;
  if (want !== quiet) duck(quiet = want);
}

// ---------- effects ----------
const DUST = '#d9bd95', GOLD = art.YELLOW;
const BURSTS = {   // event: [how many, colour (none: every hero's, 'who': that hero's), speed]
  crack: [12, '#c99a66', 260], land: [3, DUST, 70], grab: [4, 'who', 130], catch: [14, GOLD, 280], splash: [12, '#a9d0e2', 260], bloom: [12, 'who', 220], home: [12, 'who', 220], join: [12, 'who', 220], bell: [12, 'who', 220], lap: [10, GOLD, 200], thud: [18, DUST, 260],
  lift: [14, undefined, 260], win: [60, undefined, 620], smash: [12, '#cf7a4c', 260], ouch: [6, GOLD, 200], pick: [6, '#c9c5be', 150], clank: [8, '#d8dce2', 260], bonk: [22, GOLD, 380], spear: [14, DUST, 320], roar: [10, art.RED, 260], lever: [16, GOLD, 260], wrong: [8, art.RED, 180],
};
function onEvent(e) {
  play(e.k, e.who);
  if (e.k === 'level') { fx = []; return; }
  if (e.k === 'win') { const { key } = game.L; record = saved.best[key] !== undefined && game.took < saved.best[key]; saved.best[key] = Math.min(game.took, saved.best[key] ?? Infinity); if (!saved.done.includes(key)) saved.done.push(key); keep(); }
  const col = art.CAST[e.who].col, burst = (x, [n, paint, speed]) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = speed * (.4 + Math.random()); fx.push({ k: 'dot', x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * .5, col: paint === 'who' ? col : paint ?? art.CAST[i % art.CAST.length].col, r: 5 + Math.random() * 6, at: game.t, len: .9 }); } };
  if (e.k === 'sing') { const p = game.crew.find(p => p.who === e.who); fx.push({ k: 'ring', p, x: e.x, y: e.y, col, at: game.t, len: .6 }, { k: 'note', x: e.x + 30, y: e.y - 20, vx: 30, vy: -110, col, at: game.t, len: .9 }); }
  if (BURSTS[e.k]) burst(e.x, BURSTS[e.k]);
  if (e.k === 'fall') for (const d of [-300, -100, 100, 300]) burst(e.x + d, [20, DUST, 420]);
}
function drawFx(dt) {
  fx = fx.filter(f => game.t - f.at < f.len);
  for (const f of fx) {
    const k = (game.t - f.at) / f.len;
    if (f.k === 'ring') {
      c.globalAlpha = 1 - k; c.strokeStyle = f.col; c.lineWidth = 8 * (1 - k) + 2;
      c.beginPath(); c.arc(f.p?.home ? f.x : f.p.x + PW / 2, f.p?.home ? f.y : f.p.y + PH / 2, 40 + k * 60, 0, 7); c.stroke(); c.globalAlpha = 1;
      continue;
    }
    f.x += f.vx * dt; f.y += f.vy * dt;
    if (f.k === 'note') art.note(c, f.x, f.y, 1.1, f.col, 1 - k);
    else { f.vy += 700 * dt; c.globalAlpha = 1 - k; c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - k * .5), 0, 7); c.fill(); c.strokeStyle = art.INK; c.lineWidth = 3; c.stroke(); c.globalAlpha = 1; }
  }
}

// ---------- drawing ----------
function drawPlayer(p, t, dt) {
  const { L } = game;
  let q = pose.get(p.id);
  if (!q) pose.set(p.id, q = { walk: 0, sway: 0, sq: 0, spin: 0 });
  const moving = p.ground && Math.abs(p.vx) > 40;
  q.walk = moving ? q.walk + Math.abs(p.vx) * dt * .055 : 0;
  q.sway += (p.vx / 330 - q.sway) * Math.min(1, dt * 9);
  q.spin = p.fly ? q.spin + dt * (p.vx < 0 ? -9 : 9) : 0;
  const landed = t - p.landAt;
  const want = !p.ground && !p.by ? -Math.min(.16, Math.abs(p.vy) / 4200) : landed < .5 ? .26 * Math.exp(-9 * landed) * Math.cos(22 * landed) : 0;
  q.sq += (want - q.sq) * Math.min(1, dt * 30);
  const cheer = game.phase === 'end' || game.phase === 'won' || p.home;
  const mood = p.fly || p.by ? 'fall' : t < p.stun ? 'stun' : t - p.songAt < .45 ? 'sing' : cheer ? 'happy' : L.holder && L.wonAt === null && [0, 1].some(i => L.holder(i) === p) ? 'sing' : p.push && p.bits & (LEFT | RIGHT) ? 'push' : p.vy > 420 || L.hanging?.has(p.id) ? 'fall' : 'idle';
  const o = L.ark ?? L.mat, bears = o?.up && Math.abs(p.x + PW / 2 - o.x) < o.half + 170;
  let x = p.x + PW / 2, y = p.y + PH, scale = L.small === p.id ? .84 : 1.04;
  if (p.home && L.goal) {
    const k = Math.min(1, (t - p.homeAt) / .45);
    if (k === 1) return;
    x += (L.goal.x + 110 - x) * k; y -= Math.sin(k * Math.PI) * 60; scale *= 1 - k * .8;
  }
  if (t - p.dipAt < .7) y += Math.sin((t - p.dipAt) / .7 * Math.PI) * 74;   // under water in the Jordan
  if (p.gone !== null) c.globalAlpha = .45;
  if (L.lot === p.id) { art.glow(c, x, y - 42, 130, '217,87,74', .7); art.arrow(c, x, y - 165, 'down', t, art.RED); }
  art.hero(c, { x, y, who: p.who, t, face: p.face, walk: q.walk, sway: q.sway, sq: q.sq, spin: q.spin, carry: !!p.holds || bears, air: !p.ground && !p.by, mood: p.gone !== null ? 'sleep' : mood, scale });
  c.globalAlpha = 1;
  if (L.staff?.by === p && L.hold) art.meter(c, x, y - 190, Math.min(1, L.hold / .8), art.YELLOW);
  if (L.tire?.(p) > .03 && L.wonAt === null) art.meter(c, x, y - 128, 1 - L.tire(p), L.tired.get(p.id).rest ? art.RED : art.YELLOW);
  if (L.weight?.(p) > .03 && !L.open) art.meter(c, x, y - (p.holds ? 190 : 128), 1 - L.weight(p), L.resting === p.id || L.weight(p) > .7 ? art.RED : art.YELLOW);
  if (L.key === 'wall' && L.wonAt === null && L.posts.some(q => L.on(q, p))) places.spear(c, x + 34, y, 120);
  if (L.small === p.id && !L.open) art.arrow(c, x, y - 135, 'down', t);
  if (game.phase === 'lobby') { art.text(c, game.say(`heroes.${p.who}.0`), x, y + 34, 34); if (p.ready) art.text(c, '✓', x, y - 122, 62, '#3f7f46'); }
}

function drawQR(x, y, size) {
  const n = info.qr.length, m = size / n;
  c.fillStyle = art.INK;
  info.qr.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') c.fillRect(x + i * m, y + j * m, m + .5, m + .5); }));
}

function drawLobby() {
  art.title(c, menu.page === 'main' && !menu.open);
  const n = game.players.length, says = (s, x, y, size, room, col = art.INK) => art.text(c, s, x, y, art.fit(c, s, size, room), col);
  if (info?.qr) {
    art.qrFrame(c, 1345, 60, 420); drawQR(1391, 106, 328);
    says(game.say('scan'), 1555, 536, 56, 430);
    says(info.urls[0].replace('http://', ''), 1555, 598, 46, 480, art.RED);
    if (info.urls[1]) says(`${game.say('or')} ${info.urls[1].replace('http://', '')}`, 1555, 652, 34, 480);
  } else says(game.say(info ? 'nowifi' : 'starting'), 1575, 300, 50, 560);
  says(game.say('tagline'), 670, 246, 42, 800);
  says(n ? `${game.say('here', { n })}. ${game.say(n < MIN ? 'more' : game.allReady ? 'press' : 'getready')}` : game.say('menu.need'), 868, 372, 44, 780, art.RED);
}

// What lies behind the players in each mission.
const ease = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
const seaAt = (L, t) => [L.partedAt === null ? 0 : ease((t - L.partedAt) / 1.3), L.closedAt === null ? 0 : ease((t - L.closedAt) / 1.1)];
const SCENES = {
  ark(L, t) { art.aboard(c, L, t); },
  babel(L) { L.mats.forEach(m => art.mat(c, m, L.lit(m))); },
  sea(L, t) {
    const [open, shut] = seaAt(L, t); art.seaWall(c, L, L.cam, L.cam + W, open * (1 - shut));
    const gone = 1 - ease((t - L.chaseAt) / 1); if (gone > 0) { c.globalAlpha = gone; art.pillar(c, 66, L.Y, t); c.globalAlpha = 1; }
    if (L.chase > L.cam - 200) art.chariots(c, L.chase, L.Y, t);
    if (L.closedAt === null && (L.partedAt === null ? L.staff.by : L.over)) art.arrow(c, L.partedAt === null ? L.A - 70 : L.B + 170, L.Y - 220, 'down', t);
  },
  hands(L, t) { const k = Math.max(0, (L.line - L.FROM) / (L.WIN - L.FROM)); art.sun(c, 1480, 230 + k * 330); art.battle(c, L, t); art.moses(c, L, t); if (!L.seat.fixed) art.arrow(c, L.seat.x + 46, L.Y - 110, 'right', t); },
  jericho(L, t) { c.save(); c.translate(L.GATE - 850, 0); art.wall(c, L, t); c.restore(); },
  giant(L, t) { L.streams.forEach(x => art.stream(c, x)); art.bag(c, L); art.goliath(c, L, t); },
  carmel(L, t) {
    const late = Math.max(0, 1 - L.left / L.TIME); c.fillStyle = `rgba(233,150,76,${late * .28})`; c.fillRect(0, 0, W, H);
    L.WELLS.forEach(x => art.well(c, x)); art.altar(c, L, t);
    if (L.stage === 'back') for (const d of [-1, 1]) art.arrow(c, L.X + d * 330, 700, d < 0 ? 'left' : 'right', t, art.RED);
  },
  cord(L) { L.links().forEach(([a, b]) => art.rope(c, [a.x + PW / 2, a.y + 50], [b.x + PW / 2, b.y + 50], L.ROPE, a.ground && b.ground ? Math.max(a.y, b.y) + PH : H)); },
  lions(L, t) { L.lions.forEach(([x, y], i) => art.lion(c, x, y, i, L, t)); },
  shepherds(L, t) { L.doors.forEach(d => art.house(c, d, t, L.lit(d.x))); },
  roof(L, t) { art.capernaum(c, L, t); },
  zacchaeus(L, t) { art.sycamore(c, L); art.procession(c, L, t); },
  jonah(L, t) { if (L.calmAt) return; art.rain(c, t, .8); if (Math.sin(t * .9) > .97) { c.fillStyle = 'rgba(250,212,90,.35)'; c.fillRect(0, 0, W, H); } },
  feed(L, t) {
    const late = Math.max(0, 1 - L.left / L.TIME); c.fillStyle = `rgba(233,150,76,${late * .3})`; c.fillRect(0, 0, W, H);
    L.seats.forEach(s => art.seat(c, s, t, L.PATIENCE)); art.basket(c, 960, 902);
  },
};
// What stands in front of the players.
const FRONT = {
  sea(L, t) { const [open, shut] = seaAt(L, t), calm = L.Y - 18; art.seaFront(c, L, L.cam, L.cam + W, shut ? H + 20 - (H + 20 - L.Y + 210) * shut : calm + (H + 40 - calm) * open); },
  jericho(L, t) { if (L.lap < L.LAPS || !L.open) art.covenant(c, L.ark); if (L.lap < L.LAPS) art.ends(c, L.ark, t); },
  roof(L, t) { art.roofs(c, L, t); art.sick(c, L, t); if (L.stage === 'carry') art.ends(c, L.mat, t); if (L.stage === 'dig') art.arrow(c, L.M, L.TOP - 170, 'down', t); },
};
// What does not move with the picture.
const SIGNS = {
  babel(L, t) { if (!L.open) art.clock(c, W / 2, 196, L.nextAt - t, L.EVERY); },
  jericho(L) { if (!L.open) art.dots(c, L.LAPS, L.lap, W / 2, 138); },
  giant(L) { if (!L.sling) art.dots(c, 5, L.bag, W / 2, 138); },
  carmel(L) { if (L.fireAt === null) art.dots(c, 12, L.stage === 'stones' ? L.stones : L.poured, W / 2, 138); },
  jonah(L) { if (!L.calmAt) art.dots(c, L.ROUNDS, L.round, W / 2, 138); },
  well(L) { if (!L.gathered) art.dots(c, 3, L.flocks - 1, W / 2, 138); },
  grain(L) { art.dots(c, 7, L.lean ? 7 - L.given : L.year - 1, W / 2, 138); },
  manna(L, t) { art.dots(c, 7, L.shown - 1, W / 2, 138); if (L.day === 7) art.clock(c, W / 2, 260, L.REST - L.still, L.REST); else if (L.doneAt === null) art.clock(c, 1790, 190, L.noon - (t - L.dayAt), L.noon); },
  gideon(L, t) { const k = L.wonAt === null ? 0 : ease((t - L.wonAt) / .8); art.night(c, [[L.X, 850, 190], ...game.crew.map(p => [p.x + 22, p.y + 40, 96]), ...L.watch.map(m => [m.x, 840, 110]), ...L.posts.map(q => [q.x, q.y - 70, 118])], .62 - .4 * k); },
  naaman(L) { if (L.stage === 'angry') art.dots(c, game.crew.length, L.spoken.size, W / 2, 138); if (L.stage === 'river') art.dots(c, 7, L.dips, W / 2, 138); },
  wall(L, t) { if (L.guard) art.night(c, [...game.crew.map(p => [p.x + 22, p.y + 40, 130]), ...L.posts.map(q => [q.x, 720, 170]), ...L.HEAPS.map(x => [x, 880, 110])], .42 * ease((t - L.guardAt) / 2) * (.35 + .65 * ease((L.share - .55) / .4))); if (L.horn) art.clock(c, W / 2, 196, L.TIME - (t - L.horn.at), L.TIME); },
  sheep(L, t) { if (L.darkAt === null) return; const k = ease((t - L.darkAt) / 2), o = L.lost; art.night(c, [...game.crew.map(p => [p.x - L.cam + 22, p.y + 40, 170]), ...(o ? [[o.x - L.cam + 28, o.y + 25, 120]] : []), [L.HOME + 110 - L.cam, 800, L.open ? 520 : 330]], .84 * k * (L.open ? .5 : 1)); },
  palm(L) { if (!L.walking && L.arrivedAt === null) art.clock(c, W / 2, 196, L.WAIT - L.bare, L.WAIT); },
  tomb(L) { if (L.far < 1) art.night(c, [[1560, 820 - L.far * 560, 110]], Math.max(0, .5 - .8 * L.far)); },
  fish(L, t) { if (L.stage === 'row') art.arrow(c, L.boat.x + L.boat.w / 2 - L.pull * 190, 520, L.pull > 0 ? 'left' : 'right', t, Math.abs(L.tip) > .55 ? art.RED : art.YELLOW); const k = L.stage === 'night' ? 1 : 1 - ease((t - L.dawnAt) / 1.5); if (k > 0) art.night(c, game.crew.map(p => [p.x + 22, p.y + 40, 120]), .6 * k); },
  malta(L, t) { art.rain(c, t, .7); },
  shepherds(L, t) {
    const lamp = L.lamp, found = L.foundAt === null ? 0 : ease((t - L.foundAt) / 1.2), at = (x, y, r) => [x - L.cam, y, r];
    art.night(c, [at(lamp.x + 15, lamp.y + 10, L.LIGHT), ...game.crew.map(p => at(p.x + 22, p.y + 40, 74)), ...L.doors.filter(d => d.openAt !== null).map(d => at(d.x, 810, d.kind === 'baby' ? 150 + 420 * found : 120))], .86 - .5 * found);
  },
};
function drawLevel(t, dt) {
  const L = game.L, near = s => s.x + s.w > L.cam - 80 && s.x < L.cam + W + 80;
  if (L.open && openedAt === null) openedAt = t;
  if (L.goal) art.goal(c, L.goal, L.open, openedAt === null ? 0 : t - openedAt, t);
  SCENES[L.key]?.(L, t, dt); places.SCENES[L.key]?.(c, L, t);
  for (const s of L.solids) if (PARTS.includes(s.kind) && near(s)) { if (s.kind === 'lift') art.hoist(c, s); art.part(c, s, s.fixed || s.y > s.from + 40, L, t); }
  L.plates?.forEach(q => art.pad(c, q));
}
const PARTS = ['stone', 'door', 'lift', 'ferry', 'wagon', 'plank', 'deck', 'boat'];

let words = null, told = '', toldAt = 0;
function render(dt) {
  const { L, t, phase } = game, age = t - game.since;
  if (painted !== L) { painted = L; back = art.backdrop(L); openedAt = null; }
  if (phase === 'story') {
    const { key } = MISSIONS[game.index], m = k => game.say(`m.${key}.${k}`);
    if (words?.key !== key + game.lang) words = { key: key + game.lang, from: m('from'), name: m('name'), story: m('story'), how: [0, 1].map(i => m(`how.${i}`)), task: game.say('task'), ready: game.say('ready') };
    art.story(c, words, key, 1 - (1 - Math.min(1, age / .7)) ** 3, game.players, t); return;
  }
  if (phase === 'film') {
    const m = k => game.say(`m.${L.key}.${k}`), id = 'film' + L.key + game.lang;
    if (words?.key !== id) words = { key: id, name: m('name'), from: m('from'), lines: T[game.lang].m[L.key].film };
    film(c, L.key, words, age); return;
  }
  // everything of the mission moves with the picture
  const cam = Math.round(L.cam);
  c.drawImage(back, cam, 0, W, H, 0, 0, W, H); c.save(); c.translate(-cam, 0);
  if (phase === 'lobby') drawLobby(); else drawLevel(t, dt);
  // On a ship everything rolls with the deck.
  c.save();
  const deck = L.ship ?? (L.tip ? L.boat : null), rolls = o => deck && o.x + o.w > deck.x && o.x < deck.x + deck.w && o.y < deck.y + 10;
  if (L.ship) { const x = W / 2, { y } = L.ship; c.translate(x, y + L.sink * 90); c.rotate(L.ship.lean * .045); c.translate(-x, -y); art.ship(c, L, t); }
  else if (deck) { const x = deck.x + deck.w / 2; c.translate(x, deck.y); c.rotate(L.tip * .1); c.translate(-x, -deck.y); places.boat(c, deck.x, deck.y, deck.w); }
  const all = [...game.crew.map(p => ({ p, x: p.x, y: p.y, w: p.w })), ...(L.things ?? []).map(o => ({ o, x: o.x, y: o.y, w: o.w }))], paint = a => (a.p ? drawPlayer(a.p, t, dt) : art.thing(c, a.o, t));
  if (deck) all.filter(rolls).forEach(paint); if (L.ship) art.shipHull(c, L);
  c.restore();
  all.filter(a => !rolls(a)).forEach(paint);
  if (L.ship) { const g = L.gulp, k = g ? (t - g.at) / .9 : 1; if (k < 1) art.whale(c, g.x, L.water, k); art.water(c, L.water, t); }
  FRONT[L.key]?.(L, t); places.FRONT[L.key]?.(c, L, t);
  if (L.key === 'ark') { if (L.flood < 1085) art.water(c, L.flood, t); art.rain(c, t, Math.min(1, .3 + age / 40)); }
  drawFx(dt); c.restore();
  if (L.mood === 'awake' && phase === 'play') { c.fillStyle = 'rgba(217,87,74,.16)'; c.fillRect(0, 0, W, H); }
  if (phase !== 'lobby') SIGNS[L.key]?.(L, t);
  if (phase === 'play') {
    if (told !== game.task) { told = game.task; toldAt = t; }
    art.banner(c, told, t - toldAt);
    if (t - game.markAt < 2.6) art.banner(c, game.say('halfway'), 9, 158);
    if (L.blame) art.blame(c, L.blame.who, game.say(`blame.${L.blame.key}`, { who: game.say(`heroes.${L.blame.who}.0`) }), t - L.blame.at);
  }
  const big = (s, y, size, col = art.INK, edge = null) => art.text(c, s, W / 2, y, art.fit(c, s, size, 1700), col, 'center', edge);
  if (phase === 'won' || phase === 'lost') { c.fillStyle = 'rgba(255,253,247,.84)'; c.fillRect(0, 0, W, H); }
  if (phase === 'won') {
    const n = game.took.toFixed(1);
    art.logo(c, game.say('won').toUpperCase(), W / 2, 210, 200); big(game.say(record ? 'best' : 'time', { n }), 370, 64, record ? art.RED : art.INK);
    art.prizes(c, game.prizes.map(p => ({ who: p.who, title: game.say(`prize.${p.k}.0`), detail: game.say(`prize.${p.k}.1`, { n: p.n }) })), age, t);
  }
  if (phase === 'lost') { big(game.why, 420, 130, art.RED, art.INK); big(game.say('phone.again'), 550, 70); }
  if (phase === 'end') { art.card(c, W / 2 - 640, 220, 1280, 290); big(game.say('end'), 325, 120, art.RED); big(game.say('end2'), 435, 60); }
  // iris in and out between levels
  const shut = phase === 'won' ? Math.max(0, age - WON_TIME + .6) / .6 : phase === 'play' ? Math.max(0, 1 - age / .5) : 0;
  if (shut) { c.fillStyle = art.PAPER; const r = 1110 * (1 - Math.min(1, shut)); c.beginPath(); c.rect(0, 0, W, H); c.moveTo(W / 2 + r, H / 2); c.arc(W / 2, H / 2, r, 0, Math.PI * 2, true); c.fill(); if (r > 0) { c.strokeStyle = art.INK; c.lineWidth = 8; c.beginPath(); c.arc(W / 2, H / 2, r, 0, 7); c.stroke(); } }
}

menu.close();   // puts the saved language and volumes to work
let last = performance.now(), debt = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; debt += dt;
  if (menu.open && game.phase !== 'lobby') debt = 0;   // paused
  while (debt >= DT) { game.step(DT); debt -= DT; }
  game.events.splice(0).forEach(onEvent);
  score();
  render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
