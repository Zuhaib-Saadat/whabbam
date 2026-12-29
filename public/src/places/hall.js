// The gym: only for exercises, lessons and sparring, so it has no boxers and is not among the choices.
import { THREE, box, tube, ball, text } from './kit.js';
export default {
  id: 'hall', name: 'THE GYM', gym: true, sky: ['#4a5a72', '#6a7a88', '#4a4a62'], haze: '#4a4a68', dull: .24, fanMix: .4,
  light: { sky: '#fff8ea', ground: '#9a7a6a', power: 1.95, sun: '#fffaf0', sunPower: 2, from: [-2, 7, 4] },
  build(k) {
    k.floor('#a5784f', { pool: '#bd8c5a', size: 6, edge: '#6a5058' }); for (let i = -14; i <= 14; i++) k.line(i * .55, -.4, .025, 8, '#8d6343'); k.disc(0, .2, 0, 2.05, '#4f86a0').disc(0, .2, 1.95, 2.12, '#e0dcc8'); k.line(0, -3.2, 24, .08, '#b85a4a').line(-3.1, 0, .08, 9, '#d8c060').line(3.1, 0, .08, 9, '#d8c060');
    k.far(box(60, 6.6, .3), '#a8a890', [0, 3.3, -7.6]).far(box(60, 1.5, .34), '#5a8a88', [0, .75, -7.58]).far(box(60, .1, .4), '#d8cfae', [0, 1.52, -7.56]); for (const x of [-7.4, 0, 7.4, -13, 13]) { k.put(box(3.8, 1.3, .12), '#e0dcc8', [x, 5.2, -7.45]); for (const s of [-1.22, 0, 1.22]) k.lit(box(1.1, 1.05, .1), '#a9c4c0', [x + s, 5.2, -7.4]); }
    // wall bars, posters, lockers
    for (const x of [-4.6, 4.7, -11, 11]) { for (const s of [-.85, 0, .85]) k.far(box(.1, 3.2, .16), '#a8764a', [x + s, 1.7, -7.3]); for (let i = 0; i < 11; i++) k.far(tube(.04, .04, 1.75, 6), '#c89a62', [x, .4 + i * .29, -7.18], 1, [0, 0, Math.PI / 2]); }
    k.sign([-1.72, 3.42, -7.38], 1.3, 1.25, (x, w, h) => text(x, w, h, ['SWEAT', 'NOW,', 'NAP', 'LATER'], { back: '#c8a050', col: '#4a2a3a', frame: '#e8e0c8' })); k.sign([1.72, 3.42, -7.38], 1.3, 1.25, (x, w, h) => text(x, w, h, ['PAIN IS', 'JUST', 'LOUD', 'TICKLING'], { back: '#b8625a', col: '#f8ecd0', frame: '#e8e0c8' }));
    for (let i = 0; i < 5; i++) k.put(box(.62, 1.9, .5), i % 2 ? '#5f7f9a' : '#6f8fa8', [6.6 + i * .66, .95, -7]).far(box(.3, .05, .03), '#3a4a5a', [6.6 + i * .66, 1.55, -6.73]); k.put(box(3.4, .12, .5), '#a8764a', [-7.4, .5, -6.4]).put(box(5, .12, .55), '#a8764a', [0, .5, -6.6]); for (const x of [-2.2, 0, 2.2, -8.8, -6]) k.far(box(.1, .5, .4), '#5a5a6a', [x, .25, -6.55]);
    for (const [x, z] of [[-3.4, -4.7], [5.4, -5]]) { k.far(tube(.05, .05, .9, 8), '#8a8a90', [x, .5, z]).put(tube(.3, .34, .12, 12), '#5a5a6a', [x, .06, z]).put(ball(.27, 14, 10), '#b85a4a', [x, 1.2, z]); } for (let i = 0; i < 3; i++) k.put(box(1.6, .16, .9), ['#6a9a7a', '#b85a4a', '#6a8ab0'][i], [3.4, .1 + i * .17, -5.2], 1, [0, .1 - i * .08, 0]);
    k.far(box(60, .25, .3), '#6a6a7a', [0, 5.9, -5.4]); const bag = (x, c) => { const b = k.own([k.piece(tube(.02, .02, 2.5, 5), '#4a4a58', [0, -1.25, 0], 1, undefined, -5), k.piece(tube(.3, .3, 1.4, 14), c, [0, -3.15, 0], 1, undefined, -5), k.piece(ball(.3, 14, 8), c, [0, -3.85, 0], [1, .5, 1], undefined, -5), k.piece(ball(.3, 14, 8), c, [0, -2.45, 0], [1, .5, 1], undefined, -5), k.piece(tube(.31, .31, .14, 14), '#e0dcc8', [0, -2.8, 0], 1, undefined, -5)]); b.position.set(x, 5.9, -5.4); return b; }, bags = [bag(-2.4, '#a8483f'), bag(2.4, '#4a6a98')];
    k.fans([[-1.5, .5, -6.6], [-.7, .5, -6.6], [.75, .5, -6.6], [1.5, .5, -6.6], [-8.4, .5, -6.4], [-7.2, .5, -6.4], [-6.3, .5, -6.4], [4.1, .55, -5.2]], { extra: [[tube(.255, .255, .09, 10), '#ff6b6b', [0, .6, 0]]] }); // sweatbands
    return (t, dt, joy) => bags.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.7 + i * 2) * (.05 + joy * .09); b.rotation.x = Math.sin(t * 1.3 + i) * .04; });
  },
};
