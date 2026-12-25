import { muki, initArt, setBoil, CAST } from './art.js';

const $ = id => document.getElementById(id);
const c = $('me').getContext('2d');
initArt();

// One id per tab: a reload or a wifi drop returns to the same Muki.
let id = null;
try { id = sessionStorage.getItem('muki'); } catch { /* private mode */ }
if (!id) {
  id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
  try { sessionStorage.setItem('muki', id); } catch { /* private mode */ }
}

let ws, view = null, bits = 0, retry, sangAt = -9;
const say = (title, hint = '') => { $('title').textContent = title; $('hint').textContent = hint; $('secret').textContent = ''; $('start').hidden = true; };
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

function connect() {
  clearTimeout(retry);
  const mine = ws = new WebSocket(`ws://${location.host}/ws?id=${id}`);
  mine.onopen = () => send({ t: 'in', b: bits });
  mine.onmessage = e => {
    view = JSON.parse(e.data);
    if (view.full) return say('The game is full', '8 Mukis are playing already');
    document.body.style.setProperty('--me', CAST[view.slot].col);
    say(view.title, view.hint);
    $('secret').textContent = view.secret ?? '';
    $('start').hidden = !view.start;
  };
  mine.onclose = e => {
    if (mine !== ws) return;
    view = null;
    if (e.code === 4000) return say('Playing in another tab');
    say('Reconnecting...', 'Stay on the same wifi as the game');
    retry = setTimeout(connect, 1000);
  };
}
connect();
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { fingers.clear(); update(); } else if (ws.readyState > 1) connect();
});

// Each finger owns whatever button it is over, so a thumb can slide from left to right.
const fingers = new Map();
function update() {
  const now = [...fingers.values()].reduce((a, b) => a | b, 0);
  if (now === bits) return;
  if (now & ~bits) navigator.vibrate?.(12);
  if (now & ~bits & 8) sangAt = performance.now() / 1000;
  bits = now;
  document.querySelectorAll('[data-bit]').forEach(b => b.classList.toggle('on', !!(bits & b.dataset.bit)));
  send({ t: 'in', b: bits });
}
const under = e => +(document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-bit]')?.dataset.bit ?? 0);
addEventListener('pointerdown', e => { fingers.set(e.pointerId, under(e)); update(); });
addEventListener('pointermove', e => { if (fingers.has(e.pointerId)) { fingers.set(e.pointerId, under(e)); update(); } });
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { fingers.delete(e.pointerId); update(); });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('touchmove', e => e.preventDefault(), { passive: false });
$('start').addEventListener('click', () => send({ t: 'start' }));

// Arrow keys, space and S, for trying the controller in a desktop browser.
const KEYS = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ' ': 4, s: 8 };
addEventListener('keydown', e => { if (KEYS[e.key]) { e.preventDefault(); fingers.set(e.key, KEYS[e.key]); update(); } });
addEventListener('keyup', e => { if (fingers.delete(e.key)) update(); });
addEventListener('blur', () => { fingers.clear(); update(); });

setInterval(() => {
  c.clearRect(0, 0, 260, 260);
  if (view?.slot === undefined) return;
  const t = performance.now() / 1000;
  setBoil(t);
  muki(c, { x: 130, y: 232, slot: view.slot, t, scale: 2.3, face: bits & 1 ? -1 : 1, walk: bits & 3 ? t * 14 : 0, air: !!(bits & 4), sq: bits & 4 ? -.1 : 0, mood: bits & 8 || t - sangAt < .4 ? 'sing' : 'idle' });
}, 50);
