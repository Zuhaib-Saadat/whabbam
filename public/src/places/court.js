// A street basketball court: the fight is on the key, the crowd behind the fence, and somebody still wants their ball back.
import { THREE, box, tube, ball, text } from './kit.js';
export default {
  id: 'court', name: 'STREET COURT', boxers: ['nana', 'roo'], sky: ['#1f5f78', '#3f8f8c .35', '#a9b878 .6', '#3a6a70'], haze: '#2a5a68', dull: .24, fanMix: .52,
  light: { sky: '#eafff4', ground: '#3f7a9a', power: 1.9, sun: '#fff6cf', sunPower: 2.1, from: [-3, 6, 4] },
  build(k) {
    const W = '#dfe8d8'; k.floor('#2f6f86', { pool: '#3f93a4', size: 6, edge: '#2a5260' }); k.line(0, -.7, 3.7, 6, '#b8603f'); for (const s of [-1, 1]) k.line(s * 1.85, -.7, .1, 6, W); k.line(0, 2.3, 3.8, .1, W); k.disc(0, 2.3, 1.2, 1.3, W).disc(0, 2.3, 0, 1.2, '#cf7a4c'); k.line(0, -3.7, 30, .1, W); k.mark(new THREE.RingGeometry(5.6, 5.72, 48, 1, Math.PI, Math.PI), W, 0, -2.4);
    // the wall behind with its picture, then the fence
    k.far(box(60, 3.6, .4), '#7a8a72', [0, 1.8, -9.4]).far(box(60, .25, .6), '#56705f', [0, 3.7, -9.4]); k.sign([0, 2, -9.15], 8.4, 2.9, (x, w, h) => { x.fillStyle = '#3f7f86'; x.fillRect(0, 0, w, h); x.fillStyle = '#c07a48'; x.beginPath(); x.arc(w * .1, h * .6, h * .36, 0, 7); x.arc(w * .9, h * .6, h * .36, 0, 7); x.fill(); x.fillStyle = '#4f97a0'; for (let i = 0; i < 9; i++) x.fillRect(i * w / 8, 0, w / 24, h); text(x, w, h, ['DRIBBLE', 'OR DUCK'], { col: '#e0c860', edge: '#2a3f5a', pad: .06 }); }, { px: 58 });
    for (let i = 0; i < 17; i++) { const h = 5 + (i * 7 % 5) * .9, x = (i - 8) * 3.4; k.far(box(3.1, h, 2), i % 2 ? '#5f8f84' : '#4f7a86', [x, h / 2, -15]); for (let j = 0; j < 4; j++) k.lit(box(.5, .6, .05), (i + j) % 3 ? '#3f6470' : '#b8a860', [x + (j % 2 ? .7 : -.7), h - .8 - (j >> 1) * 1.1, -13.97]); }
    const net = (x0, x1, h) => { const c = '#5f8a8c', s = .42; for (let x = x0 - h; x < x1; x += s) for (const d of [1, -1]) { const a = Math.max(x, x0), b = Math.min(x + h, x1), n = b - a; if (n <= .05) continue; const y = (a + b) / 2 - x; k.lit(new THREE.PlaneGeometry(n * 1.414, .022), c, [(a + b) / 2, d > 0 ? y : h - y, -5.2], 1, [0, 0, d * Math.PI / 4]); } }; net(-6.3, 6.3, 3.15);
    for (let i = -7; i <= 7; i++) k.put(tube(.055, .055, 3.3, 8), '#8fa8a0', [i * 2.1, 1.65, -5.2]); for (const y of [.06, 3.2]) k.put(tube(.045, .045, 30, 6), '#8fa8a0', [0, y, -5.2], 1, [0, 0, Math.PI / 2]);
    // the hoop; its net hangs in the wind
    k.put(tube(.09, .11, 3.6, 10), '#4a5f78', [2.55, 1.8, -4.7]); k.put(box(.1, .1, .8), '#4a5f78', [2.2, 3.55, -4.5], 1, [0, .9, 0]); k.put(box(1.7, 1.1, .1), '#cfd8c8', [1.85, 3.75, -4.3]); k.far(box(.62, .06, .04), '#b8503f', [1.85, 3.85, -4.23]).far(box(.62, .06, .04), '#b8503f', [1.85, 3.45, -4.23]); for (const s of [-1, 1]) k.far(box(.06, .44, .04), '#b8503f', [1.85 + s * .3, 3.65, -4.23]);
    k.put(new THREE.TorusGeometry(.27, .035, 6, 18), '#e0703a', [1.85, 3.32, -3.92], 1, [Math.PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283; k.far(box(.025, .45, .025), '#e8ecdc', [1.85 + Math.cos(a) * .2, 3.08, -3.92 + Math.sin(a) * .2], 1, [Math.sin(a) * -.25, 0, Math.cos(a) * -.25], .08); }
    k.sign([-1.95, 2.45, -5.1], 1.3, .9, (x, w, h) => text(x, w, h, ['NO BALL', 'GAMES'], { back: '#c8c49a', col: '#3a5a5a', frame: '#a8503f' }), { r: [0, 0, -.05] }); // of all places
    k.put(box(3, .12, .5), '#a8764a', [-6, .5, -4.4]).put(box(3, .12, .5), '#a8764a', [6.4, .5, -4.4]); for (const x of [-7.2, -4.8, 5.2, 7.6]) k.far(box(.12, .5, .4), '#4a5f68', [x, .25, -4.4]);
    for (const x of [-2.7, 5.2, -9, 11]) { k.far(tube(.06, .09, 6, 8), '#4a6a70', [x, 3, -8.6]); k.put(box(1.1, .4, .3), '#5f7f80', [x, 6, -8.6]); } for (const [x, y] of [[-8, 1.4], [8, 1.2], [-12, 1.5], [12, 1.4]]) k.put(ball(1.5, 12, 8), '#5f9058', [x, y + 1, -11], [1.2, 1, 1], undefined, .1);
    const b = k.own([k.piece(ball(.24, 16, 12), '#d8763a', [0, 0, 0], 1, undefined, -4), ...[0, Math.PI / 2].map(r => k.piece(new THREE.TorusGeometry(.242, .014, 5, 24), '#3a2030', [0, 0, 0], 1, [0, r, 0], -4))]);
    k.fans([...k.row(5, -4.4, -1.05, 0, -6), ...k.row(4, 1.15, 4.5, 0, -6), ...k.row(4, -3.6, -.6, .25, -7), ...k.row(4, .5, 3.6, .25, -7), [-3.4, 3.35, -5.2], [3.5, 3.35, -5.2], [-6.6, .55, -4.4], [-5.5, .55, -4.4], [5.8, .55, -4.4], [7, .55, -4.4], ...k.row(9, 5.4, 14, 0, -6.4, .4), ...k.row(9, -5.4, -14, 0, -6.4, .4)]);
    return t => { const u = t * .75 % 6, n = Math.floor(u), f = u % 1; b.position.set(n < 5 ? -2 - Math.sin(u * 1.3) * .35 : -2 - Math.sin(6.5) * .35, .26 + 4 * f * (1 - f) * (n < 5 ? 1.1 : 1.9), -4.2); b.rotation.set(t * 3, 0, t * 2); };
  },
};
