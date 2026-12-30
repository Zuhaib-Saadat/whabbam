// How the speed bag looks: a little ball with a temper under a wooden board, right in front of his nose (the rules are Speed in workouts.js).
import * as THREE from 'three';
import { toy, paint as P, ball, tube, ring, box } from './toy.js';
import { clamp } from './motion.js';
import { flat, front, ready, posed, tall, lay, clear } from './gymkit.js';
import { SPEED } from './workouts.js';
const { PI, sin, cos, max, min } = Math, Z = 1.68, V = new THREE.Vector3(), INK = '#1c0f2e', LEN = .5, FAR = 1.1, SIDES = ['left', 'right'], sign = s => s === 'left' ? -1 : 1;
let kit = null, met = 1, Y = 2.7, head = 2, fist = null, fistT = 9, loose = -1, bonked = false, angry = 0, turn = 0;
function build() {
  const group = new THREE.Group(), wood = '#a8764a', dark = '#7a5236', board = toy([P(tube(.54, .54, .09, 30), wood, [0, .05, 0]), P(tube(.48, .48, .1, 30), '#c9945c', [0, .04, 0]), P(tube(.035, .035, 3.4, 8), '#8a8a9a', [0, 1.75, 0]), ...[-1, 1].map(s => P(box(.05, .62, .05), dark, [s * .22, .32, 0], 1, [0, 0, s * .62])), P(ball(.06, 12, 8), '#c9c9d6', [0, -.03, 0])]); group.add(board);
  const pivot = new THREE.Group(), R = '#ff4b4b', bag = toy([P(tube(.02, .02, .2, 6), '#c9c9d6', [0, -.12, 0]), P(ball(.245, 22, 16), R, [0, -LEN, 0], [1, 1.12, 1]), P(tube(.07, .2, .22, 18), R, [0, -LEN + .28, 0]), P(tube(.075, .085, .06, 14), '#fff4dc', [0, -LEN + .39, 0]), P(ring(.247, .014, PI * 2, 28), '#fff4dc', [0, -LEN - .06, 0], 1, [PI / 2, 0, 0])]);
  const eye = s => [P(ball(.062, 12, 9), '#fff', [s * .085, -LEN + .05, .215], [1, 1.15, .5]), P(ball(.03, 8, 6), INK, [s * .078, -LEN + .04, .248], [1, 1.1, .5])], face = l => { const m = toy(l, { ink: 0 }); pivot.add(m); return m; }, cross = s => [-1, 1].map(k => P(box(.13, .03, .02), INK, [s * .09, -LEN + .05, .24], 1, [0, 0, k * .78]));
  const mad = face([...eye(-1), ...eye(1), ...[-1, 1].map(s => P(box(.13, .032, .03), INK, [s * .09, -LEN + .135, .225], 1, [0, 0, s * .4])), P(ring(.05, .015, PI, 10), INK, [0, -LEN - .12, .225])]), dizzy = face([...cross(-1), ...cross(1), P(ball(.04, 10, 8), INK, [0, -LEN - .1, .225], [1.2, 1, .5])]); pivot.add(bag); group.add(pivot);
  const spots = SIDES.map(s => { const h = new THREE.Group(), base = flat(new THREE.RingGeometry(.3, .335, 36), '#fff4dc', 0, .35), close = flat(new THREE.RingGeometry(.31, .37, 36), '#ffd23f', 1); h.add(base, close); h.base = base; h.close = close; group.add(h); return h; }); return { group, board, pivot, mad, dizzy, spots };
}
export default {
  face: PI,
  open(g) { kit ||= build(); lay(g, kit); head = tall(g.me); Y = max(2.02, head - .2); }, close() { clear(kit); },
  start() { fist = null; fistT = 9; loose = -1; bonked = false; angry = 0; turn = 0; },
  view(g, at, to, low, free) { front(g, at, to, low, free, max(Y + .3, head + .1), .95); },
  step(g, w, dt) {
    const me = g.me, S = me.S, K = kit, k = me.root.scale.y || 1, W = S.wide, out = w.out !== null; let mood = 'angry', stars = null; ready(me, dt); fistT += dt; angry = max(0, angry - dt);
    K.board.position.set(0, Y, Z); K.board.rotation.z = fistT < .12 ? (Math.random() - .5) * .03 : 0; const P0 = K.pivot;
    if (loose >= 0) { // it has torn itself off: up, round the room, and down on his head
      loose += dt; const u = clamp(loose / 1.25); P0.position.set(sin(u * 9) * .95 * (1 - u), Y - .02 - .08 * u + sin(u * PI) * .9 - u * (Y - head - LEN - .22), Z - u * (Z - 1.05)); P0.rotation.set(0, 0, w.ball * FAR * (1 - u) + u * PI * 6.154 * (1 - u * .35)); /* twice round, so that it lands the right way up */ if (u >= 1) { P0.rotation.z = 0; P0.position.y += Math.abs(sin((loose - 1.25) * 9)) * .3 * max(0, 1 - (loose - 1.25) * 1.6); if (!bonked) { bonked = true; me.head.kick([0, -2.4, 0], [0, 0, 3], [3, -4, 3]); me.world(me.head, V); V.y += .5; g.fx.pop(V, .7, '#ffd23f'); if (!this.demo) { g.sfx('speedBonk'); g.buzz(30); } } }
    } else { P0.position.set(0, Y - .02, Z); P0.rotation.set(0, 0, w.ball * FAR); }
    K.dizzy.visible = loose >= 0 || fistT < .1; K.mad.visible = !K.dizzy.visible;
    for (const [i, s] of SIDES.entries()) { const h = K.spots[i], b = w.beat, on = loose < 0 && !out && !w.wait && b.side === s && w.i < w.plan.length, left = w.due - w.t, reach = min(b.P, .5), near = clamp(left / reach); h.visible = loose < 0; h.position.set(sign(s) * sin(FAR) * LEN * 1.02, Y - cos(FAR) * LEN - .02, Z + .1); h.base.material.opacity = on ? .95 : .25; h.base.material.color.set(on ? '#ffd23f' : '#fff4dc'); h.close.visible = on && left < reach && !w.spent; if (h.close.visible) { h.close.scale.setScalar(1 + near * .8); h.close.material.color.set(left < SPEED.sharp ? '#3ddbb4' : '#ffd23f'); h.close.material.opacity = 1 - near * .5; } }
    // ---- he: two gloves going round each other, and one of them out whenever you say so. On the screen left is his right
    const a = me.t * 13, o = me.stand(me.t * 1.3, { nod: -.16, twist: fistT < .16 ? -sign(fist) * .3 : 0, roll: fistT < .16 ? sign(fist) * -.08 : 0 });
    if (out) { const t = w.t - w.out; me.stand(0, { x: sin(t * 3) * .1, roll: sin(t * 3) * .12, nod: .12 }); me.glove('left', [-.5 * W, .5 + S.lift, -.1]); me.glove('right', [.5 * W, .5 + S.lift, -.1]); mood = t < .4 ? 'ouch' : 'dizzy'; if (t > .3) stars = true; }
    else if (loose >= 0) { me.glove('left', [-.45 * W, bonked ? 1.5 : .8, -.2]); me.glove('right', [.45 * W, bonked ? 1.5 : .8, -.2]); mood = bonked ? 'ouch' : 'shock'; if (loose > 1.25 + .45) mood = 'glee'; }
    else for (const s of [-1, 1]) { const hand = s < 0 ? 'left' : 'right', mine = fist && (sign(fist) < 0 ? 'right' : 'left') === hand && fistT < .15, q = me.gloves[hand], r = w.wait ? .01 : .07; if (mine) { q.k = 1500; q.damp = 52; me.glove(hand, [-sin(met * FAR) * LEN * .81 / k, (Y - cos(met * FAR) * LEN) / k, -(Z - 1.05 - .12) / k]); q.to[6] = q.to[7] = q.to[8] = 1.2; } else me.glove(hand, [s * .27 * W + o.x, 1.18 + S.lift + sin(a + (s > 0 ? PI : 0)) * r, -.42 + cos(a + (s > 0 ? PI : 0)) * r]); }
    if (w.wait) mood = 'glee'; posed(me, mood, dt); return stars && me.world(me.head, V);
  },
  hear(g, e, w) {
    const { fx, me } = g, demo = this.demo, at = (s, b = sign(s)) => V.set(sin(b * FAR) * LEN, Y - cos(b * FAR) * LEN, Z + .15), say = (s, t, c = '#ff9a8a', n = 27) => { if (demo) return; const [x, y] = g.at(at(s)); g.hud.pop(x, y + 66, t, c, n); };
    if (e.type === 'tap') { fist = e.side; fistT = 0; met = e.ball; at(e.side, met); /* his glove goes to where the ball is, not to where it should be */ fx.pop(V, e.sharp ? .42 : .3, e.sharp ? '#3ddbb4' : '#ffd23f'); if (demo) return; g.sfx('speedTap', e); g.buzz(e.sharp ? 12 : 7); fx.shake = max(fx.shake, .08); if (e.run % 10 === 0 && !e.last) { const [x, y] = g.at(V.set(0, Y - LEN * 2.1, Z)); g.hud.pop(x, y, e.run + ' IN A ROW!', '#3ddbb4', 30); } }
    else if (e.type === 'swing') { fist = e.side; fistT = 0; met = sign(e.side); if (!demo) g.sfx('punch', 'jab'); }
    else if (e.type === 'gone') { me.head.kick([0, .3, 1.8], [5, 0, sign(e.side) * 5], [1.5, -1.5, 1.5]); fx.pop(me.world(me.head, V), .5, '#ff4b4b'); if (demo) return; g.sfx('speedGone'); g.buzz([20, 40, 20]); fx.shake = .35; say(e.side, e.wrong ? 'OTHER SIDE!' : e.early ? 'TOO EARLY!' : 'TOO LATE!'); } // it comes back at him
    else if (e.type === 'verse' && !demo) { g.hud.word('FASTER NOW!', '', '#ffd23f', 1, 'high'); g.joy(.6); }
    else if (e.type === 'loose') { loose = 0; if (demo) return; g.sfx('speedLoose'); fx.shake = .6; g.joy(1); g.hud.word('THERE IT GOES!', '', '#ffd23f', 1.4, 'high'); }
  },
};
