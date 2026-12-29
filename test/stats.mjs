// The totals of places: what the game sends, what the server believes and keeps, and what the owner reads.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { begin, end, counted } from '../public/src/counting.js';
import { NAMES, Tallies, WEEKS, weekOf } from '../tallies.mjs';
import { advice, report, table } from '../tools/places.mjs';

// ---- the game
{ const sent = [], g = { store: { get: (k, d) => d }, net: { count: m => sent.push(m) } }; begin('roof', 'rush', false); end(g, 'done'); end(g, 'left'); begin('roof', 'rush', true); end(g, 'left'); begin('hall', '', false); end(g, 'done'); begin('beach', 'ladder', false); end(g, 'done'); begin('beach', 'gauntlet', true); g.store.get = () => false; end(g, 'done'); g.store.get = () => true; end(g, 'done');
  assert.deepEqual(sent, [{ place: 'roof', mode: 'rush', by: 'chance', again: false, end: 'done' }, { place: 'roof', mode: 'rush', by: 'hand', again: true, end: 'left' }, { place: 'beach', mode: 'ladder', by: 'home', again: false, end: 'done' }], 'once for each fight, never from the gym, never when switched off');
  for (const q of ['?debug', '?foe=chef', '?place=roof']) { globalThis.location = { search: q }; begin('roof', 'rush', false); end(g, 'done'); } delete globalThis.location; assert.equal(sent.length, 3, 'practice is not counted'); assert.equal(counted({ get() { throw new Error('no storage'); } }), true); begin('roof', 'rush', false); end({ store: g.store }, 'done'); }
{ const src = readFileSync(new URL('../public/src/net.js', import.meta.url), 'utf8'), l = src.split('\n').find(l => l.trim().startsWith('count(m)')); assert(l.includes('if (!trial)') && !/\bid\b|name|call\(/.test(l), 'test versions send nothing, and nobody is named'); }

const dir = mkdtempSync(join(tmpdir(), 'whabbam-places-')), ok = { place: 'alley', mode: 'gauntlet', by: 'hand', again: false, end: 'done' }; let srv;
try {
  // ---- the totals
  assert.deepEqual(['2026-12-28', '2027-01-03', '2027-01-04', '2024-12-30', '2023-01-01'].map(d => weekOf(Date.parse(d + 'T12:00Z'))), ['2026-W53', '2026-W53', '2027-W01', '2025-W01', '2022-W52']);
  let day = Date.UTC(2026, 0, 5); const file = join(dir, 'sum.json'), names = [...Array(40)].map((_, i) => 'p' + String.fromCharCode(97 + i % 26, 97 + (i / 26 | 0))), t = new Tallies(file, () => day, () => names);
  for (let w = 0; w < WEEKS + 9; w++, day += 7 * 864e5) for (const place of w < 9 || w > WEEKS + 6 ? names : names.slice(0, 2)) t.add({ ...ok, place }); const weeks = JSON.parse(readFileSync(file, 'utf8')); assert.equal(Object.keys(weeks).length, WEEKS, 'old weeks go'); assert(Object.values(weeks).every(w => Object.keys(w).length <= NAMES));
  { const k = Object.keys(weeks).sort().at(-1); t.weeks[k][names[0]].gauntlet.hand = 1e6; day -= 7 * 864e5; t.add({ ...ok, place: names[0] }); assert.equal(t.weeks[k][names[0]].gauntlet.hand, 1e6, 'numbers stop somewhere'); }
  const row = '{"hand":1000000,"chance":1000000,"home":1000000,"done":1000000,"left":1000000,"again":1000000}'.length + 16; assert(WEEKS * NAMES * (3 * row + 16) < 500e3, 'the file can never be large');
  for (const broken of ['{oops', '[]', '5', '{"2026-W01":5}', '{"__proto__x":{}}', '']) { const f = join(dir, 'broken.json'); writeFileSync(f, broken); const b = new Tallies(f, () => day); assert.deepEqual(b.weeks, {}); assert(existsSync(f + '.broken')); assert(b.add(ok)); }
  assert(new Tallies('/dev/null/no/way.json').add(ok), 'a full disk is not the player\'s problem');

  // ---- over real HTTP, next to the scores
  const SCORES = join(dir, 'data', 'scores.json'), PORT = 20090 + process.pid % 900, base = `http://127.0.0.1:${PORT}`; const boot = () => new Promise((yes, no) => { const env = { ...process.env, PORT, SCORES }; delete env.PLACES; srv = spawn(process.execPath, [new URL('../server.mjs', import.meta.url).pathname], { env, stdio: ['ignore', 'pipe', 'inherit'] }); srv.stdout.once('data', yes); srv.once('error', no); });
  let ip = 0; const post = async (body, path = '/api/place') => (await fetch(base + path, { method: 'POST', headers: { 'X-Forwarded-For': `10.0.${ip >> 5}.${ip++ & 31}` }, body: typeof body === 'string' ? body : JSON.stringify(body) })).status; await boot();
  assert.equal(await post(ok), 200); assert.equal(await post({ ...ok, again: true, end: 'left' }), 200); assert.equal(await post({ place: 'metro', mode: 'ladder', by: 'home', again: false, end: 'done' }), 200);
  const bad = ['nope', 'null', '[]', '5', '"alley"', '{}', { ...ok, id: 'player-secret-000001' }, { ...ok, name: 'ZOE' }, { ...ok, place: 'atlantis' }, { ...ok, place: 'kit' }, { ...ok, place: '__proto__' }, { ...ok, place: 'constructor' }, { ...ok, place: '../../../server' }, { ...ok, place: ['alley'] }, { ...ok, place: { toString: 'alley' } }, { ...ok, place: '' }, { ...ok, mode: 'one' }, { ...ok, mode: '__proto__' }, { ...ok, by: 'magic' }, { ...ok, by: 'home' }, { ...ok, by: 'chance', again: true }, { ...ok, again: 1 }, { ...ok, end: 'hand' }, { ...ok, end: 999 }, { place: 'alley' }, '{"__proto__":{"x":1},"place":"alley","mode":"rush","by":"hand","again":false,"end":"done"}'];
  for (const b of bad) assert.equal(await post(b), 400, JSON.stringify(b)); assert.equal(await post({ ...ok, more: 'x'.repeat(5000) }), 413); assert.equal((await fetch(base + '/api/place')).status, 405, 'nobody reads them over the net'); assert.equal(({}).x, undefined);
  const PLACES = join(dir, 'data', 'places.json'), want = { [weekOf(Date.now())]: { alley: { gauntlet: { hand: 2, chance: 0, home: 0, done: 1, left: 1, again: 1 } }, metro: { ladder: { hand: 0, chance: 0, home: 1, done: 1, left: 0, again: 0 } } } }; assert.deepEqual(JSON.parse(readFileSync(PLACES, 'utf8')), want, 'exactly this is kept'); assert(!existsSync(SCORES), 'the scores are not touched');
  assert.equal(await post({ id: 'player-secret-000001', name: 'P1', mode: 'gauntlet', score: 100, kos: 1, streak: 2, secs: 30 }, '/api/score'), 200); assert.deepEqual(readdirSync(join(dir, 'data')).sort(), ['places.json', 'scores.json']); assert((await fetch(base + '/data/places.json')).status >= 400);
  const codes = []; for (let i = 0; i < 90; i++) codes.push((await fetch(base + '/api/place', { method: 'POST', headers: { 'X-Forwarded-For': '10.9.9.9' }, body: '{}' })).status); assert(codes.includes(429), 'flooding is stopped');
  srv.kill(); await new Promise(r => srv.once('exit', r)); await boot(); await post(ok); want[Object.keys(want)[0]].alley.gauntlet.hand = 3; assert.equal(JSON.parse(readFileSync(PLACES, 'utf8'))[Object.keys(want)[0]]?.alley.gauntlet.hand, 3, 'totals survive a restart');

  // ---- what the owner reads
  const r = (hand, again = 0, chance = 0) => ({ rush: { hand, chance, home: 0, done: hand + chance, left: 0, again } }), all = 8; assert.equal(report({}, 0, all), 'Nothing counted yet.'); assert.match(report({ '2026-W01': { alley: r(9) } }, 0, all), /Too early to say: 9 of/);
  const some = { '2026-W01': { alley: r(500) }, '2026-W02': { alley: r(60, 30), roof: r(10, 0, 40), yard: r(0, 0, 40) } }, two = table(some, 1); assert.deepEqual([two.hand, two.fights, two.list[0].name], [70, 150, 'alley'], 'only the last week'); assert.match(report(some, 1, all), /alley +60 +86% +0 +0 +100% +50%/); assert.match(advice(two, all), /more often than chance: alley\..*Seldom picked: yard\./);
  assert.match(advice(table({ '2026-W01': { alley: r(11), roof: r(9), ring: r(10), yard: r(10), court: r(12), metro: r(9), beach: r(10), market: r(9) } }), all), /No clear favourite/);
  console.log('stats ok');
} finally { srv?.kill(); rmSync(dir, { recursive: true }); }
