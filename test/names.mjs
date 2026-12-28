// Things that are always there (index.html, the display) and things on the pages of the menu share one document, so no name may be used by both:
// the style or the button of one would land on the other. Once a sign called "back" made every Back button invisible.
import assert from 'node:assert/strict'; import { readFileSync, readdirSync } from 'node:fs';
const src = new URL('../public/src/', import.meta.url), read = f => readFileSync(new URL(f, src), 'utf8'), all = (s, re) => [...s.matchAll(re)].map(m => m[1]), stay = new Map(), page = new Map();
const put = (map, ids, f) => ids.forEach(i => map.set(i, [...(map.get(i) || []), f]));
put(stay, all(read('../index.html'), /\bid="([\w-]+)"/g), 'index.html');
for (const f of readdirSync(src).filter(f => f.endsWith('.js'))) { const s = read(f); put(stay, [...all(s, /\.id = '([\w-]+)'/g), ...all(s, /[{,] ?id: '([\w-]+)', className/g), ...(f === 'hud.js' ? all(s, /\badd\('([\w-]+)'/g) : []), ...(f === 'hearts.js' ? all(s, /\bdiv\('([\w-]+)'/g) : [])], f); put(page, all(s, /\bid="([\w-]+)"/g), f); }
for (const i of ['hud', 'ui', 'word', 'payback', 'bubs', 'breath', 'woozy', 'menuTip']) assert.ok(stay.has(i), 'the test no longer sees ' + i); for (const i of ['go', 'back', 'mine', 'present']) assert.ok(page.has(i), 'the test no longer sees ' + i);
for (const [i, f] of stay) { assert.equal(new Set(f).size, 1, `#${i} is made in ${f}`); assert.ok(!page.has(i), `#${i} is on the screen all the time (${f}) and also on a page (${page.get(i)})`); }
console.log(`names ok: ${stay.size} always there, ${page.size} on pages`);
