// An underground station: tiles, one lamp that has been broken for years, and a train that never stops here.
import { THREE, box, tube, ball, text } from './kit.js';
export default {
  id: 'metro', name: 'UNDERGROUND', boxers: ['maestro', 'express'], sky: ['#0c1a22', '#16303a .5', '#0c1a22'], haze: '#10272e', dull: .2, fanMix: .52,
  light: { sky: '#e9fff4', ground: '#3a7a78', power: 1.85, sun: '#f0fff0', sunPower: 2, from: [1.5, 7, 4] },
  build(k) {
    k.floor('#4f6f6a', { pool: '#94aa98', size: 5.2, edge: '#1f3a3e' }); for (let i = -9; i <= 9; i++) k.line(i * 1.15, -.6, .03, 7, '#54706a'); for (let i = 0; i < 7; i++) k.line(0, -3.6 + i * 1.15, 22, .03, '#54706a');
    k.line(0, -4.15, 60, .5, '#c0a040'); for (let i = -16; i <= 16; i++) k.disc(i * .4, -4.15, 0, .09, '#8a7030');
    // the pit, the wall behind it, the roof above (never over the camera)
    k.lit(box(60, .02, 4.4), '#0d1c22', [0, .012, -6.65]); for (const z of [-5.6, -7.2]) k.lit(box(60, .03, .1), '#5f7f80', [0, .03, z]); for (let i = -14; i <= 14; i++) k.lit(box(.3, .02, 2.4), '#1d3236', [i * 1.1, .02, -6.4]);
    k.far(box(60, 5.4, .3), '#8fae9c', [0, 2.7, -9]); k.far(box(60, .5, .32), '#2f7a6a', [0, 1.05, -8.98]).far(box(60, .16, .32), '#c0a040', [0, 1.45, -8.97]); for (let i = -26; i <= 26; i++) k.far(box(.035, 5.4, .02), '#6a8a80', [i * .75, 2.7, -8.84]); for (let i = 0; i < 9; i++) k.far(box(40, .03, .02), '#6a8a80', [0, .4 + i * .55, -8.84]);
    k.far(box(60, .4, 6), '#2f4a50', [0, 5.6, -7.2]).far(box(60, .5, .4), '#3f6a68', [0, 5.3, -4.3]); for (const [x, bad] of [[0, 0], [-4.4, 1], [4.4, 0], [8.8, 0], [-8.8, 0], [13.2, 1], [-13.2, 0]]) { k.lit(box(2.2, .1, .3), '#d8f0d0', [x, 4.98, -4.4], 1, [0, 0, 0], bad ? 2.8 : 0); k.glow(x, 4.9, -4.2, 4, 1.7, '#5a8a6a', { blink: bad ? 2.8 : 0 }); k.glow(x, 4.9, -4.3, 3.4, 4.2, '#2a4a3a', { beam: true, blink: bad ? 2.8 : 0 }); }
    for (const x of [-2.15, 2.15, -7.4, 7.4, -12, 12]) { k.put(tube(.2, .2, 5, 12), '#2f7a68', [x, 2.5, -4.75]).put(tube(.32, .32, .3, 12), '#1f5a52', [x, .15, -4.75]).put(tube(.36, .22, .4, 12), '#1f5a52', [x, 4.85, -4.75]); }
    const name = (x, w, h) => { x.fillStyle = '#c84a48'; x.beginPath(); x.arc(w / 2, h / 2, h * .48, 0, 7); x.fill(); x.fillStyle = '#d8e0c8'; x.beginPath(); x.arc(w / 2, h / 2, h * .32, 0, 7); x.fill(); x.fillStyle = '#28406a'; x.fillRect(0, h * .34, w, h * .32); x.save(); x.translate(0, h * .34); text(x, w, h * .32, 'KNOCKOUT STREET', { col: '#f0f0dc', pad: .08 }); x.restore(); };
    for (const x of [-1.75, 8.6, -10.4]) k.sign([x, 3.35, -8.8], 2.4, 1.5, name); k.sign([2.15, 2.75, -8.8], 1.35, 1.9, (x, w, h) => { text(x, w, h, ['LOST:', 'ONE', 'TOOTH'], { back: '#c8a85a', col: '#3a2a48', frame: '#3a4a50' }); }); k.sign([5, 2.8, -8.8], 1.9, 1.9, (x, w, h) => text(x, w, h, ['NEXT', 'TRAIN:', 'NEVER'], { back: '#20383e', col: '#e8b850', frame: '#0c1a22' }), { px: 60 }); k.sign([-5.6, 2.75, -8.8], 1.5, 1.9, (x, w, h) => text(x, w, h, ['LEARN', 'TO', 'DUCK'], { back: '#8a5a8a', col: '#f0e0c0', frame: '#3a4a50' }), { px: 60 });
    // the clock has gone home
    k.far(box(.06, .7, .06), '#1f3a3e', [1.35, 4.7, -4.6]).put(tube(.42, .42, .16, 20), '#1f3a3e', [1.35, 4.1, -4.6], 1, [Math.PI / 2, 0, 0]).lit(tube(.35, .35, .17, 20), '#c8d8b8', [1.35, 4.1, -4.59], 1, [Math.PI / 2, 0, 0]).lit(box(.05, .27, .02), '#1f3a3e', [1.35, 4.21, -4.49]).lit(box(.2, .05, .02), '#1f3a3e', [1.43, 4.1, -4.49]);
    // the train, with everybody pressed against the windows
    const list = [], bit = (g, c, p, s, r) => list.push(k.piece(g, c, p, s, r, -6.4)), N = 3, L = 8.4; for (let c = 0; c < N; c++) { const x = (c - 1) * L; bit(box(L - .25, 2.5, 2), '#a8483f', [x, 1.75, 0]); bit(box(L - .23, .3, 2.02), '#d8c890', [x, 1.05, 0]); bit(box(L - .5, .2, 1.7), '#6a7a80', [x, 3.08, 0]); bit(box(L - .6, .5, 1.6), '#16262c', [x, .4, 0]); for (let i = 0; i < 5; i++) { const w = x + (i - 2) * 1.55; bit(box(1.15, .95, .04), '#e0c878', [w, 2.15, 1.01]); if ((c + i) % 4) { bit(ball(.25, 8, 6), ['#c87a6a', '#6a8ac0', '#c8a050', '#7ab090'][(c * 5 + i) % 4], [w + .1, 1.98, 1.05], [1, 1.2, .3]); } } } for (const s of [-1, 1]) bit(ball(.16, 8, 6), '#fff4c0', [s * (N * L / 2 - .08), .95, .5]);
    const train = k.own(list); train.visible = false;
    k.fans([[-1.5, 0, -5], [-3.3, 0, -4.9], [-4.1, 0, -5], [1.5, 0, -5], [3.3, 0, -4.95], [4.1, 0, -5], ...k.row(4, -5.2, -9.5, 0, -4.9, .1), ...k.row(4, 5.2, 9.5, 0, -4.9, .1), ...k.row(3, -10.6, -14, 0, -4.9), ...k.row(3, 10.6, 14, 0, -4.9)]);
    return (t, dt, joy) => { const u = (t + 9) % 15, on = u < 2.9; train.visible = on; if (on) train.position.set(-46 + u * 32, .03 + Math.abs(Math.sin(t * 24)) * .03, -6.6); }; // it comes every quarter of a minute
  },
};
