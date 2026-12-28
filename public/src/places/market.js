// A night market: lanterns, soup, and stall holders who have stopped selling anything since the bell rang.
import { THREE, box, tube, ball, text } from './kit.js';
export default {
  id: 'market', name: 'NIGHT MARKET', boxers: ['chef', 'magic'], sky: ['#160a2a', '#3f1538 .4', '#7a2a35 .68', '#2a0f28'], haze: '#2e1028', dull: .22, fanMix: .5,
  light: { sky: '#ffe9c8', ground: '#a03a4a', power: 1.8, sun: '#ffdca0', sunPower: 2.2, from: [-2, 6, 5] },
  build(k) {
    k.floor('#4a2636', { pool: '#a8674c', size: 4.8 }); for (let r = 0; r < 9; r++) for (let i = 0; i < 13; i++) if ((r * 5 + i * 3) % 4 !== 1) k.line((i - 6) * .78 + (r % 2) * .39, -3.6 + r * .72, .62, .54, (r + i) % 3 ? '#8a5046' : '#94594a'); // paving
    k.far(box(60, 7, .4), '#5a2440', [0, 3.5, -13]); for (let i = 0; i < 15; i++) { const h = 4.6 + (i * 5 % 4) * .8, x = (i - 7) * 3.5; k.far(box(3.3, h, 1.4), i % 2 ? '#6a2c44' : '#502048', [x, h / 2, -12]); k.far(box(3.6, .2, 1.8), '#8a4a3a', [x, h, -11.9]); for (const s of [-.8, .8]) k.lit(box(.7, .8, .05), (i + s > 5) ^ (i % 3 === 0) ? '#a8642f' : '#3a1a3a', [x + s, h - 1.1, -11.25]); }
    const stall = (x, z, w, c1, c2, wall) => { // counter, posts, striped awning
      k.put(box(w, 1, .8), wall, [x, .5, z]).put(box(w + .16, .1, 1), '#b07a48', [x, 1.04, z]).far(box(w, 2.6, .1), '#4a2038', [x, 1.3, z - 1.3]); for (const s of [-1, 1]) k.far(box(.1, 2.7, .1), '#7a4a34', [x + s * (w / 2 - .06), 1.35, z + .42]); const n = Math.round(w / .42), q = w / n;
      for (let i = 0; i < n; i++) { const px = x - w / 2 + q * (i + .5), c = i % 2 ? c1 : c2; k.far(box(q, .07, 1.7), c, [px, 2.86, z - .1], 1, [.3, 0, 0]); k.far(tube(q / 2, q / 2, .07, 12), c, [px, 2.6, z + .72], 1, [Math.PI / 2, 0, 0]); } k.put(box(w, .06, .06), '#7a4a34', [x, 2.65, z + .68]);
    };
    stall(-2.75, -5.7, 2.7, '#c8483f', '#dcc89a', '#8a3a3a'); stall(2.8, -5.7, 2.7, '#3f8a72', '#dcc89a', '#2f6058'); stall(-7, -5.4, 3.4, '#c88a3a', '#dcc89a', '#7a4a34'); stall(7, -5.4, 3.4, '#8a4a9a', '#dcc89a', '#5a3068'); stall(-12, -5.8, 3.4, '#3f8a72', '#dcc89a', '#2f6058'); stall(12, -5.8, 3.4, '#c8483f', '#dcc89a', '#8a3a3a');
    k.sign([-2.75, .52, -5.28], 2.3, .74, (x, w, h) => text(x, w, h, ['HOT SOUP', 'COLD FEET'], { col: '#ecc66a', edge: '#5a1f28' })).sign([2.8, .52, -5.28], 2.3, .74, (x, w, h) => text(x, w, h, ['FRESH FISH', 'HE WAS RUDE'], { col: '#cfe6c0', edge: '#1f3f40' })).sign([-7, .52, -4.98], 2.8, .7, (x, w, h) => text(x, w, h, 'BUNS OF STEEL', { col: '#f0d8a0', edge: '#4a2a20' }), { px: 60 }).sign([7, .52, -4.98], 2.8, .7, (x, w, h) => text(x, w, h, 'USED TEETH', { col: '#f0d8f0', edge: '#3a1a48' }), { px: 60 });
    // soup and fish
    k.put(tube(.36, .3, .42, 14), '#8a90a0', [-1.95, 1.3, -5.6]); k.far(tube(.31, .31, .03, 14), '#c8783a', [-1.95, 1.51, -5.6]); k.steamAt(-1.95, 1.5, -5.6, 6, .8); for (let i = 0; i < 4; i++) { k.put(ball(.13, 10, 7), '#e0cfae', [-3.65 + i * .3, 1.2, -5.5], [1, .8, 1]); }
    for (const [x, r] of [[2, .2], [2.65, -.1], [3.3, .15]]) { k.put(ball(.24, 12, 8), '#6a9ab0', [x, 1.24, -5.45], [1.15, .55, .5], [0, 0, r]); k.put(new THREE.ConeGeometry(.14, .2, 4), '#6a9ab0', [x + .33, 1.26 + r * .3, -5.45], [1, 1, .4], [0, 0, 1.57]); k.far(ball(.05, 8, 6), '#fff4dc', [x - .17, 1.29, -5.32]).far(ball(.024, 6, 5), '#1c0f2e', [x - .17, 1.29, -5.27]); }
    // strings of lanterns
    [[-3.9, 0, -4.6, 4.25, 3], [0, 3.9, -4.6, 4.25, 3], [-6, 6, -8, 4.9, 9], [-14, -4.5, -6, 4.4, 7], [4.5, 14, -6, 4.4, 7]].forEach(([x0, x1, z, y, n], q) => { for (let i = 0; i < n; i++) { const u = (i + .5) / n, x = x0 + (x1 - x0) * u, h = y - Math.sin(u * Math.PI) * .42, c = ['#d8503a', '#d89a3a', '#c85a7a'][(i + q) % 3], s = z > -5 ? 1 : .85; k.lit(ball(.23, 12, 8), c, [x, h, z], [s, s * 1.12, s]); k.far(tube(.11, .11, .07, 8), '#5a2a28', [x, h + .27 * s, z]).far(tube(.11, .11, .07, 8), '#5a2a28', [x, h - .27 * s, z]); k.glow(x, h, z + .1, 1.35, 1.35, '#8a3a18', { blink: i + .2 }); k.far(box((x1 - x0) / n * 1.03, .025, .025), '#7a4a4a', [x, h + .34, z], 1, [0, 0, -Math.cos(u * Math.PI) * .42 * Math.PI / (x1 - x0)]); } });
    // the vendors wear paper hats, the customers do not
    const hat = [[tube(.2, .24, .16, 8), '#ffffff', [0, .74, 0]]]; k.fans([[-3.4, .35, -6.35], [-2.55, .35, -6.4], [2.3, .35, -6.4], [3.35, .35, -6.35], [-7.6, .35, -6.1], [-6.4, .35, -6.1], [6.5, .35, -6.1], [7.7, .35, -6.1]], { cols: ['#fff4dc', '#ffd9a0'], extra: hat, mix: .35 });
    k.fans([...k.row(3, -.95, .95, 0, -7.2), ...k.row(4, -1.6, 1.7, 0, -8.6), [-1.1, 0, -6], [1.15, 0, -6], [-4.6, 0, -5.2], [4.6, 0, -5.2], [-9.3, 0, -5], [9.3, 0, -5], ...k.row(5, 4.6, 10, .2, -8, .3), ...k.row(5, -4.6, -10, .2, -8, .3)]);
    const moth = k.own([-1, 1].map(s => k.piece(box(.12, .02, .1), '#e8d8b0', [s * .07, 0, 0], 1, [0, 0, s * .4], 0)), { ink: false }); return t => { moth.position.set(1.95 + Math.cos(t * 2.3) * .4, 3.95 + Math.sin(t * 3.1) * .25, -4.3 + Math.sin(t * 1.7) * .2); moth.scale.y = Math.cos(t * 26) * 3; };
  },
};
