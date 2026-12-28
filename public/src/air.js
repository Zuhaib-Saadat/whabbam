// The WHABBAM! launcher and the juggling that follows it.
// HERO: the leaping uppercut, and reaching up to a boxer in the air. FOE: flying and lying down. show: the effects. camera: how far the view follows him up.
import * as THREE from 'three';
import { JUGGLE, PUNCH } from './sim.js';
import { ease, clamp, mix, curve } from './motion.js';
import { starShape, merge, paint } from './toy.js';
const TAU = Math.PI * 2, HANDS = ['left', 'right'], sgn = h => h === 'left' ? -1 : 1, near = a => Math.atan2(Math.sin(a), Math.cos(a)), out = (u, k = 2) => 1 - Math.pow(1 - clamp(u), k);
const MARK = '#41e8ff', GOLD = '#ffd23f', CREAM = '#fff4dc', PINK = '#ff4bd8', RED = '#ff4b4b', BLUE = '#5bb8ff', LAST = JUGGLE.flights.length - 1; // LAST: the flight that ends in the slam
const mark = new THREE.Vector3(0, 1.6, -.75), P = new THREE.Vector3(), Q = new THREE.Quaternion(), D = new THREE.Vector3(); // mark: the middle of him while he flies, for the glove, the ring and the view
let G = null, face = 1; // face: the side his head is on, so that the player jumps up on the other one

// ---------------------------------------------------------------- the one who is sent up
const APEX = [1.16, 1.12, 1.2, 1.36], TOP = .34, STRIKE = .64, plan = { air: null, hang: 0, best: 0, a: 0, b: 0 }; // up fast, hang for a moment, then down. STRIKE: how high he still is in the middle of the range, as a part of the top
// The range lies somewhere else in every flight, and he falls with it: he starts to drop the same moment before it opens and is always at the same height when it does, so watching him works as well as watching the bar.
function path(a) { if (plan.air === a) return plan; const best = (a.zone[0] + a.zone[1]) / 2, rest = 1 - best, dip = Math.max(.22 / a.T, rest * .48), v = (1 - STRIKE) * 1.8 / dip * rest; return Object.assign(plan, { air: a, best, hang: best - dip, a: v, b: STRIKE - v }); }
const height = (u, from, top, p) => { const rise = Math.min(TOP, p.hang), y = clamp((u - p.best) / (1 - p.best)); return u < rise ? mix(from, top, out(u / rise, 4)) : u < p.hang ? top : top * (u < p.best ? 1 - (1 - STRIKE) * Math.pow((u - p.hang) / (p.best - p.hang), 1.8) : STRIKE - p.a * y - p.b * y * y); };
// every flight has a turn of its own: a cartwheel, a somersault, a propeller, and for the last one, the highest, two somersaults with a screw. All end tipped over on his back, falling.
const TURN = [s => [-.3, -s * .25, -s * (TAU + .85)], s => [-TAU - .3, s * .25, -s * .85], s => [-.4, s * TAU * 2, -s], s => [-TAU * 2 - .3, s * TAU, -s * .9]];
// turns and lifts the whole figure around his middle
const ASIDE = .42, mid = F => F.S.head[1] * .7;
function place(F, x, y, r) { const c = mid(F), b = F.body; b.rotation.order = 'YXZ'; b.rotation.set(r[0], r[1], r[2]); P.set(0, -c, 0).applyEuler(b.rotation); b.position.set(x + P.x, c + y + P.y, P.z); }
// arms and legs trail behind the movement. pull: -1 he is shooting up, 1 he is falling; wave: how hard he paddles
function limbs(F, pull, wave, limp = 0) {
  const c = F.S.torso[1], [fx, fy] = F.S.foot, w = F.S.stance, t = F.t; Q.copy(F.body.quaternion).invert(); D.set(0, pull, 0).applyQuaternion(Q);
  for (const h of HANDS) {
    const s = sgn(h), a = t * 17 + (s > 0 ? Math.PI : 0), e = 1 - limp;
    F.glove(h, [s * (.62 + .3 * e) * Math.sqrt(w) + D.x * .55 + Math.cos(a) * .1 * wave, c + .22 * e + D.y * .72 + Math.sin(a) * .3 * wave, .18 + D.z * .55 + Math.cos(a) * .22 * wave], [D.y * -.9, 0, -s * .5]);
    F.feet[h].aim([s * fx * w * 1.15 + D.x * .3, fy + .2 + D.y * .42 + Math.sin(a * .8) * .1 * wave, .1 + D.z * .4 + Math.cos(a * .8) * .24 * wave], [D.y * -.8 + Math.cos(a * .8) * .5 * wave, 0, s * .2]);
  }
}
// on his backside with the legs stuck out; k: 1 sitting, 0 standing
function sit(F, k, o) { const [fx, fy] = F.S.foot, w = F.S.stance; F.stand(0, { ...o, z: -.1 * k }); for (const h of HANDS) { const s = sgn(h); F.feet[h].aim([s * mix(fx * w, .42, k), fy + .4 * k, mix(.02, .72, k)], [-1.1 * k, s * .35 * k, 0]); F.glove(h, [s * mix(.38, .82, k), mix(1, .68, k), mix(.6, .12, k)], [0, 0, -s * .3 * k]); } }
// squashed against the mat, whichever way up he is
const thump = (F, b = 1) => { P.set(0, 1, 0).applyQuaternion(Q.copy(F.body.quaternion).invert()); const flat = [P.x, P.y, P.z].map(v => (5 - 13 * v * v) * b); F.torso.kick([-P.x * 2 * b, -P.y * 2 * b, -P.z * 2 * b], [0, 0, 0], flat); F.head.kick([-P.x * 3 * b, -P.y * 3 * b, -P.z * 3 * b], [4 * b, 0, 0], flat.map(v => v * .5)); for (const h of HANDS) { F.gloves[h].kick([P.x * 4 * b, P.y * 4 * b, P.z * 4 * b]); F.feet[h].kick([P.x * 3 * b, P.y * 3 * b, P.z * 3 * b]); } };

