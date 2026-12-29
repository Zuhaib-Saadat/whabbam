// How the reaction exercise looks: two bedside tables with alarm clocks that would rather sleep, and now and then a cactus (the rules are Clocks in workouts.js).
import * as THREE from 'three';
import { toy, paint as P, ball, tube, box, ring, cone, starShape } from './toy.js';
import { PUNCH } from './sim.js';
import { clamp, mix, ease } from './motion.js';
import { CLOCKS } from './workouts.js'; import { RING } from './gymsound.js';
const { PI, sin, max, min } = Math, X = .7, Y = 1.36, Z = -.55, V = new THREE.Vector3(), INK = '#1c0f2e', SIDES = ['left', 'right'], sign = s => s === 'left' ? -1 : 1;
let kit = null, side = null, bell = 0, tick = 0, tock = false, nap = 0;
function build() {
  const group = new THREE.Group(), C = '#fff4dc', wood = '#a8764a', dark = '#7a5236', tables = toy(SIDES.flatMap(s => { const x = sign(s) * X; return [P(box(.74, .07, .52), wood, [x, .95, Z]), P(box(.62, .42, .44), dark, [x, .71, Z]), P(box(.52, .15, .03), wood, [x, .8, Z + .225]), P(box(.52, .15, .03), wood, [x, .61, Z + .225]), P(ball(.03, 8, 6), '#ffd23f', [x, .8, Z + .25]), P(ball(.03, 8, 6), '#ffd23f', [x, .61, Z + .25]), ...[-1, 1].map(k => P(tube(.035, .025, .5, 8), dark, [x + k * .25, .25, Z]))]; })); group.add(tables);
  const eyes = (awake, x = .1) => [-1, 1].flatMap(s => awake ? [P(ball(.062, 12, 9), '#fff', [s * x, .05, .15], [1, 1.25, .4]), P(ball(.028, 8, 6), INK, [s * x, .045, .178], [1, 1.2, .4])] : [P(ring(.055, .014, PI, 10), INK, [s * x, .06, .155], [1, .6, 1], [0, 0, PI])]);
  const one = (s, col) => { // everything on one table stands in a holder that can jump and shake
    const at = new THREE.Group(); at.position.set(sign(s) * X, Y, Z); const clock = toy([P(tube(.29, .29, .2, 28), col, [0, 0, 0], 1, [PI / 2, 0, 0]), P(tube(.235, .235, .03, 28), C, [0, 0, .1], 1, [PI / 2, 0, 0]), ...[-1, 1].flatMap(k => [P(ball(.115, 16, 8), '#ffd23f', [k * .17, .3, 0], [1, .75, 1], [0, 0, -k * .5]), P(tube(.035, .025, .16, 8), dark, [k * .16, -.31, 0], 1, [0, 0, k * .4])]), P(tube(.014, .014, .14, 6), '#8a8a9a', [0, .34, 0]), P(ball(.04, 8, 6), '#8a8a9a', [0, .42, 0]), ...[0, 1, 2, 3].map(i => P(box(.02, .05, .02), '#c9a878', [Math.cos(i * PI / 2) * .2, sin(i * PI / 2) * .2, .115], 1, [0, 0, i * PI / 2 + PI / 2]))]);
    const face = l => { const m = toy(l, { ink: 0 }); at.add(m); return m; }, asleep = face([...eyes(false), P(ball(.022, 8, 6), INK, [0, -.07, .155], [1, 1.2, .4]), P(ball(.05, 8, 6), '#ffb3a8', [-.15, -.03, .12], [1, .7, .3]), P(ball(.05, 8, 6), '#ffb3a8', [.15, -.03, .12], [1, .7, .3])]), awake = face([...eyes(true), P(ball(.085, 14, 10), INK, [0, -.095, .13], [1.15, 1, .4]), P(ball(.05, 10, 8), '#ff6b6b', [0, -.125, .155], [1, .6, .3])]); at.add(clock); return { at, clock, asleep, awake, col, t: 9, state: 'sleep' };
  };
  const both = { left: one('left', '#4fb6ff'), right: one('right', '#ff8ad8') }; for (const s of SIDES) group.add(both[s].at);
  const rays = SIDES.map(() => { const m = new THREE.Mesh(new THREE.ShapeGeometry(starShape(.62, .4, 11)), new THREE.MeshBasicMaterial({ color: '#ffd23f' })), i = new THREE.Mesh(new THREE.ShapeGeometry(starShape(.7, .46, 11)), new THREE.MeshBasicMaterial({ color: INK })); i.position.z = -.02; m.add(i); m.visible = false; group.add(m); return m; });
  const G = '#3f9a5a', thorn = (x, y, z, r) => P(cone(.012, .06, 4), C, [x, y, z], 1, r), cactus = toy([P(tube(.2, .15, .2, 14), '#c9673f', [0, -.3, 0]), P(tube(.22, .22, .06, 14), '#d97a4f', [0, -.2, 0]), P(ball(.17, 16, 12), G, [0, .06, 0], [1, 1.75, 1]), ...[-1, 1].flatMap(k => [P(tube(.06, .06, .17, 10), G, [k * .2, .02 + k * .06, 0], 1, [0, 0, PI / 2]), P(ball(.065, 10, 8), G, [k * .29, .12 + k * .06, 0], [1, 1.9, 1])]), ...[...Array(16)].map((_, i) => { const a = i * 2.4, y = -.12 + i * .026; return thorn(Math.cos(a) * .165, y, Math.abs(sin(a)) * .165, [PI / 2 * .8, 0, -Math.cos(a) * 1.3]); }), P(ball(.06, 10, 6), '#ff5fae', [0, .37, .02], [1.3, .7, 1.3]), P(ball(.026, 8, 6), '#ffd23f', [0, .41, .04]), ...eyes(true, .07)]); cactus.visible = false; group.add(cactus);
  // hands off: a sign with a bar across it, so that nobody has to tell red from green
  const stop = new THREE.Group(), flat = (geo, col, z, turn = 0) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col })); m.position.z = z; m.rotation.z = turn; stop.add(m); return m; }; flat(new THREE.CircleGeometry(.6, 32), INK, -.03); flat(new THREE.CircleGeometry(.55, 32), '#ff4b4b', -.02); flat(new THREE.CircleGeometry(.4, 32), '#ffe0d8', -.01); flat(new THREE.PlaneGeometry(.95, .14), '#ff4b4b', 0, PI / 4); stop.visible = false; group.add(stop); return { group, both, rays, cactus, stop };
}
const wake = (s, state) => { const c = kit.both[s]; c.state = state; c.t = 0; };
export default {
  face: 0,
  open(g) { kit ||= build(); g.me.root.parent.add(kit.group); kit.group.visible = true; }, close() { if (kit) { kit.group.removeFromParent(); kit.group.visible = false; } },
  start(g, w) { if (this.demo) { w.next = .8; w.plan[1] = 'cactus'; } /* whoever only looks for a moment sees both */ side = null; tick = 0; nap = 0; g.sim.p.punch = null; for (const s of SIDES) Object.assign(kit.both[s], { t: 9, state: 'sleep' }); },
  view(g, at, to, low, free) { const c = g.fx.camera, k = Math.tan(c.fov * PI / 360) * min(1, c.aspect), d = max(4.3, 1.13 / k + .4); at.set(0, mix(2.75, 2.9, low), Z + d + mix(0, .6, low)); to.set(0, mix(1.3, .62 + (free - .64) * 2 * Math.tan(c.fov * PI / 360) * d, low), Z + .4); },
  step(g, w, dt) {
    const me = g.me, p = g.sim.p, K = kit, prick = w.on !== null && w.what === 'cactus'; let stars = null;
    for (const [i, s] of SIDES.entries()) {
      const c = K.both[s], ringing = c.state === 'ring'; c.t += dt; const hide = prick && w.side === s, t = c.t, A = c.at; A.visible = !hide; c.awake.visible = ringing || c.state === 'miffed' && t < .5; c.asleep.visible = !c.awake.visible; const m = c.clock.skin, k = ringing ? .32 : 0; m.emissive.setRGB(k, k * .8, k * .3); m.color.setScalar(ringing ? 1 : .8);
      const q = g.set.calm ? .5 : 1, sh = ringing ? sin(t * 70) * .13 * q : c.state === 'miffed' ? sin(t * 40) * .12 * max(0, 1 - t / .4) : 0, hop = ringing ? .07 + Math.abs(sin(t * 24)) * .07 * q : 0, sq = c.state === 'off' ? max(0, 1 - t / .28) : 0, br = sin(w.t * 2.1 + i * 2) * .015; A.position.y = Y + hop; A.rotation.z = sh; const z = ringing ? 1.22 + .2 * max(0, 1 - t / .1) : 1; A.scale.set(z * (1 + sq * .4 - br), z * (1 - sq * .5 + br), z);
      K.rays[i].visible = ringing; if (ringing) { K.rays[i].position.set(sign(s) * X, Y + .05, Z - .25); K.rays[i].rotation.z = Math.floor(t * 12) * .14 * q; K.rays[i].scale.setScalar(1 + .12 * sin(t * 30) * q); }
      if (!ringing && !hide && Math.floor((w.t + i * .8) / 1.6) !== Math.floor((w.t - dt + i * .8) / 1.6) && c.t > .8) { const [x, y] = g.at(V.set(sign(s) * X + .18, Y + .45, Z)); g.hud.pop(x, y, 'Z', '#cfe0ff', 19); }
    }
    K.cactus.visible = K.stop.visible = prick; if (prick) { const x = sign(w.side) * X, t = w.t - w.on, z = 1.15 + .25 * max(0, 1 - t / .12); K.cactus.position.set(x, Y - .02, Z + .05); K.cactus.scale.setScalar(z); K.cactus.rotation.z = sin(t * 5) * .06; K.stop.position.set(x, Y + .12, Z - .22); K.stop.scale.setScalar(1 + .15 * max(0, 1 - t / .12)); }
    if (w.left.size && (bell -= dt) <= 0) { bell += RING; if (!this.demo) g.sfx('clockRing', { both: w.left.size > 1 }); }
    if (w.on === null && w.out === null && w.i < w.plan.length && w.t > .3) { if ((tick -= dt) <= 0) { tick = .46; tock = !tock; if (!this.demo) g.sfx('clockTick', tock); } } else tick = .3;
    if (p.punch) { p.punch.t += dt; if (p.punch.t >= PUNCH.jab.len + .05) p.punch = null; } me.aimX = side ? sign(side) * X : 0; me.aimY = 1.6; me.aimLow = 1.1;
    if (w.i >= w.plan.length) { nap += dt; if (nap > .35) { me.face = PI; me.show(nap < 1.1 ? 'flex' : 'idle', nap * .6, dt, { mood: nap < 1 ? 'glee' : 'nap' }); if (Math.floor(nap / .5) !== Math.floor((nap - dt) / .5) && nap > 1) { me.world(me.head, V); const [x, y] = g.at(V); g.hud.pop(x + 44, y - 26, 'Z', '#cfe0ff', 26); } return null; } }
    if (w.out !== null && w.t - w.out > .3) { me.show('idle', w.t * 1.4, dt, { mood: 'dizzy' }); return me.world(me.head, V); } me.hero(g.sim, dt); return stars;
  },
  hear(g, e, w) {
    const { fx, me } = g, demo = this.demo, at = s => V.set(sign(s) * X, Y + .1, Z + .3), say = (s, t, c, n = 26, up = 60) => { if (demo) return; const [x, y] = g.at(at(s)); g.hud.pop(x, y - up, t, c, n); }, sfx = (n, v) => { if (!demo) g.sfx(n, v); }, jab = s => { side = s; g.sim.p.punch = { kind: 'jab', hand: s, t: 0, n: 0 }; };
    if (e.type === 'ring') { for (const s of e.both ? SIDES : [e.side]) wake(s, 'ring'); bell = 0; if (e.both && !demo) g.hud.word('BOTH!', '', '#ffd23f', .9, 'high'); }
    else if (e.type === 'snooze') { jab(e.side); wake(e.side, 'off'); at(e.side); fx.pop(V, .5, '#ffd23f'); fx.spray(V, 12, ['#ffd23f', '#fff', '#c9c9d6'], 3); const fast = e.secs <= CLOCKS.fast[0]; if (fast) fx.wave(V, .9, '#3ddbb4'); sfx('clockOff', { fast, more: e.more }); if (!demo) { fx.shake = max(fx.shake, .22); g.buzz(18); } if (!e.more) say(e.side, e.secs.toFixed(2) + ' s', fast ? '#3ddbb4' : '#fff4dc', fast ? 32 : 26); }
    else if (e.type === 'cactus') sfx('clockCactus');
    else if (e.type === 'ouch') { jab(e.side); at(e.side); fx.pop(V, .5, '#ff4b4b'); fx.spray(V, 18, ['#fff4dc', '#3f9a5a', '#ff5fae'], 3.4); me.head.kick([0, 1.6, 1.5], [6, 0, 5], [2, -2, 2]); sfx('clockOuch'); if (!demo) { fx.shake = .5; g.buzz([30, 30, 60]); } say(e.side, 'OUCH!', '#ff9a8a', 38); }
    else if (e.type === 'brave') { sfx('clockBrave'); say(e.side, 'WELL DONE!', '#3ddbb4', 25); }
    else if (e.type === 'early') { jab(e.side); wake(e.side, 'miffed'); sfx('wobble'); say(e.side, 'TOO SOON!', '#ff9a8a', 27); }
    else if (e.type === 'swing') { jab(e.side); if (!e.wrong) return sfx('punch', 'jab'); wake(e.side, 'miffed'); sfx('wobble'); say(e.side, 'NOT ME!', '#ff9a8a', 27); }
    else if (e.type === 'slept') { for (const s of e.sides) { wake(s, 'sleep'); say(s, 'GAVE UP', '#cfe0ff', 24); } sfx('clockSlept'); }
    else if (e.type === 'miss') { if (e.last) for (const s of SIDES) wake(s, 'miffed'); }
    else if (e.type === 'peace') { sfx('clockPeace'); if (!demo) { g.hud.word('SHHH...', 'NOW THEY SLEEP', '#cfe0ff', 1.6, 'high'); g.joy(.5); } }
  },
};
