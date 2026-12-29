// npm run places: which places players like. npm run places -- 4: only the last 4 weeks. Reads data/places.json, changes nothing.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { COUNTS, MODES } from '../tallies.mjs';
export const ENOUGH = 50; // so many fights in places picked by hand before the order means anything
export function table(weeks, last = 0) {
  const keys = Object.keys(weeks).sort().slice(-last || undefined), rows = new Map(), modes = Object.fromEntries(MODES.map(m => [m, 0]));
  for (const w of keys) for (const [name, by] of Object.entries(weeks[w])) { const r = rows.get(name) || rows.set(name, { name, ...Object.fromEntries(COUNTS.map(k => [k, 0])) }).get(name); for (const m of MODES) if (by[m]) { for (const k of COUNTS) r[k] += +by[m][k] || 0; modes[m] += (+by[m].done || 0) + (+by[m].left || 0); } }
  const list = [...rows.values()].map(r => ({ ...r, fights: r.done + r.left })).sort((a, b) => b.hand - a.hand || b.fights - a.fights), sum = k => list.reduce((n, r) => n + r[k], 0); return { keys, list, modes, hand: sum('hand'), fights: sum('fights') };
}
// all: how many places can be picked, also those nobody ever did
export function advice({ list, hand }, all) {
  if (hand < ENOUGH) return `Too early to say: ${hand} of at least ${ENOUGH} fights in places picked by hand. Do not build or drop anything because of this yet.`;
  const even = hand / all, far = 2 * Math.sqrt(even), top = list.filter(r => r.hand > even + far), low = list.filter(r => r.hand < even - far), names = l => l.map(r => r.name).join(', ');
  return (top.length ? `Picked clearly more often than chance: ${names(top)}. More places in that style are the safest bet.` : 'No clear favourite: the differences are small enough to be chance.') + (low.length ? ` Seldom picked: ${names(low)}.` : '') + ' One keen player counts many times, as nothing here says who fought.';
}
export function report(weeks, last, all) {
  const t = table(weeks, last), pct = (n, of) => of ? Math.round(n / of * 100) + '%' : '-', line = c => c.map((x, i) => i ? String(x).padStart(11) : String(x).padEnd(12)).join(''); if (!t.fights) return 'Nothing counted yet.';
  return [`${t.fights} fights, ${t.keys[0]} to ${t.keys.at(-1)}. ${MODES.map(m => `${m} ${t.modes[m]}`).join(', ')}`, '', line(['place', 'picked', 'share', 'by chance', 'as a home', 'finished', 'again']), ...t.list.map(r => line([r.name, r.hand, pct(r.hand, t.hand), r.chance, r.home, pct(r.done, r.fights), pct(r.again, r.hand)])), '',
    'picked: fights there because the player chose the place. finished: not left before the end. again: of the picked ones, those right after another one there.', '', advice(t, all)].join('\n');
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const file = process.env.PLACES || fileURLToPath(new URL('../data/places.json', import.meta.url)); let weeks = {}, text; try { text = readFileSync(file, 'utf8'); } catch {} if (text) try { weeks = JSON.parse(text); } catch { console.log('The file with the totals cannot be read: ' + file); process.exit(1); }
  const { readdirSync } = await import('node:fs'), all = readdirSync(new URL('../public/src/places/', import.meta.url)).filter(f => /\.js$/.test(f) && !['kit.js', 'hall.js'].includes(f)).length; console.log(report(weeks, Math.max(0, Math.floor(+process.argv[2] || 0)), all));
}