// flat on his back across the mat: one arm on his belly, the other beside his head, a foot still twitching
function lying(F, side, t) { const [, hy] = F.S.head, [fx, fy] = F.S.foot, w = F.S.stance; F.stand(0, { nod: Math.sin(t * 9) * .05 }); F.torso.to[6] = .86; for (const h of HANDS) { const s = sgn(h), top = s * side > 0; F.glove(h, top ? [s * .34, .5, .5] : [s * .42, hy + .35, .25], [0, 0, 0]); F.feet[h].aim([s * fx * w, fy + (top ? Math.max(0, Math.sin(t * 26)) * .09 : 0), .1], [-.5, 0, s * .35]); } }

export const FOE = {
  air(F, sim, dt) {
    const f = sim.foe, a = f.air, u = clamp(f.t / a.T), n = a.n, A = F.sky ||= { r: [0, 0, 0], x: 0, y: 0 };
    if (A.air !== a) { // a new flight, from wherever the last one was cut off
      const s = sgn(sim.p.last); if (!n) { A.r = [0, 0, 0]; A.y = F.body.position.y; } A.air = a; A.fall = null; A.landed = A.hung = false; A.s = -s; A.x0 = n ? A.x : 0; A.y0 = A.y; A.r0 = A.r.map(near); A.r1 = TURN[n](A.s);
      const b = [1, .8, 1, 1.35][n]; if (n) { P.set(0, 1, 0).applyQuaternion(Q.copy(F.body.quaternion).invert()); } else P.set(0, 1, 0); // folds up around the glove
      F.torso.kick([P.x * 4 * b, P.y * 4 * b, P.z * 4 * b], [0, 0, 0], [4 * b, -5 * b, 4 * b]); F.head.kick(n ? [-P.x * 4, -P.y * 4, -P.z * 4] : [0, 4, -2], [n ? 9 : -16, 0, A.s * 6], [-1, 2, -1]); for (const h of HANDS) { F.gloves[h].kick([-P.x * 8, -P.y * 8, -P.z * 8]); F.feet[h].kick([-P.x * 6, -P.y * 6, -P.z * 6]); }
    }
    if ((f.dropped || sim.timeUp) && !A.fall) A.fall = { t: 0, x: A.x, y: A.y, r: A.r.map(near) };
    if (A.fall) { // the chance is gone: he drops like a sack
      const q = A.fall; q.t += dt; const y = q.y - 9 * q.t * q.t, k = clamp(q.t / Math.max(.12, Math.sqrt((q.y + .4) / 9))); A.x = mix(q.x, A.s * ASIDE, k);
      if (y > -.4) { A.y = y; A.r = q.r.map(v => v * (1 - k * k)); place(F, A.x, A.y, A.r); F.stand(0, { nod: .7, roll: .3 * A.s }); limbs(F, .75, 0, 1); }
      else { if (!A.landed) { A.landed = true; A.sat = F.t; crash(F, .6); } A.y = -.4; A.r = [0, 0, 0]; place(F, A.x, -.4 + hop(F.t - A.sat, .3, .16), A.r); sit(F, 1, { nod: .45, roll: Math.sin(F.t * 5) * .2 }); }
      mark.y = (mid(F) + A.y) * F.root.scale.y; return 'dizzy';
    }
    const way = path(a); A.y = height(u, A.y0, APEX[n], way); const k = out(u / .6, 2.1), late = Math.max(0, u - .5); A.r = A.r1.map((v, i) => mix(A.r0[i], v, k)); A.r[2] -= A.s * late * .5; A.r[0] += Math.sin(F.t * 7) * .05;
    if (!n && !A.hung && f.t > .1) { A.hung = true; G?.slow(.5, .25); } // the picture everybody should see: both of them up there
    if (n === LAST && !A.hung && f.t > .12) { A.hung = true; G?.slow(.34, .3); } // the crowd holds its breath
    const up = u < TOP ? 1 - u / TOP : 0, down = clamp((u - way.hang) / (1 - way.hang)), x = A.x = mix(A.x0 * (1 - u), A.s * .3, Math.sin(u * Math.PI) * (n ? .6 : 1 - u * .5)); place(F, x, A.y, A.r);
    F.stand(0, { nod: -.35 * up + .25 * down, roll: Math.sin(F.t * 9) * .12 }); limbs(F, down ? clamp(.25 + down * 1.3) : -up, clamp(1.15 - up * 1.3));
    face = Math.sin(A.r[2]) > 0 ? -1 : 1; mark.set(x, mid(F) + A.y, 0).multiplyScalar(F.root.scale.x).add(F.root.position);
    return f.t < .16 ? 'ouch' : 'shock';
  },
  down(F, sim, dt) {
    const f = sim.foe, t = f.t, home = F.body.position.y, A = F.sky ||= { r: [0, 0, 0], x: 0, y: 0, s: 1 }; if (A.down !== f.air || A.t > t) { A.down = f.air; A.x1 = A.x || 0; A.y1 = A.y; A.r1 = A.r.map(near); A.flat = A.landed; A.side = A.r1[2] < 0 ? -1 : 1; } A.t = t;
    if (f.slam) { // smashed into the mat, flat as a pancake
      const FALL = .2, low = .46 - mid(F), lie = [-.5, -A.side * .35, A.side * Math.PI / 2], up = ease(clamp((t - .98) / .3)), stand = ease(clamp((t - 1.16) / .3));
      if (t < FALL) { const k = t / FALL; A.y = mix(A.y1, low, k * k); A.r = A.r1.map((v, i) => mix(v, lie[i], out(k, 2))); place(F, A.x1 * (1 - k), A.y, A.r); F.stand(0, { nod: .3 }); limbs(F, 1.1, .3); return 'ouch'; }
      if (!A.flat) { A.flat = true; crash(F, 1.6); }
      const b = hop(t - FALL, .3, .34), y = mix(mix(low, -.4, up), home, stand); A.y = y; A.r = lie.map(v => v * (1 - up)); A.r[2] += Math.sin(t * 9) * .1 * (1 - stand) * up + b * A.side * .35; place(F, 0, y + b, A.r);
      if (up <= 0) lying(F, A.side, t); else sit(F, 1 - stand, { nod: .3 * (1 - stand), roll: Math.sin(t * 9) * .28, x: Math.sin(t * 9) * .1 });
      return t < .5 ? 'ouch' : 'dizzy';
    }
    const at = A.flat ? .35 : 0, stand = ease(clamp((t - .48) / .36)); if (!A.flat) { A.flat = true; crash(F, .8); } // lands on his backside, shakes his head, gets up
    A.r = A.r1.map(v => v * (1 - clamp(t / .1))); A.y = mix(mix(A.y1, -.4, clamp(t / .08)), home, stand); place(F, mix(A.x1, A.s * ASIDE, clamp(t / .28)) * (1 - stand), A.y + hop(t + at, .3, .2), A.r); sit(F, 1 - stand, { nod: .25 * (1 - stand), roll: Math.sin(t * 22) * .22 * (1 - stand) }); return stand < .6 ? 'dizzy' : 'angry';
  },
};
const hop = (t, len, h) => t < len ? 4 * h * (t / len) * (1 - t / len) : t < len * 1.6 ? 1.2 * h * ((t - len) / (len * .6)) * (1 - (t - len) / (len * .6)) : 0; // two bounces, the second smaller
function crash(F, b) {
  thump(F, b); if (!G || G.state !== 'play') return; const fx = G.fx; P.copy(F.root.position); P.y = .06; if (b > 1) { F.onLand?.(); fx.wave(P, 1.5, '#fff', true); fx.shake = Math.max(fx.shake, 1.25); boom(P, 2, CREAM, .3, true); } else { G.sfx('land'); fx.wave(P, 1.5, CREAM, true); fx.shake = Math.max(fx.shake, .3 * b); }
  fx.spray(P, b > 1 ? 34 : 12, [CREAM, '#fff', '#c9f2ea'], b > 1 ? 4.2 : 2.4, b > 1 ? 1.6 : .8);
}

