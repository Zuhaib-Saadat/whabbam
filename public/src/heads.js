// The heads of those who are not human (kinds.js). The head is a ball of .3 whose top stays as it is, because every hair and hat is made for it.
// skull(): what is always there. art(): the face, drawn once for every mood; in there everything is a quarter bigger (the face is shrunk to fit), an eye is at x .15, y .06, z .355 and .1 round.
import * as THREE from 'three';
import { paint as P, ball, tube, ring, box, cone } from './toy.js';
import { pair, taper, dots } from './casts.js';
import { shade, mixed, strand, move, on, LOW, HOOD } from './salon.js';
import * as barber from './barber.js';
import { bits } from './prizes.js';
const INK = '#1c0f2e', GOLD = '#ffd23f', CREAM = '#fff4dc', STEEL = '#c9d2e6', DARK = '#1d1638', Q = Math.PI / 2, soft = (x, a, b) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const SHUT = new Set(['nap', 'glee', 'ouch']), CLOTH = new Set(['hijab', 'hood', 'ghost', 'guard']); // moods without open eyes; hats that cover the ears
const chin = l => l.beard === 'none' && !['broom', 'curl'].includes(l.tash) && l.face !== 'ninja' && l.hat !== 'hijab'; // his jaw can be seen: only then it may be another shape than the one all beards and masks are made for
const head = (l, f) => { const g = P(ball(.3, 30, 22), l.skin, [0, 0, 0], [1, .95, .97]), p = g.attributes.position; if (f && chin(l)) for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < 0) p.setXYZ(i, ...f(p.getX(i), y, p.getZ(i))); } return g; };
const nose = l => P(ball(.05, 12, 9), shade(l.skin, -.13), [0, -.03, .3]);
// a place on the head: a around it (0 is the front), y high, up off it, and something flat that lies there
const at = (a, y, up = 0) => { const k = Math.sqrt(Math.max(.02, 1 - (y / .285) ** 2)), n = [Math.sin(a) * k, y / .285, Math.cos(a) * k]; return n.map((v, i) => v * [.3, .285, .291][i] + v * up); }, dab = (a, y, c, r, h = .012) => { const g = ball(1, 12, 9), p = at(a, y), n = new THREE.Vector3(p[0] / .3, p[1] / .285, p[2] / .291).normalize(); return P(g.scale(r, r, h).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)), c, p); };
const crown = l => !LOW.has(l.hat) && !HOOD.has(l.hat); // what stands on his head is under the hat otherwise
const shell = (c, r, wide, top, low) => P(new THREE.SphereGeometry(.3 * r, 26, 10, Q - wide, wide * 2, top, low - top), c, [0, 0, 0], [1, .95, .97]);
const BITS = {
  worm: () => [dab(-1.05, .0, INK, .05), P(taper([at(-1.05, 0, -.03), at(-1.05, .0, .06), [-.37, .06, .19], [-.35, .13, .2]], () => .03, 14, 9), '#ff8fb0'), P(ball(.034, 10, 8), '#ff8fb0', [-.35, .135, .2]), ...pair(s => [P(ball(.009, 6, 5), INK, [-.352 + s * .015, .147, .23])])],
  bolts: () => pair(s => [P(tube(.03, .03, .12, 12), STEEL, [s * .255, -.185, .02], 1, [0, 0, Q]), P(tube(.05, .05, .035, 6), shade(STEEL, -.15), [s * .32, -.185, .02], 1, [0, 0, Q])]),
  shroom: () => [[-1.25, .08, 1], [-.98, -.02, .65], [-1.62, .0, .6]].flatMap(([a, y, k]) => move([P(tube(.018, .024, .09, 10), CREAM, [0, .03, 0]), P(new THREE.SphereGeometry(.055, 14, 7, 0, Math.PI * 2, 0, Q), '#ff5a4d', [0, .062, 0], [1, .85, 1]), P(ball(.054, 12, 5), CREAM, [0, .062, 0], [1, .12, 1]), ...dots([[.02, .098, .028], [-.028, .092, .014], [0, .096, -.034]], .011, '#fff')], at(a, y), [0, a, 0], k)),
  fins: l => CLOTH.has(l.hat) || l.hat === 'helmet' ? [] : pair(s => [[.75, .2], [.1, .24], [-.55, .19]].map(([t, h]) => P(cone(.055, h, 9), t === .1 ? l.skin : shade(l.skin, -.12), [s * (.28 + Math.cos(t) * h * .42), -.03 + Math.sin(t) * h * .42, -.02], [1, 1, .4], [0, 0, s * (t - Q)]))),
  gauge: () => move([P(tube(.062, .062, .035, 20), shade(STEEL, -.35), [0, 0, 0], 1, [Q, 0, 0]), P(tube(.05, .05, .04, 20), '#fffdf5', [0, 0, .001], 1, [Q, 0, 0]), P(box(.008, .042, .006), '#ff4b4b', [.012, .012, .023], 1, [0, 0, -.7]), P(ball(.009, 8, 6), INK, [0, 0, .022])], at(-.95, -.075, .005), [0, -.95, 0]),
  aerial: l => crown(l) ? [P(tube(.045, .06, .04, 12), shade(l.skin, -.3), [.13, .275, -.02], 1, [0, 0, -.4]), P(tube(.009, .012, .24, 8), STEEL, [.165, .385, -.02], 1, [0, 0, -.22]), P(ball(.036, 12, 9), '#ff4b4b', [.193, .51, -.02])] : [],
  antenna: l => crown(l) ? pair(s => [P(taper([[s * .11, .25, .06], [s * .15, .38, .07], [s * .22, .47, .1]], u => .02 - .006 * u, 10, 8), shade(l.skin, -.12)), P(ball(.045, 12, 9), mixed(l.skin, '#fff', .55), [s * .225, .485, .105])]) : [],
};
// flat things on the skin: drawn together with the face, which has no dark outline
const FLAT = {
  crack: () => [P(strand([[-.5, .235], [-.62, .17], [-.5, .135], [-.66, .07], [-.8, .02]].map(([a, y]) => at(a, y, .003)), u => .013 * (1 - u * .7), () => .006, { out: p => [p.x, p.y, p.z], n: 24, m: 6 }), INK), P(strand([[-.5, .135], [-.36, .12], [-.3, .16]].map(([a, y]) => at(a, y, .003)), u => .009 * (1 - u * .6), () => .006, { out: p => [p.x, p.y, p.z], n: 10, m: 6 }), INK)],
  stitch: () => [P(strand([[-.86, .05], [-.8, -.04], [-.84, -.13]].map(([a, y]) => at(a, y, .004)), () => .009, () => .006, { out: p => [p.x, p.y, p.z], n: 12, m: 6 }), INK), ...[.025, -.04, -.105].map((y, i) => P(strand([[-.68, y - .012], [-.83, y], [-.98, y + .012]].map(([a, h]) => at(a, h, .006)), () => .008, () => .006, { out: p => [p.x, p.y, p.z], n: 6, m: 6 }), INK))],
  spots: l => [[-.62, .2, .035], [.75, .13, .045], [.95, .03, .028], [-1.0, .06, .04], [-.85, -.05, .024], [2.3, .02, .05], [-2.5, .08, .055], [3.0, -.08, .04]].map(([a, y, r]) => dab(a, y, shade(l.skin, -.28), r)),
  rust: () => [[-.5, .225, .05, .004], [-.24, .245, .026, .004], [-1.05, -.11, .05, .03], [-.86, -.165, .03, .035], [1.1, -.1, .04, .03], [2.2, .05, .07, .004], [2.5, -.02, .04, .004], [-2.4, .1, .05, .004]].map(([a, y, r, up], i) => { const [x, h, z] = at(a, y), [X, H, Z] = at(a, y, up); return dab(a, y, i % 2 ? '#8f4a22' : '#c9682f', r, .006).translate(X - x, H - h, Z - z); }),
};
const won = bits(at, dab); Object.assign(BITS, won.BITS); Object.assign(FLAT, won.FLAT);
const pale = l => mixed(l.skin, '#fff4dc', .62), pink = l => mixed(l.skin, '#ff8fa8', .6);
const EARS = { // of a beast. Under a hat that sits low only the floppy ones can be seen, and there is no room for a second pair
  point: l => pair(s => move([P(cone(.1, .24, 14), l.skin, [0, .09, 0], [1, 1, .55]), P(cone(.06, .17, 12), pink(l), [0, .075, .035], [1, 1, .4])], [s * .2, .25, -.02], [-.05, s * .25, s * -.38])),
  round: l => pair(s => move([P(ball(.105, 14, 10), l.skin, [0, .03, 0], [1, 1, .55]), P(ball(.064, 12, 9), pink(l), [0, .03, .04], [1, 1, .5])], [s * .235, .26, -.02], [0, s * .3, s * -.5])),
  flop: l => pair(s => [P(taper([[s * .24, .2, -.01], [s * .35, .17, .0], [s * .385, .03, .02], [s * .365, -.13, .04]], u => .045 + .045 * Math.sin(u * 2.7), 14, 10), shade(l.skin, -.22))]),
  horns: l => pair(s => [P(taper([[s * .17, .25, .02], [s * .27, .33, .02], [s * .29, .44, .03], [s * .24, .52, .05]], u => .05 * (1 - u) + .008, 14, 10), CREAM), P(ball(.075, 12, 9), l.skin, [s * .325, .07, -.02], [1.35, .6, .45], [0, 0, s * -.25]), P(ball(.045, 10, 8), pink(l), [s * .335, .07, .008], [1.3, .5, .3], [0, 0, s * -.25])]),
};
const eyeHole = (l, c, k = 1) => pair(s => [P(ball(1, 18, 12), c, [s * .112, .04, .244], [.1 * k, .113 * k, .045], [-.12, s * .4, 0])]);
export const skull = l => ({
  human: () => [P(ball(.3), l.skin, [0, 0, 0], [1, .95, .97]), ...(CLOTH.has(l.hat) ? [] : pair(s => [P(ball(.07, 12, 8), l.skin, [s * .3, -.05, 0])])), nose(l)],
  skeleton: () => [head(l, (x, y, z) => [x * (1 - .2 * soft(-y, .04, .18)), y, z]), ...pair(s => [P(ball(.05, 12, 9), l.skin, [s * .185, -.085, .2], [1.2, .62, .75], [0, s * .6, s * .2])])],
  zombie: () => [head(l), nose(l), ...(CLOTH.has(l.hat) ? [] : [P(ball(.07, 12, 8), l.skin, [.3, -.05, 0]), P(ball(.05, 10, 7), l.skin, [-.3, -.075, 0]), P(cone(.024, .05, 7), l.skin, [-.325, -.03, .01], 1, [0, 0, .5]), P(ball(.022, 8, 6), mixed(l.skin, '#c01040', .6), [-.338, -.05, .012])])],
  alien: () => [head(l, (x, y, z) => { const k = 1 - .3 * soft(-y, .02, .24); return [x * k, y, z * (1 - .1 * soft(-y, .08, .26))]; })],
  robot: () => [head(l, (x, y, z) => { const k = 1 + .15 * soft(-y, .02, .14) * Math.abs(Math.sin(2 * Math.atan2(x, z))); return [x * k, Math.max(y, -.25), z * k]; }), shell(shade(l.skin, .4), 1.022, 1.12, .84, 1.86), shell(DARK, 1.034, 1.02, .93, 1.77), P(ball(.034, 12, 9), '#ff5a4d', [0, -.052, .298]), ...(CLOTH.has(l.hat) ? [] : pair(s => [P(tube(.07, .07, .05, 18), shade(l.skin, -.28), [s * .305, -.03, 0], 1, [0, 0, Q]), P(tube(.04, .04, .04, 6), GOLD, [s * .335, -.03, 0], 1, [0, 0, Q])]))],
  beast: () => { const mask = l.face === 'ninja', hood = CLOTH.has(l.hat) || l.hat === 'helmet' || l.hat === 'shark'; return [head(l), ...(mask ? [] : [P(ball(1, 18, 13), pale(l), [0, -.105, .245], [.13, .093, .13]), P(ball(.045, 14, 10), '#2a1830', [0, -.048, .362], [1.2, .85, .85])]),
    ...(mask || l.hat === 'hijab' || l.beard !== 'none' ? [] : pair(s => [-.05, -.115, -.17].map((y, i) => P(cone(.045, .13, 7), i % 2 ? pale(l) : l.skin, [s * (.295 - i * .032), y - .02, .07], [1, 1, .6], [0, 0, s * (-1.95 - i * .28)])))), ...(hood || ((LOW.has(l.hat) || ['bunny', 'cat'].includes(l.hat)) && l.bit !== 'flop') ? [] : (EARS[l.bit] || EARS.round)(l)), ...(l.bit === 'mane' ? BITS.mane(l) : [])]; },
}[l.kind || 'human'])().concat(l.kind !== 'beast' && BITS[l.bit] ? BITS[l.bit](l) : []);
// glasses and noses sit further out on a snout
export const worn = (l, list) => l.kind === 'beast' && l.face === 'clown' ? move(list, [0, -.015, .06]) : list;

