import { Game, NAMES, W, H, DT, PW, PH, RIGHT, LEFT, MAX, MIN } from './game.js';
import * as art from './art.js';
import { play, unlock } from './sound.js';

const c = document.getElementById('c').getContext('2d', { alpha: false });
art.initArt();
const game = globalThis.muki = new Game();
let info = null, ws = null, online = false, painted = null, back = [], openedAt = null, fx = [];
const seen = new Map();   // phone id -> last view sent
const pose = new Map();   // player id -> drawing state

// ---------- network ----------
function connect() {
  ws = new WebSocket(`ws://${location.host}/ws-host`);
  ws.onopen = () => { online = true; seen.clear(); };
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.t === 'join') { game.join(m.id); seen.set(m.id, ''); }
    else if (m.t === 'leave') { game.leave(m.id); seen.delete(m.id); }
    else if (m.t === 'in') game.input(m.id, m.b);
    else if (m.t === 'start' && game.phase === 'lobby' && game.players.some(p => p.id === m.id)) game.start(0);
  };
  ws.onclose = e => {
    online = false;
    [...seen.keys()].forEach(id => game.leave(id));
    if (e.code !== 4000) setTimeout(connect, 1000);   // 4000: another window took over
  };
}
connect();
setInterval(() => {
  if (!online) return;
  for (const [id, last] of seen) {
    if (!game.players.some(p => p.id === id)) game.join(id);   // a waiting phone gets the next free place
    const m = game.phoneView(id), now = JSON.stringify(m);
    if (now !== last) { ws.send(JSON.stringify({ id, m })); seen.set(id, now); }
  }
}, 100);
async function refresh() { try { info = await (await fetch('/info')).json(); } catch { /* server restarting */ } }
refresh(); setInterval(() => { if (game.phase === 'lobby') refresh(); }, 4000);

addEventListener('keydown', e => {
  if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
  unlock();
  if (e.key === 'f' || e.key === 'F11') { e.preventDefault(); document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen(); }
  else if (e.key === 'Enter' && game.phase === 'lobby') game.start(0);
  else if (e.key === 'r' && game.phase === 'play') game.start(game.index);
  else if (e.key === 'Escape' && !document.fullscreenElement) game.toLobby();
  else if (/^[1-6]$/.test(e.key)) game.start(+e.key - 1);
});
addEventListener('pointerdown', unlock);

// ---------- effects ----------
function onEvent(e) {
  play(e.k, e.slot);
  if (e.k === 'level') { fx = []; return; }
  const col = art.CAST[e.slot].col, burst = (n, colour, speed) => { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, s = speed * (.4 + Math.random()); fx.push({ k: 'dot', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - speed * .5, col: colour ?? art.CAST[i % 8].col, r: 5 + Math.random() * 6, at: game.t, len: .9 }); } };
  if (e.k === 'sing') { const p = game.crew.find(p => p.slot === e.slot); fx.push({ k: 'ring', p, x: e.x, y: e.y, col, at: game.t, len: .6 }, { k: 'note', x: e.x + 30, y: e.y - 20, vx: 30, vy: -110, col, at: game.t, len: .9 }); }
  if (e.k === 'land') burst(3, '#cbb596', 70);
  if (e.k === 'splash') burst(12, '#a9d3df', 260);
  if (e.k === 'bloom' || e.k === 'home' || e.k === 'join') burst(12, col, 220);
  if (e.k === 'fly') burst(12, '#ffe07a', 240);
  if (e.k === 'thud') burst(18, '#cbb596', 260);
  if (e.k === 'win' || e.k === 'lift') burst(e.k === 'win' ? 60 : 14, undefined, e.k === 'win' ? 620 : 260);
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
    else { f.vy += 700 * dt; c.globalAlpha = 1 - k; c.fillStyle = f.col; c.beginPath(); c.arc(f.x, f.y, f.r * (1 - k * .5), 0, 7); c.fill(); c.globalAlpha = 1; }
  }
}