// ---------------------------------------------------------------- the player
// where the glove has to go, in his own measures, when the target is a point in the ring
const reach = (F, x, y, z) => { const K = F.S.scale || 1, b = F.body.position, r = F.root.position; return [(x - r.x) / K - b.x, (y - r.y) / K - b.y, (z - r.z) / K - b.z]; };
const swell = (g, k) => { g.to[6] = g.to[7] = k; g.to[8] = k * 1.08; };
export const HERO = {
  launch(F, sim, dt) { // both feet off the mat, glove first, once around himself, and back into the stance
    const q = sim.p.punch, d = PUNCH.launch, s = sgn(q.hand), other = s < 0 ? 'right' : 'left', g = F.gloves[q.hand], up = F.S.lift, b = F.body, t = q.t; let mood = 'angry';
    if (t < d.hit) {
      const e = clamp(t / d.hit), j = out((t - .035) / (d.hit - .035), 1.6); b.position.set(0, .62 * j, -.5 * j); F.stand(0, { y: -.5 * (1 - j), twist: s * mix(-.95, .45, e), roll: s * .22 * (1 - j), nod: mix(.35, -.45, j) });
      const from = q.from ||= g.now.slice(0, 3), end = reach(F, (F.aimX || 0) + s * .04, (F.aimY || 1.8) - .3, -.32); g.snap(curve(from, [s * .5, .02, -.35], end, e * e)); swell(g, 1.2 + .55 * e); g.to[3] = 1.3 * e; F.up = 0;
    } else {
      const w = clamp((t - d.hit) / (d.len - d.hit)), spin = ease(clamp(w / .86)); b.position.set(s * .55 * Math.sin(w * Math.PI), .62 * (1 - w) + 2.5 * w * (1 - w), -.5 * (1 - w)); b.rotation.y = s * TAU * spin;
      F.stand(0, { y: w > .8 ? -.22 : .08, nod: -.4 * (1 - w), twist: s * .45 * (1 - w) }); if (w < .72) { g.snap([s * .1, mix(1.42, 1.72, out(w / .3)) + up, -.16]); swell(g, 1.75 - .4 * w); g.to[3] = 1.3; } else F.glove(q.hand, [s * .33 * F.S.wide, .86 + up, -.3], [.25, 0, 0]);
      if (w > .95 && !q.down) { q.down = true; F.torso.kick([0, -1.6, 0], [0, 0, 0], [3, -4, 3]); }
    }
    const h = clamp(b.position.y / .5); F.glove(other, [-s * mix(.33, .46, h) * F.S.wide, mix(.86, .5, h) + up, mix(-.3, .02, h)], [.25, 0, 0]);
    F.feet[q.hand].to[1] += -.06 * h; F.feet[q.hand].to[3] = .9 * h; F.feet[other].to[1] += .34 * h; F.feet[other].to[2] -= .3 * h; g.obj.skin.emissive.setRGB(.45, .28, 0); // one knee up, the other leg trails
    return mood;
  },
  air(F, sim, dt) { // his opponent is up there: look at him, wait, and jump for every punch
    const p = sim.p, q = p.punch, K = F.S.scale || 1, lift = F.S.lift, W = F.S.wide; F.up ||= 0; F.fall ||= 0; F.off ||= 0; const f = sim.foe, d = q && PUNCH[q.kind], s = q ? sgn(q.hand) : 0;
    if (q) q.spike ??= f.state === 'air' && f.air.n === JUGGLE.flights.length - 1 && !f.dropped; // the last one is hammered down from above, whatever the punch
    if (q && q.t < d.hit) { q.up ??= F.up; q.off ??= F.off; const k = out(q.t / d.hit, 1.7); F.up = mix(q.up, clamp((mark.y + (q.spike ? .1 : -.3)) / K - 1.02 - lift, .06, 1.6), k); F.off = mix(q.off, -face * (q.spike ? .6 : .3), k); F.fall = q.spike ? -.6 : 1.4; }
    else if (F.up > 0) { F.fall -= 13 * dt; F.up += F.fall * dt; if (F.up <= 0) { F.up = 0; F.torso.kick([0, -1.4, 0], [0, 0, 0], [2.6, -3.4, 2.6]); } } if (!q || q.t >= d.hit) F.off -= F.off * Math.min(1, dt * 7);
    const h = clamp(F.up / .4), side = p.lean === 'left' ? -1 : p.lean === 'right' ? 1 : 0, duck = p.lean === 'duck'; F.body.position.set(F.off, F.up, -.42 * h);
    const o = F.stand(F.t * 1.5, { x: side * .5, y: duck ? -.36 : side ? -.09 : 0, roll: -side * .45, nod: q?.spike && q.t > d.hit * .7 ? .3 : -.34, twist: q ? s * (q.spike ? .8 : .5) : 0 });
    for (const hand of HANDS) {
      const e = sgn(hand), g = F.gloves[hand], busy = q && hand === q.hand && q.t < d.hit + (d.len - d.hit) * .4; if (!busy) { F.glove(hand, [o.x + e * .34 * W, mix(.92, .62, h) + lift + o.y * .9, mix(-.32, -.08, h)], [.4, 0, 0]); continue; }
      const kind = q.spike ? 'spike' : q.kind, end = kind === 'spike' ? reach(F, mark.x + e * .18, mark.y + .42, mark.z + .4) : reach(F, mark.x + (kind === 'hook' ? e * .3 : e * .05), mark.y - (kind === 'hook' ? .1 : .3), mark.z + .5), from = q.from ||= g.now.slice(0, 3), via = kind === 'spike' ? [e * .55, end[1] + 1.1, .1] : kind === 'hook' ? [e * 1.25, end[1] - .25, -.5] : kind === 'jab' ? null : [e * .4, .1 + lift, -.5], u = ease(clamp(q.t / d.hit));
      if (kind === 'spike' && q.t >= d.hit) { const k = out((q.t - d.hit) / (d.len - d.hit) * 2.5); end[1] -= 1.1 * k; end[0] -= e * .3 * k; } g.snap(q.t >= d.hit ? end : via ? curve(from, via, end, u) : from.map((v, i) => mix(v, end[i], u))); swell(g, kind === 'spike' ? 1.7 : 1.3); g.to[3] = kind === 'hook' ? 0 : kind === 'spike' ? -.5 : 1.2; g.to[4] = kind === 'hook' ? e * 1.2 : 0;
    }
    if (h) { const k = q?.hand === 'left' ? 'right' : 'left'; F.feet[k].to[1] += .26 * h; F.feet[k].to[2] -= .2 * h; F.feet[k === 'left' ? 'right' : 'left'].to[1] -= .05 * h; F.feet[k === 'left' ? 'right' : 'left'].to[3] = .8 * h; }
    return 'angry';
  },
};

