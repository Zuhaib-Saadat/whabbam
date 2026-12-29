// The newer hair, headwear, eyes, lashes and make-up of the player's boxer. Head coordinates: he looks along +z, the head is about .3 round.
import * as THREE from 'three';
import { paint as P, ball, tube, ring, box, cone, starShape } from './toy.js';
import { heartShape, pair, taper } from './casts.js';
const INK = '#1c0f2e', GOLD = '#ffd23f', CREAM = '#fff4dc', Q = Math.PI / 2;
export const flat = (shape, d = .03) => new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false }), star = (r, d) => flat(starShape(r, r * .45), d);
export const mixed = (a, b, k) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString(), shade = (c, k) => mixed(c, k < 0 ? INK : '#ffffff', Math.abs(k));
export const deep = l => 1 + (l.build - .4) * .5625; // how much thicker than normal he is, front to back
export const move = (list, [x, y, z] = [0, 0, 0], [a, b, c] = [0, 0, 0], k = 1) => { const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(a, b, c)), new THREE.Vector3(k, k, k)); return list.map(g => g.applyMatrix4(m)); };
// a flat strand along a line of points, wide(u) and thick(u) from 0 to 1 are half its size there. out: which way its flat side looks (a direction, or a function of the point). ridge: grooves, like combed hair
export function strand(pts, wide, thick, { out = [0, 0, -1], n = 14, m = 12, ridge = 0, k = 6 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), at = [], ix = [], p = new THREE.Vector3(), t = new THREE.Vector3(), o = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = -1; i <= n + 1; i++) {
    const u = Math.max(0, Math.min(1, i / n)), e = i < 0 || i > n ? .01 : 1; c.getPointAt(u, p); c.getTangentAt(u, t); o.set(...(typeof out === 'function' ? out(p) : out)); o.addScaledVector(t, -o.dot(t)).normalize(); s.crossVectors(t, o).normalize();
    for (let j = 0; j < m; j++) { const a = j / m * Math.PI * 2, g = 1 + ridge * Math.cos(k * a), w = Math.cos(a) * wide(u) * e, h = Math.sin(a) * thick(u) * g * e; at.push(p.x + s.x * w + o.x * h, p.y + s.y * w + o.y * h, p.z + s.z * w + o.z * h); if (i <= n) { const v = (i + 1) * m + j, q = (i + 1) * m + (j + 1) % m; ix.push(v, v + m, q, q, v + m, q + m); } }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
export const bow = (c, k = 1, long = 1) => { const loop = (q, w, h, d, col) => P(strand([[q * .02, 0, 0], [q * .1, .025, 0], [q * .215 * w, .035, 0]], u => (.022 + .082 * Math.sin(Math.min(1, u * 1.15) * Q)) * h, u => .03 + d * Math.sin(u * 2.6), { n: 8, m: 10 }), col, [0, 0, 0], k); // flat, facing +z
  return [...pair(q => [loop(q, 1, 1, .012, c), loop(q, .86, .6, .02, shade(c, -.3)), P(strand([[q * .01, -.01, -.005], [q * .06, -.12 * long, .0], [q * .1, -.24 * long, -.005]], u => .026 + .02 * u, () => .014, { n: 6, m: 8 }), c, [0, 0, 0], k)]), P(ball(.045, 12, 9), shade(c, .25), [0, .005 * k, 0], [k, 1.1 * k, 1.1 * k])]; };

// ---------------------------------------------------------------- hair
export const cap = c => [P(ball(.31), c, [0, .05, -.035], [1.02, .95, 1])], fringe = (c, y = .215) => [P(ball(.16, 18, 12), c, [0, y, .15], [1.45, .42, .85], [-.25, 0, 0])];
const onCap = (a, b, r = 1) => [Math.sin(a) * Math.sin(b) * .316 * r, .05 + Math.cos(b) * .295 * r, -.035 + Math.cos(a) * Math.sin(b) * .31 * r]; // a place on the hair: a around the head, 0 is the front; b down from the top
export const lit = c => { const q = new THREE.Color(c); return '#' + q.setRGB(...['r', 'g', 'b'].map(k => Math.min(1, q[k] * 1.38 + .004)), THREE.LinearSRGBColorSpace).getHexString(); }, dim = c => shade(c, -.3);
const parting = c => P(ring(.309, .009, 2.1, 18), shade(c, -.45), [0, .05, -.035], 1, [0, -Q, .5]); // a line over the top of the head, from front to back
// What hangs down behind swings on a hinge at the back of the head (fighter.js), and has to fall outside whatever is on his back.
const OVER = { pack: [.36, .54], shell: [.37, .51], jetpack: [.38, .5], cape: [.37, .41] };
export const aside = l => l.back === 'joey' || l.back === 'bam'; // somebody's face or a big sign is there: the hair goes to the front, over both shoulders
export const fall = (l, end) => { const k = l.height - .5, y = v => .52 + k * .2 + v * (1 + k * .5) - (1 + k * .42) - .1, d = deep(l), o = OVER[l.back], z = v => .31 - v * d, near = Math.min(-.03, z(.3)); return x => o ? [[x * .55, .16, .075], [x * .95, .02, -.01], [x, y(.37), Math.min(-.04, z(o[0]))], [x * 1.06, y(.18), z(o[1])], [x * 1.04, y(Math.max(end, -.02)), z(o[1])]] : [[x * .55, .16, .075], [x * .95, 0, -.022], [x, y(.3), near], [x * 1.05, y((.3 + end) / 2), near - .012], [x, y(end), near]]; }; // points from the head down to height `end` on his body
const plait = (c, pts, r, n, tie) => { const q = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), p = new THREE.Vector3(), t = new THREE.Vector3(), out = []; for (let i = 0; i < n; i++) { const u = i / n * .86; q.getPointAt(u, p); const s = r * (1 - u * .38), w = i % 2 ? 1 : -1; out.push(P(ball(1, 11, 8), i % 2 ? c : lit(c), [p.x + w * s * .32, p.y, p.z], [s * .95, s * .82, s * .85], [0, 0, w * .55])); } q.getPointAt(.89, p); q.getTangentAt(.95, t); const a = Math.atan2(t.x, -t.y), b = r * .62; out.push(P(ball(b, 10, 8), tie, [p.x, p.y, p.z], [1.15, .8, 1.15]), P(cone(b * 1.1, r * 1.9, 10), c, [p.x + t.x * r * 1.15, p.y + t.y * r * 1.15, p.z + t.z * r * 1.15], 1, [Math.PI - Math.atan2(t.z, -t.y), 0, -a])); return out; };
export const front = (c, wide = .085, low = -.52) => pair(s => [P(taper([[s * .24, .1, -.1], [s * .335, -.1, -.03], [s * .33, -.28, .12], [s * .25, low, .24]], u => wide * (.75 + .5 * Math.sin(u * 2.6)) * (u > .9 ? (1 - u) * 8 + .2 : 1), 14, 9), c)]);
const fits = (l, list) => aside(l) ? [] : list; // see tail()
// each: [close to the head, sticking up (gone under a hat that sits low), hanging down behind on the hinge]
export const HAIR = {
  long: (c, l) => [[...cap(c), ...pair(s => [P(strand([[s * .2, .24, .1], [s * .3, .06, .1], [s * .315, -.14, .07], [s * .3, -.33, .05]], u => .05 + .02 * u, () => .042, { out: [s, 0, .3], ridge: .1, n: 10 }), c)]), ...(aside(l) ? front(c) : [])], fringe(c),
    fits(l, [P(strand(fall(l, -.13)(0), u => .15 + .125 * Math.sin(Math.min(1, u * 2.6) * Q) - .045 * u * u, u => .05 + .03 * Math.sin(Math.min(1, u * 3) * Q) - .035 * u, { m: 36, ridge: .1, k: 12, n: 16 }), c), ...[-.17, -.06, .06, .17].map((x, i) => P(strand(fall(l, -.1 + (i % 3 ? .06 : 0))(x).slice(1).map(([a, y, z]) => [a, y, z - .058]), u => .008 * Math.sin(Math.PI * (.15 + .8 * u)), () => .008, { n: 10, m: 6 }), dim(c)))])],
  waves: (c, l) => [[...cap(c), ...pair(s => [P(taper([[s * .2, .22, .12], [s * .33, .06, .09], [s * .29, -.1, .1], [s * .37, -.24, .06], [s * .31, -.38, .04]], u => .062 * (u > .85 ? (1 - u) * 5 + .25 : 1), 14, 8), c)]), ...(aside(l) ? front(c, .1, -.46) : [])], [P(ball(.15, 16, 11), c, [-.1, .235, .13], [1.35, .5, .9], [-.2, 0, .25]), P(ball(.12, 14, 10), c, [.15, .225, .12], [1.2, .5, .9], [-.2, 0, -.45])],
    fits(l, [-.21, -.105, 0, .105, .21].map((x, i) => { const f = fall(l, -.2 + Math.abs(i - 2) * .05)(x), q = new THREE.CatmullRomCurve3(f.map(p => new THREE.Vector3(...p))), w = i % 2 ? -1 : 1; return P(taper([...Array(13)].map((_, j) => { const u = j / 12, p = q.getPointAt(u), k = Math.min(1, u * 3); return [p.x + Math.sin(u * 15) * .034 * w * k, p.y, p.z + Math.cos(u * 15) * .014 * w * k]; }), u => (.094 - .018 * u + .012 * Math.sin(u * 30)) * (u > .88 ? Math.sqrt((1 - u) / .12) * .9 + .1 : 1), 28, 9), i % 2 ? lit(c) : c); }))],
  bob: c => [[...cap(c), P(strand([-1.95, -1.3, -.65, 0, .65, 1.3, 1.95].map(a => [Math.sin(a) * .315, -.075 - Math.cos(a) * .015, -.035 - Math.cos(a) * .3]), u => .185, () => .065, { out: p => [p.x, 0, p.z + .035], n: 20, m: 14 }), c)], fringe(c)],
  pixie: c => [[...cap(c), ...[-.66, -.33, 0, .33, .66].map((a, i) => P(cone(.085, .2, 9), i % 2 ? lit(c) : c, [Math.sin(a) * .3, -.13, -.045 - Math.cos(a) * .27], [1, 1, .5], [Math.PI + .12, -a, 0])), ...pair(s => [P(cone(.045, .17, 8), c, [s * .292, -.02, .09], [.55, 1, 1], [Math.PI, 0, s * -.06])])],
    [P(ball(.3), c, [0, .105, -.06], [1.03, .88, 1.02]), P(strand([[.21, .27, .06], [.1, .285, .19], [-.09, .235, .262], [-.265, .115, .2]], u => .075 + .03 * Math.sin(u * 3) - .075 * u * u, u => .05 - .03 * u, { out: p => [p.x, p.y, p.z], n: 14, ridge: .12, k: 5 }), c), P(strand([[.2, .275, .05], [.21, .24, .17], [.28, .13, .17]], u => .06 - .045 * u, u => .035 - .015 * u, { out: p => [p.x, p.y, p.z], n: 8 }), lit(c)), ...[[-.35, 1.0], [.1, .8], [.5, 1.05]].map(([a, b]) => P(strand([.3, .65, 1].map(k => onCap(Math.PI + a, b * k + .25, 1.07 + .09 * k * k)), u => .065 - .045 * u, u => .028, { out: p => [p.x, p.y - .05, p.z], n: 8, m: 9 }), c))]],
  braids: (c, l) => [[...cap(c), parting(c), ...(aside(l) ? pair(s => plait(c, [[s * .25, 0, -.12], [s * .36, -.16, -.02], [s * .34, -.32, .13], [s * .25, -.54, .24]], .088, 7, l.tieCol)) : [])], pair(s => [P(ball(.13, 14, 10), c, [s * .1, .2, .135], [1.15, .5, .85], [-.2, 0, s * -.35])]), fits(l, pair(s => plait(c, fall(l, l.back === 'none' ? -.16 : -.1)(s * .2), .098, 8, l.tieCol)))],
  buns: (c, l) => [[...cap(c), parting(c)], [...pair(s => [P(ball(.145, 16, 12), c, [s * .215, .335, -.05], [1, .95, 1]), P(ring(.095, .016, 5.2, 16), shade(c, -.35), [s * .215, .345, -.05], 1, [Q - .5, 0, 0]), P(ring(.125, .012, Math.PI * 2, 18), shade(c, -.35), [s * .215, .33, -.05], [1.06, 1.06, 1], [Q - .5, 0, 0]), P(ring(.1, .03, Math.PI * 2, 16), l.tieCol, [s * .16, .245, -.045], 1, [Q, s * .55, 0]), P(cone(.04, .2, 8), c, [s * .285, .02, .12], [.6, 1, 1], [Math.PI, 0, 0])]), ...fringe(c, .22)]],
  locs: (c, l) => { const two = i => i % 2 ? lit(c) : c, side = pair(s => [[1.25, -.3], [1.62, -.37], [2.0, -.3]].flatMap(([a, e], i) => { const [x, y, z] = onCap(s * a, 1.45, 1.06); return [P(taper([onCap(s * a, .35, 1.02), onCap(s * a, .95, 1.07), [x, y, z], [x * 1.04, -.12, z], [x, e, z]], () => .042, 14, 7), two(i)), P(ball(.05, 9, 7), i % 2 ? GOLD : l.tieCol, [x, e + .03, z], [1, .8, 1])]; }));
    return [[...cap(c), ...side, ...(aside(l) ? front(c, .08) : [])], [-.95, -.57, -.19, .19, .57, .95].map((a, i) => P(taper([onCap(a, .1, 1.03), onCap(a, .6, 1.07), onCap(a, 1.08 - Math.abs(a) * .06, 1.04)], u => .05 - .012 * u, 9, 7), two(i))), fits(l, [-.225, -.135, -.045, .045, .135, .225].flatMap((x, i) => { const f = fall(l, [-.03, -.14, -.05, -.17, -.08, -.02][i])(x), e = f.at(-1); return [P(taper([[x * .3, .235, .2], ...f], () => .048, 16, 7), two(i)), P(ball(.056, 9, 7), i % 3 ? l.tieCol : GOLD, [e[0], e[1] + .03, e[2]], [1, .8, 1])]; }))]; },
  ribbon: (c, l) => { const low = LOW.has(l.hat), o = OVER[l.back], z = -.13 - (o ? Math.max(0, o[1] * deep(l) - .4) : 0), e = o || aside(l) ? -.1 : -.36, pts = low ? [[0, .02, .02], [0, -.05, -.1], [0, -.2, z], [0, Math.min(-.26, e), z + .04]] : [[0, .2, .16], [0, .32, .05], [0, .25, -.1], [0, .02, Math.min(z, -.15)], [0, e, z + .05]];
    return [cap(c), [...fringe(c), ...pair(s => [P(cone(.035, .24, 8), c, [s * .285, .02, .11], [.6, 1, 1], [Math.PI, 0, s * -.05])])], [P(strand(pts, u => .05 + .1 * Math.sin(Math.min(1, u * 1.2) * 2.4) - (u > .8 ? (u - .8) * .5 : 0), u => .06 + .03 * Math.sin(u * 3) - .03 * u, { n: 20, m: 20, ridge: .13, k: 7 }), c), P(ball(.075, 12, 9), l.tieCol, low ? [0, 0, -.03] : [0, .235, .13], [1.15, .8, 1.15], low ? [0, 0, 0] : [-.5, 0, 0]), ...move(bow(l.tieCol, 1.3), low ? [0, .02, -.11] : [0, .285, .155], [low ? .2 : -.35, 0, 0])]]; },
  plait: (c, l) => [[...cap(c), ...(aside(l) ? plait(c, [[.14, -.05, -.24], [.36, -.16, -.08], [.33, -.32, .13], [.2, -.56, .25]], .115, 8, l.tieCol) : [])], [P(ball(.17, 18, 12), c, [-.06, .23, .125], [1.45, .5, .9], [-.2, 0, .22])], fits(l, plait(c, fall(l, -.2)(0).map(([x, y, z], i) => [[0, .03, .08, .13][i], y, z - .03]), .135, 8, l.tieCol))],
};
export const TIED = new Set(['pony', 'bun', 'pigtails', 'braids', 'buns', 'locs', 'ribbon', 'plait']); // hair with something of the colour tieCol in it

