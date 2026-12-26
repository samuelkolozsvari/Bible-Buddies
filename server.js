// Serves the big screen (/host) and the phone controller (/), and relays messages between them.
// The game itself runs in the big-screen page; this file knows nothing about its rules.
import http from 'node:http';
import os from 'node:os';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import qrcode from 'qrcode-generator';

const PAGES = { '/': 'phone.html', '/host': 'host.html' };
const FILES = ['phone.js', 'host.js', 'menu.js', 'game.js', 'kit.js', 'missions.js', 'text.js', 'art.js', 'places.js', 'film.js', 'pen.js', 'heroes.js', 'sound.js', 'tunes.js', 'voice.js', 'hallelujah.mp3', 'heaven.mp3', 'hand.ttf'];
const TYPES = { js: 'text/javascript; charset=utf-8', html: 'text/html; charset=utf-8', mp3: 'audio/mpeg', ttf: 'font/ttf' };
const CSP = "default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws:";
const VIRTUAL = /utun|tun|tap|bridge|veth|docker|vmnet|vmware|virtualbox|wsl|tailscale|zerotier|hyper-v|awdl|llw/i;

// Addresses that phones on the same wifi can reach, most likely one first.
export function lanAddresses(nets = os.networkInterfaces()) {
  const found = [];
  for (const [name, list] of Object.entries(nets)) {
    for (const a of list) {
      if (a.family !== 'IPv4' || a.internal || a.address.startsWith('169.254.')) continue;
      const range = a.address.startsWith('192.168.') ? 0 : a.address.startsWith('10.') ? 1 : 2;
      found.push({ address: a.address, rank: range + (VIRTUAL.test(name) ? 10 : 0) });
    }
  }
  return found.sort((a, b) => a.rank - b.rank).map(f => f.address);
}

function info(port) {
  const urls = lanAddresses().map(a => `http://${a}:${port}`);
  if (!urls.length) return { urls, qr: null };
  const qr = qrcode(0, 'M');
  qr.addData(urls[0]);
  qr.make();
  const n = qr.getModuleCount();
  return { urls, qr: Array.from({ length: n }, (_, y) => Array.from({ length: n }, (_, x) => +qr.isDark(y, x)).join('')) };
}

const isLocal = req => /^(::1|(::ffff:)?127\.)/.test(req.socket.remoteAddress ?? '');

export function startServer(port = 4747, tries = 20) {
  const server = http.createServer(async (req, res) => {
    const path = new URL(req.url, 'http://x').pathname;
    const send = (code, type, body) => res.writeHead(code, { 'content-type': type, 'cache-control': 'no-store', 'content-security-policy': CSP }).end(body);
    if (path === '/info') return send(200, 'application/json', JSON.stringify(info(server.address().port)));
    const file = PAGES[path] ?? (FILES.includes(path.slice(1)) || /^\/(voice|music|sfx)\/[a-z]+\d?\.mp3$/.test(path) ? path.slice(1) : null);
    if (!file) return send(404, 'text/plain', 'Not found');
    try {
      const body = await readFile(fileURLToPath(new URL(`public/${file}`, import.meta.url)));
      send(200, TYPES[file.split('.').pop()], body);
    } catch { send(500, 'text/plain', 'Could not read file'); }
  });

  const wss = new WebSocketServer({ noServer: true, maxPayload: 4096 });
  const phones = new Map(), owner = new Map();   // phone id -> socket, device address -> phone id
  let host = null;
  const toHost = m => host?.readyState === 1 && host.send(JSON.stringify(m));

  server.on('upgrade', (req, socket, head) => {
    const url = new URL(req.url, 'http://x');
    const id = url.searchParams.get('id') ?? '';
    const asHost = url.pathname === '/ws-host';
    // Only this computer may be the big screen, and other websites may not open sockets to the game.
    let sameSite = !req.headers.origin;
    try { sameSite ||= new URL(req.headers.origin).host === req.headers.host; } catch { /* malformed origin */ }
    if (!sameSite || (asHost ? !isLocal(req) : url.pathname !== '/ws' || !/^[a-z0-9]{8,32}$/.test(id) || (phones.size >= 32 && !phones.has(id)))) return socket.destroy();
    wss.handleUpgrade(req, socket, head, ws => (asHost ? addHost(ws) : addPhone(ws, id, isLocal(req) ? null : req.socket.remoteAddress)));
  });

  function read(ws, fn) {
    ws.on('error', () => ws.terminate());
    ws.on('message', data => {
      let m;
      try { m = JSON.parse(data); } catch { return; }
      if (m && typeof m === 'object') fn(m);
    });
  }

  function addHost(ws) {
    host?.close(4000);
    host = ws;
    for (const id of phones.keys()) toHost({ t: 'join', id });
    read(ws, m => {
      const phone = phones.get(m.id);
      if (phone?.readyState === 1) phone.send(JSON.stringify(m.m));
    });
    ws.on('close', () => { if (host === ws) host = null; });
  }

  function addPhone(ws, id, ip) {
    // One device is one player: a second tab or browser on the same phone takes over the hero it already has.
    // shortcut: two phones behind a repeater that hides their addresses count as one, use a plain access point there.
    const mine = owner.get(ip), old = phones.get(mine);
    if (ip && mine && (!old || old.ip === ip)) id = mine;
    if (ip) owner.set(ip, id);
    ws.ip = ip;
    phones.get(id)?.close(4000);
    phones.set(id, ws);
    ws._socket.setNoDelay(true);
    ws.alive = true;
    ws.on('pong', () => { ws.alive = true; });
    toHost({ t: 'join', id });
    read(ws, m => {
      if (m.t === 'in' && Number.isInteger(m.b)) toHost({ t: 'in', id, b: m.b & 15 });
      else if (m.t === 'ready' || m.t === 'menu') toHost({ t: m.t, id });
      else if (m.t === 'pick' && (m.d === 1 || m.d === -1)) toHost({ t: 'pick', id, d: m.d });
    });
    ws.on('close', () => {
      if (phones.get(id) !== ws) return;
      phones.delete(id);
      toHost({ t: 'leave', id });
    });
  }

  // A phone that drops off the wifi never says goodbye, so ping for it.
  const beat = setInterval(() => {
    for (const ws of phones.values()) {
      if (!ws.alive) { ws.terminate(); continue; }
      ws.alive = false;
      ws.ping();
    }
  }, 3000);

  return new Promise((resolve, reject) => {
    server.on('error', e => {
      if (e.code === 'EADDRINUSE' && tries-- > 0) server.listen(++port, '0.0.0.0');
      else reject(e);
    });
    server.on('listening', () => resolve({
      port: server.address().port,
      close: () => { clearInterval(beat); for (const c of wss.clients) c.terminate(); server.close(); },
    }));
    server.listen(port, '0.0.0.0');
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port } = await startServer();
  console.log(`Big screen: http://localhost:${port}/host`);
  for (const a of lanAddresses()) console.log(`Phones:     http://${a}:${port}`);
}
