// The high score server, over real HTTP with a throwaway file.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const dir = mkdtempSync(join(tmpdir(), 'slipslam-')), SCORES = join(dir, 'data', 'scores.json'), PORT = 19090 + process.pid % 900, base = `http://127.0.0.1:${PORT}`;
const boot = () => new Promise((ok, no) => { const p = spawn(process.execPath, [new URL('../server.mjs', import.meta.url).pathname], { env: { ...process.env, PORT, SCORES }, stdio: ['ignore', 'pipe', 'inherit'] }); p.stdout.once('data', () => ok(p)); p.once('error', no); });
const post = async (path, body, h = {}) => { const r = await fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json', ...h }, body: typeof body === 'string' ? body : JSON.stringify(body) }); return [r.status, await r.json()]; };
const id = n => `player-secret-${String(n).padStart(6, '0')}`, run = (n, name, score, more) => post('/api/score', { id: id(n), mode: 'gauntlet', name, score, kos: 4, streak: 9, secs: 60, ...more }, { 'X-Forwarded-For': `10.0.0.${n}` });
let srv = await boot();
try {
  for (let i = 1; i <= 7; i++) assert.equal((await run(i, 'P' + i, i * 1000))[0], 200);
  let { top, players } = await (await fetch(base + '/api/scores')).json();
  assert.deepEqual(top.map(p => p.name), ['P7', 'P6', 'P5', 'P4', 'P3']); assert.equal(players, 7); assert.deepEqual(Object.keys(top[0]), ['name', 'score', 'kos', 'streak'], 'no ids leak');
  assert.deepEqual([(await run(1, 'P1', 500))[1].best, (await run(1, 'P1', 9000))[1].rank], [1000, 1], 'only a better score counts');
  assert.equal((await run(8, 'p7', 10))[1].name, 'P72', 'names stay unique'); assert.equal((await run(8, 'p7', 20))[1].name, 'P72');
  assert.equal((await post('/api/name', { id: id(8), name: ' <b>zoë!</b> ' }))[1].name, 'BZO!B');
  for (const bad of [{ score: 9e7 }, { score: -5 }, { score: 1.5 }, { kos: 21 }, { streak: 999 }, { mode: 'cheat' }, { mode: '__proto__' }, { mode: undefined }, { secs: null }, { id: 'x' }, { id: ['a'] }, { name: '...' }, { name: null }]) assert.equal((await run(9, 'BAD', 100, bad))[0], 400, JSON.stringify(bad));
  assert.equal((await run(10, 'ACE', 640000, { mode: 'ladder', kos: 1, streak: 190, secs: 69 }))[0], 200, 'a brilliant short fight is believed');
  assert.equal((await post('/api/score', 'nope'))[0], 400); assert.equal((await post('/api/score', 'null'))[0], 400); assert.equal((await post('/api/score', 'x'.repeat(5000)))[0], 413); assert.equal((await post('/api/what', {}))[0], 404);
  assert.equal((await run(2, 'P2', 700, { mode: 'rush' }))[1].rank, 1, 'every mode has its own board'); assert.equal((await (await fetch(base + '/api/scores?mode=rush')).json()).players, 1); assert.equal((await fetch(base + '/api/scores?mode=nope')).status, 400);
  const cors = async o => (await fetch(base + '/api/scores', { headers: { Origin: o } })).headers.get('access-control-allow-origin');
  assert.equal(await cors('https://zuhaib-saadat.github.io'), 'https://zuhaib-saadat.github.io'); assert.equal(await cors('https://evil.example'), null);
  const codes = []; for (let i = 0; i < 90; i++) codes.push((await post('/api/name', { id: id(20), name: 'SPAM' }, { 'X-Forwarded-For': '10.9.9.9' }))[0]); assert.ok(codes.includes(429), 'flooding is stopped');
  assert.equal((await fetch(base + '/')).status, 200); for (const p of ['/data/scores.json', '/..%2fdata%2fscores.json', '/scores.mjs']) assert.ok((await fetch(base + p)).status >= 400, p);
  srv.kill(); await new Promise(r => srv.once('exit', r)); srv = await boot();
  assert.equal((await (await fetch(base + '/api/scores')).json()).top[0].score, 9000, 'scores survive a restart'); assert.ok(!readFileSync(SCORES, 'utf8').includes('player-secret'), 'secrets are not stored');
  console.log('scores ok');
} finally { srv.kill(); rmSync(dir, { recursive: true }); }