// ---------------------------------------------------------------- headwear
export const LOW = new Set(['cap', 'cowboy', 'propeller', 'viking', 'wizard', 'shark', 'chef', 'nightcap', 'beanie', 'helmet', 'tophat', 'crown', 'party', 'hijab', 'bandana', 'flatcap', 'backcap', 'hood', 'guard', 'helm', 'ghost']); // hides the hair on top
export const HOOD = new Set(['helmet', 'shark', 'hijab', 'hood', 'ghost']); // hides all of it
const UP = { afro: .2, curls: .09, flat: .1, spikes: .07, flame: .1, mohawk: .03, pixie: .04, bun: .02 }, lift = l => UP[l.hair] || 0; // how much higher than the head the hair is
// Where that is not enough, or a hat does not ask: [up, to the front, wider] for this hat on this hair, so that it sits on the hair and not in it. test/hats.mjs measures what can be seen
export const SIT = {
  tiara: { sidepart: [.02, 0], shag: [.04, 0], slick: [.04, 0], quiff: [0, .08], flat: [0, .06], long: [.02, 0], mullet: [0, .04], waves: [.02, 0], buns: [.02, 0], plait: [.02, 0] },
  cat: { sidepart: [.02, 0], afro: [.08, 0], fade: [.12, 0], shag: [.12, 0], slick: [.06, 0], curls: [.02, 0], quiff: [.18, 0], flat: [.04, 0], mullet: [.12, 0], waves: [.02, 0], locs: [.06, 0], topbun: [.06, 0], buns: [.03, .07], flame: [.02, 0] },
  bunny: { afro: [.02, .22], fade: [0, .08], shag: [0, .06], curls: [0, .12], quiff: [.02, .18], flat: [.06, 0], mullet: [0, .14], locs: [0, .08], flame: [0, .04] }, // hardly up: in a fight they would be in front of the other one's face
  bow: { fade: [.06, 0], shag: [.04, 0], quiff: [.1, 0], mullet: [.04, 0], buns: [.04, 0], bun: [.02, 0] },
  band: { pixie: [0, 0, 1.08], sidepart: [0, 0, 1.04], afro: [0, 0, 1.08], shag: [0, 0, 1.08], slick: [0, 0, 1.04], curls: [0, 0, 1.12], quiff: [0, 0, 1.04], waves: [0, 0, 1.04] },
  laurel: { afro: [0, 0, 1.16], shag: [0, 0, 1.04], curls: [0, 0, 1.12] },
  halo: { afro: [.08, 0] },
  bandana: { shag: [0, 0, 1.04] },
};
export const sit = (l, list) => { const [y, z, w = 1] = SIT[l.hat]?.[l.hair] || []; if (y === undefined) return list;
  return list.map((g, i) => { const own = !i && ['cat', 'bunny'].includes(l.hat), k = own ? 1 + y / .31 : 1; /* the hairband under the ears only gets longer: its ends, at .06, stay where they are */ return g.applyMatrix4(new THREE.Matrix4().makeScale(w, k, w).setPosition(0, own ? .06 * (1 - k) : y, own ? 0 : z + .03 * (w - 1))); }); };
