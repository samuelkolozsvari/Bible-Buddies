// The menu on the big screen: real buttons laid over the canvas, for the mouse and the keyboard.
import { MISSIONS, MIN } from './game.js';
import { T } from './text.js';
import { face, button as edge, SPEAKERS, STAGE, YELLOW, PAPER } from './art.js';

const ui = document.getElementById('ui');
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const KEEP = 'biblebuddies';
export const saved = { lang: navigator.language.startsWith('hu') ? 'hu' : 'en', music: 6, sounds: 8, done: [], best: {} };
try { Object.assign(saved, JSON.parse(localStorage.getItem(KEEP))); } catch { /* first start */ }
if (!T[saved.lang]) saved.lang = 'en';
export const keep = () => { try { localStorage.setItem(KEEP, JSON.stringify(saved)); } catch { /* storage is off */ } };

// The first mission that is not finished yet.
export const nextMission = () => Math.max(0, MISSIONS.findIndex(m => !saved.done.includes(m.key)));

export function createMenu(game, { onChange, onSound, remove }) {
  const menu = { open: false, page: 'main', note: '' };
  let chosen = null;   // the mission picked in the lobby; until then it is the first unfinished one
  const mission = () => chosen ?? nextMission(), why = () => (game.allReady ? '' : m(game.here.length < MIN ? 'need' : 'notready'));
  const m = (k, vars) => game.say(`menu.${k}`, vars), inLobby = () => game.phase === 'lobby';
  const inApp = navigator.userAgent.includes('Electron');

  const button = (label, act, cls = '') => { const b = el('button', cls); if (label) b.append(el('span', '', label)); b.dataset.key = label; b.addEventListener('click', () => { onSound('click'); act(); }); return b; };
  const go = page => () => { menu.page = page; menu.note = ''; draw(true); };
  const play = i => () => { if (game.start(i)) { chosen = null; menu.close(); } else { menu.note = why(); draw(); } };
  const pick = i => () => { if (!inLobby()) return play(i)(); chosen = i; go('main')(); };

  const PAGES = {
    main(box) {
      const list = el('div', 'list'); box.append(list);
      if (inLobby()) {
        const i = mission(), b = button(m('play'), play(i), game.allReady ? 'big' : 'big wait'); b.append(el('small', '', m('next', { n: i + 1, name: game.say(`m.${MISSIONS[i].key}.name`) }))); list.append(b);
      } else list.append(button(m('resume'), menu.toggle, 'big'));
      if (!inLobby() && game.phase !== 'story') list.append(button(m('restart'), () => { game.retry(); menu.close(); }));
      list.append(button(m('missions'), go('missions')), button(m('players'), go('players')), button(m('settings'), go('settings')), button(m('help'), go('help')));
      if (!inLobby()) list.append(button(m('lobby'), () => { game.toLobby(); menu.close(); }));
      else {
        if (inApp) list.append(button(m('quit'), () => window.close(), 'quit'));
        // each hero on the stage says one of the buttons
        const cq = n => `${n / 19.2}cqw`;
        [...list.children].slice(0, SPEAKERS.length).forEach((b, i) => {
          const [, x, size] = SPEAKERS[i], w = i ? 190 : 372, h = i ? 78 : 146, y = STAGE - size * (i ? 116 : 101) - h - (i ? 12 : 0);
          b.classList.add('says'); Object.assign(b.style, { left: cq(x - w / 2), top: cq(y), width: cq(w), height: cq(h) });
        });
      }
    },
    missions(box) {
      const grid = el('div', 'grid'); box.append(grid);
      MISSIONS.forEach(({ key }, i) => {
        const done = saved.done.includes(key), b = button('', pick(i), i === (inLobby() ? mission() : game.index) ? 'card next' : 'card');
        b.dataset.key = key; b.append(el('b', '', `${i + 1}`), el('span', '', game.say(`m.${key}.name`)), el('small', '', game.say(`m.${key}.from`)));
        if (done) { const s = el('i', '', '✓'); s.setAttribute('aria-label', m('done')); b.append(s); }
        grid.append(b);
      });
    },
    players(box) {
      if (!game.players.length) box.append(el('p', '', m('nobody')));
      const grid = el('div', 'people'); box.append(grid);
      for (const p of game.players) {
        const row = el('div', 'person'), pic = face(p.who), name = game.say(`heroes.${p.who}.0`), out = button(m('remove'), () => { remove(p); draw(); });
        const copy = el('canvas'); copy.width = pic.width; copy.height = pic.height; copy.getContext('2d').drawImage(pic, 0, 0);
        out.dataset.key = p.id; out.setAttribute('aria-label', `${m('remove')}: ${name}`);
        row.append(copy, el('span', '', name), el('small', '', p.gone === null ? '' : m('away')), out); grid.append(row);
      }
    },
    settings(box) {
      const row = (label, ...things) => { const r = el('div', 'row'); r.append(el('span', '', label), ...things); box.append(r); };
      const lang = (code, name) => { const b = button(name, () => { saved.lang = code; keep(); onChange(); draw(); }, saved.lang === code ? 'on' : ''); b.lang = code; b.setAttribute('aria-pressed', saved.lang === code); return b; };
      row(m('language'), lang('en', 'English'), lang('hu', 'Magyar'));
      for (const k of ['music', 'sounds']) {
        const step = (d, sign, word) => { const b = button(sign, () => { saved[k] = Math.max(0, Math.min(10, saved[k] + d)); keep(); onChange(); draw(); }, 'small'); b.dataset.key = k + d; b.setAttribute('aria-label', `${m(k)}: ${m(word)}`); return b; };
        const bar = el('div', 'bar'); for (let i = 0; i < 10; i++) bar.append(el('i', i < saved[k] ? 'on' : ''));
        row(m(k), step(-1, '−', 'less'), bar, step(1, '+', 'louder'));
      }
      const full = button(m(document.fullscreenElement ? 'on' : 'off'), menu.fullscreen); full.dataset.key = 'full'; row(m('full'), full);
    },
    help(box) { const ol = el('ul', 'help'); T[game.lang].menu.helps.forEach(h => ol.append(el('li', '', h))); box.append(ol); },
  };

  // Redraw the page; the button that had the focus keeps it, unless this is a new page.
  function draw(fresh = false) {
    const had = fresh ? null : ui.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const shown = menu.open || inLobby(), home = menu.page === 'main';
    const film = !shown && game.phase === 'film';
    ui.className = film ? 'film' : !shown ? 'hidden' : home && inLobby() ? 'lobby' : 'cover';
    ui.classList.toggle('steer', menu.open);
    ui.replaceChildren();
    if (film) { ui.append(button(m('skip'), () => game.next(), 'skip')); dress(); }   // for whoever sits at the computer: alone it is enough
    if (!shown) return;
    if (menu.note) menu.note = why();
    const box = el('div', 'panel');
    if (!home || !inLobby()) box.append(el('h1', '', m(home ? 'paused' : menu.page)));
    PAGES[menu.page](box);
    if (menu.note) { const p = el('p', 'note', menu.note); p.setAttribute('role', 'alert'); ui.append(p); }   // floats over the page, so the buttons never move
    if (!home) box.append(button(m('back'), menu.back, 'back'));
    ui.append(box); dress();
    const all = [...ui.querySelectorAll('button')], again = had && all.find(b => b.dataset.key === had);
    if (again) again.focus(); else if (menu.open || !home) (ui.querySelector('.next') ?? all[0])?.focus();
  }

  // Gives every button and page its hand-drawn edge, drawn for its size.
  function dress() {
    const k = 1920 / ui.getBoundingClientRect().width; if (!isFinite(k)) return;
    for (const e of ui.querySelectorAll('button, .cover .panel, .note')) {
      const w = e.offsetWidth * k, h = e.offsetHeight * k, tail = e.classList.contains('says') ? (e.classList.contains('big') ? 34 : 24) : 0;
      const pic = edge(w, h, e.matches('.big:not(.wait), .on, .next, .note') ? YELLOW : PAPER, tail); pic.className = 'edge'; pic.setAttribute('aria-hidden', 'true');
      Object.assign(pic.style, { left: `${-8 / 19.2}cqw`, top: `${-8 / 19.2}cqw`, width: `${pic.width / 19.2}cqw`, height: `${pic.height / 19.2}cqw` }); e.prepend(pic);
      // words never touch the edge
      if (tail) { const s = e.querySelector('span'), room = e.clientWidth * .82; if (s.offsetWidth > room) s.style.fontSize = `${room / s.offsetWidth}em`; }
    }
  }

  const move = d => { const all = [...ui.querySelectorAll('button')], i = all.indexOf(document.activeElement); all[(i + d + all.length) % all.length]?.focus(); onSound('click'); };
  Object.assign(menu, {
    draw, move,
    close() { menu.open = false; menu.page = 'main'; menu.note = ''; document.activeElement?.blur(); draw(); onChange(); },
    choose(i) { chosen = i; go('main')(); }, start() { play(mission())(); },
    toggle() { if (menu.open) return menu.close(); menu.open = true; menu.page = 'main'; draw(true); onChange(); },
    back() { if (menu.page !== 'main') go('main')(); else if (menu.open) menu.close(); },
    fullscreen() { (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => { /* refused by the system */ }); },
  });
  document.addEventListener('fullscreenchange', () => draw());
  return menu;
}
