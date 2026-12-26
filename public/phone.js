import { hero, CAST } from './heroes.js';
import { PAPER, YELLOW, GREEN, mix, canvas, seed, shape, box } from './pen.js';
import { say as words } from './text.js';

const $ = id => document.getElementById(id);
const c = $('me').getContext('2d');

// One id per phone: a reload, a wifi drop or a second tab returns to the same hero.
let id = null;
try { id = localStorage.getItem('biblebuddies'); } catch { /* private mode */ }
if (!id) {
  id = Array.from(crypto.getRandomValues(new Uint8Array(12)), b => (b % 36).toString(36)).join('');
  try { localStorage.setItem('biblebuddies', id); } catch { /* private mode */ }
}

// Every button is drawn by hand, for its size: the yellow ones in yellow, the others in the hero's own colour, pale enough for dark letters.
function dress() {
  for (const b of document.querySelectorAll('[data-bit], #start')) {
    const w = b.offsetWidth, h = b.offsetHeight, col = b.id === 'start' && view?.ready ? GREEN : b.id === 'sing' || b.id === 'start' ? YELLOW : view?.who === undefined ? PAPER : mix(CAST[view.who].col, PAPER, .45), key = [w, h, col].join();
    if (!w || b.dataset.edge === key) continue;
    b.dataset.edge = key; b.querySelector('.edge')?.remove();
    const pic = canvas((w + 8) * 2, (h + 8) * 2, k => { k.scale(2, 2); seed('pad' + b.id + b.dataset.bit); shape(k, box(5, 5, w - 2, h - 2), col, { w: 3.4 }); });
    pic.className = 'edge'; pic.setAttribute('aria-hidden', 'true'); pic.style.width = `${w + 8}px`; pic.style.height = `${h + 8}px`; b.prepend(pic);
  }
}
new ResizeObserver(dress).observe(document.body); document.fonts.ready.then(dress);
// Changes the words of a button, not its edge.
const caption = (id, s) => { $(id).querySelector('span').textContent = s; };
let ws, view = null, bits = 0, retry, sangAt = -9;
const say = (title, hint = '') => { $('title').textContent = title; $('hint').textContent = hint; $('secret').textContent = ''; $('start').hidden = $('menu').hidden = true; document.querySelectorAll('.pick').forEach(b => { b.hidden = true; }); };
// The phone speaks whatever language the big screen speaks.
let lang = navigator.language.startsWith('hu') ? 'hu' : 'en';
const word = k => words(lang, `phone.${k}`);
function label() {
  document.documentElement.lang = lang; caption('jump', word('jump'));
  for (const [q, k] of [['[data-bit="1"]', 'left'], ['[data-bit="2"]', 'right'], ['[data-d="-1"]', 'prev'], ['[data-d="1"]', 'next'], ['#menu', 'open']]) document.querySelector(q).setAttribute('aria-label', word(k));
}
label(); say(word('connecting'));
const send = m => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)); };

function connect() {
  clearTimeout(retry);
  const mine = ws = new WebSocket(`ws://${location.host}/ws?id=${id}`);
  mine.onopen = () => send({ t: 'in', b: bits });
  mine.onmessage = e => {
    view = JSON.parse(e.data);
    if (view.lang !== lang) { lang = view.lang; label(); }
    if (view.full) return say(word('full'), word('full2'));
    if (view.out) { say(word('out')); caption('start', word('join')); $('start').hidden = false; dress(); return; }
    const [name, bio] = [0, 1].map(i => words(lang, `heroes.${view.who}.${i}`));
    say(view.pick ? name : view.title, view.pick ? `${bio}. ${view.hint}` : view.hint);
    document.querySelectorAll('.pick').forEach(b => { b.hidden = !view.pick; });
    caption('sing', view.act ?? word('grab'));
    $('secret').textContent = view.secret ?? '';
    caption('start', `${word(view.skip ? 'skip' : 'start')}${view.ready ? ' ✓' : ''}`); $('start').hidden = !view.start; $('start').setAttribute('aria-pressed', !!view.ready); $('menu').hidden = !!view.pick; dress();
  };
  mine.onclose = e => {
    if (mine !== ws) return;
    view = null;
    if (e.code === 4000) return say(word('tab'));
    say(word('reconnecting'), word('wifi'));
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
// Phones zoom in on a quick double tap. Nothing a finger does here may reach the browser, so the small buttons are clicked by hand.
for (const k of ['touchmove', 'gesturestart', 'gesturechange', 'dblclick']) addEventListener(k, e => e.preventDefault(), { passive: false });
addEventListener('touchend', e => {
  e.preventDefault();
  const { clientX, clientY } = e.changedTouches[0], b = document.elementFromPoint(clientX, clientY)?.closest('button:not([data-bit])');
  if (b && b.contains(e.target)) b.click();
}, { passive: false });
$('start').addEventListener('click', () => send({ t: 'ready' }));
$('menu').addEventListener('click', () => send({ t: 'menu' }));
document.querySelectorAll('.pick').forEach(b => b.addEventListener('click', () => send({ t: 'pick', d: +b.dataset.d })));

// Arrow keys, space and S, for trying the controller in a desktop browser.
const KEYS = { ArrowLeft: 1, ArrowRight: 2, ArrowUp: 4, ' ': 4, s: 8 };
addEventListener('keydown', e => { if (KEYS[e.key]) { e.preventDefault(); fingers.set(e.key, KEYS[e.key]); update(); } });
addEventListener('keyup', e => { if (fingers.delete(e.key)) update(); });
addEventListener('blur', () => { fingers.clear(); update(); });

setInterval(() => {
  c.clearRect(0, 0, 260, 260);
  if (view?.who === undefined) return;
  const t = performance.now() / 1000;
  hero(c, { x: 130, y: 250, who: view.who, t, scale: 2.05, face: bits & 1 ? -1 : 1, walk: bits & 3 ? t * 14 : 0, air: !!(bits & 4), sq: bits & 4 ? -.1 : 0, mood: bits & 8 || t - sangAt < .4 ? 'sing' : 'idle' });
}, 50);