// ---------------------------------------------------------------- the sign in the ring that says: wait... now!
// A blue band stands around him from the start, and a white ring closes in on it, from further out and so faster with every hit. While the ring is on the band a punch will land: the band is
// exactly as wide as the range on the bar, thinner every time. Nothing flashes when it opens, because by then it is too late to react; seeing it come is the game.
const CLOSE = .5, far = n => .9 + n * .22; let kit = null, rise = 0, push = 0, idle = 0, lively = false;
function build(scene) {
  const flat = o => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, ...o }), mesh = (list, order) => { const m = new THREE.Mesh(merge(list), flat()); m.renderOrder = order; m.frustumCulled = false; m.visible = false; scene.add(m); return m; }, INK = '#1c0f2e', hoop = (a, b, c, z) => paint(new THREE.RingGeometry(a, b, 48), c, [0, 0, z]), star = (a, b, c, z, n = 14) => paint(new THREE.ShapeGeometry(starShape(a, b, n)), c, [0, 0, z]);
  const swoosh = []; for (const z of [1.3, 1]) for (let i = 0; i < 14; i++) { const p = k => { const v = k / 14, w = .2 * Math.sin(Math.pow(v, .8) * 2.7) * z, x = .85 * Math.sin(Math.pow(v, .8) * Math.PI); return [[x - w, v], [x + w * .8, v]]; }, [[a, b], [c, d]] = [p(i), p(i + 1)], sh = new THREE.Shape(); sh.moveTo(...a); sh.lineTo(...b); sh.lineTo(...d); sh.lineTo(...c); swoosh.push(paint(new THREE.ShapeGeometry(sh), z > 1 ? INK : i < 5 ? RED : i < 9 ? '#ff9f1c' : GOLD)); }
  kit = { ring: mesh([hoop(.945, 1.055, INK, 0), hoop(.972, 1.028, '#fff', .004)], 18), bands: JUGGLE.wide.map((w, n) => { const h = w / 2 / CLOSE * far(n); return mesh([hoop(1 - h - .035, 1 + h + .035, INK, 0), hoop(1 - h, 1 + h, MARK, .004)], 17); }), boom: mesh([star(1.1, .52, INK, -.008), star(1, .48, '#fff', 0), star(.7, .34, '#fff', .008)], 2), trail: mesh(swoosh, 3), t: 9, warm: 2 };
  kit.boom.t = 9; kit.ring.onBeforeRender = () => { if (++idle > 3) away(G); };
}
// the player has left the fight, perhaps in the middle of a flight: no signs, and nobody hanging in the air over the menu
function away(g) { for (const m of [kit.ring, kit.boom, kit.trail, ...kit.bands]) m.visible = false; const b = g.him?.body; if (g.state === 'title' && b && lively && Math.abs(b.position.y) + Math.abs(b.rotation.z) > .1) g.him.root.visible = false; if (g.state === 'title') lively = false; }
function boom(at, size, color, secs, floor) { const m = kit?.boom; if (!m) return; m.t = 0; m.len = secs; m.size = size; m.floor = floor; m.position.copy(at); m.material.color.set(color); m.turn = Math.random() * 6; }
// puts a flat sign on the line from the eye through him: d nearer to the eye or, below 0, behind him; it looks the same size either way
function sign(m, cam, d, size, turn) { P.copy(cam.position).sub(mark); const far = P.length(); m.position.copy(mark).addScaledVector(P, d / far); m.quaternion.copy(cam.quaternion); m.rotateZ(turn); m.scale.setScalar(size * (1 - d / far)); m.visible = true; }
function signs(g, dt) {
  const { ring, bands, boom, trail } = kit, cam = g.fx.camera, sim = g.sim, f = sim.foe, a = f.air, live = f.state === 'air' && !sim.timeUp, R = 1.12, calm = g.set.calm; idle = 0; kit.t += dt; if (kit.warm) { kit.warm--; for (const m of [ring, boom, trail, ...bands]) { m.visible = true; m.scale.setScalar(1e-4); } return; } // drawn once out of sight, so that the first launch does not stutter
  ring.visible = false; for (const m of bands) m.visible = false; ring.material.opacity = 1;
  if (live && !f.dropped) {
    if (kit.air !== a) { kit.air = a; kit.thrown = null; } kit.dead = false; const q = sim.p.punch, aimed = q && !q.done && q.kind !== 'launch', band = bands[a.n], pop = calm ? 0 : .22 * Math.exp(-f.t * 22);
    if (aimed) kit.thrown ??= f.t; else kit.thrown = null; const t = kit.thrown ?? f.t, k = (path(a).best * a.T - t) / CLOSE, open = t >= a.zone[0] * a.T && t <= a.zone[1] * a.T; // thrown: the ring stops with the pin on the bar
    band.material.opacity = (open ? 1 : .72) * clamp((1.02 - f.t / a.T) * 9); sign(band, cam, .98, R * (1 + pop), 0);
    if (k < 1 && k > -.45) { ring.material.color.set('#fff'); ring.material.opacity = clamp((1 - k) * 6) * clamp((k + .45) * 6); sign(ring, cam, 1, R * (1 + k * far(a.n)), 0); }
  } else if (live && f.dropped) { if (!kit.dead) { kit.dead = true; kit.t = 0; } const u = kit.t / .4; if (u < 1) { ring.material.color.set(kit.t < .1 ? RED : '#8a7aa8'); ring.material.opacity = 1 - u; sign(ring, cam, 1, R * (1.1 + .25 * u), u * .6); ring.position.y -= u * u * 1.2; } } // too early: the ring breaks off
  boom.visible = boom.t < boom.len; if (boom.visible) { boom.t += dt; const u = clamp(boom.t / boom.len), k = calm ? .7 : 1; boom.scale.setScalar(boom.size * k * (.55 + .5 * out(u / .35, 3))); if (boom.floor) { boom.rotation.set(-Math.PI / 2, 0, boom.turn); boom.position.y = .03; } else { boom.quaternion.copy(cam.quaternion); boom.rotateZ(boom.turn); } boom.material.opacity = clamp((1 - u) * 2.5) * (calm ? .7 : 1); }
  const q = sim.p.punch, me = g.me; trail.visible = q?.kind === 'launch' && q.t > .05; if (trail.visible) { me.world(me.gloves[q.hand], P); const s = sgn(q.hand), w = clamp((q.t - PUNCH.launch.hit) / .16); if (!w) kit.top = P.y; trail.position.set(P.x + s * .02, .1 + w * .5, P.z + .06); trail.scale.set(s * (1 - w * .6), Math.max(.1, kit.top - .1 - w * .3), 1); trail.material.opacity = (1 - w) * (calm ? .6 : .95); trail.visible = w < 1; }
}
export function camera(g, dt) {
  G = g; if (!kit) build(g.me.root.parent); const f = g.sim.foe, live = g.state === 'play' || g.state === 'pause', up = live && f.state === 'air' && !g.sim.timeUp; if (g.state !== 'pause') { rise += ((up ? 1 : 0) - rise) * Math.min(1, dt * (up ? 6 : 3.6)); push = Math.max(0, push - dt * (1 + push * 5)); }
  if (live) { lively = true; signs(g, dt); } else away(g);
  if (rise > .004 || push) g.fx.zoom = push - rise * (clamp(1.4 + (innerWidth / innerHeight - .46) * 17, 1, 3.4) + (g.him.root.scale.x - 1) * 8); // a short phone or a big boxer needs a longer step back
  return rise < .002 ? 0 : rise * .85;
}

