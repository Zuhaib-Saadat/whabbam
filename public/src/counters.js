// His counters: he evades a punch, you fly past him and stumble, and before you have caught yourself he sends one back. The rules are in sim.js (COUNTER), who throws what is in foes.js, and the words are in bubbles.js.
// 1. The evasion: your glove goes through the empty place where he was. Every boxer gets out of the way in his own fashion, and differently for each punch (ACT).
// 2. The miss: your own punch pulls you along, then you row with your arms and cannot punch (reel, row). A dodge cuts in at once, from any pose.
// 3. The answer: he winds up meanwhile, bigger and wilder than for an ordinary punch (windup).
// 4. Dodged: a door of light flies open behind him, for exactly as long as any punch is a WHABBAM! (the sign in front of him is in hud.js).
import * as THREE from 'three';
import { STRIKE, COUNTER, JUGGLE } from './sim.js';
import { ease, clamp, mix } from './motion.js';
import { toy, paint, merge, ball, tube, ring } from './toy.js';
import * as roo from './roo.js';
import { EVADE } from './bosses.js';
const { sin, cos, abs, PI, max, min, random, exp } = Math, sgn = h => h === 'left' ? -1 : 1, INK = '#1c0f2e';
const SLOW = .36, GONE = .06, BACK = .17; // seconds: how long time bends (real ones), until he is out of the way, and how long he takes to come back from there
let G = null, H = null, kit = null, drip = 0; // G: the game's toolbox, H: the evasion that is going on

