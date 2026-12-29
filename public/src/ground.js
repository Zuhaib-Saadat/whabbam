// The timed moves on the ground: Gut Buster, One-Two-Boom and the Turnaround punch.
// HERO: how the player throws them. FOE: how the opponent takes them. show: the effects.
import * as THREE from 'three';
import { paint, merge, ring, box, toy } from './toy.js';
import { ease, clamp, mix } from './motion.js';
import { PUNCH } from './sim.js';
const TAU = Math.PI * 2, SIDES = [['left', -1], ['right', 1]], { hit: HIT, len: LEN } = PUNCH.spin, TRAIL = .17, N = 22;
const COL = { gut: '#3ddbb4', onetwo: '#ff5a36', spin: '#a86bff' };
let kit = null, way = 1; const aim = { x: 0, y: 1.8, z: -.75 }; // the toolbox, which way he was spun, and where his head is in the ring

// ---------------------------------------------------------------- shapes, each built once. They age with the fight's own clock, so they hold still in a freeze and put themselves away whatever happens to him.
const fan = (n, r0, r1, w, col, z) => { const at = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = i % 2 ? .78 : 1, c = Math.cos(a), s = Math.sin(a), m = r0 + (r1 * k - r0) * .3, R = r1 * k; for (const [r, o] of [[r0, 0], [m, w], [R, 0], [r0, 0], [R, 0], [m, -w]]) at.push(c * r - s * o, s * r + c * o, z); } return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), col); };
const wheel = (n, r0, r1, w, col, z) => { const at = [], S = 7; for (let i = 0; i < n; i++) { const p = (k, o) => { const a = i / n * TAU + k * .75, r = r0 + (r1 - r0) * k, h = w * (1 - k) * o; return [Math.cos(a) * r - Math.sin(a) * h, Math.sin(a) * r + Math.cos(a) * h, z]; }; for (let j = 0; j < S; j++) { const a = j / S, b = (j + 1) / S; at.push(...p(a, -1), ...p(b, -1), ...p(b, 1), ...p(a, -1), ...p(b, 1), ...p(a, 1)); } } return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), col); };
const cloud = (r, col, z, grow = 0) => [paint(new THREE.CircleGeometry(r * .8 + grow, 24), col, [0, 0, z]), ...[...Array(9)].map((_, i) => { const a = i / 9 * TAU, k = i % 2 ? .27 : .36; return paint(new THREE.CircleGeometry(r * k + grow, 16), col, [Math.cos(a) * r * .8, Math.sin(a) * r * .8, z]); })];
const streak = (r, y, w, from, len, col, n = 26) => { const at = []; for (let i = 0; i < n; i++) { const q = j => { const u = j / n, a = from + u * len; return [Math.cos(a) * r, -Math.sin(a) * r, w * Math.sqrt(u) * Math.min(1, (1 - u) * 8)]; }, [x, z, h] = q(i), [X, Z, H] = q(i + 1); at.push(x, y - h, z, X, y - H, Z, X, y + H, Z, x, y - h, z, X, y + H, Z, x, y + h, z); } return paint(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)), col); };
const flat = list => new THREE.Mesh(merge(list), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: THREE.DoubleSide }));
const face = (m, cam) => m.quaternion.copy(cam.quaternion);
const PROPS = {
  gut: { halo: true, life: .34, make: () => flat([fan(16, .5, 1.62, .13, '#1c0f2e', 0), fan(16, .56, 1.5, .085, COL.gut, .02), fan(16, .6, 1.2, .04, '#fff', .04)]), move(m, u, p, cam) { face(m, cam); m.rotateZ(p.turn); m.scale.setScalar(p.size * (.75 + .5 * Math.sqrt(u))); m.material.opacity = Math.min(1, (1 - u) * 2.5); } },
  onetwo: { halo: true, life: .42, make: () => flat([...cloud(1, '#1c0f2e', 0, .07), ...cloud(1, COL.onetwo, .02), ...cloud(.78, '#ff9f1c', .04), ...cloud(.55, '#ffd23f', .06), ...cloud(.32, '#fff', .08)]), move(m, u, p, cam) { face(m, cam); m.rotateZ(p.turn + u * .3); m.scale.setScalar(p.size * (u < .7 ? .7 + .5 * Math.sqrt(u / .7) : 1.2 - (u - .7) * 1.6)); m.position.y = p.at.y + u * .35; m.material.opacity = Math.min(1, (1 - u) * 3); } },
  spin: { life: .95, make: () => flat([streak(.95, 1.75, .085, 0, 4.2, '#fff4dc'), streak(1.12, 1.25, .11, 2, 4.4, COL.spin), streak(.92, .75, .09, 4, 4.2, '#5bd8ff'), streak(.7, .35, .06, 1, 4, '#fff4dc')]), move(m, u, p) { m.rotation.y = p.dir * TAU * 3.4 * (1 - (1 - u) ** 1.7); m.scale.set(p.dir * p.size, p.size, p.size); m.material.opacity = Math.min(.9, (1 - u) * 2.2); } },
  pin: { halo: true, life: .42, make: () => flat([wheel(9, .3, 1.66, .27, '#1c0f2e', 0), wheel(9, .3, 1.5, .2, COL.spin, .02), wheel(9, .3, 1.15, .11, '#5bd8ff', .04)]), move(m, u, p, cam) { face(m, cam); m.rotateZ(p.turn + p.dir * u * 3.2); m.scale.set(-p.dir * p.size * (.7 + .45 * Math.sqrt(u)), p.size * (.7 + .45 * Math.sqrt(u)), 1); m.material.opacity = Math.min(1, (1 - u) * 2.5); } },
  teeth: { life: 1.15, make: () => toy([paint(ring(.15, .06, Math.PI, 14), '#ff6f8b', [0, 0, 0], [1, 1.15, 1]), ...[...Array(6)].map((_, i) => { const a = (i + .5) / 6 * Math.PI; return paint(box(.075, .07, .12), '#fff', [Math.cos(a) * .15, Math.sin(a) * .17, .08], 1, [0, 0, a]); })], { ink: .018 }), move(m, u, p) { const t = u * 1.15; m.position.set(p.at.x + p.dir * 1.3 * t, p.at.y + 4.3 * t - 4.7 * t * t, p.at.z + 1.1 * t); m.rotation.set(-.6 + t * 7, t * 3, t * 8); m.scale.setScalar(p.size * 1.5); } }, // out they fly
};
const made = {};
function play(id, at, size = 1, dir = 1) {
  const d = PROPS[id]; let p = made[id];
  if (!p) { const m = d.make(); m.name = 'ground ' + id; p = made[id] = { m, at: new THREE.Vector3() }; const live = (gl, scene, cam) => { const u = (kit.sim.t - p.born) / d.life; if (u < 0 || u >= 1 || kit.sim !== p.sim) { m.visible = false; m.scale.setScalar(0); } else d.move(m, u, p, cam); m.updateMatrixWorld(true); }; m.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.onBeforeRender = live; } }); }
  p.at.copy(at); p.born = kit.sim.t; p.sim = kit.sim; p.size = size * (kit.set.calm && d.halo ? .78 : 1); p.dir = dir; p.turn = Math.random() * 6; p.m.position.copy(at); p.m.visible = true; const scene = kit.him.root.parent; if (p.m.parent !== scene) scene.add(p.m);
}

