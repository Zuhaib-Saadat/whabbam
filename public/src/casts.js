// What the opponents look like (the player is in wardrobe.js). Every piece is built facing +z (towards the player) and centred on its own joint.
import { paint, ball, tube, ring, box, cone, toy, toon, starShape } from './toy.js';
import * as THREE from 'three';
import { clamp } from './motion.js';
import { BOSSES } from './bosscasts.js';
const INK = '#1c0f2e';
export const glove = (col, cuff, r) => side => toy([paint(ball(r), col, [0, 0, 0], [1, .95, 1.12]), paint(ball(r * .42, 14, 10), col, [side * -r * .72, r * .22, r * .3], [1, .9, 1.35]), paint(tube(r * .7, r * .78, r * .55), cuff, [0, -r * .1, -r * 1.05], 1, [Math.PI / 2, 0, 0]), paint(ring(r * .76, r * .1), '#fff4dc', [0, -r * .1, -r * 1.3])], { mat: toon({ emissive: '#000' }) });
export const shoe = (col, r) => () => toy([paint(ball(r), col, [0, 0, r * .3], [.85, .62, 1.3]), paint(tube(r * .62, r * .7, r * .8), col, [0, r * .5, -r * .2]), paint(ring(r * .6, r * .1), '#fff4dc', [0, r * .85, -r * .2], 1, [Math.PI / 2, 0, 0])]);
// faces: one mesh for each mood; x, y, z place the eyes on the head. lip: how far below and in front of the eyes the mouth is, for a snout. buck: big front teeth. art: what the player has chosen for his eyes, brows, lips and so on (salon.js); without it a face is drawn as always. line: the colour of shut eyes, for those that have them in the dark
export function faces(o) {
  const { x = .15, y = .06, z = .37, r = .095, brow = '#4a2a1a', low = 0, lip = [-.24, 0], buck, line = INK, art = {} } = o, both = f => [f(-1), f(1)].flat();
  const eyes = (look = 0, big = 1) => both(s => art.eye?.(s, look, big) || [paint(ball(r * big, 16, 12), '#fff', [s * x, y, z], [1, 1.2, .5]), paint(ball(r * .52, 12, 8), INK, [s * x * .86, y + look, z + r * .42], [1, 1.2, .5])]);
  const brows = (tilt, up) => brow === 'none' ? [] : both(s => art.brow?.(s, tilt, y + up - low, z + .05, brow) || [paint(box(.2, .055, .06), brow, [s * x, y + up - low, z + .05], 1, [0, 0, s * tilt])]);
  const cross = both(s => [paint(box(.17, .04, .04), line, [s * x, y, z + .06], 1, [0, 0, .78]), paint(box(.17, .04, .04), line, [s * x, y, z + .06], 1, [0, 0, -.78])]);
  const mouth = (w, h) => [...(art.lips?.(w, h, y + lip[0], z - .02 + lip[1]) || []), paint(ball(1, 14, 10), '#5b1526', [0, y + lip[0], z - .02 + lip[1]], [w, h, .06])];
  const teeth = dy => buck ? pair(s => [paint(box(.062, .09, .03), '#fff', [s * .034, y + lip[0] + dy + .21, z + .045 + lip[1]])]) : [paint(box(.15, .04, .03), '#fff', [0, y + lip[0] + dy + .24, z + .035 + lip[1]])];
  const m = (l, mood) => toy([...l, ...(art.extra?.(mood) || [])], { ink: 0 });
  const shut = both(s => [paint(ring(r * .75, .022, Math.PI, 12), line, [s * x, y + .01, z + .05], 1, [0, 0, Math.PI])]);
  return { nap: m([...shut, ...brows(-.1, .15), ...mouth(.06, .07)], 'nap'), calm: m([...eyes(), ...brows(.12, .17), ...mouth(.09, .03)], 'calm'), angry: m([...eyes(-.01), ...brows(.5, .13), ...mouth(.13, .05), ...teeth(-.225)], 'angry'), ouch: m([...cross, ...brows(-.35, .19), ...mouth(.12, .1)], 'ouch'), shock: m([...eyes(0, 1.25), ...brows(-.3, .24), ...mouth(.07, .1)], 'shock'), dizzy: m([...both(s => [paint(ball(r * 1.15, 16, 12), '#fff', [s * x, y, z], [1, 1.15, .5]), paint(ring(r * .55, .016, 5, 14), INK, [s * x, y, z + r * .55]), paint(ball(.022, 8, 6), INK, [s * x, y, z + r * .6])]), ...brows(-.2, .2), ...mouth(.13, .05)], 'dizzy') , glee: m([...both(s => [paint(ring(r * .7, .024, Math.PI, 12), line, [s * x, y - .02, z + .05])]), ...brows(-.15, .17), ...mouth(.16, .09), ...teeth(-.19)], 'glee') };
}
export const dots = (list, r, col) => list.map(p => paint(ball(r, 10, 8), col, p)), pair = f => [...f(-1), ...f(1)];
// a round shape along a line of points that gets thinner: r(0 to 1) is how thick
export const taper = (pts, r, n = 18, m = 12) => { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), g = new THREE.TubeGeometry(c, n, 1, m), a = g.attributes.position, v = new THREE.Vector3(); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); for (let j = 0; j <= m; j++) { const k = i * (m + 1) + j; v.fromBufferAttribute(a, k).sub(p).multiplyScalar(r(i / n)).add(p); a.setXYZ(k, v.x, v.y, v.z); } } return g; };
const leaf = r => { const g = ball(r, 18, 16), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const y = a.getY(i) / r, k = 1 - Math.max(0, y) * .42; a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); } return g; }; // a ball with a pointed top
export const ROO = { fur: '#d2743a', pale: '#ffe6c2', dark: '#7d3f1e', pink: '#ff9f9a', nose: '#3a2036' };
// a baby kangaroo's head without the eyes; ear: how far the ears stick out to the sides
export const joeyHead = (ear = .42) => [paint(ball(.15, 18, 14), ROO.fur, [0, .02, 0], [1, .95, .92]), paint(ball(.09, 14, 10), ROO.pale, [0, -.025, .11], [1.05, .8, .9]), paint(ball(.034, 10, 8), ROO.nose, [0, .012, .19]), ...pair(s => { const at = d => [s * (.06 + Math.sin(ear) * d), .08 + Math.cos(ear) * d, .01]; return [paint(ball(.06, 12, 9), ROO.fur, at(.12), [.95, 1.9, .55], [.15, 0, -s * ear]), paint(ball(.04, 10, 8), ROO.pink, at(.12).map((v, i) => i === 2 ? .036 : v), [.95, 1.9, .55], [.15, 0, -s * ear])]; })];
export const joeyEyes = (look = 0) => pair(s => [paint(ball(.05, 12, 9), '#fff', [s * .066, .07, .11], [1, 1.2, .6]), paint(ball(.03, 10, 8), INK, [s * .06 + look, .07, .136], [1, 1.2, .6])]);
export const CASTS = {
  disco() {
    const skin = '#d99a6c', hair = '#ff5fae', suit = '#fff4dc', shirt = '#7a3cff';
    return {
      size: { torso: [0, 1.02], head: [0, 1.76], glove: .26, foot: [.27, .13], stance: 1.15 },
      torso: toy([paint(ball(.48), suit, [0, .02, 0], [1.05, 1.08, .8]), paint(cone(.3, .62), shirt, [0, .2, .24], [1, 1, .55], [-.12, 0, Math.PI]), paint(cone(.17, .36), skin, [0, .3, .33], [1, 1, .45], [-.12, 0, Math.PI]), paint(ball(.075, 14, 10), '#ffd23f', [0, .13, .43], [1, 1, .45]), paint(ring(.485, .05), '#ffd23f', [0, -.26, 0], [1, .77, 1], [Math.PI / 2, 0, 0]), paint(ball(.45), shirt, [0, -.34, 0], [1, .62, .8]), ...pair(s => [paint(cone(.15, .4), suit, [s * .25, .4, .22], [1, 1, .4], [.1, 0, s * -2.2])])]),
      head: toy([paint(ball(.37), skin, [0, -.02, 0], [1, 1.02, .95]), paint(ball(.58), hair, [0, .2, -.17], [1.08, .98, .85]), paint(ball(.3), hair, [0, .4, .1], [1.35, .8, .7]), ...pair(s => [paint(box(.07, .26, .1), hair, [s * .34, -.08, .12]), paint(ball(.15, 16, 12), '#1c0f2e', [s * .17, .43, .28], [1, .72, .4], [-.5, 0, 0]), paint(ring(.15, .025), '#ffd23f', [s * .17, .43, .3], [1, .72, 1], [-.5, 0, 0])]), paint(ball(.07, 12, 10), '#c98556', [0, -.05, .37])]),
      glove: glove('#3ddbb4', '#fff4dc', .26), foot: shoe('#ffd23f', .17), faces: faces({ brow: '#a82f70', y: .07, z: .33, x: .14, r: .085 }),
    };
  },
  snooze() {
    const skin = '#ffd3b5', pj = '#4f7dff', pale = '#cfe0ff';
    return {
      size: { torso: [0, .96], head: [0, 1.74], glove: .28, foot: [.3, .13], stance: 1.25 },
      torso: toy([paint(ball(.54), pj, [0, -.04, 0], [1.04, 1.1, .88]), paint(ball(.4), pj, [0, .3, 0], [1.05, .8, .85]), ...[-.36, -.18, .18, .36].map(x => paint(ring(.55, .02, Math.PI * 1.1, 20), pale, [x * .35, -.04, 0], [1, 1.12, 1], [0, Math.PI / 2 - x * 2.2, Math.PI * .95])), ...dots([[0, .24, .42], [0, .04, .49], [0, -.18, .48]], .045, '#ffd23f'), ...pair(s => [paint(ball(.17, 14, 10), pale, [s * .15, .45, .24], [1, .5, .7], [0, 0, s * -.5])])]),
      head: toy([paint(ball(.4), skin, [0, 0, 0], [1.04, .98, .95]), ...pair(s => [paint(ball(.095, 12, 10), skin, [s * .41, -.03, 0]), paint(ball(.1, 12, 8), '#c79ad6', [s * .16, -.045, .33], [1, .45, .5]), paint(ball(.085, 12, 8), '#ff9c86', [s * .27, -.13, .28], [1, .7, .5])]), paint(ball(.095, 14, 10), '#ffb08e', [0, -.07, .4]), paint(ring(.36, .085), '#fff', [0, .2, 0], [1, 1, 1], [Math.PI / 2, 0, 0]), paint(ball(.36), pj, [0, .24, 0], [1, .9, 1]), paint(cone(.24, .55), pj, [.2, .55, -.05], 1, [0, 0, -.85]), paint(cone(.13, .45), pj, [.5, .55, -.05], 1, [0, 0, -2.4]), paint(ball(.12, 14, 10), '#fff', [.62, .34, -.05])]),
      glove: glove('#b9a4ff', '#fff', .28), foot: shoe('#ff8ad8', .19), faces: faces({ brow: '#8a5a3a', y: .07, z: .35, r: .085 }),
    };
  },
  magic() {
    const skin = '#f5d7c3', black = '#2b2140', red = '#e8453c', cape = '#8a2be2';
    return {
      size: { torso: [0, 1.04], head: [0, 1.78], glove: .25, foot: [.24, .12], stance: 1.1 },
      torso: toy([paint(ball(.45), black, [0, 0, 0], [1, 1.16, .8]), paint(ball(.4), '#fff', [0, .1, .1], [.62, 1, .75]), ...dots([[0, .16, .42], [0, 0, .41]], .035, black), ...pair(s => [paint(cone(.1, .2), red, [s * .1, .4, .3], [1, 1, .6], [0, 0, s * Math.PI / 2])]), paint(ball(.05, 10, 8), '#ffd23f', [0, .4, .33]), paint(tube(.42, .86, 1.35), cape, [0, -.12, -.3], [1, 1, .36]), paint(ring(.4, .07, Math.PI * 1.2), red, [0, .47, -.1], [1, 1, 1], [Math.PI / 2 + .25, 0, -.3])]),
      head: toy([paint(ball(.36), skin, [0, 0, 0], [.94, 1.06, .95]), paint(ball(.34), black, [0, .06, -.06], [1.02, 1, 1]), paint(cone(.06, .3), skin, [0, -.02, .42], 1, [1.35, 0, 0]), ...pair(s => [paint(cone(.032, .3), black, [s * .15, -.14, .37], 1, [0, 0, s * -1.85]), paint(ball(.08, 12, 8), skin, [s * .35, -.03, .02])]), paint(cone(.055, .17), black, [0, -.38, .28], 1, [Math.PI - .2, 0, 0]), paint(tube(.54, .54, .05, 28), black, [0, .27, 0], 1, [-.08, 0, .06]), paint(tube(.35, .3, .56, 24), black, [.03, .55, -.02], 1, [-.08, 0, .06]), paint(tube(.322, .315, .12, 24), red, [.01, .36, 0], 1, [-.08, 0, .06])]),
      glove: glove('#fdf6ff', cape, .25), foot: shoe('#4a3a70', .16), faces: faces({ brow: black, y: .05, z: .31, x: .135, r: .08 }),
    };
  },
  lumber() {
    const skin = '#ffc9a3', red = '#d8342f', dark = '#7a1424', hair = '#ff8a2b', wool = '#2f8f5b';
    return {
      size: { torso: [0, 1.0], head: [0, 1.76], glove: .3, foot: [.34, .14], stance: 1.4 },
      torso: toy([paint(ball(.58), red, [0, .06, 0], [1.08, .98, .84]), ...[-.18, .06, .3].map(y => { const k = Math.sqrt(1 - ((y - .06) / .57) ** 2); return paint(ring(.585 * k, .022, Math.PI * 2, 28), dark, [0, y, 0], [1.08, .84, 1], [Math.PI / 2, 0, 0]); }), ...[-.3, 0, .3].map(x => paint(ring(.575 * Math.sqrt(1 - (x / .63) ** 2), .022, Math.PI * 2, 28), dark, [x, .06, 0], [.84, .98, 1], [0, Math.PI / 2, 0])), paint(ball(.55), '#3a5f9e', [0, -.26, 0], [1.06, .72, .88]), ...pair(s => [paint(box(.1, .62, .05), '#ffd23f', [s * .27, .14, .45], 1, [-.35, 0, s * -.05])])]),
      head: toy([paint(ball(.39), skin, [0, 0, 0], [1.05, .96, .95]), paint(ball(.4), hair, [0, .07, -.08], [1.06, .98, .95]), paint(ball(.41), wool, [0, .18, -.02], [1.04, .85, 1]), paint(ring(.385, .085), '#3fbf7c', [0, .2, 0], [1.05, 1, 1], [Math.PI / 2 - .1, 0, 0]), paint(ball(.13, 14, 10), '#fff4dc', [0, .57, -.03]), paint(ball(.075, 12, 10), '#ff9f7a', [0, -.05, .39]), ...pair(s => [paint(ball(.13, 14, 10), hair, [s * .43, -.12, .06]), paint(ball(.115, 14, 10), hair, [s * .48, -.29, .1]), paint(ball(.1, 14, 10), hair, [s * .5, -.44, .13]), paint(ball(.05, 10, 8), red, [s * .505, -.54, .14]), paint(cone(.07, .14), hair, [s * .505, -.62, .14], 1, [Math.PI, 0, 0]), paint(ball(.02, 6, 5), '#c9683f', [s * .2, -.09, .345]), paint(ball(.02, 6, 5), '#c9683f', [s * .27, -.06, .31])])]),
      glove: glove('#a5673a', '#ffd23f', .3), foot: shoe('#7a4a2a', .21), faces: faces({ brow: '#c25a12', y: .05, z: .345 }),
    };
  },
  nana() {
    const skin = '#ffd8bf', wool = '#ff7fa8', pale = '#ffe3ec', grey = '#e4e0f0';
    const yarn = side => toy([paint(ball(.27), '#9b5de5', [0, 0, 0]), ...[0, .6, 1.2, 1.8, 2.4].map(a => paint(ring(.268, .02, Math.PI * 2, 22), '#c79bff', [0, 0, 0], 1, [a, a * .7, 0])), paint(ball(.1, 12, 8), '#9b5de5', [side * -.2, .06, .1], [1, .9, 1.3]), paint(tube(.17, .19, .13), pale, [0, -.03, -.27], 1, [Math.PI / 2, 0, 0])], { mat: toon({ emissive: '#000' }) });
    return {
      size: { torso: [0, .94], head: [0, 1.66], glove: .27, foot: [.27, .12], stance: 1.15 },
      torso: toy([paint(ball(.5), wool, [0, 0, 0], [1.06, 1.05, .88]), paint(ball(.42), '#fff', [0, .08, .12], [.5, 1, .85]), paint(ball(.47), '#6a4c93', [0, -.3, 0], [1.08, .7, .92]), ...[-1, 0, 1].map(i => paint(ball(.045, 10, 8), '#fff4dc', [i * .12, .43 - Math.abs(i) * .02, .3])), ...dots([[.13, .12, .46], [.13, -.08, .47]], .04, '#ffd23f'), ...pair(s => [paint(ball(.16, 14, 10), wool, [s * .4, .3, .05])])]),
      head: toy([paint(ball(.38), skin, [0, 0, 0], [1.03, .97, .95]), paint(ball(.4), grey, [0, .1, -.09], [1.04, .98, .95]), ...[-.24, -.12, 0, .12, .24].map(x => paint(ball(.12, 14, 10), grey, [x, .33 - Math.abs(x) * .35, .2])), paint(ball(.2, 18, 12), grey, [0, .52, -.05]), paint(ring(.17, .03), wool, [0, .4, -.04], 1, [Math.PI / 2, 0, 0]), ...pair(s => [paint(ring(.12, .022), '#ffd23f', [s * .15, .04, .385]), paint(ball(.04, 10, 8), '#5fe0c8', [s * .4, -.13, .04]), paint(ball(.08, 12, 8), '#ff9cae', [s * .25, -.12, .28], [1, .7, .5])]), paint(tube(.016, .016, .08, 8), '#ffd23f', [0, .05, .4], 1, [0, 0, Math.PI / 2]), paint(ball(.065, 12, 10), '#ffb9a0', [0, -.06, .38])]),
      glove: yarn, foot: shoe('#5fe0c8', .17), faces: faces({ brow: '#b9b2cc', y: .04, z: .335, r: .08 }),
    };
  },
  orbit() {
    const skin = '#c98a5e', white = '#f4f6ff', orange = '#ff7a3d', navy = '#27306b';
    return {
      size: { torso: [0, 1.0], head: [0, 1.76], glove: .28, foot: [.3, .15], stance: 1.25, float: .16 },
      torso: toy([paint(ball(.52), white, [0, 0, 0], [1.05, 1.06, .88]), paint(ring(.5, .045), orange, [0, -.2, 0], [1.02, .85, 1], [Math.PI / 2, 0, 0]), paint(box(.44, .28, .1), '#c9d0ea', [0, .08, .43], 1, [-.1, 0, 0]), ...dots([[-.13, .13, .49], [0, .13, .495], [.13, .13, .49]], .04, '#ff4b4b'), paint(box(.3, .06, .03), '#3ddbb4', [0, .02, .49], 1, [-.1, 0, 0]), paint(ring(.34, .07), '#aeb8dc', [0, .46, 0], 1, [Math.PI / 2, 0, 0]), paint(box(.8, .75, .3), '#aeb8dc', [0, .12, -.5]), ...pair(s => [paint(ball(.2, 16, 12), white, [s * .44, .28, 0]), paint(ring(.17, .03), orange, [s * .47, .27, .03], 1, [0, s * 1.1, 0])])]),
      head: toy([paint(ball(.36), skin, [0, -.01, .03], [1, .97, .93]), paint(ball(.52), white, [0, .05, -.2], [1.02, 1, .85]), paint(ring(.43, .075, Math.PI * 2, 30), orange, [0, .03, .1], [1.02, 1.02, 1]), paint(ball(.37), navy, [0, .06, -.02], [1.03, 1, .95]), ...pair(s => [paint(tube(.1, .1, .1, 16), '#aeb8dc', [s * .52, .02, -.05], 1, [0, 0, Math.PI / 2])]), paint(tube(.015, .015, .3, 8), '#aeb8dc', [.52, .22, -.05]), paint(ball(.06, 12, 8), '#ff4b4b', [.52, .4, -.05]), paint(ball(.065, 12, 10), '#b3764c', [0, -.06, .38])]),
      glove: glove('#4fb6ff', white, .28), foot: shoe('#aeb8dc', .21), faces: faces({ brow: navy, y: .04, z: .34, x: .135, r: .08 }),
    };
  },
  fizz() {
    const skin = '#f3d3b0', coat = '#f7fbff', hair = '#a8f0ff', green = '#5ad86a';
    const wild = [[-.36, .16, 0, 1.2], [.36, .16, 0, -1.2], [-.34, .32, -.02, .85], [.34, .32, -.02, -.85], [-.38, -.02, -.03, 1.6], [.38, -.02, -.03, -1.6], [-.2, .4, -.12, .4], [.2, .4, -.12, -.4]];
    return {
      size: { torso: [0, 1.0], head: [0, 1.74], glove: .27, foot: [.25, .12], stance: 1.15 },
      torso: toy([paint(ball(.46), coat, [0, 0, 0], [1.04, 1.12, .84]), paint(cone(.22, .6), '#7a3cff', [0, .14, .24], [1, 1, .55], [-.1, 0, Math.PI]), paint(box(.09, .34, .04), '#ffd23f', [0, .14, .41], 1, [-.08, 0, 0]), paint(tube(.44, .56, .5), coat, [0, -.36, 0], [1, 1, .84]), paint(box(.17, .14, .04), '#dbe6f2', [.24, .02, .36], 1, [0, .4, 0]), paint(tube(.025, .025, .15, 8), green, [.22, .11, .38]), paint(tube(.025, .025, .15, 8), '#ff4b4b', [.28, .11, .36]), ...pair(s => [paint(cone(.13, .36), coat, [s * .2, .36, .24], [1, 1, .4], [.1, 0, s * -2.3])])]),
      head: toy([paint(ball(.37), skin, [0, .02, 0], [1, 1.06, .95]), ...wild.map(([x, y, z, r]) => paint(cone(.13, .38), hair, [x, y, z], 1, [0, 0, r])), paint(ring(.37, .035), '#4a3a70', [0, .24, 0], 1, [Math.PI / 2 - .15, 0, 0]), ...pair(s => [paint(tube(.12, .12, .09, 18), '#4a3a70', [s * .13, .28, .32], 1, [Math.PI / 2 - .4, 0, 0]), paint(tube(.09, .09, .1, 18), green, [s * .13, .285, .33], 1, [Math.PI / 2 - .4, 0, 0]), paint(ball(.08, 12, 8), skin, [s * .36, -.02, .02])]), paint(ball(.08, 12, 10), '#f0a98a', [0, -.05, .37], [.8, 1.1, 1.1])]),
      glove: glove(green, '#2f8f5b', .27), foot: shoe('#4a3a70', .17), faces: faces({ brow: '#69c8dc', y: .06, z: .325, x: .14, r: .092 }),
    };
  },
  maestro() {
    const skin = '#a9714b', black = '#262038', hair = '#f0ecff', wine = '#e0409a';
    return {
      size: { torso: [0, 1.02], head: [0, 1.78], glove: .27, foot: [.27, .12], stance: 1.2 },
      torso: toy([paint(ball(.5), black, [0, .02, 0], [1.04, 1.1, .84]), paint(ball(.43), '#fff', [0, .12, .1], [.62, .98, .8]), paint(ring(.485, .075), wine, [0, -.22, 0], [1.02, .85, 1], [Math.PI / 2, 0, 0]), ...pair(s => [paint(cone(.09, .2), '#fff', [s * .1, .45, .33], [1, 1, .6], [0, 0, s * Math.PI / 2]), paint(cone(.17, .8), black, [s * .2, -.42, -.32], [1, 1, .4], [Math.PI, 0, 0]), paint(ball(.06, 12, 8), '#ffd23f', [s * .4, .32, .22], [1, .5, 1])]), ...dots([[0, .22, .44], [0, .06, .46]], .035, '#ffd23f')]),
      head: toy([paint(ball(.37), skin, [0, 0, 0], [1, 1.03, .95]), ...[[0, .34, -.05, .3], [-.27, .28, -.08, .24], [.27, .28, -.08, .24], [-.4, .06, -.1, .19], [.4, .06, -.1, .19], [0, .1, -.24, .36], [.14, .43, .12, .19], [-.12, .4, .14, .16]].map(([x, y, z, r]) => paint(ball(r, 16, 12), hair, [x, y, z])), paint(ring(.115, .02), '#ffd23f', [.145, .05, .375]), paint(tube(.008, .008, .3, 6), '#ffd23f', [.26, -.1, .34], 1, [0, 0, .25]), paint(ball(.08, 14, 10), '#94603d', [0, -.05, .37]), paint(cone(.05, .16), hair, [0, -.37, .27], 1, [Math.PI - .2, 0, 0])]),
      glove: glove(wine, '#fff', .27), foot: shoe('#4a3a70', .17), faces: faces({ brow: hair, y: .05, z: .325, x: .14, r: .085 }),
    };
  },
  champ() {
    const skin = '#f0b07a', gold = '#ffc21f', cape = '#c21f4a', hair = '#ffe08a';
    return {
      size: { torso: [0, 1.05], head: [0, 1.86], glove: .32, foot: [.34, .14], stance: 1.4, scale: 1.1 },
      torso: toy([paint(ball(.6), skin, [0, .14, 0], [1.14, .86, .82]), ...pair(s => [paint(ball(.27), skin, [s * .22, .24, .3], [1.05, .8, .62]), paint(ball(.2, 16, 12), '#fff', [s * .5, .52, .02], [1.2, .6, 1])]), paint(ball(.5), '#3b1a8a', [0, -.36, 0], [1.05, .7, .86]), paint(tube(.52, .52, .2, 28), '#1c0f2e', [0, -.2, 0], [1.04, 1, .86]), paint(tube(.2, .2, .1, 20), gold, [0, -.19, .44], [1.25, 1, 1], [Math.PI / 2, 0, 0]), paint(new THREE.ExtrudeGeometry(starShape(.12, .055), { depth: .04, bevelEnabled: false }), '#ff4b4b', [0, -.19, .49]), ...pair(s => [paint(tube(.1, .1, .07, 14), gold, [s * .34, -.19, .34], 1, [Math.PI / 2, 0, s * .6])]), paint(tube(.6, 1.0, 1.5), cape, [0, -.14, -.34], [1, 1, .34]), paint(ring(.5, .1, Math.PI), '#fff', [0, .56, -.08], [1.05, 1, 1], [Math.PI / 2 + .2, 0, 0])]),
      head: toy([paint(ball(.4), skin, [0, .02, 0], [1, .95, .95]), paint(ball(.27), skin, [0, -.28, .1], [1.25, .8, .95]), paint(ball(.05, 10, 8), '#d08a55', [0, -.36, .35], [.5, .8, .4]), paint(ball(.42), hair, [0, .1, -.07], [1.02, .95, .97]), ...pair(s => [paint(ball(.17, 14, 10), hair, [s * .38, -.05, -.06], [.8, 1.3, 1]), paint(ball(.09, 12, 8), skin, [s * .4, -.02, .06])]), paint(ball(.09, 14, 10), '#dc9258', [0, -.04, .4]), paint(tube(.36, .33, .2, 24), gold, [0, .42, 0]), ...[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * Math.PI * 2 + Math.PI / 2; return paint(cone(.09, .26, 10), gold, [Math.cos(a) * .32, .6, Math.sin(a) * .32]); }), ...dots([[0, .42, .36], [-.25, .42, .26], [.25, .42, .26]], .05, '#ff4b4b'), paint(ball(.3), cape, [0, .5, 0], [1, .5, 1])]),
      glove: glove('#ffc21f', '#c21f4a', .32), foot: shoe('#fff4dc', .21), faces: faces({ brow: '#c98a1a', y: .08, z: .36, r: .085 }),
    };
  },
  roo() { // his ears, tail and joey hang loose, roo.js moves them
    const { fur, pale, dark, pink, nose } = ROO, blue = '#3d6bff', gold = '#ffd23f', H = .1; // H: his head sits a little higher than the joint, so that the snout looks over his gloves
    const put = (o, at, to) => { o.position.set(...at); to.add(o); return o; };
    const torso = toy([paint(ball(.36), fur, [0, .27, -.02], [1.04, 1, .86]), paint(ball(.52), fur, [0, -.1, -.02], [1.03, .98, .9]), paint(ball(.42), pale, [0, .07, .1], [.72, 1.14, .88]),
      ...pair(s => [paint(ball(.28, 20, 14), fur, [s * .38, -.34, .08], [.92, 1.08, 1.12])]), paint(ball(.31), '#f4c48c', [0, -.2, .3], [1.06, .84, .78]), paint(ring(.255, .042), pale, [0, -.02, .36], [1.08, .72, 1], [Math.PI / 2 - .38, 0, 0])]);
    const head = toy([paint(ball(.35), fur, [0, H + .03, -.04], [1, 1, .95]), paint(ball(.2, 20, 14), fur, [0, H - .04, .3], [.92, .84, 1.35]), paint(ball(.2, 20, 14), pale, [0, H - .16, .36], [1.05, .8, 1.15]), ...pair(s => [paint(ball(.125, 16, 12), pale, [s * .095, H - .125, .52], [1, .85, .8]), paint(ball(.09, 12, 9), '#ff9c7a', [s * .275, H - .1, .2], [.9, .75, .6])]),
      paint(ball(.1, 16, 12), nose, [0, H - .025, .6], [1.3, .85, .8]), paint(ball(.026, 8, 6), '#fff', [-.045, H + .02, .665]), paint(ring(.29, .045), blue, [0, H + .25, -.05], [1.02, 1, 1], [Math.PI / 2 - .22, 0, 0])]);
    const ear = s => toy([paint(leaf(.17), fur, [0, .32, 0], [1, 2.1, .5]), paint(leaf(.112), pink, [s * -.01, .29, .052], [1, 2.3, .38])]);
    const tail = toy([paint(taper([[0, 0, 0], [.24, -.12, -.14], [.58, -.14, -.12], [.84, .1, -.05], [.9, .5, 0]], u => .24 - .14 * u), fur), paint(ball(.105, 14, 10), dark, [.9, .5, 0], [1, 1.5, 1])]);
    const joey = toy(joeyHead(), { ink: .013 });
    const eyes = (...l) => { const m = toy(l, { ink: 0 }); joey.add(m); return m; }; joey.calm = eyes(...joeyEyes());
    joey.eek = eyes(...pair(s => [paint(box(.075, .02, .02), INK, [s * .068, .083, .14], 1, [0, 0, s * .5]), paint(box(.075, .02, .02), INK, [s * .068, .055, .14], 1, [0, 0, s * -.5])])); joey.eek.visible = false;
    joey.mitts = [-1, 1].map(s => put(toy([paint(ball(.075, 12, 10), blue, [0, 0, 0], [1, .95, 1.1]), paint(tube(.05, .055, .05, 12), gold, [0, -.06, -.02], 1, [.4, 0, 0])], { ink: .012 }), [s * .175, -.04, .1], joey));
    const foot = () => { const f = new THREE.Group(), o = toy([paint(ball(.2, 20, 14), fur, [0, .02, .16], [.86, .62, 1.75]), paint(ball(.185, 20, 12), pale, [0, -.05, .17], [.88, .42, 1.8]), ...[-1, 0, 1].map(i => paint(ball(.075, 14, 10), dark, [i * .105, -.005, .47 - Math.abs(i) * .06], [.9, .85, 1.25])), paint(ball(.09, 14, 8), pink, [0, -.115, .2], [.95, .22, 1.2]), paint(tube(.115, .14, .2), fur, [0, .13, -.03]), paint(ring(.13, .035), '#fff4dc', [0, .17, -.03], 1, [Math.PI / 2, 0, 0])], { mat: toon({ emissive: '#000' }) }); f.add(o); f.inner = o; f.skin = o.skin; f.hot = 0;
      o.children[0].onBeforeRender = () => { const k = clamp(f.hot), q = Math.min(1, k * 1.25), m = f.skin; f.hot = k > .03 ? k * .7 : 0; m.color.setRGB(1, 1 - q * .95, 1 - q * .9); m.emissive.setRGB(k * .55, 0, k * .04); }; return f; }; // red hot while roo.js says so, then they cool down by themselves
    return {
      size: { torso: [0, 1.02], head: [0, 1.74], glove: .27, foot: [.34, .12], stance: 1.25, hop: true }, torso, head, foot, glove: glove(blue, gold, .27),
      loose: { ears: [-1, 1].map(s => { const e = put(ear(s), [s * .2, H + .25, -.08], head); e.rotation.z = -s * .3; return e; }), tail: put(tail, [.08, -.34, -.3], torso), joey: put(joey, [0, .1, .45], torso) },
      faces: faces({ brow: dark, x: .15, y: H + .09, z: .29, r: .092, low: .03, lip: [-.315, .24], buck: true }),
    };
  },
  chef() {
    const skin = '#ffc79e', white = '#fffaf0', red = '#e8453c', stache = '#4a2a1a';
    const curl = s => [paint(ball(.12, 14, 10), stache, [s * .12, -.13, .4], [1.25, .62, .6], [0, 0, s * -.25]), paint(ring(.055, .03, 4.6, 12), stache, [s * .27, -.09, .38], 1, [0, 0, s > 0 ? -2.2 : .75])];
    return {
      size: { torso: [0, .98], head: [0, 1.82], glove: .28, foot: [.32, .13], stance: 1.35 },
      torso: toy([paint(ball(.62), white, [0, 0, 0], [1, 1.04, .9]), paint(ball(.6), '#33507a', [0, -.2, 0], [.99, .82, .9]), paint(ball(.585), white, [0, -.05, .07], [.82, 1, .93]), paint(ring(.36, .075), red, [0, .5, .02], 1, [Math.PI / 2, 0, 0]), paint(cone(.13, .24), red, [.05, .4, .38], [1, 1, .5], [.5, 0, 2.8]), ...[-1, 1].flatMap(s => [.22, .02, -.18].map(y => paint(ball(.042, 10, 8), '#ffd23f', [s * .15, y, .6 - Math.abs(y) * .16])))]),
      head: toy([paint(ball(.42), skin, [0, 0, 0], [1.02, .95, .95]), ...[-1, 1].flatMap(s => [paint(ball(.1, 12, 10), skin, [s * .42, -.02, 0]), paint(ball(.09, 12, 8), '#ff9c86', [s * .27, -.08, .3], [1, .75, .5]), ...curl(s)]), paint(ball(.105, 16, 12), '#ff8f78', [0, -.03, .44]),
        paint(tube(.36, .34, .3), white, [0, .42, 0]), paint(ring(.35, .035), red, [0, .32, 0], 1, [Math.PI / 2, 0, 0]), ...[[0, .72, 0, .3], [-.25, .66, .05, .24], [.25, .66, .05, .24], [0, .66, .22, .24], [0, .66, -.2, .24]].map(([x, y, z, r]) => paint(ball(r, 18, 12), white, [x, y, z]))]),
      glove: glove('#ff9f1c', '#e8453c', .28), foot: shoe('#7a4a2a', .19), faces: faces({ brow: stache, y: .1 }),
    };
  },
};
Object.assign(CASTS, BOSSES); // the ones who are only met on the way

