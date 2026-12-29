// Puts together everything GitHub Pages shows: node tools/site.mjs <folder>
//   <folder>/        the game exactly as it is in main
//   <folder>/try/    a list of the open pull requests, and each of them to play under its number
// It runs from main, copies the files of a pull request without ever running them, and whatever is wrong with one of them, the real game goes out unchanged.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process'; import { dirname, join, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
import { git, pulls, welcome, fetchPull, files, LABEL } from './pulls.mjs';
const stamp = (dir, v) => execFileSync(process.execPath, [fileURLToPath(new URL('./stamp.mjs', import.meta.url)), dir, v], { stdio: ['ignore', 'ignore', 'pipe'] });
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const page = body => `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Whabbam! Test versions</title><style>body { margin: 0; padding: 24px 18px; background: #1b0b3a; color: #fff4dc; font: 18px/1.4 'Arial Black', sans-serif; } a, p.no { display: block; margin: 14px 0; padding: 14px 16px; border: 4px solid #1c0f2e; border-radius: 16px; background: #ffd23f; color: #1c0f2e; text-decoration: none; overflow-wrap: anywhere; } p.no { background: #3b1a5e; color: #fff4dc; } small { display: block; font: 14px Arial, sans-serif; }</style><h1>Test versions</h1>${body}</html>`;
export async function build(out, { cwd = process.cwd(), list = pulls, ok = welcome, get = fetchPull, log = console.log } = {}) {
  out = resolve(out); if (existsSync(join(cwd, 'public/try'))) throw new Error('public/try is reserved for test versions'); rmSync(out, { recursive: true, force: true });
  const sha = git(['rev-parse', 'HEAD'], { cwd }).trim(); cpSync(join(cwd, 'public'), out, { recursive: true }); stamp(out, sha.slice(0, 10)); log('the game: ' + sha.slice(0, 10));
  let open = []; try { open = await list(); } catch (e) { log('::warning::No test versions, the list of pull requests did not arrive: ' + e.message.slice(0, 200)); }
  const done = [], safety = join(cwd, 'public/src/trial.js'); mkdirSync(join(out, 'try'), { recursive: true });
  for (const p of open.slice(0, 20)) {
    const dir = join(out, 'try', String(p.nr)); let why = '';
    try {
      if (!await ok(p)) why = `comes from a fork: the owner has to put the label ${LABEL} on it, again for every new version`;
      else {
        await get(p, cwd); for (const f of files(p.sha, cwd)) { const to = join(dir, f.path); mkdirSync(dirname(to), { recursive: true }); writeFileSync(to, git(['cat-file', 'blob', f.blob], { cwd, encoding: 'buffer' }), { flag: 'wx' }); }
        writeFileSync(join(dir, 'src/trial.js'), readFileSync(safety)); try { stamp(dir, p.sha.slice(0, 10)); } catch { throw new Error('index.html cannot be stamped, see tools/stamp.mjs'); } // the safety always comes from main
      }
    } catch (e) { why = e.status === undefined ? e.message : 'git could not read it'; }
    if (why) rmSync(dir, { recursive: true, force: true }); log(`pull request ${p.nr}: ${why ? 'not published, ' + why : p.sha.slice(0, 10)}`); done.push({ ...p, why });
  }
  writeFileSync(join(out, 'try/index.html'), page((done.length ? '' : '<p>Nothing to try at the moment.</p>') + done.map(p => p.why ? `<p class="no">${p.nr}. ${esc(p.title)}<small>Not published: ${esc(p.why)}</small></p>` : `<a href="${p.nr}/">${p.nr}. ${esc(p.title)}<small>Version ${p.sha.slice(0, 10)}</small></a>`).join('') + '<a href="../">The real game</a>'));
  return done;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) { if (!process.argv[2]) throw new Error('usage: site.mjs <folder>'); await build(process.argv[2]); }