// ---------- drawing ----------
function drawPlayer(p, t, dt) {
  let q = pose.get(p.id);
  if (!q) pose.set(p.id, q = { walk: 0, sway: 0, sq: 0 });
  const moving = p.ground && Math.abs(p.vx) > 40;
  q.walk = moving ? q.walk + Math.abs(p.vx) * dt * .055 : 0;
  q.sway += (p.vx / 330 - q.sway) * Math.min(1, dt * 9);
  const landed = t - p.landAt;
  const want = !p.ground ? -Math.min(.16, Math.abs(p.vy) / 4200) : landed < .5 ? .26 * Math.exp(-9 * landed) * Math.cos(22 * landed) : 0;
  q.sq += (want - q.sq) * Math.min(1, dt * 30);
  const cheer = game.phase === 'end' || game.phase === 'won';
  const mood = t - p.songAt < .45 ? 'sing' : cheer ? 'happy' : p.push && p.bits & (LEFT | RIGHT) ? 'push' : p.vy > 420 ? 'fall' : 'idle';
  let x = p.x + PW / 2, y = p.y + PH, scale = 1;
  if (p.home && game.L.goal) {
    const k = Math.min(1, (t - p.homeAt) / .45);
    if (k === 1) return;
    x += (game.L.goal.x + 110 - x) * k; y -= Math.sin(k * Math.PI) * 60; scale = 1 - k * .8;
  }
  if (p.gone !== null) c.globalAlpha = .45;
  art.muki(c, { x, y, slot: p.slot, t, face: p.face, walk: q.walk, sway: q.sway, sq: q.sq, air: !p.ground, mood: p.gone !== null ? 'sleep' : mood, scale });
  c.globalAlpha = 1;
}

function drawQR(x, y, size) {
  const n = info.qr.length, m = size / n, pad = 26;
  c.fillStyle = art.INK; c.beginPath(); c.roundRect(x - pad - 5, y - pad - 5, size + pad * 2 + 10, size + pad * 2 + 10, 28); c.fill();
  c.fillStyle = '#fffaf0'; c.beginPath(); c.roundRect(x - pad, y - pad, size + pad * 2, size + pad * 2, 24); c.fill();
  c.fillStyle = art.INK;
  info.qr.forEach((row, j) => [...row].forEach((v, i) => { if (v === '1') c.fillRect(x + i * m, y + j * m, m + .5, m + .5); }));
}

function drawLobby(t) {
  art.logo(c, 560, 180, 2.1, t);
  const n = game.players.length;
  if (info?.qr) {
    drawQR(1290, 130, 380);
    art.text(c, 'Scan to join', 1480, 590, 50);
    art.text(c, info.urls[0].replace('http://', ''), 1480, 650, 40, '#ffe3a0');
    if (info.urls[1]) art.text(c, `or ${info.urls[1].replace('http://', '')}`, 1480, 698, 26);
  } else art.text(c, info ? 'Connect this computer to wifi' : 'Starting...', 1440, 360, 46);
  art.text(c, 'Same wifi, 2 to 8 players', 560, 520, 44);
  art.text(c, n < MIN ? `${n} of ${MAX} here` : `${n} of ${MAX} here. Press START on a phone!`, 560, 590, 38, '#ffe3a0');
}

