// Runs every test, as many at a time as there are processors. The longest come first.
import { spawn } from 'node:child_process'; import { availableParallelism } from 'node:os';
const todo = ['balance gear', 'balance players', 'bot any', 'balance ladder', 'bot skill', 'bot fair', 'combos', 'bosses', 'gym', 'rules', 'tutorial', 'tips', 'club', 'designs', 'names', 'scores', 'gestures', 'tilt']; let bad = 0;
const next = async () => { for (let t; t = todo.shift();) await new Promise(done => { const [f, ...args] = t.split(' '), c = spawn(process.execPath, [new URL(`./${f}.mjs`, import.meta.url).pathname, ...args]); let out = ''; c.stdout.on('data', d => out += d); c.stderr.on('data', d => out += d); c.on('close', code => { if (code) bad++; console.log(`${code ? 'FAILED ' : ''}${out.trimEnd()}`); done(); }); }); };
await Promise.all(Array.from({ length: Math.max(1, availableParallelism()) }, next)); if (bad) { console.log(bad + ' failed'); process.exit(1); } console.log('all ok');
