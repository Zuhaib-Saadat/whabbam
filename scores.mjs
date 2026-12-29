// The shared high scores: one best score per player and mode, kept in a small JSON file outside public/.
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export const NAME_MAX = 10, TOP = 5, MODES = ['gauntlet', 'ladder', 'rush'];
export const cleanName = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9 !.-]/g, '').replace(/ +/g, ' ').trim().slice(0, NAME_MAX).trim();
const whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
// Rough limits on what a real run can reach. This stops silly numbers, not a determined cheat.
export const plausible = r => MODES.includes(r.mode) && whole(r.score, 1e8) && whole(r.kos, 1e4) && whole(r.streak, 1e5) && Number.isFinite(r.secs) && r.secs >= 0
  && r.kos <= r.secs / 3 && r.streak <= r.secs * 9 + 10 && r.score <= 20000 + r.secs * 25000 + r.kos * 100000; // a perfect machine with golden gloves all the time stays below 60% of this (test/bot.mjs)

export class Scores {
  constructor(file, now = Date.now) { this.file = file; this.now = now; this.hits = new Map(); try { this.players = JSON.parse(readFileSync(file, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; this.players = {}; } }
  save() { mkdirSync(dirname(this.file), { recursive: true }); writeFileSync(this.file + '.tmp', JSON.stringify(this.players, null, 1)); renameSync(this.file + '.tmp', this.file); }
  ranked(mode) { return Object.values(this.players).filter(p => p.boards[mode]).sort((a, b) => b.boards[mode].score - a.boards[mode].score || a.boards[mode].at - b.boards[mode].at); }
  top(mode) { return this.ranked(mode).slice(0, TOP).map(({ name, boards: { [mode]: { score, kos, streak } } }) => ({ name, score, kos, streak })); }
  // only a fingerprint of the player's secret id is stored
  player(id, name) {
    if (typeof id !== 'string' || !/^[\w-]{16,64}$/.test(id)) return null;
    const key = createHash('sha256').update(id).digest('hex').slice(0, 32), old = Object.hasOwn(this.players, key) ? this.players[key] : null, want = cleanName(name);
    if (!/[A-Z0-9]/.test(want) || (!old && Object.keys(this.players).length >= 5000)) return null;
    const p = old || (this.players[key] = { name: '', boards: {} });
    if (p.want !== want) { // names are unique: a second ALI becomes ALI2
      const used = new Set(Object.values(this.players).filter(q => q !== p).map(q => q.name)); let n = want;
      for (let i = 2; used.has(n); i++) n = want.slice(0, NAME_MAX - String(i).length) + i;
      p.name = n; p.want = want;
    }
    return p;
  }
  reply(p, mode) { const r = this.ranked(mode); return { name: p.name, best: p.boards[mode].score, rank: r.indexOf(p) + 1, players: r.length, top: this.top(mode) }; }
  setName(b) { const p = this.player(b.id, b.name); if (!p) return null; this.save(); return { name: p.name }; }
  submit(b) {
    if (!plausible(b)) return null; const p = this.player(b.id, b.name); if (!p) return null;
    if (b.score > (p.boards[b.mode]?.score ?? -1)) p.boards[b.mode] = { score: b.score, kos: b.kos, streak: b.streak, at: this.now() };
    this.save(); return this.reply(p, b.mode);
  }
  // at most 40 changes a minute from one address; addresses are never written down
  allow(ip) { const m = Math.floor(this.now() / 60000); if (this.minute !== m) { this.minute = m; this.hits.clear(); } const n = (this.hits.get(ip) || 0) + 1; this.hits.set(ip, n); return n <= 40; }
}

// Handles /api/... and returns true, or returns false for anything else.
const ORIGINS = ['https://zuhaib-saadat.github.io'];
// tallies: the totals of places (tallies.mjs), if they are kept
export function api(scores, tallies) {
  return async (req, res) => {
    const path = req.url.split('?')[0]; if (!path.startsWith('/api/')) return false;
    const head = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', Vary: 'Origin' };
    if (ORIGINS.includes(req.headers.origin)) Object.assign(head, { 'Access-Control-Allow-Origin': req.headers.origin, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400', 'Access-Control-Allow-Private-Network': 'true' });
    const send = (code, body) => { res.writeHead(code, head).end(body && JSON.stringify(body)); return true; };
    if (req.method === 'OPTIONS') return send(204);
    if (path === '/api/scores' && req.method === 'GET') { const mode = new URL(req.url, 'http://x').searchParams.get('mode') || 'gauntlet'; return MODES.includes(mode) ? send(200, { top: scores.top(mode), players: scores.ranked(mode).length }) : send(400, { error: 'no such mode' }); }
    const act = { '/api/name': 'setName', '/api/score': 'submit', ...(tallies && { '/api/place': 'place' }) }[path];
    if (!act) return send(404, { error: 'not found' }); if (req.method !== 'POST') return send(405, { error: 'POST only' });
    if (!scores.allow(String(req.headers['x-forwarded-for'] || req.socket.remoteAddress).split(',').pop().trim())) return send(429, { error: 'slow down' });
    let text = ''; for await (const part of req) { text += part; if (text.length > 1000) return send(413, { error: 'too long' }); }
    let body; try { body = JSON.parse(text); } catch { return send(400, { error: 'not JSON' }); }
    if (act === 'place') return tallies.add(body) ? send(200, { ok: true }) : send(400, { error: 'not accepted' });
    const r = body && typeof body === 'object' ? scores[act](body) : null; return r ? send(200, r) : send(400, { error: 'not accepted' });
  };
}