const bloom = (c, at, k, turn) => move([...[0, 1, 2, 3, 4].map(i => P(ball(.038, 7, 5), c, [Math.cos(i * 1.2566) * .042, Math.sin(i * 1.2566) * .042, 0], [1, 1, .5])), P(ball(.028, 8, 6), c === GOLD ? CREAM : GOLD, [0, 0, .015])], at, turn, k);
export const HAT = {
  bow: (c, l) => move(bow(c, 1.55), l.hair === 'afro' ? [-.27, .56, -.04] : [-.13, .37 + lift(l), -.03], [-.12, 0, .22]),
  cat: (c, l) => [P(ring(.312, .024, Math.PI), INK, [0, .06, -.03], [1, 1 + lift(l) * 1.4, 1]), ...pair(s => [P(cone(.125, .25, 4), c, [s * .185, .4 + lift(l) * 1.1, -.03], [1, 1, .55], [0, 0, s * -.32]), P(cone(.075, .16, 4), '#ff9fc4', [s * .183, .385 + lift(l) * 1.1, .008], [1, 1, .5], [0, 0, s * -.32])])],
  tiara: (c, l) => { const y = .235 + lift(l), at = a => [Math.sin(a) * .27, y + Math.cos(a) * .035, Math.cos(a) * .235 - .02]; return [P(ring(.272, .02, Math.PI * 1.5, 26), GOLD, [0, y, -.02], [1, .88, 1], [Q - .12, 0, -Math.PI * .25 + Math.PI / 2 - Q]), ...[-1.05, -.55, 0, .55, 1.05].map((a, i) => { const [x, h, z] = at(a), t = [.12, .17, .27, .17, .12][i]; return P(cone(.05, t, 8), GOLD, [x, h + t * .45, z], [1, 1, .6], [0, a, 0]); }), ...[-.55, 0, .55].map(a => { const [x, h, z] = at(a); return P(ball(a ? .028 : .042, 10, 8), c, [x * 1.08, h + (a ? .05 : .075), z * 1.13], [1, 1.25, .8]); }), ...[-.55, 0, .55].map(a => { const [x, h, z] = at(a), t = a ? .17 : .27; return P(ball(.022, 8, 6), CREAM, [x, h + t * .97, z]); })]; },
  flowers: (c, l) => { const [r, y, z, b] = { afro: [.46, .27, -.12, .86], curls: [.36, .2, -.04, 1], flat: [.33, .2, -.03, 1] }[l.hair] || [.315, .175, -.03, 1], n = l.hair === 'afro' ? 13 : 10, set = [c, CREAM, shade(c, .4)]; return [P(ring(r, .02, Math.PI * 2, 26), '#3f9b46', [0, y, z], [1, b, 1], [Q - .12, 0, 0]), ...[...Array(n)].flatMap((_, i) => { const a = i / n * Math.PI * 2, s = Math.sin(a), k = Math.cos(a); return [...bloom(set[i % 3], [s * (r + .025), y + k * .035, z + k * (r * b + .025)], i % 2 ? 1.02 : 1.3, [0, a, 0]), P(ball(.035, 7, 5), '#5ad86a', [Math.sin(a + .31) * (r + .012), y + Math.cos(a + .31) * .035 - .02, z + Math.cos(a + .31) * (r * b + .012)], [1, .55, 1])]; })]; },
  // a headscarf: closed around the face, over the neck and the shoulders; the end that hangs behind is in tail()
  hijab: (c, l) => { const w = 1 + (l.build - .4) * .75, a = -.2, T = .86, R = .338, o = new THREE.SphereGeometry(R, 28, 16, 0, Math.PI * 2, T, Math.PI - T).rotateX(Q), k = l.height - .5, sh = .17 + k * .1; return [P(o, c, [0, .03, -.04], [1, 1.02, 1], [-a, 0, 0]), ...move([P(ring(R * Math.sin(T), .034, Math.PI * 2, 30), shade(c, .22), [0, 0, R * Math.cos(T)], [1, 1.02, 1])], [0, .03, -.04], [-a, 0, 0]), P(tube(.215, .325 * w, .2 + sh * .6, 26), c, [0, -.2 - sh * .4, -.01], [1, 1, .9 * deep(l) / w]), P(strand([[-.25, -.02, .12], [-.17, -.21, .2], [.03, -.27, .245], [.2 * w, -.26, .17]], u => .05 + .035 * Math.sin(u * 3), () => .03, { out: p => [p.x, .15, p.z + .05], n: 14 }), shade(c, .22))]; },
};
// the end of the headscarf, a soft triangle down his back
export const SCARF = (c, l) => { const f = fall(l, .06)(0); return [P(strand([[0, .13, .055], ...f.slice(1)], u => (.1 + .145 * Math.sin(Math.min(1, u * 2.2) * Q)) * Math.sqrt(1 - u ** 2.6) + .02, u => .05 - .02 * u, { m: 24, n: 14, ridge: .1, k: 6 }), c)]; };
export const FACE = {
  hoops: l => { if (HOOD.has(l.hat)) return []; const x = { bob: .385, afro: .37, long: .385, waves: .4, locs: .4, curls: .37 }[l.hair] || .325; return pair(s => [P(ring(.062, .015, Math.PI * 2, 18), GOLD, [s * x, -.17, .02], 1, [0, s * .35, 0]), P(ball(.022, 8, 6), GOLD, [s * (x - .01), -.1, .02])]); },
  cateye: () => [...pair(s => [P(ring(.092, .02, Math.PI * 2, 22), '#e8313a', [s * .118, .04, .318], [1.08, .88, 1], [0, s * .22, s * .12]), P(cone(.045, .13, 8), '#e8313a', [s * .222, .118, .285], [.8, 1, .55], [0, 0, s * -.95]), P(ball(.014, 6, 5), CREAM, [s * .208, .1, .312]), P(box(.018, .022, .28), '#e8313a', [s * .27, .07, .15], 1, [0, s * .14, 0])]), P(box(.05, .022, .025), '#e8313a', [0, .06, .345])],
};