// ---------------------------------------------------------------- the face
const round = (s, look, big) => [P(ball(.1 * big, 16, 12), '#fff', [s * .15, .06, .355], [1, 1.2, .5]), P(ball(.052, 12, 8), INK, [s * .129, .06 + look, .397], [1, 1.2, .5])]; // the same as in casts.js
const tint = (list, col) => { const c = new THREE.Color(col); for (const g of list) { const a = g.attributes.color; if (a.count > 150 && a.getX(0) > .99 && a.getY(0) > .99 && a.getZ(0) > .99) for (let i = 0; i < a.count; i++) a.setXYZ(i, c.r, c.g, c.b); } return list; }; // the white of an eye, but not the little lights in it
const about = (list, s, k) => list.map(g => g.translate(s * -.15, -.06, -.355).scale(k, k, k).translate(s * .15, .06, .355));
const JAW = { nap: [.1, .045], calm: [.13, .05], angry: [.165, .065], ouch: [.13, .085], shock: [.095, .105], dizzy: [.15, .055], glee: [.18, .085] }; // half as wide and high as his mouth is in each mood
// a mouth full of teeth that can always be seen: n of them, in one row or two
const grin = (mood, c, n, rows, y = -.18, z = .335, gold) => { const [w, h] = JAW[mood], d = w * 1.76 / n; return [P(ball(1, 18, 11), INK, [0, y, z], [w, h, .066]), ...[...Array(n)].flatMap((_, i) => { const x = (i + .5) * d - w * .88, k = Math.sqrt(1 - (x / w) ** 2), H = h * k * (rows > 1 ? .8 : 1.45); return (rows > 1 ? [1, -1] : [0]).map(r => P(box(d * .84, H, .02), gold && i === (n >> 1) && r >= 0 ? GOLD : c, [x, y + r * h * k * .47, z + .063 * Math.sqrt(1 - (x / w) ** 2 * .9) - .004])); })]; };
const FACES = {
  skeleton: (l, a) => ({ line: l.bit === 'glow' ? '#8dffb4' : CREAM, eye: (s, look, big) => tint(a.eye(s, look, big), l.bit === 'glow' ? '#8dffb4' : '#fff'), extra: mood => l.face === 'ninja' ? [] : grin(mood, mixed(l.skin, '#fff', .5), 6, 2, -.185, .335 + (barber.FULL.has(l.beard) ? .03 : 0), l.marks === 'tooth') }),
  zombie: (l, a) => ({ eye: (s, look, big) => about(tint(a.eye(s, look, big), '#fdf7c4'), s, s > 0 ? 1.2 : .9), extra: mood => { if (l.face === 'ninja') return []; const [w, h] = { calm: [.09, .03], angry: [.13, .05], glee: [.16, .09], dizzy: [.13, .05], nap: [.06, .07], ouch: [.12, .1], shock: [.07, .1] }[mood], z = barber.FULL.has(l.beard) ? .425 : .395; return [P(box(.034, .042, .024), '#f3e9b0', [w * -.45, -.18 - h * .45, z - .012], 1, [0, 0, .12]), P(box(.028, .034, .024), '#f3e9b0', [w * .5, -.18 + h * .5, z - .012], 1, [0, 0, -.15])]; } }),
  alien: (l, a) => l.bit === 'third' ? { extra: mood => SHUT.has(mood) ? [P(ring(.055, .017, Math.PI, 12), INK, [0, .235, .335], 1, [-.4, 0, mood === 'glee' ? 0 : Math.PI])] : move(a.eye(0, mood === 'angry' ? -.01 : 0, mood === 'shock' ? 1.2 : 1), [0, .185, .12], [-.3, 0, 0], .66) }
    : l.bit === 'huge' ? { eye: (s, look, big) => { const c = l.eyeCol === INK ? INK : mixed(l.eyeCol, INK, .35), k = big > 1 ? 1.12 : 1; return move([P(ball(.1, 22, 15), c, [0, 0, 0], [1.72, 1.2, .5]), P(ball(.026, 9, 7), '#fff', [-.045 * s - .02, .045, .04]), P(ball(.014, 8, 6), '#fff', [-.02 * s + .03, -.02, .047])], [s * .165, .055 + look, .335], [0, s * .3, s * .55], k); } } : {},
  robot: (l, a) => ({ line: '#8af3ff', eye: (s, look, big) => tint(a.eye(s, look, big), '#d6fbff'), extra: mood => l.face === 'ninja' ? [] : grin(mood, STEEL, 5, 1, -.195, .345 + (barber.FULL.has(l.beard) ? .03 : 0), l.marks === 'tooth') }),
  beast: l => ({ lip: l.face === 'ninja' ? undefined : [-.25, .13], extra: mood => { if (l.face === 'ninja') return []; const [w, h] = { calm: [.09, .03], angry: [.13, .05], glee: [.16, .09], dizzy: [.13, .05], nap: [.06, .07], ouch: [.12, .1], shock: [.07, .1] }[mood];
    return [...pair(s => [P(cone(.019, .055, 7), s > 0 && l.marks === 'tooth' ? GOLD : '#fff', [s * w * .52, -.19 + h * .55 - .018, .5], 1, [Math.PI, 0, 0])]), ...(l.marks === 'plaster' ? move([P(box(.16, .05, .02), '#ffbe6e'), P(box(.055, .044, .026), '#fffdf5')], [.0, -.012, .435], [-.95, 0, .12]) : [])]; } }),
};
const under = l => (l.kind === 'skeleton' ? [...eyeHole(l, INK), ...pair(s => [P(ball(.026, 10, 8), INK, [s * .02, -.042, .284], [.75, 1.35, .5], [-.1, 0, s * .4])])] : l.kind === 'zombie' ? eyeHole(l, mixed(l.skin, '#4b2a5c', .42), .94) : l.kind === 'alien' ? pair(s => [P(ball(.011, 8, 6), shade(l.skin, -.55), [s * .02, -.045, .287], [.8, 1.3, .6])]) : []).concat(FLAT[l.bit]?.(l) || []).map(g => g.scale(1 / .74, 1 / .74, 1 / .74)); // the size of the head, not of the shrunk face
// what faces() gets to know about him: { art, lip, line }. a: the face as barber.js and salon.js draw it for anybody
export function face(l) {
  if (!FACES[l.kind]) return { art: barber.art(l) };
  const a = barber.art(l.kind === 'beast' && ['plaster', 'tooth'].includes(l.marks) || ['skeleton', 'robot'].includes(l.kind) && l.marks === 'tooth' ? { ...l, marks: 'none' } : l), extra = a.extra; a.eye ||= round; const { line, lip, eye, extra: more } = FACES[l.kind](l, { ...a }); if (eye) a.eye = eye;
  a.extra = mood => [...under(l), ...extra(mood), ...(more ? more(mood) : [])]; return { art: a, line, ...(lip ? { lip } : {}) };
}
// ---------------------------------------------------------------- what they carry behind, where nothing else is on his back
export const behind = l => { if (l.back !== 'none' || ['dino', 'mermaid', 'bee'].includes(l.top)) return [];
  if (l.kind === 'robot' && l.bit === 'key') return [P(tube(.055, .065, .05, 16), shade(l.skin, -.3), [0, .09, -.25], 1, [Q, 0, 0]), P(tube(.02, .02, .16, 10), GOLD, [0, .09, -.32], 1, [Q, 0, 0]), ...pair(s => [P(ring(.06, .024, Math.PI * 2, 18), GOLD, [s * .075, .09, -.41], [1.1, .85, 1])])];
  if (l.kind !== 'beast') return []; if (l.bit === 'round') return [P(ball(.09, 14, 10), pale(l), [0, -.12, -.29])];
  if (l.bit === 'horns') return [P(taper([[0, -.12, -.22], [.04, -.2, -.36], [.12, -.16, -.46], [.16, -.02, -.48]], () => .024, 16, 8), l.skin), P(ball(.06, 12, 9), shade(l.skin, -.35), [.165, .02, -.48], [.8, 1.35, .8])];
  return [P(taper([[0, -.12, -.2], [.03, -.17, -.34], [.11, -.1, -.45], [.17, .06, -.47], [.15, .17, -.42]], u => .035 + .06 * Math.sin(u * 2.75), 20, 11), l.skin), P(taper([[.172, .05, -.475], [.165, .13, -.445], [.14, .22, -.4]], u => .078 * Math.sqrt(1 - u) + .006, 9, 11), pale(l))];
};
