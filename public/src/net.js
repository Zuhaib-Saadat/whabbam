// Shared high scores. GitHub Pages can only host files, so scores live on the game's own server.
import { trial, SAVES } from './trial.js';
const HOME = 'https://zohaib-tailscale-server1.tailc58b8f.ts.net:10000/api/';
const API = location.hostname.endsWith('github.io') ? HOME : new URL('api/', location.href).href;
const get = (k, d) => { try { return JSON.parse(localStorage.getItem(SAVES + k)) ?? d; } catch { return d; } };
const put = (k, v) => { try { localStorage.setItem(SAVES + k, JSON.stringify(v)); } catch {} };
export const NAME_MAX = 10;
export const cleanName = s => String(s ?? '').toUpperCase().replace(/[^A-Z0-9 !.-]/g, '').replace(/ +/g, ' ').slice(0, NAME_MAX);

// a random secret made on this device says who is who; no account, and no IP address is kept
let id = get('player', '');
if (!trial && !/^[\w-]{16,64}$/.test(id)) { id = [...crypto.getRandomValues(new Uint8Array(18))].map(b => b.toString(16).padStart(2, '0')).join(''); put('player', id); }

async function call(path, body, wait = 8000) {
  if (trial && body) throw new Error('a test version sends nothing'); // it may look at the boards, no more
  const r = await fetch(API + path, { signal: AbortSignal.timeout(wait), ...(body && { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, name: net.name, ...body }) }) });
  if (!r.ok) throw Object.assign(new Error('scores ' + r.status), { status: r.status }); return r.json();
}
export const net = {
  name: cleanName(get('name', '')).trim(), rank: 0, best: 0, state: '', // state: '' | 'sending' | 'sent' | 'waiting'
  took(r) { if (r.name && r.name !== net.name) { net.name = r.name; put('name', r.name); } if (r.rank !== undefined) { net.rank = r.rank; net.best = r.best; } },
  async setName(n) { // works offline too: the server hears the name with the next score
    net.name = cleanName(n).trim(); put('name', net.name); if (trial) return true;
    try { net.took(await call('name', {}, 5000)); return true; } catch { return false; }
  },
  // keeps the best unsent run of each mode until the server has it
  async submit(run) { if (trial) return; const all = get('unsent', {}), old = all[run.mode]; if (!old || run.score > old.score) put('unsent', { ...all, [run.mode]: run }); return net.flush(); },
  async flush() {
    if (trial) return;
    const [mode, run] = Object.entries(get('unsent', {}))[0] || []; if (!run || !net.name || net.state === 'sending') return; net.state = 'sending'; let gone = true;
    try { net.took(await call('score', run)); net.state = 'sent'; } catch (e) { net.state = 'waiting'; gone = e.status === 400; }
    if (gone) { const all = get('unsent', {}); if (all[mode]?.score === run.score) delete all[mode]; put('unsent', all); if (net.state === 'sent') await net.flush(); }
  },
  // one fight for the totals of places (counting.js): without id and name, and if it does not arrive, that is that
  count(m) { if (!trial) try { fetch(API + 'place', { method: 'POST', body: JSON.stringify(m), keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {}); } catch {} },
  async top(mode = 'gauntlet') { await net.flush(); return call('scores?mode=' + mode); },
};
