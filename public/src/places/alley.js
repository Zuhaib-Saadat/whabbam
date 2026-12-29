// A back alley at night: neon, washing lines, a fire escape full of neighbours, and a cat who lives in the bin.
import { THREE, box, tube, ball, text } from './kit.js';
export default {
  id: 'alley', name: 'BACK ALLEY', boxers: ['disco', 'bins'], sky: ['#070b24', '#1a1b52 .35', '#3b2a78 .7', '#1a1440'], haze: '#15123a', dull: .22,
  light: { sky: '#e6e4ff', ground: '#6a3fb0', power: 1.75, sun: '#ffe3f2', sunPower: 2.1, from: [2.5, 6, 5] },
  build(k) {
    k.floor('#2c2a52', { pool: '#6b659c', size: 4.6 }); for (const [x, z, w, d, c] of [[-2, -2.4, 1.5, .6, '#1d6f8c'], [2.3, -.6, 1.1, .5, '#8c2f7a'], [-2.6, .7, .9, .4, '#4a3f8c']]) k.mark(new THREE.CircleGeometry(.5, 20), c, x, z, 0, [w, d, 1]);
    for (let i = 0; i < 7; i++) k.line(-13 + i * 4.3 + (i % 2), -3.4 + (i % 3) * .5, 3, .05, '#1c1a3d', .1 - i * .03); k.disc(1.75, -2.75, 0, .44, '#1b1838'); for (const x of [-.24, -.08, .08, .24]) k.line(1.75 + x, -2.75, .07, .5, '#4a4680'); k.steamAt(1.75, .1, -2.9, 7);
    // the house at the back, with a few bricks that stand out
    k.far(box(56, 12, .4), '#6e3f78', [0, 6, -8]); for (let i = 0; i < 90; i++) { const row = i * 7 % 23, x = ((i * 47 % 101) / 101 - .5) * (i < 50 ? 9 : 34); k.far(box(.5, .2, .06), i % 3 ? '#8a5490' : '#573066', [Math.round(x / .55) * .55 + (row % 2) * .27, .4 + row * .3, -7.79]); }
    for (const [x, y, on] of [[-.2, 4.9, 1], [2.5, 5.2, 0], [-3.4, 5.6, 1], [5.6, 4.6, 1], [8.8, 5, 0], [-8, 4.6, 1], [-11.4, 5, 0], [12.4, 4.6, 1], [6, 1.9, 0], [-9, 1.8, 1]]) { k.put(box(1.3, 1.5, .16), '#3a2358', [x, y, -7.75]); k.lit(box(1.06, 1.26, .1), on ? '#c98d3f' : '#2c2b62', [x, y, -7.68]); k.far(box(.07, 1.26, .1), '#3a2358', [x, y, -7.6]); if (on) k.lit(ball(.24, 8, 6), '#4a2a4a', [x + .2, y - .35, -7.62], [1, 1, .1]); }
    // the fire escape on the left and the side door on the right
    for (const y of [2.05, 4.1]) { k.put(box(3.6, .1, 1.2), '#3d4a86', [-3.05, y, -6.9]); for (const h of [.42, .8]) k.far(box(3.6, .05, .05), '#5d6cb0', [-3.05, y + h, -6.32]); for (let i = 0; i < 8; i++) k.far(box(.045, .8, .045), '#5d6cb0', [-4.8 + i * .5, y + .42, -6.32]); }
    for (const x of [-1.75, -1.35]) k.far(box(.06, 4.1, .06), '#5d6cb0', [x, 2.05, -6.3]); for (let i = 0; i < 9; i++) k.far(box(.4, .05, .05), '#5d6cb0', [-1.55, .35 + i * .44, -6.3]);
    k.put(box(1.5, 2.5, .2), '#2a3a78', [2.7, 1.25, -7.7]); k.put(box(2, .16, .8), '#a8397c', [2.7, 2.72, -7.4], 1, [.15, 0, 0]);
    k.sign([1.8, 3.55, -7.1], 1.7, .85, (x, w, h) => text(x, w, h, ['OPEN', '25 HOURS'], { col: '#ff9ade', edge: '#8f1f6c', frame: '#ff5fc0', back: '#24103c' })).glow(1.8, 3.55, -7, 3.6, 2.4, '#c02a86', { blink: 1.45 });
    k.sign([-1.85, 1.45, -5.85], 1.05, .8, (x, w, h) => text(x, w, h, ['NO', 'BOXING'], { col: '#3a1f55', back: '#c9b46a', frame: '#7a4a2a' }), { r: [0, 0, .09] }); k.far(box(.07, 1.1, .05), '#4b3a6a', [-1.95, .55, -5.9]);
    k.lit(tube(.035, .035, 1, 6), '#3fd8e8', [-1.02, 3.95, -7.5], 1, [0, 0, 0], 2.5).lit(tube(.035, .035, .8, 6), '#3fd8e8', [-.42, 4.05, -7.5], 1, [0, 0, 0], 2.5).lit(box(.66, .13, .06), '#3fd8e8', [-.72, 4.46, -7.5], 1, [0, 0, .12], 2.5); for (const [x, y] of [[-1.16, 3.46], [-.56, 3.66]]) k.lit(ball(.17, 12, 8), '#3fd8e8', [x, y, -7.5], [1.15, .8, .3], [0, 0, .3], 2.5); k.glow(-.75, 4, -7.4, 1.9, 2.2, '#145f70', { blink: 2.5 }); // music from the cellar. No arrows: arrows are for punches
    // bins, boxes, and the owner of the bin
    for (const [x, z, c] of [[2.05, -5.1, '#5a8a8a'], [-5.6, -4.6, '#5a8a8a'], [6.2, -5.2, '#7a6aa8']]) { k.put(tube(.42, .36, .95, 12), c, [x, .47, z]); for (const y of [.25, .65]) k.far(tube(.435, .435, .05, 12), '#33466a', [x, y, z]); }
    k.put(box(.9, .7, .7), '#9a6a4a', [3.15, .35, -5.3], 1, [0, .3, 0]); k.put(box(.6, .5, .5), '#b07c52', [3.05, .95, -5.3], 1, [0, -.2, 0]); k.far(box(4, 1.3, 2), '#3f6a62', [-8.6, .65, -5.6]).far(box(4.1, .14, 2.1), '#2c4a50', [-8.6, 1.35, -5.6]);
    const cat = k.own([k.piece(ball(.25, 12, 8), '#e08a3c', [0, .1, 0], [1.1, .95, .9]), ...[-1, 1].flatMap(s => [k.piece(new THREE.ConeGeometry(.09, .18, 4), '#e08a3c', [s * .16, .34, 0], 1, [0, 0, -s * .3]), k.piece(ball(.055, 8, 6), '#e8ff8a', [s * .1, .15, .21])]), k.piece(tube(.46, .46, .06, 14), '#7fb0a8', [0, .47, 0], 1, [.12, 0, .1])]);
    // washing: it says a lot about the neighbours
    k.far(tube(.015, .015, 12, 4), '#c9c4e8', [0, 4.62, -5.6], 1, [0, 0, Math.PI / 2]); [['#d9d3ee', -2.5, .6, .75], ['#c8566a', -1.62, .75, .5], ['#c9a94a', .95, .2, .5], ['#c9a94a', 1.3, .2, .5], ['#5f93c9', 2.1, .75, .85], ['#d9d3ee', -4.4, .9, .9], ['#a86ac0', 4, .8, .8]].forEach(([c, x, w, h], i) => k.put(box(w, h, .03), c, [x, 4.6 - h / 2, -5.6], 1, [0, 0, 0], i + .12)); for (const [x, y] of [[-1.8, 4.42], [-1.5, 4.3], [-1.72, 4.2]]) k.far(ball(.06, 6, 5), '#f0e2ea', [x, y, -5.57], [1, 1, .2], undefined, 1.12);
    k.fans([[-4.5, 2.1, -6.9], [-3.75, 2.1, -6.8], [-2.95, 2.1, -6.95], [-2.2, 2.1, -6.8], [-4.2, 4.15, -6.9], [-3.3, 4.15, -6.8], [-2.45, 4.15, -6.9], ...k.row(3, 1.15, -.95, 0, -6.6), [2.95, 0, -6.4], [3.9, 0, -5.9], [-2.95, 0, -5.4], [-3.75, 0, -5.1], [-4.6, 0, -5.8], ...k.row(7, 4.7, 12, 0, -6.2, .4), ...k.row(5, -6.6, -13, 0, -6.6, .4)]);
    return (t, dt, joy) => { const u = Math.max(0, Math.sin(t * .8)), hop = u * (.22 + joy * .25); cat.position.set(2.05, .72 + hop, -5.1); cat.rotation.set(0, Math.sin(t * 1.9) * .35, 0); };
  },
};