// ---------------------------------------------------------------- how each of them gets out of the way
// (k: your punch, t: seconds since it should have landed, u: the same from 0 to 1 when he comes back, y: the height of his head)
// All x count towards the side he goes to, where your fist does not go. o: how he stands, as in stand(). b: his whole figure about his feet, [x, y, z], [rx, ry, rz], [sx, sy, sz].
// near, far: his gloves, the one on that side first. feet: how far they move, the same way round. torso, head: more for those two, x, y, z and turns. miss: where your fist goes instead, x and y.
const back = (r, z, o) => ({ b: [[0, 0, z], [-r, 0, 0]], ...o });
const ACT = { ...EVADE, // the bosses who are only met on the way have theirs in bosses.js
  chef: (k, t, u, y) => k === 'body' ? { b: [[0, .03, -.5], 0, [.88, 1.13, .55]], o: { nod: .4 }, near: [.86, y - .05, .1], far: [-.86, y - .05, .1], mood: 'shock' } // draws his belly in
    : k === 'upper' ? back(.7, -.1, { o: { nod: -.1 }, near: [.95, 1.25, .2], far: [-.95, 1.25, .2], mood: 'shock' })
    : { b: [0, 0, [1.26, .5 + sin(t * 40) * .02, 1.26]], near: [.46, y + .3, .22], far: [-.46, y + .3, .22], mood: 'shock', miss: [0, .12] }, // flat as a pancake, holding his hat
  disco: (k, t, u, y) => k === 'hook' ? { o: { y: -.8 }, feet: [[.55, 0, 0], [-.55, 0, 0]], near: [.95, 1.35, .1], far: [-.95, 1.35, .1], mood: 'glee' } // the splits
    : k === 'body' ? { b: [[0, 0, -.72], [.3, 0, 0]], o: { nod: -.3 }, near: [.62, y, .3], far: [-.62, y, .3], mood: 'glee' }
    : k === 'upper' ? back(.86, .05, { near: [.8, 1.5, .25], far: [-.8, 1.5, .25], mood: 'glee' }) // limbo
    : { b: [[.22, 0, 0], [0, 0, -.2]], o: { x: .1, roll: -.12, y: sin(t * 22) * .03 }, near: [.62, y + .62, .1], far: [-.6, .95, .2], mood: 'glee' }, // points at the ceiling
  snooze: (k, t, u, y) => { const up = u > .82, o = { near: [.56, .4, .25], far: [-.56, .4, .25], mood: up ? 'shock' : 'nap' }; return k === 'body' ? { ...o, b: [[.42, 0, -.3], [0, 0, -.2]], o: { roll: -.45, nod: .3 } } : k === 'upper' ? back(.8, -.05, { ...o, o: { nod: -.35 } }) : { ...o, o: { y: -.86, nod: .55, roll: -.25, x: .36 } }; }, // nods off under it
  magic: (k, t, u, y) => ({ b: [[.74, 0, -.1], 0, t < .035 ? [.05, .05, .05] : 0], o: { roll: -.06, nod: -.08 }, near: [.42, y - .5, .45], far: [-.62, y - .28, .45], mood: 'glee', cape: true }), // only his cape is still there
  lumber: (k, t, u, y) => { const f = clamp(t / .1), a = f * f, o = { near: [.68, .85, .05], far: [-.68, .85, .05], mood: 'calm' }; return k === 'jab' || k === 'hook' ? { ...o, b: [[-.76 * a, .1 * a, 0], [0, 0, -1.2 * a]] } : { ...o, b: [[0, .1 * a, 0], [-1.12 * a, 0, 0]] }; }, // timber!
  nana: (k, t, u, y) => { const n = sin(t * 60) * .05; return k === 'body' ? { b: [[0, .04, -.66], [.1, 0, 0]], o: { nod: .2 }, near: [.72, .72 + n, .1], far: [-.72, .72 - n, .1], mood: 'shock' } : k === 'upper' ? back(.75, -.08, { near: [.2, y - .5 + n, .6], far: [-.2, y - .5 - n, .6], mood: 'calm' }) : { b: [0, 0, [1.06, .74, 1.06]], o: { y: -.6, nod: .75, z: .1 }, near: [.3, .3 + n, .62], far: [-.3, .3 - n, .62], mood: 'calm' }; }, // where has that stitch gone?
  orbit: (k, t, u, y) => { const a = 1.3 + u * .3, up = { jab: .78, hook: .78, body: .8, upper: .55 }[k]; return { b: [[-sin(a), 1 - cos(a) + up + sin(t * 9) * .05, k === 'upper' ? -.5 : -.05], [0, 0, -a]], near: [.95, 1.35 + sin(t * 16) * .2, .2], far: [-.95, 1.35 - sin(t * 16) * .2, .2], feet: [[.12, sin(t * 16) * .14, 0], [-.12, -sin(t * 16) * .14, 0]], mood: 'glee', miss: [0, -.86] }; }, // swims over it
  fizz: (k, t, u, y) => { const j = sin(t * 46) * .07 * (1 - u * .5), o = { near: [.7, 1.1 + j, .3], far: [-.7, 1.1 - j, .3], mood: 'shock' }; return { jab: { ...o, torso: [.34 + j, -.04, 0, 0, 0, -.5], head: [.74 + j * 1.6, -.2, 0, 0, 0, -.95] }, hook: { ...o, torso: [j, -.2, -.25, -.4, 0, 0], head: [j * 1.6, -.6, -.7, -.7, 0, 0] }, body: { ...o, torso: [.62 + j, 0, -.35, 0, 0, .4], head: [-.05 + j, -.04, -.05, 0, 0, .4] }, upper: { ...o, torso: [j, 0, .05, -.4, 0, 0], head: [j * 1.6, -.2, -.72, -.75, 0, 0] } }[k]; }, // made of rubber
  maestro: (k, t, u, y) => k === 'body' ? { b: [[.76, .06, 0], [0, 2 * PI * ease(clamp(u * 1.15)), 0]], near: [.3, y + .5, 0], far: [-.62, 1.2, .1], mood: 'glee' } // ole
    : k === 'upper' ? back(.7, -.08, { o: { nod: -.15 }, near: [.95, 1.5, .1], far: [-.95, 1.3, .1], mood: 'nap' })
    : { o: { y: -.72, nod: .8, z: .12 }, feet: [[.05, 0, -.3], [0, 0, .1]], near: [.98, 1.05, -.2], far: [-.12, .72, .6], mood: 'nap', miss: [0, .14] }, // takes a bow
  roo: (k, t, u, y) => k === 'upper' ? { b: [[0, .4 * sin(PI * (.25 + u * .6)), -.6], [-.62, 0, 0]], near: [.75, 1.3, .3], far: [-.75, 1.3, .3], feet: [[0, .2, .2], [0, .2, .2]], mood: 'glee' }
    : { b: [[0, sin(PI * (.3 + u * .45)) ** .7, -.12], [.18, 0, 0], [.95, 1.08, .95]], o: { nod: .3 }, near: [.72, 1.35, .3], far: [-.72, 1.35, .3], feet: [[.08, .34, .15], [-.08, .34, .15]], mood: 'glee', miss: [0, -.98] }, // hops over it
  champ: (k, t, u, y) => { const o = { near: [.72, .92, .15], far: [-.1, y - .56, .6], look: 1, mood: 'nap' }; return k === 'body' ? { ...o, b: [[.66, 0, -.1], [0, .9, 0]], far: [-.5, 1.1, .4] } : k === 'jab' ? { ...o, b: [[.16, 0, 0], [0, 0, -.2]] } : back(k === 'hook' ? .5 : .62, k === 'hook' ? -.25 : -.15, { ...o, o: { y: k === 'hook' ? -.3 : 0 } }); }, // yawns and does not even look
};
const FIST = { straight: [.95, -.34, -.32], hook: [1.06, -.42, .32], upper: [.6, -1.38, .34], overhead: [.5, 1.04, .1] }, BODY = { straight: [.1, 0, .6, .08, .05], hook: [.2, 0, .8, .1, .05], upper: [.18, -.3, .35, .28, .12], overhead: [.1, .12, .25, .1, -.2] }; // x, y, twist, roll, nod
// The same places as for his usual punches, so that they are known, only bigger, hotter and with sparks.
function windup(F, f, a, dt) {
  const s = sgn(a.hand), other = s < 0 ? 'right' : 'left', late = clamp(f.t / a.T), g = F.gloves[a.hand], hy = F.S.head[1], q = late * late * .05, j = () => (random() - .5) * q, [x, y, z] = FIST[a.kind], k = 1.1 + late * .5;
  { const [bx, by, twist, roll, nod] = BODY[a.kind], o = F.stand(F.t * .4, { x: s * bx, y: by, twist: -s * twist, roll: -s * roll, nod }); F.glove(other, [-s * .3 + o.x, hy - .35 + o.y, .55], [-.4, 0, 0]); }
  F.glove(a.hand, [s * x + j(), hy + y + j(), z + j()], [a.kind === 'overhead' ? -.9 : 0, 0, 0]); g.to[6] = g.to[7] = g.to[8] = k; hot(g, .3 + late * .5 + (a.cued ? .22 * sin(F.t * 40) : 0));
  if ((drip -= dt) < 0) { drip = .05; F.world(g, G.V); G.fx.spray(G.V, 1, ['#ff4b4b', '#ffd23f'], 1.5, 1.4); }
}
const hot = (g, k) => { const m = g.obj.skin; k = clamp(k); m.color.setRGB(1, 1 - k * .85, 1 - k * .6); m.emissive.setRGB(k * .55, 0, k * .12); };

