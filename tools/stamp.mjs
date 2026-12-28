// Run when publishing: node tools/stamp.mjs <folder> <version>
// GitHub Pages lets browsers keep files for 10 minutes. This puts the version in every script and style
// address, so old and new files never mix, and writes version.txt, which index.html asks for past the cache.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
const [dir, version] = process.argv.slice(2); if (!/^[\w-]+$/.test(version || '')) throw new Error('usage: stamp.mjs <folder> <version>');
const file = dir + '/index.html', q = '?v=' + version; let html = readFileSync(file, 'utf8');
const swap = (a, b) => { if (html.split(a).length !== 2) throw new Error('index.html should have exactly one ' + a); html = html.replace(a, b); };
swap("const VERSION = ''", `const VERSION = '${version}'`); for (const f of readdirSync(dir).filter(f => f.endsWith('.css'))) swap(`href="${f}"`, `href="${f}${q}"`); swap('src="src/main.js"', `src="src/main.js${q}"`);
swap('{"imports":{', '{"imports":{' + readdirSync(dir + '/src').filter(f => f.endsWith('.js') && f !== 'main.js').map(f => `"./src/${f}":"./src/${f}${q}",`).join(''));
writeFileSync(file, html); writeFileSync(dir + '/version.txt', version); console.log('stamped', version);