// What the corner man throws in.
export const heartShape = () => { const h = new THREE.Shape(); h.moveTo(0, -.2); h.bezierCurveTo(-.3, .02, -.24, .24, -.1, .22); h.bezierCurveTo(-.03, .21, 0, .15, 0, .12); h.bezierCurveTo(0, .15, .03, .21, .1, .22); h.bezierCurveTo(.24, .24, .3, .02, 0, -.2); return h; };
export const ITEMS = {
  heart: () => toy([paint(new THREE.ExtrudeGeometry(heartShape(), { depth: .1, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }), '#ff4b4b')]),
  iron: () => glove('#aab8d0', '#5d6b88', .2)(1), gold: () => glove('#ffc21f', '#ff9f1c', .2)(1),
  fire: () => toy([paint(ball(.17), '#ff4b1f', [0, 0, 0]), paint(cone(.155, .4), '#ff4b1f', [0, .22, 0]), paint(cone(.08, .25), '#ff4b1f', [-.12, .14, 0], 1, [0, 0, .35]), paint(cone(.08, .25), '#ff4b1f', [.12, .14, 0], 1, [0, 0, -.35]), paint(ball(.11), '#ffd23f', [0, -.03, .08]), paint(cone(.08, .2), '#ffd23f', [0, .08, .1])]),
  eyes: () => toy(pair(s => [paint(ball(.14), '#fff', [s * .14, 0, 0]), paint(ball(.07), '#2b6bff', [s * .13, 0, .1]), paint(ball(.035), INK, [s * .13, 0, .155]), paint(ring(.15, .03), '#ffd23f', [s * .14, 0, .02])])),
};