function drawLevel(t, dt) {
  const L = game.L;
  if (L.open && openedAt === null) openedAt = t;
  const since = openedAt === null ? 0 : t - openedAt;
  if (L.goal) art.stump(c, L.goal, L.open, since, t);
  for (const b of L.buds ?? []) { if (b.open) b.at ??= t; art.bud(c, b, t - (b.at ?? t), t); }
  for (const b of L.bells ?? []) art.bell(c, b, t);
  if (L.bells) L.seq.forEach((_, i) => { c.fillStyle = art.INK; const x = W / 2 + (i - (L.seq.length - 1) / 2) * 52; c.beginPath(); c.arc(x, 210, 20, 0, 7); c.fill(); c.fillStyle = i < L.at ? '#ffd66e' : '#8f86a8'; c.beginPath(); c.arc(x, 210, 14, 0, 7); c.fill(); });
  if (L.gourd) art.gourd(c, L.gourd, L.open ? L.need : L.pushers, L.open ? 0 : L.need, t);
  if (L.key === 'moon') {
    const k = L.notch / L.NOTCHES;
    L.shown = (L.shown ?? 0) + (k - (L.shown ?? 0)) * Math.min(1, dt * 3);
    c.fillStyle = `rgba(255,226,170,${L.shown * .22})`; c.fillRect(0, 0, W, H);
    art.moonFace(c, W / 2, 850 - L.shown * 560, 105, L.shown, t);
    if (!L.open) for (const s of [0, 1]) {
      const r = L.last?.team === s && t - L.last.at < .7 ? { ok: L.last.ok, a: 1 - (t - L.last.at) / .7 } : null;
      art.cue(c, s ? 1620 : 300, 420, 1 - Math.max(0, L.beatAt - t) / L.PERIOD, L.beat % 2 === s && L.beatAt - t < L.PERIOD, s ? '#7fb6da' : '#e6b04c', r);
    }
  }
  L.flies?.forEach(f => { if (!f.got) art.firefly(c, f, t); });
  if (L.wind) art.wind(c, L.wind, t);
}

function render(dt) {
  const { L, t } = game;
  art.setBoil(t);
  if (painted !== L) { painted = L; back = art.backdrop(L); openedAt = null; }
  c.drawImage(back[Math.floor(t * 4) % 3], 0, 0);
  if (game.phase === 'lobby') drawLobby(t); else drawLevel(t, dt);
  L.pads?.forEach(s => { if (s.on) art.lily(c, s, L.left, t); });
  c.save();
  if (L.raft) {
    const R = L.raft, x = R.x + R.w / 2;
    c.translate(x, R.y); c.rotate(R.lean * .07); c.translate(-x, -R.y); art.raft(c, R);
  }
  const aboard = p => L.raft && p.x + PW > L.raft.x && p.x < L.raft.x + L.raft.w;
  game.crew.filter(aboard).forEach(p => drawPlayer(p, t, dt));
  c.restore();
  game.crew.filter(p => !aboard(p)).forEach(p => drawPlayer(p, t, dt));
  if (L.water) art.water(c, L.water, t);
  L.pads?.forEach(s => { if (!s.on) art.lily(c, s, 0, t); });
  drawFx(dt);
  const age = t - game.since;
  if (game.phase === 'play' && age < 5) {
    c.globalAlpha = Math.min(1, age * 3, (5 - age) * 2);
    art.text(c, `${game.index + 1}. ${L.name}`, W / 2, 300, 92); art.text(c, L.hint, W / 2, 385, 46, '#ffe3a0');
    c.globalAlpha = 1;
  }
  if (game.phase === 'won') art.text(c, 'Hooray!', W / 2, 330 + Math.sin(t * 6) * 10, 130, '#ffe3a0');
  if (game.phase === 'end') { art.text(c, 'The moon is up!', W / 2, 520, 110, '#ffe3a0'); art.text(c, 'Thank you for singing', W / 2, 620, 52); }
  // iris in and out between levels
  const shut = game.phase === 'won' ? Math.max(0, age - 2.4) / .6 : game.phase === 'lobby' ? 0 : game.phase === 'play' ? Math.max(0, 1 - age / .5) : 0;
  if (shut) { c.fillStyle = art.INK; const r = 1110 * (1 - Math.min(1, shut)); c.beginPath(); c.rect(0, 0, W, H); c.moveTo(W / 2 + r, H / 2); c.arc(W / 2, H / 2, r, 0, Math.PI * 2, true); c.fill(); }
  art.paper(c);
}

let last = performance.now(), debt = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now; debt += dt;
  while (debt >= DT) { game.step(DT); debt -= DT; }
  game.events.splice(0).forEach(onEvent);
  render(dt);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
