// How the jump rope looks: a string of wooden beads from glove to glove that goes round exactly as the rules say (Rope in workouts.js), and your boxer hopping over it. Everything is built once.
import * as THREE from 'three';
import { toon, paint, ball } from './toy.js';
import { ease, clamp, mix } from './motion.js';
import { ROPE, POP } from './workouts.js';
const N = 40, { sin, cos, PI, max, min, abs } = Math, V = new THREE.Vector3(), L = new THREE.Vector3(), R = new THREE.Vector3(), COLS = ['#ffd23f', '#ff4b4b', '#fff4dc'].map(c => new THREE.Color(c));
let kit = null, top = 2.4, soft = 0, squash = 0, tease = false; // soft: seconds in which the beads still glide to where they belong
function build() {
  const bead = () => paint(ball(1, 10, 8), '#ffffff'), wood = new THREE.InstancedMesh(bead(), toon(), N), ink = new THREE.InstancedMesh(bead(), new THREE.MeshBasicMaterial({ color: '#1c0f2e', side: THREE.BackSide }), N); for (const m of [wood, ink]) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); } for (let i = 0; i < N; i++) wood.setColorAt(i, COLS[i % 3]);
  const flat = (r0, r1, col, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 44), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthWrite: false })); m.rotation.x = -PI / 2; m.position.set(0, .06, 1.05); return m; }, group = new THREE.Group(), spot = flat(.42, .5, '#fff4dc', .5), ring = flat(.86, 1, '#ffd23f', 1);
  group.add(spot, ring, ink, wood); return { group, wood, ink, ring, spot, p: new Float32Array(N * 3), to: new Float32Array(N * 3) };
}
// where every bead belongs while the rope is swinging: a: how far round it is, 0 at his feet
function swing(a) {
  const { to } = kit, cx = (L.x + R.x) / 2, half = (R.x - L.x) / 2, y = (L.y + R.y) / 2, z = (L.z + R.z) / 2, down = y - .035, up = top - y;
  for (let i = 0; i < N; i++) { const s = i / (N - 1) * PI, w = sin(s) ** .62, b = a + .22 * (1 - w), c = cos(b), A = down * (1 + c) / 2 + up * (1 - c) / 2; to[i * 3] = cx - cos(s) * (half + .16 * w * sin(s)); to[i * 3 + 1] = max(.035, y - c * A * w); to[i * 3 + 2] = z - sin(b) * .8 * w; }
}
const SIDE = 9, HEAP = [...Array(N)].map((_, i) => { const u = clamp((i - SIDE) / (N - 1 - 2 * SIDE)), a = PI * 1.12 - u * PI * 2.76; return [cos(a) * (.3 - .04 * u), .07 + .15 * u + .03 * sin(i * 1.7), 1.08 - sin(a) * (.27 - .03 * u)]; }); // once and a half round his ankles
function tangle(k) { const { to } = kit; for (let i = 0; i < N; i++) { const e = min(1, min(i, N - 1 - i) / SIDE), H = HEAP[i], from = i < N / 2 ? L : R; to[i * 3] = mix(from.x, H[0], e); to[i * 3 + 1] = mix(from.y, H[1], e) + k; to[i * 3 + 2] = mix(from.z, H[2], e); } } // round his ankles
function draw(dt) {
  const { p, to, wood, ink } = kit, a = wood.instanceMatrix.array, b = ink.instanceMatrix.array, k = soft > 0 ? min(1, dt * 16 + (1 - soft / .25) ** 2) : 1; soft = max(0, soft - dt);
  for (let i = 0; i < N; i++) { const end = i < 1 || i > N - 2, r = end ? .062 : .043; for (let j = 0; j < 3; j++) { p[i * 3 + j] += (to[i * 3 + j] - p[i * 3 + j]) * k; a[i * 16 + 12 + j] = b[i * 16 + 12 + j] = p[i * 3 + j]; a[i * 16 + j * 5] = r; b[i * 16 + j * 5] = r + .016; } a[i * 16 + 15] = b[i * 16 + 15] = 1; } wood.instanceMatrix.needsUpdate = ink.instanceMatrix.needsUpdate = true;
}
export default {
  face: PI,
  open(g) { kit ||= build(); g.me.root.parent.add(kit.group); kit.group.visible = true; const me = g.me; top = max(1.95, me.root.scale.y * me.S.head[1] + new THREE.Box3().setFromObject(me.head.obj).max.y - me.world(me.head, V).y + .3); this.top = top; /* over his hat, however tall */ },
  close() { if (kit) { kit.group.removeFromParent(); kit.group.visible = false; } },
  start() { squash = 0; tease = false; this.from2 = 0; this.was = 0; this.how = 'round'; soft = 0; },
  // low: 1 while something stands on the lower part of the screen, free: how much of its height is left above that
  view(g, at, to, low, free) { const c = g.fx.camera, k = Math.tan(c.fov * PI / 360), feet = mix(.8, free - .035, low), d = max((top + .3) / ((feet - mix(.08, .13, low)) * 2 * k), .88 / (k * c.aspect)), h = 2 * k * d; to.set(0, (feet - .5) * h, 1.05); at.set(0, to.y + .8, 1.05 + d); },
  step(g, w, dt) {
    const me = g.me, B = me.body, h = w.height, j = w.jump, big = j?.big && h > 0, a = w.turn * 2 * PI, whirl = this.from2 > 0 && w.t - this.from2 < ROPE.whirl ? (w.t - this.from2) / ROPE.whirl : -1, rest = (w.over || w.wait > 0) && h <= 0 && whirl < 0, down = w.down !== null ? w.t - w.down : -1, S = me.S, out = w.out !== null; let mood = 'calm', stars = null;
    me.t += dt; me.trip = null; for (const s of ['left', 'right']) { const q = me.gloves[s]; q.k = 420; q.damp = 27; q.obj.skin.color.setRGB(1, 1, 1); q.obj.skin.emissive.setRGB(0, 0, 0); } me.turn(dt); B.position.set(0, h, 0); B.rotation.set(0, 0, 0); squash = max(0, squash - dt * 6); if (!h && this.was > 0) { squash = 1; me.torso.kick([0, -1.2, 0], [0, 0, 0], [2, -3, 2]); } this.was = h;
    if (big) { const u = clamp((w.t - j.at) / j.len); B.rotation.y = ease(u) * 2 * PI; }
    const W = S.wide, up = S.lift, tw = rest ? 0 : .075; let x = .6, y = .72, z = -.14, o;
    if (down >= 0) { const f = max(0, 1 - down / .8), s = sin(down * 24); o = me.stand(0, { x: s * .1 * f, roll: s * .3 * f, nod: .35 * f, y: -.1 * f }); B.rotation.x = -.16 * f; me.glove('left', [-.62 * W, 1 + s * .3 * f + up, -.2]); me.glove('right', [.62 * W, 1 - s * .3 * f + up, -.2]); mood = down < .55 ? 'shock' : out ? 'dizzy' : 'ouch'; if (out) { B.rotation.z = sin(down * 3.2) * .07 * (1 - f); if (down > .4) stars = true; } }
    else if (rest) { const b = sin(w.t * 9) * .03; o = me.stand(0, { y: -.06 + b, nod: w.over ? 0 : .16 }); me.glove('left', [-.5 * W, .62 + b + up, -.16]); me.glove('right', [.5 * W, .62 + b + up, -.16]); mood = 'glee'; }
    else { const hang = w.hanging; o = me.stand(0, { y: h > 0 ? .07 : -.05 * squash - .025 * (1 + cos(a)), nod: hang ? -.32 : -.04 }); for (const s of [-1, 1]) me.glove(s < 0 ? 'left' : 'right', [s * (x * W + (h > 0 ? .06 : 0)), y + up - cos(a) * tw + (hang ? .16 + sin(w.t * 26) * .02 : 0), z - sin(a) * tw * 1.4]); mood = hang ? 'shock' : w.run > 3 || h > 0 ? 'glee' : 'calm'; }
    if (h > 0) for (const [s, k] of [['left', 1], ['right', .55]]) { const f = me.feet[s].to; f[1] += (big ? .16 : .07) * k; f[2] += .13 * k; f[3] = .5 * k; }
    me.mood(mood); me.trim(dt); me.finish(dt); B.updateMatrixWorld(true); me.root.updateMatrixWorld(true); me.world(me.gloves.left, L); me.world(me.gloves.right, R); if (L.x > R.x) { V.copy(L); L.copy(R); R.copy(V); } if (big) { const m = (R.x - L.x) / 2; if (m < .5) { L.x -= .5 - m; R.x += .5 - m; } } // seen from the front his left is on the right
    const how = down >= 0 ? 'heap' : whirl >= 0 ? 'round' : w.over || w.wait > 0 ? 'rest' : 'round'; if (how !== this.how) { this.how = how; soft = .25; } if (how === 'heap') tangle(0); else swing(how === 'rest' ? -.42 : whirl >= 0 ? whirl * 2 * PI : a); draw(dt);
    const wish = w.i < w.plan.length && !rest && down < 0 ? w.due - ROPE.lead : 0, left = wish - w.t, reach = min(w.P / 2, .42), r = kit.ring, near = clamp(left / reach); r.visible = wish > 0 && left < reach && left > -.09 && !(j?.n === w.i); if (r.visible) { r.scale.setScalar(.5 + near * 1.25); r.material.color.set(left < ROPE.sharp ? '#3ddbb4' : '#ffd23f'); r.material.opacity = left < 0 ? 1 + left / .09 : 1 - near * .6; }
    const hang = w.hanging > 0 && w.pass.hang > 0; if (hang && !tease && !this.demo) g.sfx('ropeTease'); tease = hang; return stars && me.world(me.head, V);
  },
  hear(g, e, w) {
    const { fx, me } = g, demo = this.demo; if (!demo && e.type === 'soon') return g.sfx('ropeTack', e);
    if (e.type === 'hop') { V.set(0, .06, 1.05); fx.spray(V, e.big ? 16 : 4, ['#fff4dc', '#e0dcc8'], e.big ? 3 : 1.4, .5); if (demo) return; g.sfx('ropeHop', e); g.buzz(e.sharp ? 14 : 8); }
    else if (e.type === 'pass') {
      V.set(0, .05, 1.05); if (e.sharp) fx.wave(V, e.big ? 2.6 : 1.1, e.big ? '#fff' : '#3ddbb4', true); if (demo && !e.big) return; if (e.run % 10 === 0 && !e.big) { const [x, y] = g.at(V.set(0, top + .1, 1.05)); g.hud.pop(x, y, e.run + ' IN A ROW!', '#3ddbb4', 30); }
      if (e.big) { this.from2 = w.t; me.world(me.head, V); V.y += .3; fx.pop(V, 1.1, '#ff4bd8'); fx.spray(V, 40, ['#ff4bd8', '#ffd23f', '#fff', '#3ddbb4'], 4.6, 2.2); if (demo) return; fx.shake = .7; g.hud.word('POP!', w.i < w.plan.length ? 'FASTER NOW!' : 'GOES THE WEASEL!', '#ff9bea', 1.3, 'high'); g.sfx('ropePop', { rest: POP.slice(1), step: .21 }); g.buzz([30, 30, 60]); g.joy(1); }
    }
    else if (e.type === 'trip') { me.head.kick([0, .5, 2], [7, 0, 4], [2, -2, 2]); fx.spray(V.set(0, .2, 1.05), 8, ['#ffd23f', '#ff4b4b', '#fff4dc'], 2); if (demo) return; fx.shake = .35; g.sfx('ropeTrip'); g.buzz([20, 40, 20]); const [x, y] = g.at(V.set(0, 1.1, 1.6)); g.hud.pop(x, y, e.wild ? 'ONE TAP A TURN!' : e.early ? 'TOO EARLY!' : 'TOO LATE!', '#ff9a8a', 30); }
    else if (e.type === 'verse' && e.last && !demo) { g.sfx('cheer', 1.2); g.joy(1); }
  },
};