// ---------------------------------------------------------------- what happened
export function show(e, g) {
  G = g; const { fx, him, me, V } = g; if (['punch', 'juggle', 'drop', 'whiff'].includes(e.type)) g.hud.thrown(e, g.sim);
  if (e.type === 'punch' && e.kind === 'launch') { V.copy(me.root.position); V.y = .05; fx.wave(V, 1.1, CREAM, true); fx.spray(V, 10, [CREAM, '#fff'], 2.2, .6); }
  else if (e.type === 'combo' && e.id === 'launch') { // the biggest moment there is, so the leftovers of the dodge go
    for (const q of fx.rings) q.t = 9;
    him.world(him.torso, V); V.z -= .9; V.y += .3; boom(V, 2.5, GOLD, .55); him.world(him.head, V); V.y -= .32; V.z += .45; fx.pop(V, .3, '#fff'); for (const q of fx.pops) if (!q.t) q.t = .09; /* only a flicker, he must stay in sight */ fx.wave(V, 1.5, '#fff'); fx.spray(V, 42, [GOLD, '#fff', PINK, RED], 5, 4); V.copy(him.root.position); V.y = .05; fx.wave(V, 2.6, GOLD, true);
    fx.shake = 1.35; push = 1.5; g.slow(0); g.stop(e.broke ? .22 : .16); g.joy(1); g.hud.flash('#fff', .55);
    if (e.broke) { boom(kit.boom.position, 3.1, RED, .7); him.world(him.torso, V); V.z += .4; fx.wave(V, 2.4, GOLD); fx.spray(V, 40, [RED, '#ff9f1c', '#fff'], 6.5, 2.5); push = 1.9; } // right through the middle of his combo
  } else if (e.type === 'juggle') {
    const n = e.n, c = [BLUE, '#3ddbb4', '#ff9f1c', RED][n - 1]; V.copy(mark); V.z += .55; V.y += e.last ? .4 : -.22; if (g.sim.foe.state !== 'ko') fx.pop(V, [.55, .64, .74, .62][n - 1], c); if (e.last) for (const q of fx.pops) if (!q.t) q.t = .06; fx.wave(V, [1.4, 1.8, 2.3, 3.2][n - 1], '#fff'); if (n > 1) fx.wave(V, n * .85, c); fx.spray(V, [12, 18, 26, 44][n - 1], [c, '#fff', GOLD], [3.2, 3.8, 4.6, 5.8][n - 1], [2.4, 2.6, 2.9, 1.5][n - 1]);
    fx.shake = Math.max(fx.shake, [.5, .65, .85, 1.35][n - 1]); push = [.45, .65, .95, 1.7][n - 1]; g.stop([.055, .07, .09, .17][n - 1]); if (e.last) { V.copy(mark); V.z -= .9; boom(V, 2.7, GOLD, .5); g.slow(.3, .35); g.joy(1); g.hud.flash(RED, .45); } else g.joy(.6 + n * .1); g.buzz([14, 18, 24, [30, 20, 70]][n - 1]);
  } else if (e.type === 'drop' && e.early) { V.copy(mark); V.z += .5; fx.pop(V, .4, '#a99bc4'); fx.spray(V, 7, ['#a99bc4', '#6d5a8c'], 1.4, .2); }
}