// ---------------------------------------------------------------- the Turnaround: once all the way round, the way the slip was already turning
// Where the swinging glove is t seconds into the punch, seen from above: an angle and a distance from his own axis. Mirrored for the left hand.
const P = { a: 0, r: 0, y: 0, x: 0, z: 0 };
function swing(q, t) {
  const u = clamp(t / HIT), e = .4 * u + .6 * u * u, c = ease(u); P.x = mix(q.x0, q.cx, c); P.z = mix(q.z0, q.cz, c);
  P.a = mix(q.a0, q.a1, e); const in1 = ease(clamp(u / .4)), out = ease(clamp((u - .45) / .55)); P.r = mix(mix(q.r0, 1, in1), q.r1, out); P.y = mix(mix(q.y0, q.my, in1), q.y1, out); return P; // low and wide on the way round, wherever it started
}
function begin(F, q, s) { // his own axis moves into the body, so that he turns on the spot instead of around the middle of the ring
  const K = F.S.scale, g = F.gloves[q.hand].now, x = F.torso.now[0]; for (const p of F.parts()) p.now[0] -= x; q.x0 = x; q.z0 = 0; q.cx = aim.x / K - s * .1; q.cz = -.52 / K;
  const gx = g[0] * s, gz = g[2]; q.a0 = Math.atan2(-gz, gx); if (q.a0 < -Math.PI / 2) q.a0 += TAU; /* a hook that was already across still goes on forwards */ q.r0 = Math.hypot(gx, gz); q.y0 = g[1]; q.my = .8 + F.S.lift; const tx = (aim.x / K - q.cx) * s + .05, tz = (aim.z + .47 - F.root.position.z) / K - q.cz; q.a1 = Math.atan2(-tz, tx) + TAU; q.r1 = Math.hypot(tx, tz); q.y1 = aim.y / K; q.ready = true;
}
let trail = null;
function ribbon(F, q, s) { // the streak behind the glove, worked out from the same path
  if (!trail) { const g = new THREE.BufferGeometry(), at = [], col = [], c = new THREE.Color(); for (let i = 0; i < N - 1; i++) for (const b of [0, 1, 2, 3]) { const a = i * 5 + b, d = a + 5; at.push(a, d, d + 1, a, d + 1, a + 1); } g.setIndex(at); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 15), 3).setUsage(THREE.DynamicDrawUsage)); for (let i = 0; i < N; i++) for (const k of [COL.spin, COL.spin, '#fff', COL.spin, COL.spin]) { c.set(k); col.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); trail = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .85, side: THREE.DoubleSide, depthWrite: false })); trail.frustumCulled = false; trail.onBeforeRender = () => { if (kit && kit.sim.p.punch?.kind !== 'spin') { trail.visible = false; trail.scale.setScalar(0); trail.updateMatrixWorld(); } }; }
  if (trail.parent !== F.root) F.root.add(trail); const to = Math.min(q.t, HIT), from = Math.max(0, q.t - TRAIL); trail.visible = from < to; if (!trail.visible) return; trail.scale.setScalar(1);
  const a = trail.geometry.attributes.position; for (let i = 0; i < N; i++) { const u = i / (N - 1), w = .27 * u ** .7, p = swing(q, mix(from, to, u)); for (let j = 0; j < 5; j++) a.setXYZ(i * 5 + j, p.x + s * p.r * Math.cos(p.a), p.y + w * [-1, -.35, 0, .35, 1][j], p.z - p.r * Math.sin(p.a)); } a.needsUpdate = true;
}
export const HERO = {
  spin(F, sim, dt) {
    const q = sim.p.punch, s = q.hand === 'left' ? -1 : 1, g = F.gloves[q.hand], other = F.gloves[q.hand === 'left' ? 'right' : 'left'], S = F.S, B = F.body, W = S.wide, foot = F.feet[q.hand], base = F.feet[q.hand === 'left' ? 'right' : 'left']; if (!q.ready) begin(F, q, s);
    ribbon(F, q, s); const p = swing(q, q.t), u = clamp(q.t / HIT), v = clamp((q.t - HIT) / (LEN - HIT)), home = 1 - ease(clamp((v - .15) / .85));
    // he carries on a little past the blow, then unwinds into his stance
    const e = .4 * u + .6 * u * u, turn = v ? TAU + (.45 + .75 * Math.sin(clamp(v / .35) * Math.PI / 2)) * home : (TAU + .45) * e; B.rotation.y = s * turn; B.position.set(p.x * home, (Math.sin(u * Math.PI) * .1 + (v ? .06 * home : .06 * u)), p.z * home);
    const o = F.stand(0, { y: v ? .05 * home : mix(-.14, .08, u), twist: s * .35 * home, roll: -s * .22 * Math.sin(u * Math.PI), nod: .08 - Math.sin(u * Math.PI) * .4 });
    if (v < .55) { foot.to[0] = s * .5; foot.to[1] = .34; foot.to[2] = .3; foot.to[3] = -.7; base.to[0] = 0; } // on one leg
    other.aim([-s * .5 * W, .66 + S.lift, -.02], [.25, 0, 0]);
    if (q.t < HIT || v < .08) { const a = p.a - turn; g.snap([s * p.r * Math.cos(a), p.y, -p.r * Math.sin(a)]); g.to[4] = s * (a - Math.PI / 2 + .5); g.to[3] = 0; g.to[6] = g.to[7] = g.to[8] = 1.15 + u * .95; }
    else if (v < .4) { g.aim([-s * .3, q.y1 - .12, -.75], [0, s * 1.3, 0], [1.7, 1.7, 1.7]); } else g.aim([o.x + s * .33 * W, .86 + S.lift, -.3], [.25, 0, 0]);
    return u < .3 || v ? 'angry' : 'glee';
  },
};

