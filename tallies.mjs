// How often each place is fought in: totals per week and nothing else. No names, no ids, no addresses, no times of day.
import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEEKS = 53, NAMES = 24, MOST = 1e6, MODES = ['gauntlet', 'ladder', 'rush'], BY = ['hand', 'chance', 'home'], ENDS = ['done', 'left'], COUNTS = [...BY, ...ENDS, 'again'];
export const weekOf = ms => { const d = new Date(ms); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7)); const y = d.getUTCFullYear(); return `${y}-W${String(Math.ceil(((d - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7)).padStart(2, '0')}`; }; // ISO weeks, from Monday
const folder = fileURLToPath(new URL('./public/src/places/', import.meta.url)), known = () => readdirSync(folder).filter(f => /^[a-z]{2,12}\.js$/.test(f) && f !== 'kit.js').map(f => f.slice(0, -3)); // looked up every time: a new place needs no restart
const plain = o => !!o && typeof o === 'object' && !Array.isArray(o);

export class Tallies {
  constructor(file, now = Date.now, places = known) {
    this.file = file; this.now = now; this.places = places; this.weeks = {}; let text; try { text = readFileSync(file, 'utf8'); } catch { return; }
    try { const w = JSON.parse(text); if (!plain(w) || !Object.entries(w).every(([k, v]) => /^\d{4}-W\d\d$/.test(k) && plain(v) && Object.values(v).every(p => plain(p) && Object.values(p).every(plain)))) throw 0; this.weeks = w; } catch { try { renameSync(file, file + '.broken'); } catch {} } // the scores must work whatever happens here
  }
  // true if it was counted. Exactly these five things in a message, or it is not
  add(m) {
    if (!plain(m) || Object.keys(m).sort().join() !== 'again,by,end,mode,place' || typeof m.place !== 'string' || !MODES.includes(m.mode) || !BY.includes(m.by) || !ENDS.includes(m.end) || typeof m.again !== 'boolean' || (m.again && m.by !== 'hand') || (m.by !== 'hand' && (m.by === 'home') !== (m.mode === 'ladder')) || !this.places().includes(m.place)) return false;
    const w = weekOf(this.now()), week = this.weeks[w] ||= {}; if (!Object.hasOwn(week, m.place)) { if (Object.keys(week).length >= NAMES) return false; week[m.place] = {}; }
    const row = week[m.place][m.mode] ||= Object.fromEntries(COUNTS.map(k => [k, 0])); for (const k of [m.by, m.end, ...(m.again ? ['again'] : [])]) row[k] = Math.min(MOST, row[k] + 1);
    for (const old of Object.keys(this.weeks).sort().slice(0, -WEEKS)) delete this.weeks[old]; try { mkdirSync(dirname(this.file), { recursive: true }); writeFileSync(this.file + '.tmp', JSON.stringify(this.weeks)); renameSync(this.file + '.tmp', this.file); } catch { /* counted until the next restart */ } return true;
  }
}
