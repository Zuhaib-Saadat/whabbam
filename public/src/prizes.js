// Things nobody can buy: they come with a level (look.js says with which). Built like everything else in wardrobe.js, threads.js and fists.js: centred on their own joint, front is +z.
import * as THREE from 'three';
import { paint as P, ball, tube, ring, box, cone, toon, toy } from './toy.js';
import { pair, taper, dots } from './casts.js';
import { flat, star, shade, mixed, strand, move, LOW, HOOD } from './salon.js';
import { body, flare, line, legs, on, hoop, span } from './tailor.js';
import * as fists from './fists.js';
import * as threads from './threads.js';
const INK = '#1c0f2e', GOLD = '#ffc21f', PALE = '#ffe98a', CREAM = '#fff4dc', STEEL = '#c9d2e6', IRON = '#8d97b8', WHITE = '#f4f6ff', Q = Math.PI / 2, W = Math.PI;
const dome = (r, k = .5) => new THREE.SphereGeometry(r, 24, 11, 0, W * 2, 0, W * k), shoulders = (c, k = 1) => pair(q => [P(ball(.13, 16, 11), c, [q * .235, .19, 0], [.95 * k, .9 * k, 1.05 * k])]);
const strap = (y, c, w = .03) => P(ring(.268, w), c, [0, y, 0], [1.02, .9, 1], [Q, 0, 0]);
const boots = (c, trim) => pair(q => [P(tube(.142, .135, .24, 18), c, [q * .12, -.27, -.005], [1, 1, 1.1]), P(ring(.138, .022, W * 2, 18), trim, [q * .12, -.37, -.005], [1, 1.1, 1], [Q, 0, 0])]);