// The opponent from the moment your punch should have landed until his own is on its way. Returns his mood, or nothing for the usual pose of that punch.
const PARTS = F => F.list ||= F.parts(), Q = { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1, 1] }, NIL = [0, 0, 0], ONE = [1, 1, 1];
export const FOE = {
  counter(F, sim, dt) {
    const f = sim.foe, a = f.atk; if (!G) return;
    if (f.state === 'strike') { free(); drip -= dt; F.world(F.gloves[a.hand], G.V); G.fx.spray(G.V, 2, ['#ff4b4b', '#ffd23f', '#fff'], 1.6, .8); return; }
    const kick = a.kind === 'kick', on = H && H.F === F && (H.t += dt) < H.len + BACK, out = on && H.t < H.len;
    if (kick) roo.FOE.kick(F, sim); else if (!out && !a.fake) windup(F, f, a, dt); if (!on) { if (H) free(); return a.fake ? undefined : 'angry'; }
    const t = H.t, d = H.d, hy = F.S.head[1], w = ease(clamp(t / GONE)) * (out ? 1 : 1 - ease(clamp((t - H.len) / BACK))), p = ACT[H.name](H.kind, min(t, H.len), clamp(t / H.len), hy), B = F.body, [bp, br, bs] = p.b || NIL;
    Q.p = bp || NIL; Q.r = br || NIL; Q.s = bs || ONE; // his whole figure
    B.position.set(mix(B.position.x, Q.p[0] * d, w), mix(B.position.y, Q.p[1] + (F.S.float || 0), w), mix(B.position.z, Q.p[2], w)); B.rotation.set(mix(B.rotation.x, Q.r[0], w), out || !p.b || abs(Q.r[1]) < 3 ? Q.r[1] * d * w : 0, mix(B.rotation.z, Q.r[2] * d, w)); B.scale.set(mix(B.scale.x, Q.s[0], w), mix(B.scale.y, Q.s[1], w), mix(B.scale.z, Q.s[2], w));
    if (H.cape) cape(F, t, d); if (!out) return a.fake ? undefined : 'angry';
    const o = p.o || {}, at = F.stand(0, { ...o, x: (o.x || 0) * d, roll: (o.roll || 0) * d, twist: (o.twist || 0) * d }), near = d < 0 ? 'left' : 'right', far = d < 0 ? 'right' : 'left', add = (part, v) => { if (v) for (let i = 0; i < 6; i++) part.to[i] += v[i] * (i === 0 || i > 3 ? d : 1); }; // x, and the turns to a side, are mirrored
    add(F.torso, p.torso); add(F.head, p.head); if (p.look) F.head.to[4] = p.look * d * .8; for (const [h, v] of [[near, p.near], [far, p.far]]) F.glove(h, [v[0] * d, v[1] + min(0, at.y) * .7, v[2]], [-.2, 0, 0]);
    if (p.feet) [near, far].forEach((h, i) => { const q = F.feet[h].to, v = p.feet[i]; q[0] += v[0] * d; q[1] += v[1]; q[2] += v[2]; });
    if (t < GONE) { const k = ease(t / GONE); PARTS(F).forEach((q, i) => { const was = H.was[i] ||= q.now.slice(); for (let j = 0; j < 9; j++) { q.now[j] = mix(was[j], q.to[j], k); q.vel[j] = 0; } }); } // out of the way in no time, however late your punch was
    return p.mood;
  },
};
function cape(F, t, d) { // it keeps standing there, your fist blows it up, and it falls down empty
  const m = F.toy ||= F.body.parent.add(CAPE()) && F.body.parent.children.at(-1), hit = sin(clamp((t - .05) / .22) * PI), fall = ease(clamp((t - H.len * .75) / .16)); m.visible = fall < .95; kit.idle = 0; m.position.set(-d * .06, 0, -.05 - .22 * hit); m.rotation.set(-.3 * hit, 0, sin(t * 30) * .06); m.scale.set(1 + .25 * hit + fall * .4, max(.02, (1 - fall) * (1 + .06 * hit)), 1 + .7 * hit + fall * .4);
}
const CAPE = () => { const m = toy([paint(tube(.2, .62, 1.42, 22), '#8a2be2', [0, .78, 0], [1, 1, .62]), paint(ring(.23, .07), '#e8453c', [0, 1.48, 0], [1, 1, 1], [PI / 2, 0, 0]), paint(tube(.42, .42, .05, 26), '#2b2140', [0, 1.62, 0]), paint(tube(.28, .24, .42, 22), '#2b2140', [0, 1.84, 0]), paint(tube(.258, .253, .1, 22), '#e8453c', [0, 1.7, 0]), paint(ball(.05, 10, 8), '#ffd23f', [0, 1.4, .24])]); m.children[0].onBeforeRender = () => { if (kit.idle > 3) m.visible = false; }; return m; };
function free() { if (H?.F.toy) H.F.toy.visible = false; H = null; }

