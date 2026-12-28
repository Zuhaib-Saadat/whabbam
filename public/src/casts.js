// What everybody looks like. Every piece is built facing +z (towards the player) and centred on its own joint.
import { paint, ball, tube, ring, box, cone, toy, toon, starShape } from './toy.js';
import * as THREE from 'three';
const INK = '#1c0f2e';
const glove = (col, cuff, r) => side => toy([paint(ball(r), col, [0, 0, 0], [1, .95, 1.12]), paint(ball(r * .42, 14, 10), col, [side * -r * .72, r * .22, r * .3], [1, .9, 1.35]), paint(tube(r * .7, r * .78, r * .55), cuff, [0, -r * .1, -r * 1.05], 1, [Math.PI / 2, 0, 0]), paint(ring(r * .76, r * .1), '#fff4dc', [0, -r * .1, -r * 1.3])], { mat: toon({ emissive: '#000' }) });
const shoe = (col, r) => () => toy([paint(ball(r), col, [0, 0, r * .3], [.85, .62, 1.3]), paint(tube(r * .62, r * .7, r * .8), col, [0, r * .5, -r * .2]), paint(ring(r * .6, r * .1), '#fff4dc', [0, r * .85, -r * .2], 1, [Math.PI / 2, 0, 0])]);
// faces: one mesh for each mood; x, y, z place the eyes on the head
function faces(o) {
  const { x = .15, y = .06, z = .37, r = .095, brow = '#4a2a1a', skin } = o, both = f => [f(-1), f(1)].flat();
  const eyes = (look = 0, big = 1) => both(s => [paint(ball(r * big, 16, 12), '#fff', [s * x, y, z], [1, 1.2, .5]), paint(ball(r * .52, 12, 8), INK, [s * x * .86, y + look, z + r * .42], [1, 1.2, .5])]);
  const brows = (tilt, up) => both(s => [paint(box(.2, .055, .06), brow, [s * x, y + up, z + .05], 1, [0, 0, s * tilt])]);
  const cross = both(s => [paint(box(.17, .04, .04), INK, [s * x, y, z + .06], 1, [0, 0, .78]), paint(box(.17, .04, .04), INK, [s * x, y, z + .06], 1, [0, 0, -.78])]);
  const mouth = (w, h, dy = -.24) => [paint(ball(1, 14, 10), '#5b1526', [0, y + dy, z - .02], [w, h, .06])];
  const teeth = dy => [paint(box(.15, .04, .03), '#fff', [0, y + dy, z + .035])];
  const m = l => toy(l, { ink: 0 });
  return { calm: m([...eyes(), ...brows(.12, .17), ...mouth(.09, .03)]), angry: m([...eyes(-.01), ...brows(.5, .13), ...mouth(.13, .05), ...teeth(-.225)]), ouch: m([...cross, ...brows(-.35, .19), ...mouth(.12, .1)]), shock: m([...eyes(0, 1.25), ...brows(-.3, .24), ...mouth(.07, .1)]), dizzy: m([...both(s => [paint(ball(r * 1.15, 16, 12), '#fff', [s * x, y, z], [1, 1.15, .5]), paint(ring(r * .55, .016, 5, 14), INK, [s * x, y, z + r * .55]), paint(ball(.022, 8, 6), INK, [s * x, y, z + r * .6])]), ...brows(-.2, .2), ...mouth(.13, .05)]) , glee: m([...both(s => [paint(ring(r * .7, .024, Math.PI, 12), INK, [s * x, y - .02, z + .05])]), ...brows(-.15, .17), ...mouth(.16, .09), ...teeth(-.19)]) };
}
export const CASTS = {
  hero() { // seen from behind, so his back has the details
    const skin = '#f2b188', hair = '#5a2d82', band = '#ffd23f', vest = '#ff4b4b';
    const spikes = [[0, .3, 0, 0, 0], [-.17, .24, 0, 0, .55], [.17, .24, 0, 0, -.55], [0, .2, -.2, -.8, 0], [-.15, .14, -.2, -.8, .5], [.15, .14, -.2, -.8, -.5], [0, .24, .16, .6, 0], [-.1, 0, -.27, -1.5, .25], [.1, 0, -.27, -1.5, -.25]];
    return {
      size: { torso: [0, .52], head: [0, 1.0], glove: .19, foot: [.17, .1], stance: 1, scale: .88 },
      torso: toy([paint(ball(.27), vest, [0, .04, 0], [1, 1.08, .86]), paint(ball(.265), '#2b1a5e', [0, -.12, 0], [1.02, .72, .9]), paint(ring(.262, .03), '#fff4dc', [0, -.04, 0], [1, .88, 1], [Math.PI / 2, 0, 0]), paint(new THREE.ExtrudeGeometry(starShape(.115, .05), { depth: .03, bevelEnabled: false }), '#ffd23f', [0, .12, -.255], 1, [.18, Math.PI, 0])]),
      head: toy([paint(ball(.3), skin, [0, 0, 0], [1, .95, .97]), paint(ball(.31), hair, [0, .05, -.035], [1.02, .95, 1]), ...spikes.map(([x, y, z, a, b]) => paint(cone(.15, .4), hair, [x * 1.15, y * 1.12, z * 1.12], 1, [a, 0, b])), paint(ring(.305, .038), band, [0, .02, -.01], [1.03, 1.02, 1], [Math.PI / 2 - .12, 0, 0]), paint(ball(.07, 12, 8), skin, [-.3, -.05, 0]), paint(ball(.07, 12, 8), skin, [.3, -.05, 0])]),
      tail: toy([paint(ball(.05, 10, 8), band, [0, 0, 0]), paint(box(.075, .28, .025), band, [-.05, -.14, 0], 1, [0, 0, -.3]), paint(box(.075, .23, .025), band, [.05, -.12, 0], 1, [0, 0, .35])], { ink: .014 }),
      glove: glove('#ff4b4b', '#c22a3d', .19), foot: shoe('#ffd23f', .12), faces: null,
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
