// Makes docs/films/, a page to watch the 25 story films in English and Hungarian. Run after a film, a caption or the narrator changes: node build/films.js
// The films are drawn live, by the game's own code. It is put into the page itself, so that the page also opens with a double click, without a server.
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { T } from '../public/text.js';
import { MISSIONS } from '../public/missions.js';

const from = new URL('../public/', import.meta.url), to = new URL('../docs/films/', import.meta.url), code = {};
function take(name) {   // a file of the game and all it imports; of game.js the drawings only want the sizes, which are in kit.js
  if (code[name]) return; code[name] = ' ';
  const js = readFileSync(new URL(name, from), 'utf8').replace(/from '\.\/([a-z]+\.js)'/g, (_, f) => { f = f === 'game.js' ? 'kit.js' : f; take(f); return `from '${f}'`; });
  code[name] = `data:text/javascript;base64,${Buffer.from(js).toString('base64')}`;
}
take('film.js');
const films = Object.fromEntries(['en', 'hu'].map(l => [l, MISSIONS.map(({ key }) => { const { name, from, film } = T[l].m[key]; return { key, name, from, lines: film }; })]));

rmSync(to, { recursive: true, force: true }); mkdirSync(new URL('voice/', to), { recursive: true });
// The narrator and the music in one file, as loud as in the game (score() in host.js).
for (const f of readdirSync(new URL('voice/', from))) execFileSync('ffmpeg', ['-v', 'error', '-i', fileURLToPath(new URL('voice/' + f, from)), '-i', fileURLToPath(new URL('music/' + f, from)),
  '-filter_complex', '[0]aresample=44100,pan=stereo|c0=c0|c1=c0[v];[1]volume=.256[m];[v][m]amix=duration=first:normalize=0,alimiter=limit=.95', '-b:a', '96k', fileURLToPath(new URL('voice/' + f, to))]);
writeFileSync(new URL('index.html', to), readFileSync(new URL('films.html', import.meta.url), 'utf8')
  .replace('"IMPORTS"', () => JSON.stringify({ imports: code })).replace('"FILMS"', () => JSON.stringify(films)));
