// A rooftop at sunset: the whole town as a backdrop, pigeons with an opinion and an airship that has seen it all.
import { THREE, box, tube, ball, text } from './kit.js';
export default {
  id: 'roof', name: 'ROOFTOP', boxers: ['orbit'], sky: ['#3a2a78', '#8a3f8a .25', '#d8605f .45', '#e89a55 .58', '#7a3a68 .75'], haze: '#7a3a68', dull: .22, fanMix: .5,
  light: { sky: '#ffe6cf', ground: '#a04a8a', power: 1.8, sun: '#ffd9a8', sunPower: 2.3, from: [-4, 4, 4] },
  build(k) {
    k.floor('#8a5a70', { pool: '#c98f7e', size: 5, edge: '#6a3a66' }); for (const [x, z, w, d, r] of [[-3.4, 1, .05, 9, 0], [3.4, 1, .05, 9, 0], [0, -2.9, 22, .05, 0]]) k.line(x, z, w, d, '#6d4562', r); k.disc(0, .15, 2.15, 2.32, '#e8c9a0'); for (const x of [-.62, .62]) k.line(x, .15, .3, 1.9, '#b87a70'); k.line(0, .15, 1, .3, '#b87a70');
    // sun and town
    k.lit(new THREE.CircleGeometry(4.2, 40), '#f0b45a', [1.6, 6.2, -40]).glow(1.6, 6.2, -39, 22, 22, '#a8482a'); const town = (n, z, w, c, lo, hi, seed) => { for (let i = 0; i < n; i++) { const h = lo + (i * seed % 11) / 11 * (hi - lo), x = (i - (n - 1) / 2) * w; k.far(box(w * .96, h + 6, 2), c, [x, h / 2 - 3, z]); if (z > -20) for (let j = 0; j < 7; j++) if ((i * 5 + j * 3) % 4) k.lit(box(.22, .32, .05), '#d99a4c', [x + ((j % 3) - 1) * w * .27, h - .7 - Math.floor(j / 3) * .8, z + 1.02], 1, [0, 0, 0], (i + j) % 5 ? 0 : i + .4); } };
    k.far(box(90, 14, 1), '#8a4470', [0, -5.2, -33]); town(23, -27, 2.9, '#a2506f', 2.4, 6.6, 7); town(21, -17, 2.3, '#6a3a72', 1, 4.6, 5);
    // the edge of the roof
    k.put(box(60, .62, .4), '#8a5570', [0, .31, -5]); k.put(box(60, .12, .56), '#b57a80', [0, .67, -5]);
    // the water tank, the fan, the aerial, the poster
    for (const [x, z] of [[-2.75, -7.3], [-1.15, -7.3], [-2.75, -6.1], [-1.15, -6.1]]) k.far(box(.13, 2.6, .13), '#5a3a5a', [x, 1.3, z]); k.far(box(.09, 2.3, .09), '#5a3a5a', [-1.95, 1.35, -6.1], 1, [0, 0, .7]); k.put(box(2.1, .14, 1.7), '#5a3a5a', [-1.95, 2.6, -6.7]); k.put(tube(.93, .98, 1.7, 16), '#a8644e', [-1.95, 3.5, -6.7]); for (const y of [3, 3.9]) k.far(tube(.975, .995, .08, 16), '#5a3a5a', [-1.95, y, -6.7]); k.put(new THREE.ConeGeometry(1.15, .75, 16), '#7a4468', [-1.95, 4.7, -6.7]);
    k.sign([-1.95, 3.46, -5.66], 1.05, .62, (x, w, h) => text(x, w, h, ['FISH', 'INSIDE'], { col: '#f0d8b0', edge: '#5a3048' }));
    k.put(box(2.3, 1.35, 1.1), '#8d7f98', [2.55, .68, -6.3]); k.far(tube(.5, .5, .1, 16), '#43365a', [2.05, .72, -5.74], 1, [Math.PI / 2, 0, 0]); for (let i = 0; i < 4; i++) k.far(box(.7, .06, .05), '#5a4a6a', [3.15, .4 + i * .22, -5.73]);
    k.far(tube(.03, .045, 3.4, 6), '#4a3050', [3.35, 2.9, -6.5]); for (const [y, w] of [[4.4, .9], [4.05, 1.2], [3.7, .7]]) k.far(box(w, .05, .05), '#4a3050', [3.35, y, -6.5]);
    for (const x of [5.4, 9]) k.far(box(.16, 3, .16), '#5a3a5a', [x, 1.5, -7]); k.put(box(4.8, 2.5, .2), '#5a3a5a', [7.2, 3.6, -7]).sign([7.2, 3.6, -6.88], 4.5, 2.2, (x, w, h) => text(x, w, h, ['EAT MORE', 'GLOVES'], { back: '#b98a4a', col: '#5a2a50' }), { px: 60 }); k.put(box(3, 2.8, 2.4), '#94607a', [-8, 1.4, -7]).far(box(1.1, 2, .1), '#5a3a5a', [-7.7, 1, -5.77]);
    const fan = k.own([0, 1, 2, 3].map(i => k.piece(box(.86, .13, .03), '#c2b3bf', [0, 0, 0], 1, [0, 0, i * Math.PI / 4], -6)), { ink: false }); fan.position.set(2.05, .72, -5.67);
    const ship = k.own([k.piece(ball(1, 18, 12), '#b05a6a', [0, 0, 0], [2.3, .85, .85], undefined, -14), k.piece(ball(1, 18, 12), '#e0b070', [0, 0, 0], [2.34, .3, .87], undefined, -14), k.piece(box(.9, .3, .4), '#5a3a6a', [0, -.95, 0], 1, undefined, -14), ...[-1, 1].map(s => k.piece(box(.7, .5, .08), '#7a4468', [2.05, s * .55, 0], 1, [0, 0, s * .5], -14))], { ink: false });
    // pigeons: on the wall, and three that come by
    for (const [x, s] of [[1.15, 1], [1.75, -1], [-3.9, 1], [4.4, -1]]) { k.put(ball(.13, 10, 7), '#8f88a8', [x, .86, -4.9], [1.3, 1, 1]); k.far(ball(.085, 8, 6), '#5f7f90', [x + s * .13, 1.03, -4.88]); k.far(new THREE.ConeGeometry(.03, .09, 5), '#e09a4a', [x + s * .23, 1.02, -4.88], 1, [0, 0, -s * 1.57]); }
    const birds = k.own([[0, 0, 0], [.8, .3, -.4], [1.5, -.15, .3]].flatMap(([x, y, z]) => [-1, 1].map(s => k.piece(box(.26, .035, .1), '#4a2f55', [x + s * .11, y / 3, z], 1, [0, 0, s * .35], -6))), { ink: false });
    k.fans([[-4.7, 0, -5.8], [-3.9, 0, -5.7], [-.75, 0, -5.8], [.1, 0, -5.6], [1, 0, -5.9], [3.95, 0, -5.7], [4.7, 0, -5.9], [2.1, 1.36, -6.3], [2.95, 1.36, -6.35], ...k.row(7, 5.6, 13, 0, -5.8, .2), ...k.row(6, -5.8, -13, 0, -5.8, .2), [-8.6, 2.85, -7], [-7.6, 2.85, -6.9]]);
    return (t, dt, joy) => { fan.rotation.z = -t * (3 + joy * 9); ship.position.set(((t * .22 + 7) % 26) - 13, 5.1 + Math.sin(t * .5) * .15, -14); ship.rotation.z = Math.sin(t * .4) * .04; birds.position.set(12 - t * 1.5 % 24, 4.5 + Math.sin(t * 2) * .2, -9); birds.scale.y = Math.cos(t * 9) * 1.8; };
  },
};
