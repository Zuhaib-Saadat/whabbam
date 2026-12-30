// How the heavy bag looks: it hangs from the ceiling, swings, has a face, and shows where it wants to be hit (the rules are Bag in workouts.js).
import * as THREE from 'three';
import { toy, paint as P, ball, tube, box, ring } from './toy.js';
import { PUNCH } from './sim.js';
import { ease, clamp, mix } from './motion.js';
import { BAG } from './workouts.js';
const { PI, sin, cos, max, min, exp } = Math, HIGH = 5.2, Z = -.75, V = new THREE.Vector3(), COL = { jab: '#ffd23f', body: '#3ddbb4', hook: '#ff9f1c', upper: '#ff4b4b' }, INK = '#1c0f2e';
const AT = { jab: [0, 1.74, .47], upper: [0, 1.42, .5], body: [0, 1, .5], hookL: [.3, 1.7, .4], hookR: [-.34, 1.7, .38] }, TURN = { upper: 0, body: PI, hookL: PI / 2, hookR: -PI / 2 };
let kit = null, ax = 0, az = 0, vx = 0, vz = 0, tw = 0, vt = 0, mood = 'smug', moodT = 0, end = null, sat = -1, lit = null, litT = 0, rain = 0;
const basic = () => new THREE.MeshBasicMaterial({ vertexColors: true });
function build() {
  const y = v => v - HIGH, R = '#d8433f', D = '#a92f35', C = '#fff4dc', group = new THREE.Group(), pivot = new THREE.Group(); pivot.position.set(0, HIGH, Z); group.add(pivot);
  const bag = toy([P(tube(.022, .022, 2.7, 6), '#8a8a9a', [0, y(3.95), 0]), ...[0, 1, 2].map(i => P(ring(.055, .018, PI * 2, 10), '#c9c9d6', [0, y(2.62 - i * .09), 0], 1, [0, i * 1.57, 0])), ...[-1, 1].map(s => P(tube(.016, .016, .42, 5), '#8a8a9a', [s * .17, y(2.27), 0], 1, [0, 0, s * 1.0])),
    P(tube(.41, .43, 1.22, 26), R, [0, y(1.42), 0]), P(ball(.41, 26, 12), R, [0, y(2.03), 0], [1, .34, 1]), P(ball(.43, 26, 12), R, [0, y(.81), 0], [1, .4, 1]), P(tube(.426, .426, .13, 26), C, [0, y(2), 0]), P(tube(.446, .446, .1, 26), D, [0, y(.86), 0]), P(box(.2, .2, .03), '#4a6a98', [.25, y(1.16), .36], 1, [0, .6, .15]), ...[0, 1, 2, 3].map(i => P(box(.09, .022, .02), C, [-.3 + i % 2 * .02, y(1.02 + i * .07), .325], 1, [0, -.75, .3])), P(ball(.055, 10, 8), '#c9c9d6', [0, y(.62), 0])]); pivot.add(bag);
  const eye = (s, ry, r = .075) => [P(ball(r, 14, 10), '#fff', [s * .135, y(1.86), .375], [1, ry, .5]), P(ball(r * .52, 10, 8), INK, [s * .125, y(1.85), .42], [1, ry, .5])], brow = (s, turn, h = 1.97) => P(box(.15, .035, .03), INK, [s * .14, y(h), .4], 1, [0, 0, s * turn]), mouth = (up, w = .1, h = 1.6) => P(ring(w, .02, PI, 12), INK, [0, y(h), .425], [1, .7, 1], [0, 0, up ? PI : 0]), cross = s => [-1, 1].map(k => P(box(.17, .035, .03), INK, [s * .14, y(1.86), .41], 1, [0, 0, k * .78]));
  const face = l => { const m = toy(l, { ink: 0 }); m.visible = false; pivot.add(m); return m; }, F = { smug: face([...eye(-1, .75), ...eye(1, .75), brow(-1, .15, 1.95), brow(1, -.25, 1.98), mouth(true, .09, 1.62)]), ouch: face([...[-1, 1].flatMap(s => [P(box(.13, .034, .03), INK, [s * .14, y(1.88), .41], 1, [0, 0, s * .5]), P(box(.13, .034, .03), INK, [s * .14, y(1.83), .41], 1, [0, 0, s * -.5])]), P(ball(.06, 12, 8), INK, [0, y(1.6), .41], [1, 1.2, .5])]), worry: face([...eye(-1, 1.15), ...eye(1, 1.15), brow(-1, -.35), brow(1, -.35), mouth(false, .08, 1.56)]), dizzy: face([...cross(-1), ...cross(1), P(ball(.075, 12, 8), INK, [0, y(1.6), .41], [1.2, .8, .5]), P(ball(.05, 10, 8), '#ff8ab0', [.02, y(1.56), .44], [1, .8, .5])]), glee: face([...eye(-1, 1), ...eye(1, 1), brow(-1, .5), brow(1, .5), P(ring(.12, .03, PI, 12), INK, [0, y(1.64), .42], 1, [0, 0, PI]), P(box(.2, .04, .02), '#fff', [0, y(1.63), .42])]) };
  const arrow = new THREE.Shape(); [[0, .125], [.125, 0], [.055, 0], [.055, -.115], [-.055, -.115], [-.055, 0], [-.125, 0]].forEach(([a, b], i) => arrow[i ? 'lineTo' : 'moveTo'](a, b)); const badge = new THREE.Group(), flat = (geo, col, z, o = 1) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthTest: false })); m.position.z = z; m.renderOrder = 12 + z * 100; badge.add(m); return m; };
  const rim = flat(new THREE.CircleGeometry(.235, 32), INK, 0), time = flat(new THREE.RingGeometry(.255, .3, 40), '#fff', .01, .9), plate = flat(new THREE.CircleGeometry(.2, 32), '#ffd23f', .02), way = flat(new THREE.ShapeGeometry(arrow), INK, .03), dot = flat(new THREE.CircleGeometry(.085, 24), INK, .03); pivot.add(badge); return { group, pivot, bag, F, badge, plate, way, dot, time };
}
const feel = (m, secs) => { mood = m; moodT = secs; }, hitting = (g, kind, hand) => { g.sim.p.punch = { kind, hand, t: 0, n: 0 }; };
export default {
  face: 0,
  open(g) { kit ||= build(); g.me.root.parent.add(kit.group); kit.group.visible = true; }, close() { if (kit) { kit.group.removeFromParent(); kit.group.visible = false; } },
  start(g) { ax = az = vx = vz = tw = vt = 0; mood = 'smug'; moodT = 0; end = null; sat = -1; lit = null; rain = 0; g.sim.p.punch = null; kit.badge.visible = false; },
  view(g, at, to, low, free) { const c = g.fx.camera, wide = max(0, min(1, c.aspect - .5)); at.set(mix(1.6, 2.4, wide), mix(2.3, 2.2, low), mix(4.3, 5.6, low)); to.set(mix(.1, 0, low), mix(1.32, .72 + (free - .64) * 3, low), -.1); },
  step(g, w, dt) {
    const me = g.me, p = g.sim.p, e = w.end, K = kit, t = w.t; let stars = null;
    // ---- the bag (ax above 0: away from him): a pendulum with a lot of friction, or on its way back at him
    if (end?.boom >= 0) { end.boom += dt; const u = clamp(end.boom / 1.05); if (!end.back) ax = 2 * PI * (1 - (1 - u) ** 1.7); if (u >= 1 && !end.back) { end.back = true; ax = 0; vx = 2.6; vt = 5; g.fx.shake = .4; rain = 1.2; if (!this.demo) g.sfx('bagRow', {}); } if (end.back) { [ax, vx] = [ax + vx * dt, vx - (ax * 11 + vx * 1.6) * dt]; } }
    else if (e && !end?.bonk) { const s = (t - e.from) / BAG.wind; if (e.done) ax += (0 - ax) * min(1, dt * 22); else ax = s < .58 ? 1.2 * ease(s / .58) : s < 1 ? 1.2 * (1 - ((s - .58) / .42) ** 1.8) : max(-.3, (1 - s) * 2.4); az *= exp(-dt * 6); }
    else { vx -= (ax * 26 + vx * 3.4) * dt; ax += vx * dt; vz -= (az * 26 + vz * 3.6) * dt; az += vz * dt; }
    vt -= (tw * 30 + vt * 3) * dt; tw += vt * dt; K.pivot.rotation.set(ax + sin(t * 1.3) * .008, tw, az + sin(t * 1.7) * .012); if ((moodT -= dt) <= 0 && !end) mood = e ? 'glee' : w.u > .55 ? 'worry' : 'smug'; for (const k in K.F) K.F[k].visible = k === mood;
    if (rain > 0) { rain -= dt; V.set((Math.random() - .5) * .5, 1.1, Z + .35); if (Math.random() < dt * 40) g.fx.spray(V, 2, ['#ffe9a8', '#e8c878', '#fff4dc'], 1, .6); }
    // ---- where he wants to be hit
    const spot = e ? !e.done ? 'upper' : null : w.spot; if (spot !== lit) { lit = spot; litT = 0; if (spot) { const kind = spot.startsWith('hook') ? 'hook' : spot; K.plate.material.color.set(COL[kind]); K.way.visible = spot !== 'jab'; K.dot.visible = spot === 'jab'; K.way.rotation.z = TURN[spot] || 0; const [x, y, z] = AT[spot]; K.badge.position.set(x, y - HIGH, z); if (!this.demo && !e) g.sfx('bagLit', { i: w.i }); } } litT += dt; K.badge.visible = !!spot;
    if (spot) { const u = clamp(litT / .11), hot = e ? 1.15 + sin(t * 22) * .1 : 1 + (g.set.calm ? 0 : sin(litT * 9) * .05); K.badge.scale.setScalar((u < 1 ? .5 + .8 * u : 1 + .3 * max(0, 1 - (litT - .11) / .1)) * hot); K.badge.rotation.set(-ax, -tw + .28, -az); K.time.scale.setScalar(1 + .5 * (e ? clamp((e.due - t) / BAG.wind) * 2 : w.left)); K.time.material.color.set(!e && w.left < .3 ? '#ff4b4b' : '#fff'); }
    // ---- he himself: the same body as in a fight
    if (p.punch) { p.punch.t += dt; if (p.punch.t >= PUNCH[p.punch.kind].len) p.punch = null; } me.aimX = p.punch?.kind === 'hook' ? (p.punch.hand === 'left' ? -.26 : .26) : 0; me.aimY = 1.72; me.aimLow = 1; const r = me.root; let back = 0;
    if (sat >= 0) { sat += dt; const u = clamp(sat / .22), up = w.out === null ? clamp((sat - 1.5) / .4) : 0; back = .16 * ease(u) * (1 - up); me.show(sat < .3 ? 'shock' : 'idle', sat * 3, dt, { mood: 'dizzy' }); me.body.position.y -= .3 * u * (1 - up); me.body.rotation.x = .28 * u * (1 - up); me.body.rotation.z = sin(sat * 5) * .1 * u * (1 - up); if (up < .5) stars = me.world(me.head, V); }
    else if (end?.back) { me.face = PI + .35; me.show('flex', t - (this.won ||= t), dt); } else { this.won = 0; me.hero(g.sim, dt); } r.position.z = 1.05 + back; return stars;
  },
  hear(g, e, w) {
    const { fx, me } = g, demo = this.demo, spot = e.spot && AT[e.spot], here = () => (kit.pivot.updateMatrixWorld(true), spot ? kit.pivot.localToWorld(V.set(spot[0], spot[1] - HIGH, spot[2])) : V.set(0, 1.5, Z + .45));
    if (e.type === 'throw') { hitting(g, e.kind, e.hand || (w.i % 2 ? 'right' : 'left')); if (!demo) { g.sfx('punch', e.kind); g.buzz(6); } }
    else if (e.type === 'land') {
      const s = e.hand === 'left' ? 1 : -1, big = { jab: .7, body: 1, hook: 1.1, upper: 1.2 }[e.kind]; vx += { jab: 1.1, body: 1.7, hook: .5, upper: 1 }[e.kind]; if (e.kind === 'hook') { vz += s * .75; vt += s * 5; } feel('ouch', .3); here(); fx.pop(V, .34 * big + .1, COL[e.kind]); fx.spray(V, 5 + big * 6, [COL[e.kind], '#fff'], 2.8); if (e.quick) fx.wave(V, .7, '#fff'); if (demo) return;
      fx.shake = max(fx.shake, .16 * big); g.sfx('bagHit', e); g.buzz(18); }
    else if (e.type === 'wrong') { vt += e.hand === 'left' ? 3 : -3; feel('smug', .7); if (demo) return; g.sfx('bagWrong'); const [x, y] = g.at(here()); g.hud.pop(x, y - 34, g.touch ? { jab: 'JUST TAP!', body: 'SWIPE DOWN!', upper: 'SWIPE UP!', hookL: 'SWIPE LEFT!', hookR: 'SWIPE RIGHT!' }[e.spot] : 'OTHER ONE!', '#ff9a8a', 27); }
    else if (e.type === 'slow') { feel('glee', .8); if (!demo) { g.sfx('buffEnd'); const [x, y] = g.at(here()); g.hud.pop(x, y - 20, 'TOO SLOW!', '#ff9a8a', 26); } }
    else if (e.type === 'done') { vx += e.clean ? 4.2 : 1.5; if (e.clean) { feel('dizzy', .7); if (!demo) { g.joy(.6); fx.zoom = .5; } } if (!demo) g.sfx('bagRow', e); }
    else if (e.type === 'windup') { feel('glee', 9); if (!demo) { g.sfx('bagWind', BAG.wind); g.hud.word('IT COMES BACK!', g.touch ? 'SWIPE UP!' : 'PRESS W!', '#ffd23f', 1.35, 'high'); } }
    else if (e.type === 'boom') { end = { boom: 0 }; mood = 'dizzy'; moodT = 99; vt = 9; me.world(me.gloves.right, V); fx.pop(V, 1.2, '#ff4b4b'); fx.wave(V, 2.6, '#fff'); fx.spray(V, 44, ['#ffe9a8', '#ffd23f', '#fff', '#ff4b4b'], 5, 2.6); if (demo) return; fx.shake = 1.1; fx.zoom = 1; g.sfx('bagBoom'); g.buzz([50, 30, 90]); g.joy(1); g.hud.word('KA-BAM!', 'AND ROUND IT GOES', '#ff4b4b', 1.5, 'high'); }
    else if (e.type === 'miss') { if (!e.last || sat >= 0) return; end = { bonk: true }; mood = 'glee'; vx = -1.7; sat = 0; me.head.kick([0, 1, 4], [12, 0, 6], [3, -3, 2]); fx.shake = .7; if (!demo) { g.sfx('bagBonk'); g.buzz([60, 40, 60]); } } // the last mistake: the bag has had enough of him
    else if (e.type === 'bonk') { end = { bonk: true }; vx = 3; sat = 0; me.head.kick([0, 1, 4], [12, 0, 6], [3, -3, 2]); if (demo) return; fx.shake = .9; g.sfx('bagBonk'); g.buzz([60, 40, 60]); g.hud.word('BONK!', 'ONE POINT FOR THE BAG', '#ffb38a', 1.6, 'high'); }
  },
};
