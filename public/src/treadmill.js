// How cardio looks: a treadmill with a hatch at the far end, and whatever comes out of it (the rules are Run in workouts.js).
import * as THREE from 'three';
import { toy, paint as P, ball, tube, ring, box, cone } from './toy.js';
import { clamp, mix, ease } from './motion.js';
import { badge, ready, posed, lay, clear } from './gymkit.js';
import { RUN, WAYS } from './workouts.js';
const { PI, sin, cos, max, min, abs } = Math, V = new THREE.Vector3(), INK = '#1c0f2e', FAR = -4.3, NEAR = 1.05, UP = .1, STRIPES = 10, GAP = .62, SIDE = .5, COL = { jump: '#ff4b4b', duck: '#3ddbb4', left: '#ff9f1c', right: '#ff9f1c' }, TURN = { jump: 0, duck: PI, left: PI / 2, right: -PI / 2 };
let kit = null, roll = 0, foot = 0, stagger = 9, pace = 1, home = 0, M = new THREE.Matrix4();
function build() {
  const group = new THREE.Group(), dark = '#4a4a5e', len = 2.1 - FAR, mid = (2.1 + FAR) / 2;
  group.add(toy([P(box(2.02, .08, len), '#33334a', [0, UP - .05, mid]), ...[-1, 1].flatMap(s => [P(box(.16, .2, len), '#d8433f', [s * 1.06, .1, mid]), P(box(.17, .04, len), '#fff4dc', [s * 1.06, .21, mid])]), P(tube(.1, .1, 2.02, 14), dark, [0, .04, 2.1], 1, [0, 0, PI / 2]),
    ...[-1, 1].map(s => P(box(.34, 1.95, .5), '#6f8fa8', [s * 1.18, .97, FAR])), P(box(2.7, .42, .5), '#6f8fa8', [0, 2.12, FAR]), P(box(2.1, 1.9, .1), INK, [0, .95, FAR - .2]), ...[-1, 0, 1].map(i => P(ball(.07, 10, 8), ['#ff4b4b', '#ffd23f', '#3ddbb4'][i + 1], [i * .3, 2.12, FAR + .27]))]));
  const stripes = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.94, .07), new THREE.MeshBasicMaterial({ color: '#5a5a78' }), STRIPES); stripes.frustumCulled = false; group.add(stripes);
  const flaps = toy([...Array(7)].map((_, i) => P(box(.27, 1.8, .03), i % 2 ? '#ffd23f' : '#ff9f1c', [(i - 3) * .285, .98, FAR + .2]))); group.add(flaps);
  const duck = (x, s = 1) => [P(ball(.2 * s, 16, 12), '#ffd23f', [x, .19 * s, 0], [1, .82, 1.15]), P(ball(.135 * s, 14, 10), '#ffd23f', [x, .42 * s, .1 * s]), P(cone(.055 * s, .13 * s, 8), '#ff7a1c', [x, .4 * s, .26 * s], 1, [PI / 2, 0, 0]), ...[-1, 1].map(k => P(ball(.024 * s, 6, 5), INK, [x + k * .06 * s, .46 * s, .205 * s])), P(cone(.07 * s, .16 * s, 8), '#ffd23f', [x, .27 * s, -.24 * s], 1, [-1.1, 0, 0])];
  const sock = (x, c, d) => [P(box(.15, .36, .07), c, [x, 1.72, 0]), P(box(.15, .13, .2), c, [x, 1.52, .07]), P(box(.155, .07, .075), d, [x, 1.87, 0])];
  const beach = s => [...[0, 1, 2, 3, 4, 5].map(i => P(new THREE.SphereGeometry(.5, 8, 16, i * PI / 3, PI / 3), ['#ff4b4b', '#fff4dc', '#3d6bff', '#fff4dc', '#ffd23f', '#fff4dc'][i], [0, 0, 0])), P(tube(.09, .09, .02, 12), '#fff', [0, .5, 0]), P(tube(.09, .09, .02, 12), '#fff', [0, -.5, 0])];
  const MAKE = { jump: () => toy([...duck(-.62), ...duck(0, 1.15), ...duck(.62)]), duck: () => toy([...[-1, 1].flatMap(s => [P(tube(.04, .05, 2, 8), '#a8764a', [s * .9, 1, 0]), P(ball(.07, 10, 8), '#ffd23f', [s * .9, 2.03, 0])]), P(tube(.014, .014, 1.8, 5), '#fff4dc', [0, 1.92, 0], 1, [0, 0, PI / 2]), ...sock(-.62, '#ff5fae', '#fff4dc'), ...sock(-.38, '#ff5fae', '#fff4dc'), P(box(.42, .3, .06), '#fff4dc', [.06, 1.75, 0]), ...[-1, 1].map(k => P(tube(.09, .1, .16, 12), '#fff4dc', [.06 + k * .11, 1.56, 0], [1, 1, .5])), ...[[-.06, 1.8], [.1, 1.7], [.18, 1.82], [.0, 1.66]].map(([x, y]) => P(ball(.035, 8, 6), '#ff4b4b', [x, y, .03], [1, 1, .4])), ...sock(.5, '#4fb6ff', '#ffd23f'), ...sock(.72, '#4fb6ff', '#ffd23f')]), left: () => toy(beach()), right: () => toy(beach()) };
  const things = Object.fromEntries(WAYS.map(w => [w, [0, 1].map(() => { const at = new THREE.Group(), m = MAKE[w](); at.add(m); at.body = m; at.visible = false; group.add(at); return at; })])), signs = [0, 1].map(() => { const b = badge('#ffd23f'); b.visible = false; group.add(b); return b; }); return { group, stripes, flaps, things, signs };
}
export default {
  face: 0,
  open(g) { kit ||= build(); lay(g, kit); }, close(g) { clear(kit); },
  start() { roll = foot = home = 0; stagger = 9; pace = 1; },
  view(g, at, to, low, free) { const c = g.fx.camera, k = Math.tan(c.fov * PI / 360), d = max(4.2, 1.22 / (k * c.aspect)); at.set(0, mix(3.05, 3.3, low), NEAR + d + low * .5); to.set(0, mix(1.05, .55 + (free - .64) * 2 * k * d, low), -.4); },
  step(g, w, dt) {
    const me = g.me, S = me.S, K = kit, W = S.wide, B = me.body, out = w.out !== null, done = w.i >= w.plan.length; let mood = 'angry', stars = null; stagger += dt; ready(me, dt);
    const next = w.thing || w.plan.at(-1), full = (NEAR - FAR) / next.see, slow = out ? max(0, 1 - (w.t - w.out) * 2.2) : done ? max(0, 1 - home * .9) : 1; pace += ((full * slow) - pace) * min(1, dt * 5); roll = (roll + pace * dt) % GAP; foot += dt * (7 + pace * 1.9) * (slow > .1 ? 1 : 0);
    for (let i = 0; i < STRIPES; i++) { M.makeRotationX(-PI / 2).setPosition(0, UP - .005, FAR + .13 + roll + i * GAP); K.stripes.setMatrixAt(i, M); } K.stripes.instanceMatrix.needsUpdate = true;
    // ---- what is on its way. It stands still once he is out
    for (const l of Object.values(K.things)) for (const x of l) x.visible = false; for (const b of K.signs) b.visible = false; let soon = 0, n = 0, T = out ? w.out + (1 - slow) * .2 : w.t;
    for (let i = max(0, w.i - 1); i < min(w.plan.length, w.i + 3); i++) {
      const x = w.plan[i], u = 1 - (x.due - T) / x.see; if (u < 0 || u > 1.3) continue; const m = K.things[x.way][i % 2 === 0 ? 0 : 1], z = FAR + u * (NEAR - FAR), side = x.way === 'left' ? 1 : x.way === 'right' ? -1 : 0, ago = w.t - (x.hitAt ?? 1e9); m.visible = true; m.position.set(side * SIDE, UP, z); m.rotation.set(0, 0, 0);
      if (side) { m.position.y = UP + .5; m.body.rotation.x = z / .5; } else m.body.rotation.z = x.way === 'jump' ? sin(w.t * 9 + i) * .05 : 0; if (ago >= 0 && ago < 2) { m.position.y += sin(clamp(ago / .6) * PI) * 1.1; m.position.z = NEAR + .4 + ago * 1.5; m.position.x += (side || 1) * ago * 2.6; m.rotation.z = -ago * 7; }
      if (u < .12) soon = 1 - u / .12; if (i >= w.i && n < 2 && u < .97 && (i < 10 || this.demo)) { const b = K.signs[n++]; b.visible = true; b.children[1].material.color.set(COL[x.way]); b.way.rotation.z = TURN[x.way]; b.position.set(x.way === 'jump' || x.way === 'duck' ? 0 : -side * SIDE, x.way === 'duck' ? .85 : x.way === 'jump' ? 1.2 : .75, z); b.scale.setScalar(.8 + (g.set.calm ? 0 : sin(w.t * 9) * .05)); }
    } K.flaps.position.z = soon * .3; K.flaps.position.y = soon * .5; // the hatch lets it through
    // ---- he: running, and out of the way
    const run = sin(foot), a = w.act, t = a && !out ? w.t - a.at : 9, v = clamp(t / RUN.len), doing = t < RUN.len + .1 ? a.way : null, arc = sin(clamp(t / (RUN.len + .04)) * PI), quick = clamp(min(t / .1, (RUN.len + .1 - t) / .14)), hurt = stagger < .75 && !out ? 1 - stagger / .75 : 0; let o; B.position.y = UP;
    if (done && !out) { home += dt; if (home > .5) { me.face = PI; me.show(home < 1.5 ? 'flex' : 'idle', home, dt, { mood: 'glee' }); B.position.y = UP; me.finish(0); return null; } } else if (!done) me.face = 0;
    if (out) { const q = ease(clamp((w.t - w.out) / .3)); o = me.stand(0, { y: -.3 * q, roll: sin(w.t * 4) * .1, nod: -.25 * q }); B.position.z = .3 * q; B.rotation.x = .25 * q; for (const s of [-1, 1]) me.glove(s < 0 ? 'left' : 'right', [s * .6 * W, .5 + S.lift - .25 * q, .1]); mood = 'dizzy'; if (q > .9) stars = true; }
    else {
      const duck = doing === 'duck' ? quick : 0, up = doing === 'jump' ? arc : 0, sx = doing === 'left' ? -quick : doing === 'right' ? quick : 0; o = me.stand(0, { y: abs(run) * .05 - .5 * duck, roll: run * .06 - sx * .28 + hurt * sin(stagger * 26) * .25, nod: .12 + .3 * duck + hurt * .3, twist: run * .16 }); B.position.x = sx * .62; B.position.y = UP + up * .78 + abs(run) * .03; B.position.z = hurt * .35;
      for (const [s, k] of [['left', 1], ['right', -1]]) { const f = me.feet[s].to, r = run * k; if (up > .1) { f[1] += .2 * up; f[2] += k * .16; } else { f[1] += max(0, cos(foot) * k) * .2; f[2] += r * .24; f[3] = r * .5; } } const h = 1 - .35 * duck; if (up > .1) { me.glove('left', [-.55 * W, 1.05 + S.lift, -.1]); me.glove('right', [.55 * W, 1.05 + S.lift, -.1]); } else { me.glove('left', [-.42 * W + o.x, (.78 + S.lift - run * .14) * h, -.16 + run * .3]); me.glove('right', [.42 * W + o.x, (.78 + S.lift + run * .14) * h, -.16 - run * .3]); } if (hurt) mood = 'ouch';
      if (!this.demo && Math.floor(foot / PI) !== this.pad && !up) { this.pad = Math.floor(foot / PI); g.sfx('runStep', this.pad % 2); }
    }
    posed(me, mood, dt); return stars && me.world(me.head, V);
  },
  hear(g, e, w) {
    const { fx, me } = g, demo = this.demo, say = (t, c, n = 30) => { if (demo) return; const [x, y] = g.at(V.set(0, 2.35, NEAR)); g.hud.pop(x, y, t, c, n); };
    if (e.type === 'move') { if (demo) return; g.sfx('runMove', e.way); g.buzz(6); }
    else if (e.type === 'past') { if (e.sharp) fx.wave(V.set(0, .12, NEAR), 1.2, '#3ddbb4', true); if (demo) return; g.sfx('runPast', e); if (e.n % 6 === 0) say(['', 'NICE!', 'STILL RUNNING!', 'WHAT LEGS!', 'NOT A SCRATCH!'][e.n / 6], '#3ddbb4'); }
    else if (e.type === 'crash') { w.plan[e.i].hitAt = w.t; stagger = 0; me.head.kick([0, .5, 2.4], [8, 0, 4], [2, -2, 2]); V.set(0, .9, NEAR - .3); fx.pop(V, .7, COL[e.way]); fx.spray(V, 16, [COL[e.way], '#fff4dc', '#ffd23f'], 3.4); if (demo) return; fx.shake = .6; g.sfx('runCrash', e.way); g.buzz([40, 30, 60]); say({ jump: 'JUMP!', duck: 'DUCK!', left: 'GO LEFT!', right: 'GO RIGHT!' }[e.way], '#ff9a8a'); }
    else if (e.type === 'home') { home = 0; if (demo) return; g.sfx('cheer', 1.2); g.joy(1); g.hud.word('FINISHED!', 'AND NOT ONE METRE FURTHER', '#ffd23f', 1.5, 'high'); }
  },
};