// ---------------------------------------------------------------- eyes, brows, lashes and make-up: what casts.js asks for while it draws the face for every mood.
// Face coordinates: he looks along +z, an eye is at x .15, y .06, z .355 and .1 round; the head there is an egg of .405, .385, .393.
const skinAt = (x, y, up = 0) => { const z = .393 * Math.sqrt(Math.max(.05, 1 - (x / .405) ** 2 - (y / .385) ** 2)), n = new THREE.Vector3(x / .164, y / .148, z / .154).normalize(); return [[x + n.x * up, y + n.y * up, z + n.z * up], [Math.atan2(-n.y, n.z), Math.asin(n.x), 0]]; }; // a place on the skin, and how to turn something flat to lie on it
export const on = (g, c, x, y, s, turn = 0, up = 0) => { const [p, r] = skinAt(x, y, up); return P(g.rotateZ(turn), c, p, s, r); };
export const FORM = { round: [1, 1.2, 0], almond: [1.22, .98, .2], sparkle: [1.16, 1.36, 0], sleepy: [1.06, 1.14, 0], button: [.98, .98, 0], cat: [1.2, 1.08, .28], stars: [1.12, 1.26, 0], hearts: [1.12, 1.26, 0] }; // half width, half height, how far the outer corner goes up
const HIDDEN = new Set(['shades', 'disco', 'hearts', 'goggles']); // glasses that nobody can see through
export function art(l) {
  const { eyes, lashes, brows, makeup } = l, black = l.eyeCol === INK, col = l.eyeCol, mk = l.makeCol, seen = !HIDDEN.has(l.face), has = (...a) => a.includes(makeup), X = .15, Y = .06, Z = .355, R = .1, [fw, fh, ft] = FORM[eyes], EYE = { shadow: ['shadow', 'glam'], lips: ['lips', 'glam'], blush: ['blush', 'glam', 'kitty'] };
  const turned = (list, s, big, y = 0) => move(list, [s * X, Y + y, Z], [0, 0, s * ft], big), eyeOf = {
    // the open eye around its own middle; look: how far up or down it looks
    ball: (s, w, look) => [P(ball(R, 18, 12), w, [0, 0, 0], [fw, fh, .5])], iris: (s, k, look) => { const x = s * -.02 * (1 - ft), dark = black ? [] : [P(ball(R * k * .55, 12, 8), INK, [x, look, R * .62], [1, 1.2, .5])]; return [P(ball(R * k, 14, 10), col, [x, look, R * .4], [1, 1.2, .5]), ...dark, P(ball(R * k * .26, 8, 6), '#fff', [x - R * k * .32, look + R * k * .5, R * .4 + R * k * .46])]; },
  };
  const lid = (w = .013, a = 2.3) => P(ring(R, w, a, 18), INK, [0, 0, R * .22], [fw * 1.02, fh * 1.02, 1], [0, 0, (Math.PI - a) / 2]); // a line along the upper edge
  const open = {
    round: black ? null : (s, look) => [...eyeOf.ball(s, '#fff'), ...eyeOf.iris(s, .6, look)],
    almond: (s, look) => [...eyeOf.ball(s, '#fff'), ...eyeOf.iris(s, .6, look), lid(.016)],
    sparkle: (s, look) => [...eyeOf.ball(s, '#fff'), ...eyeOf.iris(s, .82, look), P(ball(.013, 7, 5), '#fff', [.03, look - .045, R * .84]), lid(.012)],
    sleepy: (s, look, big) => { const c = has('shadow', 'glam') ? mk : shade(l.skin, -.16), a = big > 1 ? 1.1 : Q; return [...eyeOf.ball(s, '#fff'), ...eyeOf.iris(s, .58, look - .02), P(new THREE.SphereGeometry(R * 1.09, 18, 8, 0, Math.PI * 2, 0, a), c, [0, -.012, .004], [fw, fh, .72]), P(ring(R * 1.09 * Math.sin(a), .012, Math.PI, 16), INK, [0, -.012 + R * 1.09 * Math.cos(a) * fh, .004], [fw, .72, 1], [Q, 0, 0])]; },
    button: (s, look) => [P(tube(R * .98, R * .98, .035, 22), col, [0, 0, .035], 1, [Q, 0, 0]), P(ring(R * .86, .017, Math.PI * 2, 22), shade(col, black ? .22 : -.3), [0, 0, .055]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => P(ball(.016, 7, 5), black ? CREAM : INK, [a * .028, b * .028, .055]))],
    cat: (s, look) => [P(ball(R, 18, 12), black ? '#ffe14a' : mixed(col, '#fff', .3), [0, 0, 0], [fw, fh, .5]), P(ball(R, 12, 9), INK, [s * -.008, look, R * .1], [.24, .98, .5]), P(ball(.016, 7, 5), '#fff', [-.03, .045, R * .5]), lid(.015)],
    stars: (s, look) => [...eyeOf.ball(s, '#fff'), P(star(R * .86, .02), black ? '#ffb01c' : col, [s * -.01, look, R * .4]), lid(.012)],
    hearts: (s, look) => [...eyeOf.ball(s, '#fff'), P(flat(heartShape(), .05), black ? '#ff4f9a' : col, [s * -.01, look + .008, R * .4], [.4, .4, .4]), lid(.012)],
  }[eyes];
  // lashes: [angle on the edge of the eye, 0 is the outer corner and 90 the top, length, thickness, colour]
  const L = { none: [], flick: [[4, .055, .014], [30, .06, .014], [56, .05, .012]], long: [[0, .085, .016], [22, .1, .017], [44, .1, .017], [66, .085, .015], [88, .065, .013]], wing: [[12, .15, .028]], doll: [[6, .08, .015], [30, .09, .015], [54, .085, .015], [80, .07, .014], [106, .055, .012], [-28, .05, .011], [-52, .05, .011], [-78, .045, .011]], show: [[-4, .12, .024, 1], [16, .14, .024], [36, .145, .024, 1], [57, .13, .022], [79, .105, .02, 1], [101, .08, .017]] }[lashes];
  const lash = (s, list, w, h, z = .03) => list.map(([d, len, t, c]) => { const a = d * Math.PI / 180, ex = Math.cos(a) * R * w, ey = Math.sin(a) * R * h, b = Math.atan2(Math.sin(a) / h + (d < 0 ? -.1 : .12), Math.cos(a) / w); return P(cone(t, len, 6), c ? mk : INK, [s * (ex + Math.cos(b) * len * .42), ey + Math.sin(b) * len * .42, z], [1, 1, .8], [0, 0, s * (b - Q)]); });
  const both = f => pair(f), line = lashes === 'none' || lashes === 'flick' ? 0 : lashes === 'wing' ? .026 : .017;
  const M = {
    lashes(mood) {
      if (lashes === 'none' || !seen) return []; const big = mood === 'shock' ? 1.25 : 1, up = L.filter(q => q[0] >= -10), only = f => both(s => l.face === 'patch' && s < 0 ? [] : f(s));
      if (mood === 'nap') return only(s => move(lash(s, up.slice(0, 4).map(([d, a, t, c], i) => [-8 - i * 26, a * .8, t, c]), .78, .78, .05), [s * X, Y + .01, Z]));
      if (mood === 'glee') return only(s => move(lash(s, up.slice(0, 4).map(([d, a, t, c], i) => [8 + i * 26, a * .85, t, c]), .74, .74, .05), [s * X, Y - .02, Z]));
      if (mood === 'ouch') return only(s => move(lash(s, up.slice(0, 2).map(([d, a, t, c], i) => [28 + i * 34, a, t, c]), .85, .85, .06), [s * X, Y, Z]));
      const k = mood === 'dizzy' ? [1.15, 1.32, 0] : [fw, fh, ft]; return only(s => move([...lash(s, L, k[0], k[1]), ...(line ? [P(ring(R, line, 2.5, 18), INK, [0, 0, .024], [k[0] * 1.02, k[1] * 1.02, 1], [0, 0, .32])] : [])], [s * X, Y, Z], [0, 0, s * k[2]], big));
    },
    makeup(mood) {
      const out = [], shut = mood === 'nap' || mood === 'glee', big = mood === 'shock' ? 1.25 : 1;
      if (EYE.shadow.includes(makeup) && seen && mood !== 'ouch') out.push(...both(s => shut ? [P(ball(R, 14, 10), mk, [s * X, Y + (mood === 'nap' ? .015 : .045), Z - .015], mood === 'nap' ? [1.12, .95, .4] : [1.1, .62, .4])] : move([P(ball(R, 16, 12), mk, [s * .012, .034, -.014], [fw * 1.16, fh * 1.13, .5])], [s * X, Y, Z], [0, 0, s * ft], big)));
      if (EYE.blush.includes(makeup)) out.push(...both(s => [on(ball(1, 14, 10), mixed(l.skin, mk, .55), s * .235, -.085, [.075, .05, .014], 0, .002)]));
      if (makeup === 'freckles') out.push(...both(s => [[.13, -.06], [.175, -.035], [.185, -.095], [.23, -.06], [.235, -.12], [.28, -.09]].map(([x, y]) => on(ball(1, 7, 5), shade(l.skin, -.42), s * x, y, [.0135, .0135, .008]))), P(ball(.012, 7, 5), shade(l.skin, -.42), [.022, -.005, .462]), P(ball(.012, 7, 5), shade(l.skin, -.42), [-.026, -.02, .463]));
      if (makeup === 'stripes') out.push(...both(s => [on(ball(1, 14, 8), mk, s * .23, -.075, [.085, .017, .02], s * .12), on(ball(1, 14, 8), CREAM, s * .23, -.125, [.075, .017, .02], s * .12)]));
      if (makeup === 'star') out.push(P(star(.22, .02), mk, [.165, .065, .322], [1, 1.12, 1], [0, .37, -.2]), P(star(.036, .02), GOLD, ...(q => [q[0], 1, q[1]])(skinAt(-.24, -.08, .004))), P(star(.026, .02), mk, ...(q => [q[0], 1, q[1]])(skinAt(-.29, -.03, .004))));
      if (makeup === 'kitty') out.push(P(ball(.045, 12, 9), '#ff7fb0', [0, -.022, .452], [1.25, .85, .7]), ...both(s => [.16, 0, -.16].map((a, i) => P(cone(.0085, .22, 5), INK, [s * .37, -.09 - (i - 1) * .045, .235], 1, [0, s * .55, s * (a - Q)]))));
      if (makeup === 'glam') out.push(P(ball(.013, 8, 6), INK, skinAt(.135, -.175, .004)[0]));
      return out;
    },
  };
  return {
    eye: open && ((s, look, big) => turned(open(s, look, big), s, big)),
    brow: { bold: null, none: () => [], fine: (s, t, y, z, c) => [P(ball(1, 12, 8), c, [s * X, y + .012, z], [.1, .017, .025], [0, 0, s * t])], arch: (s, t, y, z, c) => move([P(taper([[-.095 * s, -.022, 0], [.01 * s, .024, .005], [.055 * s, .026, 0], [.105 * s, -.016, -.02]], u => .021 - .012 * u, 10, 7), c)], [s * X, y + .012, z], [0, 0, s * t * .8]), mono: (s, t, y, z, c) => [P(box(.2, .06, .06), c, [s * X, y, z], 1, [0, 0, s * t]), ...(s > 0 ? [P(box(.13, .055, .055), c, [0, y - Math.sin(t) * .09, z])] : [])] }[brows],
    lips: EYE.lips.includes(makeup) ? (w, h, y, z) => [P(ball(1, 16, 10), mk, [0, y, z - .004], [w * 1.08 + .012, h + .024, .056]), ...both(s => [P(ball(1, 10, 8), mk, [s * w * .38, y + h * .75 + .008, z - .002], [w * .5 + .01, .026, .052])])] : null,
    extra: mood => [...M.makeup(mood), ...M.lashes(mood)],
  };
}