export const TOP = {
  // a white suit with hoses, a panel of buttons in front and his air on the back
  space: t => body(WHITE, WHITE, [...shoulders(WHITE), ...pair(q => [P(ring(.1, .026, W * 2, 18), t, [q * .3, .115, 0], [1, 1.1, 1], [0, Q, q * -.75])]), P(ring(.165, .045, W * 2, 24), '#aeb8dc', [0, .29, 0], [1.1, .9, 1], [Q, 0, 0]), P(ring(.165, .016, W * 2, 24), t, [0, .33, 0], [1.05, .86, 1], [Q, 0, 0]), strap(-.04, t, .026), ...boots(WHITE, t),
    P(box(.2, .13, .05), '#aeb8dc', [0, .09, .235], 1, [-.14, 0, 0]), ...dots([[-.06, .115, .262]], .02, '#ff4b4b'), ...dots([[0, .115, .262]], .02, '#ffd23f'), ...dots([[.06, .115, .262]], .02, '#5ad86a'), P(box(.13, .03, .02), INK, [0, .065, .264], 1, [-.14, 0, 0]), ...pair(q => [P(taper([[q * .1, .08, .24], [q * .19, .02, .25], [q * .25, .08, .16], [q * .22, .17, .1]], () => .02, 14, 8), IRON)]),
    P(box(.3, .3, .1), '#dfe5f5', [0, .1, -.255]), ...pair(q => [P(tube(.05, .05, .2, 14), t, [q * .075, .11, -.315]), P(ball(.05, 12, 8), t, [q * .075, .21, -.315]), P(ball(.05, 12, 8), t, [q * .075, .01, -.315])]), P(star(.05, .02), GOLD, [0, .11, -.375], 1, [0, W, 0])], true),
  // plates of steel that overlap, a coat of his colour with a lion's paw of gold on it
  knight: t => body(STEEL, IRON, [...[.2, .13].map((y, i) => P(ring(.26 - i * -.012, .014), IRON, [0, y, 0], [1, .88, 1], [Q, 0, 0])), P(strand([[0, .27, .16], [0, .14, .25], [0, 0, .275], [0, -.2, .3], [0, -.36, .29]], u => .1 + .03 * u, () => .014, { out: [0, 0, 1], n: 14, m: 10 }), t), P(strand([[0, .27, -.16], [0, .14, -.245], [0, 0, -.27], [0, -.2, -.295], [0, -.36, -.28]], u => .12 + .04 * u, () => .014, { out: [0, 0, -1], n: 14, m: 10 }), t),
    ...pair(q => [P(dome(.15, .55), STEEL, [q * .245, .175, 0], [1, .95, 1.1], [0, 0, q * -.55]), P(dome(.135, .55), IRON, [q * .275, .135, 0], [1, .9, 1.1], [0, 0, q * -.75]), P(ring(.09, .022, W * 2, 16), GOLD, [q * .315, .09, 0], [1, 1.1, 1], [0, Q, q * -.8])]), P(ring(.15, .035, W * 2, 22), STEEL, [0, .29, 0], [1.1, .9, 1], [Q, 0, 0]), strap(-.045, '#7a4a2a', .034), P(box(.08, .07, .03), GOLD, [0, -.045, .285]),
    ...pair(q => [-.13, -.19].map((y, i) => P(box(.13, .08, .03), i ? IRON : STEEL, [q * .19, y, .2 - i * -.02], 1, [.15, q * .7, 0]))), ...boots(STEEL, IRON), ...pair(q => [P(ball(.07, 12, 9), IRON, [q * .125, -.2, .1], [1, .9, .8])]),
    ...move([P(star(.1, .02, 4), PALE), P(ball(.03, 10, 8), t)], [0, .1, -.262], [.14, W, 0]), ...move([P(star(.075, .02, 4), PALE)], [0, .12, .262], [-.16, 0, 0])], true),
  // the dark robe's other half: white, with gold on every edge
  wraith: (t, s, l) => threads.TOP.cloak(t, s, l, { c: '#e9e6fb', rag: GOLD, rope: t }),
};
export const LEGS = {
  splash: s => { const k = shade(s, .5), d = shade(s, -.3); return [...legs(s, k, 1.05, -.365), ...pair(q => [[1.2, -.22, .04, k], [2.1, -.29, .034, d], [2.7, -.2, .045, k], [.5, -.3, .036, d], [1.7, -.33, .028, k]].map(([a, y, r, c]) => P(ball(r, 10, 8), c, [q * (.125 + Math.sin(a) * .155), y, -.005 + Math.cos(a) * .172], [1, .85, 1])))]; },
  flames: s => [...legs('#2b2141', '#2b2141', 1, -.37), ...pair(q => [...Array(8)].map((_, i) => { const a = i / 8 * W * 2, h = [.17, .11, .2, .12][i % 4]; return [P(cone(.05, h, 7), i % 2 ? '#ff7a1f' : '#ff4b1f', [q * .125 + Math.sin(a) * .152, -.375 + h / 2, -.005 + Math.cos(a) * .168], [1, 1, .55], [0, a, 0]), P(cone(.028, h * .6, 6), '#ffd23f', [q * .125 + Math.sin(a) * .166, -.375 + h * .3, -.005 + Math.cos(a) * .184], [1, 1, .5], [0, a, 0])]; }).flat())],
};
export const HAT = {
  // what boxers wear for training: soft pads over brow, cheeks and ears
  guard: c => { const d = shade(c, -.2); return [P(dome(.345, .5), c, [0, .06, -.02], [1.03, .98, 1.04]), P(tube(.36, .36, .11, 28), c, [0, .1, -.015], [1.02, 1, 1.05]), P(ring(.352, .02, W * 2, 30), d, [0, .15, -.02], [1.02, 1.03, 1], [Q, 0, 0]), P(ring(.352, .016, W, 24), d, [0, .07, -.02], [1.01, .97, 1]), P(ring(.352, .016, W, 24), d, [0, .07, -.02], [1.02, .97, 1], [0, Q, 0]),
    ...pair(s => [P(ball(.115, 14, 10), c, [s * .3, -.03, -.01], [.5, 1.35, 1.05]), P(ring(.045, .016, W * 2, 14), d, [s * .352, -.02, -.01], 1, [0, Q, 0]), P(ball(.095, 14, 10), c, [s * .262, -.135, .115], [.55, .95, 1], [0, s * .5, 0])]), P(box(.17, .055, .02), CREAM, [0, .1, .364]), P(star(.034, .015), d, [0, .1, .38])]; },
  // a visor pushed up, so that he can be seen, and a plume that falls to the back
  helm: c => [P(dome(.345, .56), STEEL, [0, .035, -.02], [1.02, 1.05, 1.03]), P(ring(.342, .026, W * 2, 30), GOLD, [0, .02, -.02], [1.01, 1.02, 1], [Q, 0, 0]), P(new THREE.SphereGeometry(.365, 22, 6, W * .06, W * .88, .72, .5), IRON, [0, .05, -.01], [1, 1.03, 1.02]), ...[-.18, -.06, .06, .18].map(x => P(box(.055, .018, .02), INK, [x, .242 - Math.abs(x) * .12, .298 - Math.abs(x) * .45], 1, [-.75, x * 1.6, 0])), ...pair(s => [P(tube(.045, .045, .04, 14), GOLD, [s * .352, .06, -.01], 1, [0, 0, Q])]), P(taper([[0, .37, .1], [0, .5, .0], [0, .52, -.18], [0, .38, -.38], [0, .16, -.47]], u => .03 + .06 * Math.sin(u * 2.9), 20, 11), c)],
  ghost: c => threads.HOODS.hood(c, null, { d: '#e9e6fb', rim: GOLD }),
  laurel: () => [P(ring(.318, .014, W * 1.55, 30), '#c98a00', [0, .16, -.03], 1, [Q - .15, 0, W * .725 - W]), ...pair(s => [...Array(8)].flatMap((_, i) => { const a = .28 + i * .33, x = Math.sin(a) * .325, z = Math.cos(a) * .325 - .03, y = .16 + Math.cos(a) * .048; return [1, -1].map(u => P(ball(1, 10, 7), u > 0 ? GOLD : PALE, [s * x * 1.02, y + u * .035, z * 1.02], [.022, .058, .034], [u * .5, s * a, s * -.75 * u])); }))],
};
const paw = (c, l) => fists.GLOVE.kitten(c, l);
export const GLOVE = {
  tiger: () => side => { const O = '#ff9a2e', S = '#2b1c22'; return [...paw(O)(side).slice(0, 10).concat(paw(O)(side).slice(13)), ...[-.055, .02, .095].flatMap((z, i) => pair(q => [P(taper([[q * .185, -.03 + i * .012, -z], [q * .14, .1, -z - .01], [q * .035, .172 - i * .004, -z - .03]], u => .02 * (1 - u) ** .7 + .003, 9, 7), S)])), ...[-.112, -.04, .04, .112].map(x => P(taper([[x, .1 - Math.abs(x) * .35, .19], [x * 1.05, .1 - Math.abs(x) * .35, .235], [x * 1.05, .06 - Math.abs(x) * .35, .262]], u => .017 * (1 - u) + .002, 6, 6), CREAM))]; },
  talons: () => side => { const Y = '#ffb81f', D = '#c47a00', F = '#6b3f22'; return [P(ball(.13, 18, 13), Y, [0, 0, -.01], [1.1, .9, 1.05]), ...[-.1, 0, .1].flatMap((x, i) => [P(taper([[x * .7, .03, .06], [x * 1.15, .075, .14], [x * 1.3, .03, .225]], () => .043, 10, 9), Y), ...[.13, .175].map(z => P(ring(.036, .011, W * 2, 10), D, [x * 1.18, .068 - (z - .13) * .4, z], 1, [.25, 0, 0])), P(taper([[x * 1.3, .035, .21], [x * 1.38, .02, .285], [x * 1.3, -.075, .325]], u => .037 * (1 - u) ** .75 + .003, 9, 8), INK)]), P(taper([[side * -.1, -.03, .03], [side * -.165, -.04, .1], [side * -.13, -.06, .17]], () => .038, 8, 8), Y), P(taper([[side * -.135, -.06, .16], [side * -.09, -.075, .21], [side * -.05, -.12, .215]], u => .032 * (1 - u) ** .8 + .003, 8, 7), INK),
    ...[[.15, -.17, 9], [.13, -.225, 8]].flatMap(([r, z, n], j) => [...Array(n)].map((_, i) => { const a = (i + j * .5) / n * W * 2; return P(ball(1, 9, 7), (i + j) % 2 ? F : shade(F, .22), [Math.sin(a) * r * .8, Math.cos(a) * r * .8, z], [.05, .034, .085], [Math.cos(a) * .45, Math.sin(a) * -.45, -a]); }))]; },
  goldbells: (c, l) => fists.GLOVE.bells(GOLD, l),
};
export const WRIST = { goldbells: fists.WRIST.bells, talons: [.1, -.13, -.28, 0] };
const straps = c => pair(q => [P(strand([[q * .13, .3, -.12], [q * .15, .27, .08], [q * .16, .1, .225], [q * .17, -.03, .235]], () => .026, () => .012, { out: p => [p.x * .5, .1, p.z + .05], n: 14, m: 7 }), c)]);
export const BACK = {
  swords: c => [...pair(q => move([P(box(.062, .56, .02), '#e8edfa', [0, .06, 0]), P(cone(.043, .1, 4), '#e8edfa', [0, .385, 0], [1, 1, .33], [0, W / 4, 0]), P(box(.014, .5, .026), IRON, [0, .06, 0]), P(box(.2, .045, .05), GOLD, [0, -.235, 0]), P(tube(.024, .024, .15, 10), c, [0, -.325, 0]), P(ball(.04, 10, 8), GOLD, [0, -.41, 0])], [0, .1, -.28 - (q > 0 ? .035 : 0)], [0, 0, W + q * .72])), ...straps('#7a4a2a')],
  sunburst: () => [...[...Array(16)].map((_, i) => { const a = i / 16 * W * 2, h = i % 2 ? .19 : .3; return P(cone(.055, h, 4), i % 2 ? PALE : GOLD, [Math.sin(a) * (.3 + h / 2), .12 + Math.cos(a) * (.3 + h / 2), -.3], [1, 1, .4], [0, 0, -a]); }), P(tube(.32, .32, .035, 32), GOLD, [0, .12, -.29], 1, [Q, 0, 0]), P(ring(.32, .03, W * 2, 34), '#ff9f1c', [0, .12, -.3]), P(star(.2, .03), '#ff9f1c', [0, .12, -.318], 1, [0, W, 0])],
};
// a dragon's wings, on the same hinges as the angel's
export const FLAP = { dragonwings: c => [-1, 1].map(s => { const pts = [[.02, .02], [.2, .34], [.56, .42], [.5, .2], [.42, .06], [.33, .1], [.27, -.1], [.17, -.02], [.08, -.18]], q = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(s * x, y))), bone = (a, b) => P(taper([[s * a[0], a[1], -.012], [s * (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .015, -.018], [s * b[0], b[1], -.01]], u => .026 * (1 - u * .6), 8, 7), shade(c, -.35)); return [toy([P(new THREE.ExtrudeGeometry(q, { depth: .014, bevelEnabled: false }), c), bone([.02, .02], [.2, .34]), bone([.2, .34], [.56, .42]), bone([.2, .34], [.42, .06]), bone([.2, .34], [.27, -.1]), P(cone(.03, .1, 7), CREAM, [s * .2, .39, -.01], 1, [0, 0, s * .2])].map(g => g.index ? g.toNonIndexed() : g), { ink: .016, mat: toon({ side: THREE.DoubleSide }) }), [s * .06, .12, -.26], s]; }) };
export const SPARKS = {
  gems: [() => new THREE.OctahedronGeometry(.07, 0), ['#4fe0ff', '#ff5fae', '#8aff7a', '#fff4dc']],
  skulls: [() => { const s = new THREE.Shape(); s.moveTo(-.035, -.075); s.lineTo(-.035, -.045); s.bezierCurveTo(-.11, -.03, -.1, .09, 0, .09); s.bezierCurveTo(.1, .09, .11, -.03, .035, -.045); s.lineTo(.035, -.075); s.closePath(); for (const x of [-.036, .036]) { const h = new THREE.Path(); h.absarc(x, .012, .022, 0, W * 2, true); s.holes.push(h); } return flat(s, .02); }, ['#ffffff', '#fff4dc', '#d9ccf0']],
};
// details for the kinds in kinds.js. In BITS they get the dark outline, in FLAT they lie on the skin; at(a, y, up) and dab(a, y, colour, size) are places on the head
export const bits = (at, dab) => ({
  BITS: {
    mane: l => HOOD.has(l.hat) || l.hat === 'helmet' ? [] : [...Array(17)].map((_, i) => -2.25 + i * 4.5 / 16).filter(a => !LOW.has(l.hat) || Math.abs(a) > 1.2).map((a, i) => { const c = mixed(l.skin, i % 2 ? '#7a2f10' : '#3d1a12', .62); return P(cone(.085, .24, 8), c, [Math.sin(a) * .325, -.02 + Math.cos(a) * .3, -.03 - (i % 2) * .05], [1, 1, .8], [-.35, 0, -a]); }),
    lamp: () => move([P(tube(.05, .06, .04, 14), IRON, [0, 0, 0], 1, [Q, 0, 0]), P(ball(.05, 14, 10), '#7dffb0', [0, 0, .025], [1, 1, .7])], at(-.95, -.08, .01), [0, -.95, 0]).concat(move([P(tube(.05, .06, .04, 14), IRON, [0, 0, 0], 1, [Q, 0, 0]), P(ball(.05, 14, 10), '#7dffb0', [0, 0, .025], [1, 1, .7])], at(.95, -.08, .01), [0, .95, 0])),
  },
  FLAT: {
    gild: () => [[[-.55, .24], [-.66, .17], [-.52, .135], [-.68, .07], [-.84, .02], [-.95, -.06]], [[-.52, .135], [-.36, .12], [-.26, .17]], [[.75, .22], [.86, .14], [.8, .06], [.95, -.02]], [[2.4, .16], [2.7, .08], [2.5, 0], [2.8, -.08]]].map(l => P(strand(l.map(([a, y]) => at(a, y, .004)), u => .014 * (1 - u * .5), () => .007, { out: p => [p.x, p.y, p.z], n: 22, m: 6 }), GOLD)),
    wrap: () => [[.2, .035, .1], [.15, .03, -.1], [-.17, .034, .08]].map(([y, w, t]) => P(strand(span(-3.1, 3.1, 30).map(a => at(a, y + Math.sin(a) * t * .5, .006)), () => w, () => .008, { out: p => [p.x, 0, p.z], n: 60, m: 6 }), '#efe6cf')),
    galaxy: l => [[-.62, .2, .03], [-.9, .08, .022], [-.85, -.06, .034], [-1.2, -.01, .02], [.7, .16, .024], [.95, .0, .034], [1.2, .1, .02], [2.3, .06, .034], [-2.4, .1, .03], [2.9, -.03, .026]].map(([a, y, r], i) => { const g = star(r, .008), p = at(a, y, .004), n = new THREE.Vector3(...p).normalize(); return P(g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)), i % 3 ? '#fffbe0' : PALE, p); }),
  },
});