// ---------------------------------------------------------------- how he takes them
const tail = f => ease(clamp((f.t - f.len + .4) / .4)); // 0 to 1 while he pulls himself together: the player sees the chance closing
const guard = (F, k, p, h, s, rot = [0, 0, 0]) => { const hy = F.S.head[1], G = [s * .3, hy - .3, .58]; F.glove(h, p.map((v, i) => mix(v, G[i], k)), rot.map(v => v * (1 - k))); };
// The Gut Buster turns him green, only where there is skin. Looked after while drawing, so the colour can never stay behind when something else interrupts.
function sick(F) {
  if (F.sick) return; const m = F.head.obj.children[0], col = m.geometry.attributes.color, was = col.array.slice(), now = was.slice(), c = new THREE.Color(), h = { h: 0, s: 0, l: 0 }, tint = (i, k) => { const L = Math.max(was[i], was[i + 1], was[i + 2]); [.3, .8, .26].forEach((v, j) => { now[i + j] = mix(was[i + j], L * v, k); }); }; let n = 0;
  for (let i = 0; i < was.length; i += 3) { c.setRGB(was[i], was[i + 1], was[i + 2]).getHSL(h); const hi = Math.max(c.r, c.g, c.b), s = 1 - Math.min(c.r, c.g, c.b) / hi; if (h.h > .015 && h.h < .11 && hi > .3 && s > .15 && s < .88) { n++; tint(i, .68); } }
  if (n < was.length * .013) for (let i = 0; i < was.length; i += 3) tint(i, .5); // somebody without skin turns green all over
  let on = false; F.sick = true; m.onBeforeRender = () => { const f = kit?.sim.foe, want = !!f && kit.him === F && f.state === 'stun' && f.why === 'gut' && f.t < f.len - .25; if (want === on) return; on = want; col.array.set(on ? now : was); col.needsUpdate = true; };
}
// A belly that goes on wobbling after a body blow, a little longer and wider with every punch of the row.
function jelly(F, much) {
  if (!F.jig) { F.jig = { t: -9, much: 0, sim: null }; for (const o of F.torso.obj.children.slice(0, 2)) o.onBeforeRender = () => { const j = F.jig, age = kit.sim.t - j.t, w = j.sim === kit.sim && age >= 0 && age < .9 ? Math.sin(age * 34) * j.much * Math.exp(-age * 4.5) : 0; if (!w && o.scale.x === 1) return; o.scale.set(1 + w, 1 - w * .9, 1 + w * 1.2); o.updateMatrixWorld(); }; }
  F.jig.t = kit.sim.t; F.jig.much = much; F.jig.sim = kit.sim;
}
const puff = F => { if (!kit || kit.set.calm) return; F.world(F.head, kit.V); kit.V.y -= .22; kit.V.z += .42; kit.fx.spray(kit.V, 3, ['#fff', '#d8f7ee'], 1.1, .5); };
export const FOE = {
  'stun:caught'(F, sim) { // he sees it coming: both hands to his cheeks
    const f = sim.foe, K = F.S.scale || 1, hy = F.S.head[1], j = Math.sin(f.t * 70) * .025, u = clamp(f.t / .1); F.stand(0, { x: j, y: .16 * u, z: -.16 * u, nod: -.12 }); F.head.to[6] = 1.1; F.head.to[7] = 1.22;
    for (const [h, s] of SIDES) { F.glove(h, [s * .47 + j, hy - .08, .12], [-1.3, 0, s * .35]); F.feet[h].to[0] = s * .13; F.feet[h].to[4] = -s * .6; }
    aim.x = F.head.now[0] * K; aim.y = (F.head.now[1] + F.body.position.y) * K; aim.z = F.root.position.z + F.head.now[2] * K; return 'shock';
  },
  'stun:gut'(F, sim) {
    const f = sim.foe, t = f.t, S = F.S, w = S.stance, k = tail(f), n = 1 - k, tall = kit ? Math.max(0, kit.me.S.scale * kit.me.S.head[1] - .95) : 0; let mood; sick(F); // he must not vanish behind a tall player
    if (t < .32) { // folded over the glove, everything but the belly still coming forward
      const u = Math.sin(clamp(t / .32) * Math.PI); F.body.position.y += u * .34; F.stand(0, { y: -.16, nod: .1 }); F.torso.to[2] = -.5; F.torso.to[3] = .75; F.torso.to[8] = .72; F.head.to[2] = .5; F.head.to[1] -= .2; F.head.to[6] = 1.22; F.head.to[7] = .9;
      for (const [h, s] of SIDES) { F.glove(h, [s * .42, S.torso[1] + .12, 1.05]); F.feet[h].aim([s * .24, .42, .8], [-.8, 0, 0]); } mood = 'ouch';
    } else { // hugging his belly, staggering about on knees that will not part, a gasp every half a second
      const b = (t - .32) / .52, g = Math.sin((b % 1) * Math.PI), a = (t - .32) * 3.4, x = Math.sin(a) * (.34 + tall * .35) * n, step = Math.abs(Math.sin(a * 2)) * n; if (Math.floor(b) !== F.gasp && n > .9) { F.gasp = Math.floor(b); F.head.kick([0, 1.6, 0], [-3.5, 0, 0]); F.torso.kick([0, 0, 0], [0, 0, 0], [3, -2.4, 3]); puff(F); }
      F.stand(0, { x, y: (-.42 + tall * .5 + g * .12) * n, z: .4 * n, nod: (.34 - g * .3) * n, roll: -x * .55, twist: k > 0 && k < 1 ? Math.sin(t * 30) * .5 * n : x * .9 }); F.torso.to[0] = -x * .3; F.torso.to[2] = -.2 * n; F.torso.to[3] = .62 * n; F.torso.to[5] = -x * 1.1; F.torso.to[1] += step * .04;
      for (const [h, s] of SIDES) { guard(F, k, [s * .25 + x * .25, S.torso[1] - .08 + tall * .45 + s * .06 + g * .03, .52 + s * .04], h, s, [.1, -s * .9, 0]); F.feet[h].to[0] = mix(s * S.foot[0] * w, s * .14 - x * .5, n); F.feet[h].to[1] += Math.max(0, s * Math.sin(a * 2)) * .1 * n; F.feet[h].to[4] = -s * .7 * n; } mood = k > .3 ? 'angry' : g > .45 ? 'shock' : 'ouch';
    }
    return f.flinch > 0 ? 'ouch' : mood;
  },
  'stun:onetwo'(F, sim) { // tall and rubbery: the chin stays up, the legs do not know yet
    const f = sim.foe, t = f.t, S = F.S, k = tail(f), n = 1 - k, a = t * 5.6, hip = Math.sin(a) * .24 * n * clamp(t / .4), up = 1 - clamp((t - .12) / .25), dip = Math.sin(clamp((t - .95) / .5) * Math.PI) ** 2, ring = Math.sin(t * 25) * Math.exp(-t * 1.6);
    F.stand(0, { x: -hip * .8, y: .2 * up - (.05 + dip * .42) * n, nod: (-.5 - up * .45 + dip * .25) * n, twist: ring * .9 + (k > 0 ? Math.sin(t * 30) * .5 * n : 0), roll: hip * 1.3 }); F.torso.to[0] = hip * 1.15; F.torso.to[5] = -hip * 1.1; F.head.to[7] = 1 + up * .22;
    for (const [h, s] of SIDES) { const l = a - .9 + s * .3; guard(F, k, [s * .66 + hip + Math.sin(l) * .16, S.torso[1] - .58 + Math.abs(Math.sin(l)) * .08, .14 + Math.cos(l) * .16], h, s, [1.35, 0, s * .2]); F.feet[h].to[0] = s * S.foot[0] * S.stance * (1 + (Math.sin(a * 2) * .35 - .25) * n); F.feet[h].to[4] = -s * .7 * n * Math.sin(a * 2); }
    return f.flinch > 0 || t < .3 ? 'ouch' : k > .3 ? 'angry' : 'dizzy';
  },
  'stun:spin'(F, sim) { // spun like a top, and like a top he starts to lean before he stops
    const f = sim.foe, t = f.t, S = F.S, k = tail(f), n = 1 - k, u = clamp(t / .95), hy = S.head[1];
    if (u < 1) {
      const c = Math.sin(u * Math.PI); F.body.rotation.y = way * TAU * 3 * (1 - (1 - u) ** 1.7); F.body.position.x = way * .3 * c; F.body.position.y += .14 * c; F.stand(0, { y: .06 }); const out = .75 + .4 * (1 - u);
      for (const [h, s] of SIDES) { F.glove(h, [s * out, hy - .45 + s * .15, 0], [0, s * 1.4, 0]); } F.feet.left.to[0] = -.08; F.feet.right.aim([.5, .4, 0], [0, 0, .5]); return u < .55 ? 'ouch' : 'dizzy';
    }
    // a small circle, then a long lean to one side that he only just saves by rowing with his arms
    const v = t - .95, far = ease(clamp((v - .6) / .3)) * (1 - ease(clamp((v - 1.1) / .3))), A = Math.min(1, v / .3) * (1 - far) * n, a = way * v * 7 + 1.2, x = Math.cos(a) * .38 * A + way * .66 * far, z = Math.sin(a) * .26 * A, row = t * 17;
    F.stand(0, { x, y: -.06 * n - far * .16, z, roll: -x * 1.05, nod: z * 1.1 - far * .1, twist: k > 0 && k < 1 ? Math.sin(t * 30) * .55 * n : 0 }); F.torso.to[0] -= way * far * .1;
    for (const [h, s] of SIDES) { guard(F, k, [s * .86 + x * .5 + Math.cos(row + s) * .22 * far, S.torso[1] + .12 - s * x * (1.25 - far * .8) + (Math.sin(row + s) * .3 + .12) * far, .12 + z * .4], h, s, [0, s * 1.2, 0]); F.feet[h].to[1] += Math.max(0, s * Math.cos(a)) * .16 * A + (s === -way ? .3 * far : 0); F.feet[h].to[0] += x * .4 * (1 - far) - (s === -way ? way * .2 * far : 0); }
    if (far > .5 && !f.flinch) return 'shock';
    return f.flinch > 0 ? 'ouch' : k > .3 ? 'angry' : 'dizzy';
  },
};

