// Hats sit on the hair and not in it: every hat on every hairstyle is really built and looked at from the front and from both sides. What can be seen of it is compared with the same hat on a bald head.
// Something new hides, or is hidden? Give it a line in SIT (salon.js): up, to the front, wider.
import assert from 'node:assert/strict'; import { registerHooks } from 'node:module';
registerHooks({ resolve: (name, ctx, next) => next(name === 'three' ? new URL('../public/vendor/three.module.js', import.meta.url).href : name, ctx) });
const { SLOTS, DEFAULT, clean, item } = await import('../public/src/look.js'), { parts } = await import('../public/src/wardrobe.js'), { SIT, LOW, HOOD } = await import('../public/src/salon.js');
const N = 90, FRONT = .7, SIDE = .6, look = o => clean({ ...DEFAULT, ...o }), ids = s => SLOTS[s].items.map(i => i.id);
const corners = l => { let g; parts.head(l).traverse(m => { if (m.isMesh && !g) g = m.geometry; }); const p = g.attributes.position.array, ix = g.index?.array, n = ix ? ix.length : p.length / 3, t = new Float32Array(n * 3); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) t[i * 3 + k] = p[(ix ? ix[i] : i) * 3 + k]; return t; };
// draws the triangles into a small picture of depths, and counts the dots that belong to those from `from` on
function seen(t, from, yaw) {
  const z = new Float32Array(N * N).fill(-9), own = new Uint8Array(N * N), c = Math.cos(yaw), s = Math.sin(yaw), n = t.length / 3, X = new Float32Array(n), Y = new Float32Array(n), Z = new Float32Array(n);
  for (let i = 0; i < n; i++) { X[i] = (t[i * 3] * c - t[i * 3 + 2] * s + .8) / 1.6 * N; Y[i] = (t[i * 3 + 1] + .5) / 1.6 * N; Z[i] = t[i * 3] * s + t[i * 3 + 2] * c; }
  for (let a = 0; a < n; a += 3) { const b = a + 1, e = a + 2, d = (X[b] - X[a]) * (Y[e] - Y[a]) - (X[e] - X[a]) * (Y[b] - Y[a]); if (Math.abs(d) < 1e-9) continue; const y1 = Math.min(N - 1, Math.max(Y[a], Y[b], Y[e])), x0 = Math.max(0, Math.ceil(Math.min(X[a], X[b], X[e]))), x1 = Math.min(N - 1, Math.max(X[a], X[b], X[e]));
    for (let y = Math.max(0, Math.ceil(Math.min(Y[a], Y[b], Y[e]))); y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((x - X[a]) * (Y[e] - Y[a]) - (X[e] - X[a]) * (y - Y[a])) / d, v = ((X[b] - X[a]) * (y - Y[a]) - (x - X[a]) * (Y[b] - Y[a])) / d; if (u < 0 || v < 0 || u + v > 1) continue; const q = Z[a] + u * (Z[b] - Z[a]) + v * (Z[e] - Z[a]), k = y * N + x; if (q > z[k]) { z[k] = q; own[k] = a >= from ? 1 : 0; } } }
  return own.reduce((a, b) => a + b, 0);
}
for (const hat in SIT) { assert(item('hat', hat), 'no hat ' + hat); for (const hair in SIT[hat]) assert(item('hair', hair), 'no hair ' + hair); }
const bald = corners(look({ hair: 'bald', hat: 'none' })).length, VIEWS = [0, .7, -.7], bare = {}, bad = []; let built = 0, worst = [1, ''];
for (const hat of ids('hat')) { if (hat === 'none' || HOOD.has(hat)) continue; const b = corners(look({ hair: 'bald', hat })), most = VIEWS.map(v => seen(b, bald / 3, v)); assert(most.every(n => n > 20), hat + ' cannot be seen at all');
  for (const hair of ids('hair')) { const t = corners(look({ hair, hat })), from = LOW.has(hat) ? t.length - b.length + bald /* the hat comes last */ : bare[hair] ||= corners(look({ hair, hat: 'none' })).length; built++;
    const [f, l, r] = VIEWS.map((v, i) => seen(t, from / 3, v) / most[i]); if (f < worst[0]) worst = [f, `${hat} on ${hair}`]; if (f < FRONT || Math.min(l, r) < SIDE) bad.push(`${hat} on ${hair}: ${Math.round(f * 100)}% from the front, ${Math.round(Math.min(l, r) * 100)}% from the side`); } }
assert(!bad.length, 'hidden in the hair:\n' + bad.join('\n')); console.log(`hats ok: ${built} hats on hair, the least to be seen is ${Math.round(worst[0] * 100)}% (${worst[1]})`);
