// Tiny server for the game's files and the shared high scores. Local only; Tailscale puts HTTPS in front of it.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, normalize, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { Scores, api } from './scores.mjs';
import { Tallies } from './tallies.mjs';

const root = fileURLToPath(new URL('./public', import.meta.url));
const port = Number(process.env.PORT || 8091);
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css', '.glb': 'model/gltf-binary', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const zipped = new Map();
const file = process.env.SCORES || fileURLToPath(new URL('./data/scores.json', import.meta.url)), scores = api(new Scores(file), new Tallies(process.env.PLACES || join(dirname(file), 'places.json')));
http.createServer(async (req, res) => {
  try {
    if (await scores(req, res)) return;
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405).end(); return; }
    let path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(root, path));
    if (!file.startsWith(root + sep)) { res.writeHead(403).end(); return; }
    const st = await stat(file);
    if (!st.isFile()) throw 0;
    const etag = `"${st.mtimeMs.toString(36)}-${st.size}"`;
    const head = { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache', ETag: etag, 'X-Content-Type-Options': 'nosniff', Vary: 'Accept-Encoding' };
    if (req.headers['if-none-match'] === etag) { res.writeHead(304, head).end(); return; }
    let body = await readFile(file);
    if (/\.(js|html|css|glb)$/.test(file) && /gzip/.test(req.headers['accept-encoding'] || '')) {
      const key = file + etag;
      if (!zipped.has(key)) zipped.set(key, gzipSync(body));
      body = zipped.get(key); head['Content-Encoding'] = 'gzip';
    }
    head['Content-Length'] = body.length;
    res.writeHead(200, head).end(req.method === 'HEAD' ? undefined : body);
  } catch { if (res.headersSent) return res.end(); res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Whabbam! on http://127.0.0.1:${port}`));