// ---------------------------------------------------------------- you
// F.lurch: t since the punch went past him, m how much of the stumble shows (nothing at all while you lean), spin the turn a hook has you do, flail a punch you tried meanwhile, hit: not a miss but a blow of his, see stagger.js
const TURN = .46, D = new THREE.Vector3(), M = new THREE.Matrix4();
export function reel(F, sim, dt, P) { // before stand(): where his body goes. Says whether his arms and legs are busy with it.
  const L = F.lurch, p = sim.p, B = F.body; if (!L) return false; if (p.hurt && !L.hit || p.dead || p.special || !(p.off || p.reel) && L.m < .03) { F.lurch = null; return false; }
  L.t += dt; L.flail = max(0, L.flail - dt); const t = L.t, s = L.s, K = L.kind, lean = !!p.lean; if (lean) L.cut = !L.hit; L.m = lean || !(p.off || p.reel) ? L.m * exp(-dt * (lean ? 48 : 16)) : L.m + ((L.top || 1) - L.m) * min(1, dt * 9);
  const e = L.e = ease(clamp(t / .09)) * (1 - ease(clamp((t - .2) / .24))) * L.m, r = L.r = ease(clamp((t - .2) / .14)) * mix(1, .55, clamp((t - .45) / .5)) * L.m, w = sin((t - .2) * 12.5), f = sin(clamp(L.flail / .3) * PI) * L.m;
  if (K === 'hook') { const to = L.cut ? 0 : s * 2 * PI * ease(clamp((t - .03) / TURN)); if (L.cut) { L.spin = Math.atan2(sin(L.spin), cos(L.spin)) * exp(-dt * 40); } else L.spin = to; } // all the way round, unless a dodge calls him back
  const tip = { jab: -.62, hook: -.1, body: -.8, upper: .34 }[K] * e + (.26 * w + (K === 'upper' ? .06 : -.03)) * r - .16 * f; B.rotation.set(tip, L.spin, { jab: s * .16, hook: s * .2, body: s * .34, upper: -s * .14 }[K] * e + .15 * r * sin((t - .2) * 8.3)); B.position.y = K === 'upper' ? .36 * sin(clamp(t / .34) * PI) * L.m : K === 'hook' ? .05 * e : 0;
  P.nod += (K === 'upper' ? -.45 : K === 'body' ? .15 : .1) * e - .25 * w * r; P.y -= K === 'body' ? .16 * e : .04 * r; P.z -= (K === 'jab' ? .2 : 0) * e; P.twist += { jab: s * .75, hook: 0, body: s * .9, upper: -s * .3 }[K] * e; return true;
}
export function row(F, hand, o) { // after stand(): one arm, and the leg on that side
  const L = F.lurch, { t, s, kind: K, e, r } = L, h = sgn(hand), mine = h === s, k = F.S.scale, up = F.S.lift, foot = F.feet[hand].to, g = F.gloves[hand], tire = mix(1, .6, clamp((t - .45) / .6));
  if (K === 'jab') { if (mine) foot[2] -= .3 * e; else { foot[0] += h * .16 * e; foot[1] += .62 * e; foot[2] += .55 * e; foot[3] -= 1.1 * e; } } else if (K === 'hook') { if (!mine) { foot[1] += .32 * e; foot[0] += h * .3 * e; } } else if (K === 'body') { foot[0] += h * .16 * e; foot[2] += (mine ? -.34 : .42) * e; foot[1] += mine ? 0 : .3 * e; } else { foot[1] += (mine ? .05 : .16) * e; foot[2] += .12 * e; foot[3] -= .7 * e; }
  { const q = (t - .2) * 12.5 + (mine ? 0 : PI), st = max(0, sin(q)) * r; foot[1] += st * .17; foot[2] -= cos(q) * .1 * r; foot[0] += h * .07 * r; } // and small steps to keep up
  if (L.m < .25) return false; // a dodge has its own arms
  if (mine && t < .2) { // it flies on, through the place where he was
    const [x, y, z] = L.to, v = clamp(t / .11), a = 1 - (1 - v) ** 2, n = L.from; if (K === 'hook') g.snap([mix(n[0], -s * .62, a), mix(n[1], y, a), mix(n[2], -1, a)]); else { D.set(mix(n[0], x, a), mix(n[1], y, a), mix(n[2], z, a)); F.body.updateMatrix(); D.applyMatrix4(M.copy(F.body.matrix).invert()); g.snap([D.x, D.y, D.z]); } // his body tips over, but the punch goes straight on g.to[6] = g.to[7] = 1.25; g.to[8] = 1.35; if (K === 'upper') g.to[3] = 1.3; return true;
  }
  if (t < .24 && !mine) { F.glove(hand, K === 'upper' ? [h * .62, .5 + up, .1] : [h * .74, 1.02 + up, .3], NIL); return true; } // the other one for balance
  const q = t * 19 * mix(1, .8, clamp(t - .4)) + (h > 0 ? PI : 0), fl = mine ? sin(clamp(L.flail / .3) * PI) : 0; F.glove(hand, [o.x + h * (.7 + .1 * cos(q)) * F.S.wide, 1 + up + o.y + sin(q) * .56 * tire - fl * .2, -.02 + cos(q) * .3 * tire - fl * .5], NIL); return true;
}
const DEEP = { jab: -.8, hook: -.3, body: -.42, upper: -.2 };
function miss(e) { // the punch goes on to where he no longer is
  const { me, him } = G, s = sgn(e.hand), k = me.S.scale, [dx, dy] = ACT[e.foe]?.(e.kind, .1, .4, him.S.head[1]).miss || NIL, x = me.aimX || 0, y = me.aimY || 1.8, low = me.aimLow || .95, K = e.kind; me.trip = null;
  const to = { jab: [x + dx - s * .08, y + .3 + dy, DEEP.jab], hook: [x - s * .9, y + .05 + dy, DEEP.hook], body: [x - s * .62, low - .05, DEEP.body], upper: [x - s * .12, y + 1.02, DEEP.upper] }[K];
  me.lurch = { t: 0, s, kind: K, m: 1, e: 0, r: 0, spin: 0, flail: 0, cut: false, from: me.gloves[e.hand].now.slice(0, 3), to: [to[0] / k, to[1] / k, (to[2] - me.root.position.z) / k] }; kit.n = 0; kit.part = me.gloves[e.hand];
}

