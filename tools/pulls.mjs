// What the tools need to know from GitHub about open pull requests, and from git about their versions.
// Used by jobs that may publish and comment, so nothing here ever runs code of a pull request: git only hands over the contents of files.
import { execFileSync } from 'node:child_process';
export const git = (args, o = {}) => execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 27, stdio: ['ignore', 'pipe', 'pipe'], ...o });
export const REPO = process.env.GITHUB_REPOSITORY || 'Zuhaib-Saadat/whabbam', PAGE = `https://${REPO.split('/')[0].toLowerCase()}.github.io/${REPO.split('/')[1]}/`;
export async function api(path, method = 'GET', body) {
  const r = await fetch(`${process.env.GITHUB_API_URL || 'https://api.github.com'}/repos/${REPO}/${path}`, { method, signal: AbortSignal.timeout(20000), headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'whabbam-tools', ...(process.env.GITHUB_TOKEN && { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN }) }, ...(body && { body: JSON.stringify(body) }) });
  if (!r.ok) throw new Error(`GitHub answered ${r.status} to ${method} ${path.split('?')[0]}`); return r.status === 204 ? null : r.json();
}
export const LABEL = 'preview';
export async function pulls() { // the open ones that want to go into main, newest first
  return (await api('pulls?state=open&base=main&per_page=100')).map(p => ({ nr: Number(p.number), sha: String(p.head.sha), title: String(p.title).slice(0, 80), fork: p.head.repo?.full_name !== p.base.repo.full_name, labels: p.labels.map(l => l.name) })).filter(p => p.nr > 0 && /^[0-9a-f]{40}$/.test(p.sha));
}
// Whoever may push to this repository gets a link at once. For a version from a fork the owner says yes with the label, and the yes is only good for the version
// they saw: the label has to be younger than the first check of that version. Both times come from GitHub, so nobody can make them up.
export async function welcome(p) {
  if (!p.fork) return true; if (!p.labels.includes(LABEL)) return false;
  const seen = (await api(`actions/workflows/check.yml/runs?event=pull_request&head_sha=${p.sha}&per_page=100`)).workflow_runs.map(r => Date.parse(r.created_at)), yes = (await api(`issues/${p.nr}/events?per_page=100`)).filter(e => e.event === 'labeled' && e.label?.name === LABEL).map(e => Date.parse(e.created_at));
  return seen.length > 0 && Math.max(0, ...yes) > Math.min(...seen);
}
export function fetchPull(p, cwd) { const ref = `refs/try/${p.nr}`; git(['fetch', '--quiet', '--no-tags', ...(git(['rev-parse', '--is-shallow-repository'], { cwd }).trim() === 'true' ? ['--depth=1'] : []), 'origin', `+refs/pull/${p.nr}/head:${ref}`], { cwd }); if (git(['rev-parse', ref], { cwd }).trim() !== p.sha) throw new Error('a newer version has just arrived'); }
const MB = 1 << 20, MOST = { files: 600, one: 8 * MB, all: 30 * MB };
// The files of public/ in one version, or an error that says in plain words why they are not published.
export function files(sha, cwd) {
  const no = why => { throw new Error(why); }, list = git(['ls-tree', '-r', '-l', '-z', '--full-tree', sha, '--', 'public/'], { cwd }).split('\0').filter(Boolean).map(l => { const [, mode, type, blob, size, path] = /^(\d+) (\w+) ([0-9a-f]+) +(\S+)\t([^]*)$/.exec(l) || no('a file nobody can read'); return { mode, type, blob, size: Number(size), path: path.slice(7) }; });
  if (!list.some(f => f.path === 'index.html')) no('public/index.html is missing'); if (list.length > MOST.files) no(`more than ${MOST.files} files in public/`);
  for (const f of list) {
    const name = f.path.replace(/[^\w./ -]/g, '?').slice(0, 80); if (!/^(\w[\w .-]*\/)*\w[\w .-]*$/.test(f.path) || f.path.includes('..')) no(`a file name that is not allowed: ${name}`);
    if (f.type !== 'blob' || !/^100(644|755)$/.test(f.mode)) no(`not a plain file: ${name}`); if (!(f.size <= MOST.one)) no(`larger than ${MOST.one / MB} MB: ${name}`);
  }
  if (list.reduce((a, f) => a + f.size, 0) > MOST.all) no(`public/ is larger than ${MOST.all / MB} MB`);
  const text = p => { const f = list.find(f => f.path === p); return f ? git(['cat-file', 'blob', f.blob], { cwd }) : ''; };
  for (const p of ['src/main.js', 'src/net.js']) if (!text(p).includes("from './trial.js'")) no(`public/${p} does not use trial.js, so this version would play with real progress and real scores. Bring main into the branch first`);
  return list;
}