// ---------------------------------------------------------------- effects: stronger than a punch, weaker than the launcher and the knockout
export function show(e, g) {
  kit = g; const { me, him, fx, V } = g, calm = g.set.calm, belly = () => { him.world(him.torso, V); V.z += .55; return V; };
  if (e.type === 'punch' && e.kind === 'spin') { me.root.getWorldPosition(V); V.x += me.torso.now[0]; V.y = .05; fx.wave(V, .9, COL.spin, true); }
  if (e.type === 'dodge' && g.sim.p.opening?.id === 'spin') { me.root.getWorldPosition(V); V.x += me.torso.now[0] * .6; V.y = .05; fx.wave(V, 1.25, COL.spin, true); V.y = .9; fx.spray(V, calm ? 5 : 12, [COL.spin, COL.gut, '#fff'], 2.6, 1); } // only a perfect slip winds him up: the ring on the floor comes together with the arrow
  if (e.type === 'hit' && e.kind === 'body' && !e.special) jelly(him, g.sim.p.flow?.seq.length > 1 ? .2 : .09);
  if (e.type === 'flow' && !g.sim.foe.combo) { // each blow of a row shakes him more than the last
    const n = e.n; me.gloves[g.sim.p.last].kick([0, 0, 0], [0, 0, 0], [5 * n, 5 * n, 5 * n]);
    if (e.id === 'gut') { him.torso.kick([0, 0, -1.2 * n], [0, 0, 0], [3.2 * n, -3.4 * n, 1.5 * n]); him.head.kick([0, .9 * n, 0]); fx.wave(belly(), .55 + .3 * n, COL.gut); fx.spray(V, 4 * n, [COL.gut, '#fff'], 2.2 + n * .4); }
    else { him.head.kick([0, 0, 0], [0, 5 * n, 0]); him.world(him.head, V); V.z += .45; fx.wave(V, .4 + .25 * n, COL.onetwo); fx.spray(V, 4 * n, [COL.onetwo, '#ffd23f'], 2.2 + n * .4, 2); } fx.shake = Math.max(fx.shake, .15 + n * .1);
  }
  if (e.type === 'combo' && e.armor && !e.stun && e.id !== 'launch') { // in the middle of his combo: it bounces off, his gloves shrug, and he does not miss a beat
    if (e.id === 'gut') belly(); else { him.world(him.head, V); V.z += .45; } fx.pop(V, .24, '#c9b8e8'); fx.spray(V, 6, ['#c9b8e8', '#fff'], 2, 1); him.torso.kick([0, 0, .8]); for (const [h] of SIDES) him.gloves[h].kick([0, 1.4, 0]); me.gloves[e.hand].kick([0, .6, 3.2]); me.torso.kick([0, 0, 1]); return;
  }
  if (e.type !== 'combo' || e.id === 'launch') return; const full = !!e.stun, k = (full ? 1 : .58) * (him.S.scale || 1), s = e.hand === 'left' ? -1 : 1, bits = full && !calm ? 25 : 11, col = COL[e.id]; him.gasp = -1;
  if (e.id === 'gut') { jelly(him, full ? .34 : .22); him.torso.kick([0, 0, full ? -4 : -2], [0, 0, 0], full ? [6, -7, 5] : [3, -3, 2]); him.world(him.torso, V); V.z -= .55; play('gut', V, k); belly(); fx.wave(V, 1.7 * k, col); fx.wave(V, 1.05 * k, '#fff'); fx.spray(V, bits, [col, '#fff', '#c9ffef'], 4.6, 1); }
  if (e.id === 'onetwo') { if (full) him.head.kick([0, 3, 0], [-9, 0, 0]); him.world(him.head, V); V.z -= .5; play('onetwo', V, .98 * k); V.z += .95; V.y -= .2; if (full) play('teeth', V, 1, s); fx.spray(V, bits, [col, '#ffd23f', '#fff'], 4.6, 3); }
  if (e.id === 'spin') { way = -s; him.flinch('hook', e.hand, 1.7); him.world(him.head, V); V.z += .5; V.x += s * .3; fx.pop(V, .52 * k, col); fx.spray(V, bits, [col, '#5bd8ff', '#fff'], 4.6, 1.4); V.x = him.head.now[0]; V.z -= 1.05; play('pin', V, k, s); V.copy(him.root.position); V.y = him.S.float || 0; if (full) play('spin', V, him.S.scale || 1, -s); V.y = .05; fx.wave(V, 1.7, col, true); }
  // One that does not stun (he was ready for it, or in his own combo) is only a harder hit, and nothing may bend the time of his tune.
  fx.shake = Math.max(fx.shake, full ? .9 : .5); fx.zoom = full ? .8 : .45; if (!full) return g.sim.foe.combo ? 0 : g.stop(.05); g.stop(.115); g.slow(e.id === 'spin' ? .3 : .22, .5); if (!calm) g.hud.flash(col, .3);
}
