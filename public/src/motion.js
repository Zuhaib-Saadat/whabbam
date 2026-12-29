// Small helpers shared by everything that moves a boxer.
export const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
export const curve = (a, b, c, t) => a.map((v, i) => (1 - t) * (1 - t) * v + 2 * (1 - t) * t * b[i] + t * t * c[i]);
// for poses that are given as data. o: how the body stands; l and r: his gloves, x and z from the middle and y from the centre of his head; then how big they are
export function pose(F, o, l, r, big = 1, bigR = big) { const s = F.stand(0, o), w = F.S.stance / 1.2, y = F.S.head[1]; for (const [hand, p, k] of [['left', l, big], ['right', r, bigR]]) { F.glove(hand, [p[0] * w + s.x, y + p[1] + s.y, p[2]], p[3]); const g = F.gloves[hand].to; g[6] = g[7] = g[8] = k; } }
export const turn = (F, t, len = .4) => { F.body.rotation.y = 2 * Math.PI * ease(clamp(t / len)); };
