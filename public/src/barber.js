// More hair, beards, eyes, brows, marks and headwear for the player's boxer. Same head coordinates as in salon.js: he looks along +z, the head is an egg of .3, .285 and .291.
import * as THREE from 'three';
import { clamp } from './motion.js';
import { paint as P, ball, tube, ring, box, cone } from './toy.js';
import { pair, taper } from './casts.js';
import * as salon from './salon.js';
import { shade, mixed, strand, move, fall, front, aside, flat, star, cap, on, lit, dim, FORM } from './salon.js';
import { boltShape } from './tailor.js';
const INK = '#1c0f2e', GOLD = '#ffd23f', CREAM = '#fff4dc', Q = Math.PI / 2, EGG = [.3, .285, .291];
const soft = (x, a, b) => { const u = clamp((x - a) / (b - a)); return u * u * (3 - 2 * u); };

// Short hair that lies on the skin: high(a, y) is how far it stands off at the angle a around the head (0 is the front) and the height y. Where that is below 0 there is none, so its edge can have any shape. tint(a, y): its colour
function pelt(high, tint, { from = -Math.PI, to = Math.PI, top = .03, low = 2.6, n = 52, m = 20 } = {}) {
  const at = [], col = [], ix = [], round = to - from > 6.2, w = round ? n : n + 1, c = new THREE.Color(), d = new THREE.Vector3(), e = new THREE.Vector3();
  for (let i = 0; i <= m; i++) for (let j = 0; j < w; j++) { const a = from + (to - from) * j / n, b = top + (low - top) * i / m, y = EGG[1] * Math.cos(b); d.set(Math.sin(a) * Math.sin(b), Math.cos(b), Math.cos(a) * Math.sin(b)); e.set(d.x / EGG[0], d.y / EGG[1], d.z / EGG[2]).normalize(); const t = Math.max(-.03, high(a, y)); at.push(d.x * EGG[0] + e.x * t, y + e.y * t, d.z * EGG[2] + e.z * t); c.set(tint(a, y)); col.push(c.r, c.g, c.b); if (i < m && (round || j < n)) { const v = i * w + j, q = i * w + (j + 1) % w; ix.push(v, v + w, q, q, v + w, q + w); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// how far down the hair comes: a straight edge over the forehead, a corner at the temple, down in front of the ear, around it, and to the neck
const line = (a, brow = .165) => { a = Math.abs(a); return brow + .018 * soft(a, .3, .62) - (brow + .05) * soft(a, .74, .98) + .1 * soft(a, 1.2, 1.38) - .2 * soft(a, 1.72, 2.15); };
const crop = (thick, tint, brow) => pelt((a, y) => Math.min(thick, (y - line(a, brow)) * .9), tint);
const faded = (l, lo, hi, from = -.14, to = .16) => (a, y) => mixed(l.skin, l.hairCol, lo + (hi - lo) * soft(y, from, to)); // from skin to hair, as barbers do it
// places on the hair. over: across the head from side to side, f how far to the front. along: from the front (t 1.2) over the top to the neck (t -2), q how far to the side
const over = (f, t, r) => [Math.sin(t) * Math.cos(f) * r, .05 + Math.cos(t) * Math.cos(f) * r * .95, -.035 + Math.sin(f) * r], along = (q, t, r) => [Math.sin(q) * r, .05 + Math.cos(q) * Math.cos(t) * r * .95, -.035 + Math.cos(q) * Math.sin(t) * r];
const outward = p => [p.x, p.y - .05, p.z + .035], span = (a, b, n) => [...Array(n)].map((_, i) => a + (b - a) * i / (n - 1));
const lock = (pts, w, h, c, o = {}) => P(strand(pts, u => w * (u > .55 ? 1 - (u - .55) * 1.9 : .8 + .36 * u), u => h * (1 - .55 * u), { out: outward, n: 11, m: 9, ...o }), c);

// each like in salon.js: [close to the head, sticking up (gone under a hat that sits low), hanging down behind]
export const HAIR = {
  buzz: (c, l) => [[crop(.013, faded(l, .3, .86)), ...[0, 1].map(i => P(strand(span(2.25, 4.03, 9).map(a => [Math.sin(a) * .318, .03 - i * .045 + .02 * Math.cos(a * 2), Math.cos(a) * .309]), () => .008, () => .006, { out: p => [p.x, 0, p.z], n: 14, m: 6 }), mixed(l.skin, c, .16)))], []], // two lines shaved in behind
  sidepart: (c, l) => [[crop(.018, faded(l, .5, 1, -.16, .05))], [...span(.8, -.95, 6).map((f, i) => { const up = i ? .335 + (i === 1 ? .02 : 0) : .375; return P(strand(span(-.42, 1.32, 6).map((t, k) => over(f + (i ? 0 : .06 * k - .02), t, up - .012 * k)), u => .09 - .035 * u * u, u => .012 + .034 * Math.sin(Math.min(1, u * 3 + .2) * Q) * (1 - .5 * u), { out: outward, n: 12, m: 10, ridge: .1, k: 4 }), i % 2 ? lit(c) : c); }), ...span(.72, -.8, 4).map((f, i) => lock(span(-.52, -1.25, 4).map(t => over(f, t, .326)), .1, .024, i % 2 ? c : dim(c)))]],
  fade: (c, l) => [[crop(.014, faded(l, .1, 1, -.1, .15)), ...pair(s => [0, 1].map(i => P(strand(span(1.95, 2.72, 5).map((a, k) => [s * Math.sin(a) * .315, .035 + i * .042 + k * .011, Math.cos(a) * .306]), () => .008, () => .006, { out: p => [p.x, 0, p.z], n: 8, m: 6 }), l.skin)))], [P(ball(.27, 20, 12), c, [0, .16, -.03], [1, .78, 1]), ...[[0, .05, 1], [.55, .5, 6], [.3, .92, 10]].flatMap(([o, b, n], r) => [...Array(n)].map((_, i) => { const a = o + i / n * Math.PI * 2, d = b + .06 * ((i * 7) % 3 - 1); return P(ball(.09 - r * .006, 10, 7), (i + r) % 3 ? c : lit(c), [Math.sin(a) * Math.sin(d) * .29, .165 + Math.cos(d) * .24, -.03 + Math.cos(a) * Math.sin(d) * .29]); }))]],
  slick: (c, l) => [[crop(.02, () => c)], [...span(-1.02, 1.02, 7).map((q, i) => P(strand([1.2, .95, .6, 0, -.7, -1.35, -1.95].map((t, k) => along(q * (1 - .04 * k), t, [.3, .355, .365, .335, .328, .33, .345][k] - Math.abs(q) * .012)), u => .068 - .03 * u, u => .04 * Math.sin(Math.min(1, u * 5 + .25) * Q) * (1 - .45 * u), { out: outward, n: 17, m: 9 }), i % 2 ? lit(c) : c))]],
  quiff: (c, l) => [[crop(.012, faded(l, .16, .8, -.14, .2))], [...pair(s => [P(strand(span(.86, 2.35, 7).map(a => [s * Math.sin(a) * .314, .15 + .02 * Math.sin(a), Math.cos(a) * .3]), () => .009, () => .006, { out: p => [p.x, 0, p.z], n: 12, m: 6 }), l.skin)]), P(ball(.27, 20, 12), c, [0, .16, -.04], [.92, .78, 1.02]), ...span(-.72, .72, 5).flatMap((q, i) => [lock([along(q, 1.05, .28), along(q, .85, .37), along(q + .06, .4, .46 - Math.abs(q) * .06), along(q + .1, -.12, .44 - Math.abs(q) * .05), along(q + .12, -.5, .4)], .085, .062, i % 2 ? lit(c) : c), lock([along(q * .9, -.1, .33), along(q * .85, -.6, .36), along(q * .8, -1.05, .345), along(q * .72, -1.35 - (i % 2) * .16, .35)], .085, .042, i % 2 ? c : lit(c))])]],
  shag: (c, l) => [[...cap(c), ...span(1.0, 5.283, 10).map((a, i) => { const e = i % 2 ? -.2 : -.13, x = Math.sin(a), z = Math.cos(a); const w = Math.abs(x) > .8 ? .372 : .335; return lock([[x * .2, .29, z * .19 - .035], [x * .33, .12, z * .32 - .035], [x * w, -.04, z * .325 - .035], [x * .35, e, z * .345 - .04]], .098, .044, i % 2 ? lit(c) : c); })], [...[[-.62, .1, .16], [-.22, .11, .15], [.2, .115, .17], [.6, .09, .15]].map(([a, y, w], i) => lock([[Math.sin(a - .5) * .06, .36, .02], [Math.sin(a - .3) * .23, .3, .18], [Math.sin(a) * .3, .2, .035 + Math.cos(a) * .235], [Math.sin(a + .16) * .325, y, .02 + Math.cos(a + .16) * .285]], w * .55, .042, i % 2 ? lit(c) : c)), ...[[-1.5, .34], [1.5, .33], [3.14, .35], [2.3, .36], [-2.3, .35]].map(([a, r], i) => lock([[0, .37, -.02], [Math.sin(a) * .16, .4, Math.cos(a) * .16 - .03], [Math.sin(a) * r * .8, .31, Math.cos(a) * r * .8 - .035], [Math.sin(a) * r * 1.02, .17, Math.cos(a) * r * 1.02 - .035]], .11, .045, i % 2 ? c : lit(c)))]],
  rows: (c, l) => { const row = (q, a, b, n, i) => P(taper(span(a, b, 7).map(t => along(q * (1 - .1 * Math.max(0, -t - .6)), t, .312 - Math.abs(q) * .008)), u => .03 + .0085 * Math.sin(u * n * Math.PI * 2), n * 3, 6), i % 2 ? lit(c) : c), qs = span(-1.0, 1.0, 7);
    return [[crop(.006, () => mixed(l.skin, c, .5)), ...qs.flatMap((q, i) => { const e = along(q * .86, -1.98, .318), y = e[1] - .13 - (i % 2) * .035; return [row(q, -.55, -1.98, 6, i), P(taper([e, [e[0] * 1.06, e[1] - .06, e[2] - .022], [e[0] * 1.08, y, e[2] - .02]], u => .029 - .01 * u, 7, 7), i % 2 ? lit(c) : c), P(ball(.031, 9, 7), i % 2 ? GOLD : l.tieCol, [e[0] * 1.08, y, e[2] - .02], [1, .9, 1])]; })], qs.map((q, i) => row(q, 1.06 - Math.abs(q) * .16, -.6, 7, i))]; },
  topbun: (c, l) => [[crop(.013, faded(l, .14, .8, -.14, .2))], [P(ball(.262, 20, 12), c, [0, .15, -.045], [1, .78, 1]), ...span(-1.15, 1.15, 7).map((q, i) => { const a = along(q, 1.0 - Math.abs(q) * .35, .3), b = along(q * .95, .45, .335), d = along(q * .55, -.15, .34); return P(strand([a, b, d, [0, .33, -.23]], u => .062 - .026 * u, u => .034 - .012 * u, { out: outward, n: 11, m: 8 }), i % 2 ? lit(c) : c); }), P(ring(.062, .028, Math.PI * 2, 16), l.tieCol, [0, .35, -.225], 1, [Q - .75, 0, 0]), P(ball(.115, 16, 12), c, [0, .415, -.3], [1.05, .92, .95]), P(ring(.075, .026, 5.4, 16), lit(c), [0, .43, -.305], [1.1, 1, 1.4], [.55, 0, .4]), P(cone(.032, .13, 7), c, [.09, .4, -.37], 1, [-1.2, 0, -.9])]],
  mullet: (c, l) => [[crop(.02, (a, y) => mixed(c, INK, .12 * soft(-y, -.1, .1))), ...(aside(l) ? front(c, .06, -.36) : [])], [...span(-.8, .8, 5).map((q, i) => lock([along(q, 1.0 - Math.abs(q) * .2, .29), along(q * 1.05, .75, .375), along(q * 1.15, .3, .405), along(q * 1.2, -.15 - (i % 2) * .15, .385)], .095, .048, i % 2 ? lit(c) : c)), ...span(-.9, .9, 4).map((q, i) => lock([along(q, 0, .335), along(q, -.5, .365), along(q * .95, -1.0, .36), along(q * .9, -1.35, .375)], .1, .042, i % 2 ? c : lit(c)))],
    aside(l) ? [] : [-.17, -.085, 0, .085, .17].map((x, i) => { const f = fall(l, .2 - (i % 2) * .05)(x), e = f.at(-1); return P(strand([[x * .8, .13, .06], ...f.slice(1, -1), [e[0] * 1.08, e[1], e[2] - .035]], u => .066 * (u > .7 ? 1 - (u - .7) * 2.6 : 1), u => .046 - .024 * u, { n: 12, m: 9 }), i % 2 ? lit(c) : c); })],
};

// ---------------------------------------------------------------- beards. The mouth is at y -.13 and opens from -.07 to -.21; with a full beard it sits a little further out (see art), so that every mood of it can be seen
const JAW = { from: -1.62, to: 1.62, top: 1.25, low: 2.95, n: 44, m: 20 }, side = a => 1.44 - Math.abs(a);
const cheek = a => { a = Math.abs(a); return -.062 - .03 * soft(a, .15, .45) + .115 * soft(a, .6, 1.3); }; // its upper edge, from under the nose to the ear
const whisk = (c, pts, r, n = 14) => pair(s => [P(taper(pts.map(([x, y, z]) => [s * x, y, z]), r, n, 9), c)]);
const broom = (c, z = 0) => whisk(c, [[-.012, -.082, .305 + z], [.055, -.088, .305 + z], [.115, -.112, .282 + z], [.15, -.138, .252 + z]], u => .036 * (1 - .75 * u * u));
const full = (c, big = 1) => pelt((a, y) => { const chin = soft(-y, .12, .27), mid = soft(.62 - Math.abs(a), 0, .25) * soft(y, -.235, -.19), d = Math.min((cheek(a) - y) * .8, side(a) * .3); return Math.min(d, (.03 + chin * (.045 + .02 * Math.cos(a)) * big + .007 * Math.cos(a * 11 + y * 9)) * (1 - mid) + .018 * mid); }, (a, y) => mixed(c, INK, .1 * soft(y, -.22, -.05)), JAW);
export const BEARD = {
  none: () => [],
  stubble: (c, l) => [pelt((a, y) => Math.min(.0055, (cheek(a) - y) * .6, side(a) * .3), (a, y) => mixed(l.skin, c, .5 - .12 * soft(y, -.1, .06)), JAW)],
  goatee: (c, l) => [...(l.tash !== 'none' ? [] : whisk(c, [[-.01, -.08, .3], [.06, -.085, .302], [.125, -.115, .276], [.142, -.17, .25], [.125, -.215, .228]], u => .021 - .003 * u, 16)), pelt((a, y) => Math.min(.05, (.112 - Math.hypot(Math.sin(a) * .26, y + .262)) * 1.1), () => c, { ...JAW, from: -.7, to: .7, top: 1.9, n: 18, m: 12 }), P(cone(.066, .12, 10), c, [0, -.29, .235], [1.05, 1, .8], [Math.PI - .5, 0, 0])],
  full: (c, l) => [full(c), ...(l.tash !== 'none' ? [] : broom(shade(c, -.12), .018))],
  chops: c => pair(s => [pelt((a, y) => { const q = s * a; return Math.min(.04 + .007 * Math.cos(y * 60), (q - 1.02 + .42 * soft(-y, .02, .15)) * .22, (1.42 - q) * .22, (y + .2) * .8, (.1 - y) * .8); }, () => c, { from: s > 0 ? .4 : -1.6, to: s > 0 ? 1.6 : -.4, top: 1.1, low: 2.5, n: 22, m: 18 })]),
  big: (c, l) => [full(c, 1.2), ...(l.tash !== 'none' ? [] : broom(shade(c, -.12), .018)), P(strand([[0, -.24, .2], [0, -.33, .275], [0, -.43, .315], [0, -.545, .32]], u => .15 - .055 * u - .03 * Math.sin(u * 3), u => .06 - .014 * u, { out: [0, 0, 1], n: 12, m: 20, ridge: .13, k: 7 }), c), P(ring(.07, .026, Math.PI * 2, 18), l.tieCol, [0, -.545, .32], [1.12, .75, 1], [Q, 0, 0]), P(cone(.088, .15, 10), c, [0, -.62, .32], [1.05, 1, .62], [Math.PI, 0, 0])],
};
// Moustaches. z: how much further out they sit, on top of a beard. With one of these on, a beard leaves its own out
export const TASH = {
  none: () => [], broom,
  curl: (c, z = 0) => [...whisk(c, [[-.012, -.084, .308 + z], [.06, -.098, .312 + z], [.135, -.118, .286 + z], [.208, -.1, .25 + z], [.226, -.05, .245 + z], [.19, -.034, .27 + z]], u => .036 * (1 - .74 * u), 20), ...whisk(lit(c), [[.015, -.074, .335 + z], [.07, -.084, .336 + z], [.12, -.102, .312 + z]], u => .009, 8)],
  stache: (c, z = 0) => pair(s => [P(ball(.085, 14, 10), c, [s * .085, -.105, .285 + z], [1.25, .6, .6], [0, 0, s * -.25]), P(ring(.04, .022, 4.6, 12), c, [s * .195, -.075, .255 + z], 1, [0, 0, s > 0 ? -2.2 : .75])]),
};
export const TIED = new Set(['rows', 'topbun']), FULL = new Set(['full', 'big']);
// what of it can be seen: nothing under a scarf or a mask. On top of a beard the moustache is a little darker, so that both can be told apart
export const beard = l => l.beard === 'none' || l.hat === 'hijab' || l.face === 'ninja' ? [] : BEARD[l.beard](l.hairCol, l);
export const tash = l => { if (l.tash === 'none' || l.hat === 'hijab' || l.face === 'ninja') return []; const on = FULL.has(l.beard), t = TASH[l.tash](on ? shade(l.hairCol, -.12) : l.hairCol, on ? .018 : 0); return l.kind === 'beast' ? move(t, [0, -.01, .105]) : t; }; // on a snout it sits further out

// ---------------------------------------------------------------- headwear
export const HAT = {
  bandana: c => { const d = new THREE.SphereGeometry(.322, 24, 9, 0, Math.PI * 2, 0, 1.3); return [...move([P(d, c), P(ring(.311, .02, Math.PI * 2, 28), shade(c, -.25), [0, .085, 0], 1, [Q, 0, 0]), ...[[0, .12, 1], [.62, .5, .95], [-.62, .5, .95], [3.14, .55, 1], [2.3, .62, .9], [-2.3, .62, .9], [1.45, .5, .85], [-1.45, .5, .85], [0, .92, .9], [2.72, 1.02, .8], [-2.72, 1.02, .8], [.95, 1.02, .8], [-.95, 1.02, .8]].map(([a, b, k]) => P(ball(.044 * k, 9, 7), CREAM, [Math.sin(a) * Math.sin(b) * .29, Math.cos(b) * .29, Math.cos(a) * Math.sin(b) * .29], 1))], [0, .07, -.025], [-.2, 0, 0]), P(ball(.055, 11, 8), shade(c, -.12), [0, .1, -.345], [1.25, .9, .9])]; },
  flatcap: c => move([P(ball(.33, 22, 14), c, [0, .19, .02], [1.06, .5, 1.12], [.16, 0, 0]), P(ring(.306, .035, Math.PI * 2, 28), shade(c, -.25), [0, .14, -.02], [1.02, 1.02, 1], [Q - .06, 0, 0]), P(ball(.2, 20, 10), shade(c, -.25), [0, .115, .3], [1.12, .2, .7], [.2, 0, 0]), P(ball(.03, 9, 7), shade(c, -.25), [0, .352, -.02], [1, .7, 1]), ...[-1, 0, 1].map(i => P(strand([[i * .06, .345, .02], [i * .17, .3, -.17], [i * .2, .17, -.315 + Math.abs(i) * .06]], () => .007, () => .007, { out: outward, n: 9, m: 6 }), shade(c, -.25)))], [0, .045, -.03], [-.12, 0, 0]),
  backcap: c => { const d = new THREE.SphereGeometry(.335, 22, 10, 0, Math.PI * 2, 0, Q); return move([P(d, c, [0, 0, 0], [1.05, 1.03, 1.06]), P(ball(.2, 20, 10), shade(c, -.25), [0, .01, -.33], [1.15, .16, 1.05], [-.1, 0, 0]), P(ball(.035, 10, 8), CREAM, [0, .345, 0]), P(star(.09), CREAM, [0, .165, -.312], 1, [.5, Math.PI, 0]), P(strand(span(-.62, .62, 7).map(a => [Math.sin(a) * .351, .035, Math.cos(a) * .354]), () => .026, () => .012, { out: p => [p.x, 0, p.z], n: 12, m: 7 }), shade(c, -.3)), ...[-.18, -.06, .06, .18].map(a => P(ball(.011, 7, 5), CREAM, [Math.sin(a) * .364, .035, Math.cos(a) * .369]))], [0, .1, -.02], [-.2, 0, 0]); },
};
export const BROWED = new Set(['helmet', 'hijab', 'bandana', 'flatcap', 'backcap', 'hood', 'ghost', 'guard']); // low hats that leave the brows to be seen

// ---------------------------------------------------------------- eyes, brows and marks, in the coordinates of the face: an eye is at x .15, y .06, z .355 and .1 round
const R = .1, X = .15, Y = .06, Z = .355, HIDDEN = new Set(['shades', 'disco', 'hearts', 'goggles']);
Object.assign(FORM, { steely: [1.2, .98, 0], glare: [1.16, 1.12, .06], heavy: [1.12, 1.1, 0], squint: [1.14, 1.12, 0], beady: [.62, .62, 0], bolt: [1.12, 1.26, 0] });
const EYES = (l, s, look, big) => {
  const black = l.eyeCol === INK, col = l.eyeCol, [w, h] = FORM[l.eyes], lidded = ['shadow', 'glam'].includes(l.makeup) ? l.makeCol : shade(l.skin, -.17), more = big > 1 ? .34 : 0;
  const white = P(ball(R, 18, 12), '#fff', [0, 0, 0], [w, h, .5]), iris = (k, up = 0, x = 0) => [P(ball(R * k, 14, 10), col, [s * -.018 + x, look + up, R * .36], [1, 1.2, .5]), ...(black ? [] : [P(ball(R * k * .55, 12, 8), INK, [s * -.018 + x, look + up, R * .36 + R * k * .22], [1, 1.2, .5])]), P(ball(R * k * .26, 8, 6), '#fff', [s * -.018 + x - R * k * .32, look + up + R * k * .4, R * .36 + R * k * .46])];
  // a lid from above (or below) that ends in a straight line: a is how far it comes down, tip how far it leans towards the nose
  const lid = (a, tip = 0, below = 0, line = .014) => { const r = R * 1.1, turn = g => g.rotateZ((below ? Math.PI : 0) + s * tip); return [P(turn(new THREE.SphereGeometry(r, 18, 7, 0, Math.PI * 2, 0, a)), below ? shade(l.skin, -.08) : lidded, [0, 0, .004], [w, h, .82]), P(turn(ring(r * Math.sin(a), line, Math.PI, 16).rotateX(Q).translate(0, r * Math.cos(a), 0)), INK, [0, 0, .004], [w, h, .82])]; };
  return {
    steely: () => [white, ...iris(.5), ...lid(1.27 - more), ...lid(.98 - more, 0, 1, .008)],
    glare: () => [white, ...iris(.5, -.012), ...lid(1.24 - more, .42, 0, .02)],
    heavy: () => [white, ...iris(.56, -.028), ...lid(1.6 - more, .1, 0, .02), P(ring(R * .86, .008, 1.9, 14), shade(l.skin, -.45), [0, .035, .035], [w, h * .72, 1], [0, 0, (Math.PI - 1.9) / 2]), P(ring(R * 1.0, .009, 1.7, 14), shade(l.skin, -.4), [0, -.035, .02], [w, h * .9, 1], [0, 0, Math.PI + (Math.PI - 1.7) / 2])],
    squint: () => s < 0 ? [white, ...iris(.54, .012), ...lid(1.3 - more, .16, 0, .018), ...lid(1.12 - more, -.16, 1, .01)] : [white, ...iris(.54), ...lid(.88 - more, .16, 0, .018)],
    beady: () => [P(ball(R, 16, 12), col, [0, look, .012], [w, h * 1.16, .5]), P(ball(R * .2, 8, 6), '#fff', [-.02, look + .026, .054]), P(ring(R * .8, .009, 1.5, 12), shade(l.skin, -.42), [0, -.03, .02], [1.1, .95, 1], [0, 0, Math.PI + (Math.PI - 1.5) / 2])],
    bolt: () => [white, P(flat(boltShape(), .03), black ? '#ffb01c' : col, [s * -.008, look, R * .4], [.68, .68, 1]), ...lid(.72 - more, .22, 0, .016)],
  }[l.eyes]?.();
};
const BROWS = {
  bushy: (s, t, y, z, c) => move([...[-.085, -.03, .03, .08].map((x, i) => P(ball(.044, 9, 7), i % 2 ? c : lit(c), [s * x, .006 * (i % 2), 0], [1, .92, .8])), ...[-.06, 0, .055, .1].map((x, i) => P(cone(.026, .085, 6), c, [s * (x + .018), .036, .004], [1, 1, .8], [0, 0, s * (-.35 - i * .2)]))], [s * X, y + .01, z], [0, 0, s * t]),
  sharp: (s, t, y, z, c) => [P(taper([[s * -.105, -.018, 0], [s * -.02, .012, .008], [s * .07, .03, 0], [s * .135, .018, -.03]], u => .04 * (1 - u) ** .7 + .006, 12, 8), c)].map(g => g.applyMatrix4(new THREE.Matrix4().makeRotationZ(s * t)).translate(s * X, y + .01, z)),
  notch: (s, t, y, z, c) => move(s < 0 ? [P(box(.205, .056, .06), c)] : [P(box(.115, .056, .06), c, [-.048, 0, 0], 1, [0, 0, 0]), P(box(.05, .056, .06), c, [.079, 0, 0]), P(box(.013, .072, .02), '#ffd9cf', [.035, .004, -.012], 1, [0, 0, -.25])], [s * X, y, z], [0, 0, s * t]),
};
// small things that tell a story, the same in every mood; the last one only shows with his teeth
const MARKS = {
  none: () => [],
  bags: (l, mood) => l.eyes === 'heavy' ? pair(s => [on(ball(1, 12, 8), shade(l.skin, -.2), s * .165, -.095, [.07, .02, .012], s * .12)]) : pair(s => [on(ball(1, 14, 9), shade(l.skin, -.36), s * .155, -.052, [.088, .036, .02], s * .08), P(ring(R * 1.02, .0085, 1.7, 14), shade(l.skin, -.45), [s * X, Y - .052, Z - .012], [1.02, .8, 1], [0, 0, Math.PI + (Math.PI - 1.7) / 2])]),
  scar: l => { const c = mixed(l.skin, '#c01040', .74), n = [.25, -.1]; return [on(ball(1, 12, 8), c, ...n, [.015, .085, .016], .35), ...[-.036, 0, .036].map(d => on(ball(1, 8, 6), c, n[0] - d * .37, n[1] + d, [.036, .011, .016], .35))]; },
  plaster: l => [P(strand([[-.135, -.035, .374], [-.07, -.02, .444], [0, -.014, .478], [.07, -.02, .444], [.135, -.035, .374]], () => .036, () => .013, { out: p => [p.x * .9, 0, p.z - .3], n: 16, m: 10 }), '#ffbe6e'), P(strand([[-.036, -.014, .474], [0, -.012, .486], [.036, -.014, .474]], () => .03, () => .013, { out: p => [p.x * .9, 0, p.z - .3], n: 5, m: 10 }), '#fffdf5'), ...pair(s => [0, -.03].map(d => P(ball(.007, 6, 5), '#c2723a', [s * .085, d - .008, .439])))],
  shiner: (l, mood) => { const c = mixed(l.skin, '#4b1f86', .74), k = mood === 'shock' ? 1.15 : 1; return [P(ball(R, 16, 12), c, [X + .004, Y - .024, Z - .026], [1.5 * k, 1.52 * k, .52]), P(ball(R, 14, 10), mixed(l.skin, '#2f1450', .82), [X + .012, Y - .05, Z - .012], [1.12, .92, .42])]; },
  tooth: (l, mood) => { const y = { angry: -.165, glee: -.13 }[mood]; return y === undefined ? [] : [P(box(.05, .05, .034), GOLD, [.034, y, .394 + (FULL.has(l.beard) ? .03 : 0)])]; },
};
// what casts.js asks for while it draws the face for every mood
export function art(l) {
  const a = salon.art(l), brow = BROWS[l.brows], own = FORM[l.eyes] && EYES(l, 1, 0, 1); if (brow) a.brow = brow;
  if (own) a.eye = (s, look, big) => move(EYES(l, s, look, big), [s * X, Y, Z], [0, 0, s * FORM[l.eyes][2]], big);
  const extra = a.extra, hides = HIDDEN.has(l.face) && ['bags', 'shiner'].includes(l.marks); a.extra = mood => [...extra(mood), ...(hides ? [] : MARKS[l.marks](l, mood))]; return a;
}
