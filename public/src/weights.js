// How the weights look: a bar with ever sillier things on it, how much it costs him, and a scale at his feet (the rules are Weights in workouts.js).
import * as THREE from 'three';
import { toy, paint as P, ball, tube, ring, box, cone } from './toy.js';
import { ease, clamp, mix } from './motion.js';
import { flat, front, ready, posed, tall, lay, clear } from './gymkit.js';
import { LIFT } from './workouts.js';
const { PI, sin, max, min, abs } = Math, V = new THREE.Vector3(), INK = '#1c0f2e', FLOOR = .36, HIPS = .52, CHEST = 1.12, WIDE = 1.9, ACROSS = [0, 0, PI / 2], X = .92;
let kit = null, top = 2.2, y = FLOOR, tilt = 0, back = 0, heave = 0, foot = 1, from = 1, told = -1, fell = 9, load = 0, thud = false, panel = 0;
const NAMES = ['PLATES', 'TYRES', 'CHEESE', 'MELONS', 'BATHTUBS'];
function build() {
  const group = new THREE.Group(), bar = new THREE.Group(), both = f => [-1, 1].flatMap(s => f(s)), stick = () => [P(tube(.032, .032, 2.3, 10), '#c9c9d6', [0, 0, 0], 1, ACROSS), ...both(s => [P(tube(.06, .06, .07, 12), '#8a8a9a', [s * .56, 0, 0], 1, ACROSS)])];
  const loads = [
    both(s => [P(tube(.33, .33, .1, 26), '#ff4b4b', [s * (X - .09), 0, 0], 1, ACROSS), P(tube(.25, .25, .1, 24), '#ffd23f', [s * (X + .03), 0, 0], 1, ACROSS), P(tube(.17, .17, .1, 20), '#3d6bff', [s * (X + .14), 0, 0], 1, ACROSS)]),
    both(s => [P(ring(.25, .115, PI * 2, 26), '#3a3a4a', [s * X, 0, 0], 1, [0, PI / 2, 0]), P(tube(.16, .16, .13, 18), '#c9c9d6', [s * X, 0, 0], 1, ACROSS), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => P(box(.2, .05, .06), '#5a5a6e', [s * X, sin(i * PI / 4) * .355, Math.cos(i * PI / 4) * .355], 1, [-i * PI / 4, 0, 0]))]),
    both(s => [P(tube(.36, .36, .26, 28), '#ffc93f', [s * X, 0, 0], 1, ACROSS), P(tube(.365, .365, .05, 28), '#ff9f1c', [s * (X - .11), 0, 0], 1, ACROSS), ...[[.14, .33], [-.08, .35], [.02, .34], [-.2, .29]].map(([a, z], i) => P(ball(.05 + i % 2 * .02, 10, 8), '#d98f1f', [s * X + (i - 1.5) * .05, a, z * .98], [1, 1, .5])), ...[[.16, .1], [-.12, .17], [-.05, -.17]].map(([a, z]) => P(ball(.055, 10, 8), '#d98f1f', [s * (X + .13), a, z], [.4, 1, 1]))]),
    both(s => [P(ball(.37, 26, 18), '#4fb65a', [s * X, 0, 0], [1.12, 1, 1]), ...[0, 1, 2, 3].map(i => P(ring(.372, .02, PI * 2, 26), '#2a7a3a', [s * X, 0, 0], [1.12, 1, 1], [i * PI / 4, 0, 0])), P(tube(.02, .03, .12, 6), '#7a5236', [s * X, .4, 0], 1, [0, 0, .4])]),
    both(s => [P(ball(.4, 26, 14), '#f4f8ff', [s * X, .02, 0], [1.05, .82, .8]), P(ring(.37, .045, PI * 2, 26), '#cfe0ff', [s * X, .16, 0], [1.1, .82, 1], [PI / 2, 0, 0]), P(tube(.36, .36, .03, 24), '#7fd4ff', [s * X, .15, 0], [1.08, 1, .8]), P(ball(.12, 14, 10), '#ffd23f', [s * X, .24, .02], [1.15, .85, 1]), P(ball(.085, 12, 10), '#ffd23f', [s * X, .37, .06]), P(cone(.035, .08, 8), '#ff9f1c', [s * X, .36, .16], 1, [PI / 2, 0, 0]), ...[-1, 1].map(k => P(ball(.014, 6, 5), INK, [s * X + k * .035, .395, .135])), ...[-1, 1].map(k => P(ball(.05, 8, 6), '#c9a24a', [s * X + k * .24, -.32, .08]))]),
  ].map(l => { const m = toy([...stick(), ...l]); m.visible = false; bar.add(m); return m; }); group.add(bar);
  const scale = new THREE.Group(), pl = (w, h, col, o, a) => { const m = flat(new THREE.PlaneGeometry(w, h), col, o, a); scale.add(m); return m; }; pl(WIDE + .12, .3, INK, 0); pl(WIDE, .2, '#5a4080', 1); const done = pl(1, .2, '#ffb52e', 2), green = pl(1, .2, '#3ddbb4', 3), best = pl(1, .2, '#c8ffe9', 4), hand = new THREE.Group(); hand.add(flat(new THREE.PlaneGeometry(.1, .42), INK, 5), flat(new THREE.PlaneGeometry(.045, .36), '#fff', 6)); scale.add(hand); const under = pl(WIDE + .12, .13, INK, 0), force = pl(1, .07, '#ff8a5c', 1); under.position.y = force.position.y = -.24; group.add(scale); return { group, bar, loads, scale, done, green, best, hand, force, under };
}
export default {
  face: PI,
  open(g) { kit ||= build(); lay(g, kit); top = tall(g.me) + .1; }, close() { clear(kit); },
  start() { y = FLOOR; tilt = back = heave = 0; foot = 1; told = -1; fell = 9; load = 0; thud = true; },
  view(g, at, to, low, free) { front(g, at, to, low, free, top + .5, 1.4, .74); panel = low; },
  step(g, w, dt) {
    const me = g.me, S = me.S, K = kit, k = me.root.scale.y || 1, W = S.wide, how = w.how, t = w.t - w.since, pw = w.h, tired = how === 'pull' ? 1 - w.left : how === 'rack' || how === 'push' ? .7 : 0, pull = how === 'pull', hold = how === 'rack' || how === 'push', strain = min(1, .2 + w.lift.load * .12 + tired * .5), shaky = how === 'up' && w.pretty === false, out = w.out !== null, B = me.body, calm = g.set.calm ? .4 : 1; let mood = 'calm', stars = null, o, grip = .33; ready(me, dt); fell += dt; heave = max(0, heave - dt * 7);
    const now = w.lift.load; if (now !== load) { load = now; fell = 0; thud = false; } for (const [i, m] of K.loads.entries()) m.visible = i === load;
    // ---- where the bar is
    let want = HIPS; if (pull || hold) { want = mix(HIPS, CHEST, pull ? pw : 1) + sin(w.t * 60) * .022 * strain * calm + (how === 'push' ? -.05 : 0); tilt = sin(w.t * 23) * .06 * strain * calm + (pull ? foot * heave * .05 : 0); }
    else if (how === 'up') { const u = clamp(t / (shaky ? .34 : .16)), d = clamp((t - (LIFT.up - .33)) / .22); want = d > 0 && !w.over ? mix(top, FLOOR, d * d) : mix(CHEST, top - (shaky ? .12 : 0), ease(u)); tilt = shaky ? sin(t * 17) * .14 * calm * (1 - d) : tilt * .8; if (d >= 1 && !thud && !this.demo) g.sfx('liftDown'); thud = d >= 1; }
    else if (how === 'ready') { const u = clamp(fell / .3); want = fell < .3 ? mix(4.2, FLOOR, u * u) : t < .16 ? mix(FLOOR, HIPS, t / .16) : HIPS; tilt = 0; if (fell >= .3 && !thud) { thud = true; if (!this.demo) g.sfx('liftDown'); } }
    else if (how === 'heavy') { want = mix(from, FLOOR, clamp(t / .5) ** 2); tilt = .5 * sin(clamp(t / .5) * PI); } else want = FLOOR + abs(sin(clamp(t / .5) * PI * 2)) * .12 * (1 - clamp(t / .5));
    y = pull || hold ? y + (want - y) * min(1, dt * 22) : want; if (pull) from = y; const zb = 1.05 + .38 - (how === 'up' ? .3 * clamp(t / .16) : 0); K.bar.position.set(0, y, zb); K.bar.rotation.set(0, 0, tilt);
    // ---- he
    if (how === 'heavy') { const u = ease(clamp(t / .35)), r = out ? 1 : 1 - ease(clamp((t - 1.05) / .35)); o = me.stand(0, { y: -.3 * u * r, nod: -.3 * u * r, roll: sin(t * 5) * .1 * u * r }); B.rotation.x = .5 * u * r; B.position.z = .25 * u * r; mood = 'dizzy'; if (t > .3 && r > .4) stars = true; for (const s of [-1, 1]) me.glove(s < 0 ? 'left' : 'right', [s * .6 * W, .6 + S.lift - .3 * u * r, .05]); }
    else if (how === 'asleep') { const f = max(0, 1 - t / 1.2); o = me.stand(0, { roll: sin(t * 11) * .16 * f, nod: .1 }); me.feet.left.to[1] += .3 * f; me.feet.left.to[2] -= .2 * f; mood = t < .5 ? 'shock' : 'ouch'; me.glove('left', [-.42 * W, .45, -.45]); me.glove('right', [.42 * W, .45, -.45]); if (out && t > .5) { mood = 'dizzy'; stars = true; } } // one foot in both hands
    else {
      const up = how === 'up', deep = pull ? -.24 + pw * .18 + heave * .05 : hold ? how === 'push' ? -.14 : -.05 : up ? .04 : -.16, work = pull || hold; o = me.stand(up || work ? 0 : me.t * .5, { y: deep, nod: work ? -.08 - strain * .22 - heave * .08 : up ? -.1 : .1, x: work ? sin(w.t * 60) * .016 * strain * calm : shaky ? sin(t * 9) * .1 * calm : 0, roll: pull ? foot * heave * .1 : shaky ? sin(t * 9 + 1) * .1 * calm : 0 }); if (pull) me.feet[foot > 0 ? 'left' : 'right'].to[1] += heave * .09; if (up) for (const s of ['left', 'right']) me.feet[s].to[0] *= 1.25; mood = work ? strain > .72 ? 'shock' : 'angry' : up ? shaky && t < .7 ? 'shock' : 'glee' : 'calm';
      const free = up && t > LIFT.up - .33 && !w.over || how === 'ready' && fell < .34; for (const s of [-1, 1]) { const q = me.gloves[s < 0 ? 'left' : 'right']; if (free) me.glove(s < 0 ? 'left' : 'right', [s * .5 * W, .8 + S.lift, -.1]); else { q.k = 1400; q.damp = 60; me.glove(s < 0 ? 'left' : 'right', [s * grip * W, (y - s * tilt * grip) / k, -(zb - 1.05) / k + .03]); } }
      if ((pull || hold) && strain > .4 && Math.random() < dt * 22 * strain) { me.world(me.head, V); V.y += .2; V.x += (Math.random() - .5) * .7; g.fx.spray(V, 1, ['#9be8ff', '#e4f8ff'], 1.6, .8); } }
    posed(me, mood, dt);
    // ---- the scale
    const L = w.lift, x = u => (u - .5) * WIDE, s = K.scale, aim = hold || how === 'up'; s.visible = !out && !w.over && (how === 'ready' || pull || hold || how === 'up' && t < .4); s.position.set(0, .06 + panel * .1, 2.05 - panel * .85); s.rotation.x = -.18; const p = pull ? pw : 0, grow = 1 + heave * .12; // first how high the bar is, then the green
    K.done.visible = !aim && p > .002; K.done.scale.set(max(.001, p * WIDE), grow, 1); K.done.position.x = x(p / 2); K.done.material.color.set(w.rate < L.need + L.top / L.secs - .4 && t > .6 ? '#ff6b4a' : '#ffb52e'); K.force.visible = K.under.visible = !aim; K.force.scale.x = max(.001, w.left * WIDE); K.force.position.x = x(w.left / 2); K.force.material.color.set(w.left < .35 ? '#ff4b4b' : '#7fd4ff');
    K.green.visible = K.best.visible = K.hand.visible = aim; K.green.scale.x = L.green * WIDE; K.best.scale.x = L.green * LIFT.best * WIDE; K.green.position.x = K.best.position.x = x(L.mid); const hp = how === 'up' ? w.was : w.hand, hit = hold && abs(hp - L.mid) < L.green / 2; K.hand.position.x = x(hp); K.green.material.color.set(hit ? '#5cffd6' : '#3ddbb4'); K.hand.scale.setScalar(hit ? 1.2 : 1); return stars && me.world(me.head, V);
  },
  hear(g, e, w) {
    const { fx, me } = g, demo = this.demo, say = (t, c, n = 30, h = 1.2) => { if (demo) return; const [x, y] = g.at(V.set(0, h, 1.7)); g.hud.pop(x, y, t, c, n); };
    if (e.type === 'heave') { heave = 1; foot = -foot; if (demo) return; g.sfx('liftPull', e.h); g.buzz(5); if (told !== w.i && w.t - w.since > 1.3 && w.rate < w.lift.need + w.lift.top / w.lift.secs) { told = w.i; say('FASTER!', '#ffb52e', 30, 1.5); } } // the bar, the sound and he himself follow your fingers
    else if (e.type === 'rack') { fx.spray(V.set(0, CHEST, 1.5), 6, ['#fff', '#ffd23f'], 1.8, .6); if (demo) return; g.sfx('liftRack'); g.buzz(14); say(w.i ? 'STEADY...' : 'NOW THE GREEN!', '#fff4dc', w.i ? 26 : 24, 1.75); }
    else if (e.type === 'lift') { thud = false; const big = w.lift.load > 2; V.set(0, top, 1.2); fx.pop(V, big ? .95 : .7, e.sharp ? '#3ddbb4' : '#ffd23f'); if (e.sharp) fx.wave(V, 1.1 + w.lift.load * .15, '#3ddbb4'); fx.spray(V, 6 + w.lift.load * 5, ['#ffd23f', '#ff4bd8', '#3ddbb4', '#fff'], 3 + w.lift.load * .5, 1.6); fx.spray(V.set(0, .1, 1.2), 10, ['#fff4dc', '#e0dcc8'], 2.4, .5); if (demo) return; fx.shake = .3; g.sfx('liftUp', e); g.buzz(e.sharp ? 26 : 16); say(e.sharp ? 'PERFECT!' : e.good ? 'GOOD!' : 'WOBBLY!', e.sharp ? '#3ddbb4' : e.good ? '#ffd23f' : '#ffb59a', e.sharp ? 32 : 28, .95); g.joy(.3 + w.lift.load * .12); if (e.last) { g.joy(1); g.hud.word('WHAT A LIFT!', 'RUBBER DUCKS INCLUDED', '#ffd23f', 1.5, 'high'); } }
    else if (e.type === 'drop') { fx.spray(V.set(0, .1, 1.5), 14, ['#fff4dc', '#e0dcc8'], 2.6, .6); if (demo) return; fx.shake = .55; g.sfx('liftDrop', e.why); g.buzz([40, 30, 40]); say({ heavy: 'TOO SLOW!', asleep: 'WAKE UP! TAP!' }[e.why], '#ff9a8a', 26); }
    else if (e.type === 'next' && !demo && e.load !== w.plan[w.i - 1].load) { say(NAMES[e.load] + '!', '#fff4dc', 30, 2.3); }
  },
};