// A punch that found only air without him doing anything (breath.js, giddy.js): the streak behind it, and with nothing left in you all of that stumble, once round
export function swish(e, g, all) { G = g; if (!kit) build(g.me.root.parent); if (all) miss({ ...e, kind: 'hook', foe: '' }); kit.n = 0; kit.t = 0; kit.wide = 1.7; kit.part = g.me.gloves[e.hand]; }

// ---------------------------------------------------------------- the streak your fist leaves in the empty air, and the light behind him when the door is open
function build(scene) {
  const flat = (list, order) => { const m = new THREE.Mesh(merge(list), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = order; m.frustumCulled = false; m.visible = false; scene.add(m); return m; };
  const rays = []; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, w = PI / 14 * (i % 2 ? .55 : .8), r = i % 2 ? 2.6 : 3.3, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(cos(a - w) * r, sin(a - w) * r); sh.lineTo(cos(a + w) * r, sin(a + w) * r); rays.push(paint(new THREE.ShapeGeometry(sh), i % 2 ? '#ffd23f' : '#fff4dc')); }
  const g = new THREE.BufferGeometry(), at = [], col = []; for (let i = 0; i < N - 1; i++) at.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); for (let i = 0; i < N; i++) col.push(1, 1, 1, i / N, 1, 1, 1, i / N); g.setIndex(at); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 6), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  const swish = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); swish.frustumCulled = false; swish.visible = false; swish.renderOrder = 2; scene.add(swish);
  kit = { rays: flat(rays, 1), swish, way: [...Array(N)].map(() => new THREE.Vector3()), n: 0, t: 9, wide: 1, part: null, open: 0, pay: 9, idle: 0, warm: 2 }; kit.rays.onBeforeRender = swish.onBeforeRender = () => { if (++kit.idle > 3) kit.rays.visible = swish.visible = false; };
}
const N = 12, A = new THREE.Vector3(), C = new THREE.Vector3();
function streak(dt) { // a ribbon through the last places of your glove, always facing the camera
  const { swish: m, way } = kit; kit.t += dt; m.visible = kit.t < .3 && !G.sim.p.lean; if (!m.visible) return; if (kit.t < .14) { G.me.world(kit.part, A); if (!kit.n) way.forEach(q => q.copy(A)); else { const q = way.shift(); way.push(q.copy(A)); } kit.n++; }
  const a = m.geometry.attributes.position; for (let i = 0; i < N; i++) { const q = way[i]; A.copy(way[min(N - 1, i + 1)]).sub(way[max(0, i - 1)]).cross(C.copy(G.fx.camera.position).sub(q)); if (A.lengthSq() > 1e-8) A.setLength(.26 * kit.wide * i / N); a.setXYZ(i * 2, q.x + A.x, q.y + A.y, q.z + A.z); a.setXYZ(i * 2 + 1, q.x - A.x, q.y - A.y, q.z - A.z); }
  a.needsUpdate = true; m.material.opacity = (G.set.calm ? .5 : .85) * (1 - ease(clamp((kit.t - .12) / .18)));
}
// Called by the display on every picture of a fight. Returns where his head is on the screen, and how big half a step is there, while the player may hit back.
function tick(sim, dt) {
  const { rays, swish } = kit, calm = G.set.calm, o = sim.p.opening, him = G.him; kit.idle = 0; if (kit.warm) { kit.warm--; rays.visible = swish.visible = true; rays.scale.setScalar(1e-4); return; } // drawn once out of sight, so that the first evasion does not stutter
  if (H && sim.foe.state !== 'wind') free(); if (kit.t < .3) streak(dt);
  const live = !!o?.any; kit.pay += dt; const paid = kit.pay < .55; if (live) kit.open += dt; else { if (kit.open && !paid && sim.foe.state === 'recover') G.sfx('evade', 'shut'); if (!paid) kit.open = 0; }
  const f = sim.foe, last = !live && !paid && f.state === 'air' && !f.dropped && !sim.timeUp && f.air.n === JUGGLE.flights.length - 1; // the last flight of a juggle has them too, in red
  rays.visible = live || paid || last; if (last) { const u = f.t / f.air.T; rays.position.set(him.root.position.x, 2.1, him.root.position.z - 1.4); rays.quaternion.copy(G.fx.camera.quaternion); rays.rotateZ(calm ? .1 : u * 2.6); rays.scale.setScalar(.9 + u * .5); rays.material.color.set('#ff5a4b'); rays.material.opacity = clamp(u * 3) * (calm ? .3 : .6); } else if (rays.visible) {
    const u = paid ? 1 + .5 * ease(clamp(kit.pay / .12)) : ease(clamp(kit.open / .1)) * (1 + .12 * (1 - o.t / COUNTER.within)); G.him.world(him.torso, G.V); rays.position.set(him.root.position.x + him.torso.now[0] * .5, 1.45, him.root.position.z - 1.1); rays.quaternion.copy(G.fx.camera.quaternion); rays.rotateZ(calm ? .1 : (kit.open + kit.pay % 9 * (paid ? 1.6 : 0)) * 1.1);
    rays.scale.setScalar(max(.01, u) * (calm ? .85 : 1)); rays.material.color.set(paid ? '#ff9bea' : '#fff'); rays.material.opacity = (calm ? .4 : .85) * (paid ? 1 - ease(clamp((kit.pay - .25) / .3)) : 1);
  }
  if (!live) return null; him.world(him.head, G.V); const [x, y] = G.at(G.V); G.V.y += .5; return [x, y, abs(y - G.at(G.V)[1])];
}
export function show(e, g) {
  G = g; if (!kit) build(g.me.root.parent); g.hud.spot = tick; const { him, fx, V } = g;
  switch (e.type) {
    case 'enter': free(); break;
    case 'evade': { // time bends for a moment while your fist goes past him: that is the picture that has to stay
      const a = g.sim.foe.atk, s = sgn(e.hand); if (a.fake) a.counter = true; /* the rules never look at that on a feint: it only tells the figure whose turn it is */ free(); H = { F: him, name: ACT[e.foe] ? e.foe : 'disco', kind: ACT[e.foe] && DEEP[e.kind] ? e.kind : 'jab', t: 0, d: e.kind === 'body' ? s : -s, len: clamp(a.T * .38, .22, .36), cape: e.foe === 'magic', was: [] };
      miss({ ...e, kind: H.kind, foe: H.name }); kit.t = 0; kit.wide = 1; g.slow(SLOW, .34); g.sfx('evade', { foe: e.foe, kind: H.kind }); g.buzz([10, 60, 16, 60, 10]); him.world(him.head, V); if (H.cape) fx.spray(V, 16, ['#b388ff', '#fff', '#ffd23f'], 2.4, 1.6); else fx.spray(V, 5, ['#9be8ff', '#fff'], 2.2, 1.6); break;
    }
    case 'wobble': { const L = g.me.lurch; if (!L || L.cut || L.flail > .12) break; L.flail = .3; L.s = sgn(e.hand); g.me.head.kick([0, 0, 0], [0, 9, 0]); g.sfx('wobble'); g.buzz(8); for (const d of g.sim.foe.atk?.beats || []) g.$('cue-' + d)?.animate([{ scale: 1 }, { scale: 1.28, offset: .4 }, { scale: 1 }], { duration: 260, easing: 'ease-out' }); break; } // nothing comes of it, and the arrow jumps: that is what counts now
    case 'wind': if (e.atk.counter && !e.atk.fake) g.sfx('evade', { rise: e.atk.T + (H && !H.t ? SLOW * .5 : 0), way: e.atk.beats.length > 2 ? 'any' : e.atk.beats.length > 1 ? 'side' : e.atk.beats[0] }); break; // a crank that runs faster and faster until it is time to dodge
    case 'dodge': if (e.counter) { if (!e.perfect) g.slow(.3, .4); g.sfx('evade', 'open'); him.torso.kick([0, .5, 1.4], [0, 0, 0], [2, -2, 2]); him.head.kick([0, -.6, 2.2], [9, 0, 0]); g.joy(.7); } break;
    case 'punch': if (e.kind === 'launch' && g.sim.p.punch?.payback) g.slow(0); break; // slow until you swing, and then full speed
    case 'combo': if (e.payback) { kit.pay = 0; g.sfx('evade', 'back'); him.world(him.torso, V); fx.spray(V, 26, ['#ffd23f', '#ff4bd8', '#fff'], 7, 3); } break;
  }
}
