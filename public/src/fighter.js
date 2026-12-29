// A boxer made of loose toy parts on springs. The rules say what he is doing; this turns it into movement.
import * as THREE from 'three';
import { CASTS } from './casts.js';
import { PUNCH, SPECIAL, METER, STRIKE } from './sim.js';
import { ease, clamp, mix, curve } from './motion.js';
import * as ground from './ground.js';
import * as air from './air.js';
import * as calls from './calls.js';
import { droop, brace, hang, heft, heave, stray } from './breath.js';
import * as counters from './counters.js';
import * as roo from './roo.js';
import * as bosses from './bosses.js';
import { of as guardOf } from './guard.js';
// Moves with a file of their own. HERO: by the kind of punch. FOE: by his state, 'stun:' and the reason, or the kind of attack.
const HERO = { ...ground.HERO, ...air.HERO }, FOE = { ...ground.FOE, ...air.FOE, ...calls.FOE, ...roo.FOE }, LIKE = { spin: 'hook', launch: 'upper' };
const TINT = { iron: [.35, .8, 1, .3, .36, .42], fire: [1, 1, 1, .5, .3, 0], gold: [1, 1, 1, .35, .62, .02], none: [1, 1, 1, 0, 0, 0] };

class Part { // position, rotation and scale each follow a target like a bouncy spring
  constructor(obj, k = 260, damp = 19) { this.obj = obj; this.k = k; this.damp = damp; this.now = [0, 0, 0, 0, 0, 0, 1, 1, 1]; this.vel = Array(9).fill(0); this.to = [...this.now]; }
  aim(p, r = [0, 0, 0], s = [1, 1, 1]) { this.to = [...p, ...r, ...s]; }
  snap(p) { for (let i = 0; i < 3; i++) { this.now[i] = this.to[i] = p[i]; this.vel[i] = 0; } }
  kick(p = [0, 0, 0], r = [0, 0, 0], s = [0, 0, 0]) { [...p, ...r, ...s].forEach((v, i) => this.vel[i] += v); }
  step(dt) {
    const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n; for (let j = 0; j < n; j++) for (let i = 0; i < 9; i++) { this.vel[i] += ((this.to[i] - this.now[i]) * this.k - this.vel[i] * this.damp) * h; this.now[i] += this.vel[i] * h; }
    const a = this.now; this.obj.position.set(a[0], a[1], a[2]); this.obj.rotation.set(a[3], a[4] + (this.yaw || 0), a[5]); this.obj.scale.set(Math.max(.2, a[6]), Math.max(.2, a[7]), Math.max(.2, a[8]));
  }
}
let blobTex; const blob = () => { if (!blobTex) { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 31); g.addColorStop(0, 'rgba(20,8,40,.6)'); g.addColorStop(.6, 'rgba(20,8,40,.45)'); g.addColorStop(1, 'rgba(20,8,40,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); blobTex = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.y = .012; return m; };

export class Fighter {
  constructor(name, z, front) { // name: an opponent, or a ready-made cast. front: +1 faces the camera, -1 has his back to it
    const c = this.c = typeof name === 'string' ? CASTS[name]() : name, S = this.S = c.size; this.front = front; this.t = Math.random() * 9; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.position.z = z; this.root.scale.setScalar(S.scale || 1); this.root.add(this.body);
    const add = (o, k, d) => { this.body.add(o); const p = new Part(o, k, d); p.yaw = front > 0 ? 0 : Math.PI; return p; };
    this.torso = add(c.torso, 240, 17); this.head = add(c.head, 210, 13);
    // left and right are always as seen on the screen
    this.gloves = { left: add(c.glove(-front), 420, 27), right: add(c.glove(front), 420, 27) }; this.feet = { left: add(c.foot(), 260, 24), right: add(c.foot(), 260, 24) };
    if (c.faces) for (const f of Object.values(c.faces)) { c.head.add(f); f.visible = false; }
    if (c.tail) { c.tail.position.set(0, .1, -.31); c.head.add(c.tail); }
    this.shadow = blob(); this.root.add(this.shadow); this.settle();
  }
  settle() { this.stand(0); for (const p of this.parts()) { p.now = [...p.to]; p.vel.fill(0); p.step(.001); } }
  parts() { return [this.torso, this.head, this.gloves.left, this.gloves.right, this.feet.left, this.feet.right]; }
  mood(m) { if (this.c.faces) for (const [k, f] of Object.entries(this.c.faces)) f.visible = k === m; }
  world(part, v = new THREE.Vector3()) { return part.obj.getWorldPosition(v); }

  // the resting stance; o moves the whole upper body: x, y, twist, roll, nod
  stand(t, o = {}) {
    const { torso: [, ty], head: [, hy], foot: [fx, fy] } = this.S, f = this.front, w = this.S.stance, bob = Math.sin(t * 6) * .022 * w, sway = Math.sin(t * 3) * .03 * w, { x = 0, y = 0, twist = 0, roll = 0, nod = 0, z = 0 } = o, sq = 1 + bob * .9 / w;
    this.torso.aim([x * .72 + sway, ty + bob + y * .6, z * .6], [nod * .5 * f, twist, roll * .8], [1 / Math.sqrt(sq), sq * (1 + y * .28), 1 / Math.sqrt(sq)]);
    this.head.aim([x + sway * 1.3, hy + bob * 1.6 + y, z], [nod * f, twist * .7, roll]);
    this.feet.left.aim([-fx * w + x * .12, fy, .08 * f], [0, -.25 * f, 0]); this.feet.right.aim([fx * w + x * .12, fy, -.12 * f], [0, .3 * f, 0]); return { x: x + sway, y: y + bob };
  }
  glove(hand, p, r = [0, 0, 0]) { this.gloves[hand].aim(p, r); }

  // ---------------------------------------------------------------- the player
  hero(sim, dt) {
    const p = sim.p, q = p.punch; this.t += dt; const lean = p.lean, tired = lean && p.leanT > sim.leanFor, k = tired ? .75 : 1, side = lean === 'left' ? -1 : lean === 'right' ? 1 : 0, duck = lean === 'duck';
    this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); const dead = p.dead, hurt = p.hurt > 0, low = droop(this, sim, dt), lost = counters.reel(this, sim, dt, low); /* lost: his punch went past the other one and he is off balance */
    const sp = p.special, ch = p.charge, tint = TINT[p.buff?.kind] || TINT.none; for (const g of Object.values(this.gloves)) { const m = g.obj.skin; m.color.setRGB(tint[0], tint[1], tint[2]); m.emissive.setRGB(tint[3], tint[4], tint[5]); }
    this.turn(dt); if (sp) return this.super(sp, dt);
    const own = !dead && (q && HERO[q.kind] || (this.up || !ch && sim.foe.state === 'air') && HERO.air); if (own) { this.mood(own(this, sim, dt) || 'angry'); this.trim(dt); return this.finish(dt); } // HERO.air: jumping for a boxer who is up there
    const o = this.stand(dead ? 0 : this.t * 1.15, dead ? { y: -.35, z: .3, nod: -.6, roll: .5 } : { x: side * .56 * k + low.x, y: (duck ? -.42 * k : side ? -.09 : 0) + low.y, roll: -side * .5 + low.roll, nod: hurt ? -.5 : (duck ? .3 : .08) + low.nod, z: (hurt ? .22 : 0) + low.z, twist: (q && !lost ? (q.hand === 'left' ? -1 : 1) * .45 : ch ? -.6 : 0) + low.twist }); if (!dead) brace(this);
    for (const hand of ['left', 'right']) {
      const s = hand === 'left' ? -1 : 1, busy = q && q.hand === hand; let to = [o.x + s * .33 * this.S.wide, .86 + this.S.lift + o.y * .9, -.3];
      if (dead) to = [s * .6, .2, .1]; else if (lost && counters.row(this, hand, o)) continue; else if (!ch) hang(this, to, hand);
      if (ch && s > 0) { // winding up: the glove swells and shakes behind him
        const u = clamp(ch.t / METER.WIND), g = this.gloves.right, j = () => (Math.random() - .5) * .05 * u, k = ch.full ? .75 + Math.sin(this.t * 24) * .25 : u * .5; this.glove('right', [o.x + .55 + j(), .95 + o.y + j(), .3 + j()]); g.to[6] = g.to[7] = g.to[8] = 1 + u * 1.1; g.obj.skin.emissive.setRGB(k * .4, k * .6, k * .1); continue;
      }
      if (busy) {
        const d = PUNCH[q.kind], kind = LIKE[q.kind] || q.kind, g = this.gloves[hand], [ox, oy] = stray(q, s), h = heft(q, sim), hx = (this.aimX || 0) + ox, hy = (this.aimY || 1.8) + oy, reach = -1.35;
        if (q.t < d.hit) {
          const u = heave(clamp(q.t / d.hit), h), a = q.from ||= g.now.slice(0, 3);
          const hitAt = kind === 'body' ? [hx + s * .1, this.aimLow || .95, reach] : [hx + s * .06, hy, reach + .08], K = this.S.scale, via = kind === 'hook' ? [s * 1.15, hy - .1, -.75] : kind === 'upper' ? [s * .3, .25, -1.1] : kind === 'body' ? [s * .5, .5, -.6] : h > .1 ? [s * .75, .75, -.45] : null;
          { const end = hitAt.map(v => v / K); g.snap(via ? curve(a, via, end, u) : a.map((v, i) => mix(v, end[i], u))); } if (kind === 'hook') g.to[4] = s * 1.2; if (kind === 'upper') g.to[3] = 1.3; g.to[6] = g.to[7] = 1.25; g.to[8] = 1.35; continue;
        }
        const u = clamp((q.t - d.hit) / (d.len - d.hit)); if (u < .25 && !q.wide) { if (kind === 'upper') g.to[1] = hy + .55; if (kind === 'hook') g.to[0] = -s * .35; continue; }
      }
      this.glove(hand, to, [.25, 0, 0]);
    }
    this.mood(dead ? 'dizzy' : hurt ? 'ouch' : lost ? 'shock' : 'angry'); this.trim(dt); this.finish(dt);
  }

  // the root turns smoothly to where he should face: 0 is into the ring, pi is towards the camera
  turn(dt) { this.root.rotation.y += ((this.face || 0) - this.root.rotation.y) * Math.min(1, dt * 9); }
  // out of the fight: standing about in the menu, posing in the locker room, or dancing. t: seconds since it began
  show(kind, t, dt, extra = {}) {
    this.t += dt; this.trip = null; for (const g of Object.values(this.gloves)) { g.k = 420; g.damp = 27; } this.turn(dt); for (const g of Object.values(this.gloves)) { g.obj.skin.color.setRGB(1, 1, 1); g.obj.skin.emissive.setRGB(0, 0, 0); } this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0);
    const up = this.S.lift, W = this.S.wide, put = (l, r) => { this.glove('left', [l[0] * W, l[1] + up, l[2]], l[3]); this.glove('right', [r[0] * W, r[1] + up, r[2]], r[3]); }, B = this.body; let mood = 'glee';
    const D = {
      idle: () => { const o = this.stand(this.t * .8, { x: Math.sin(t * .9) * .05, roll: Math.sin(t * .9) * .05, nod: .02 }); put([-.34 + o.x, .8 + o.y, -.3], [.34 + o.x, .8 + o.y, -.3]); mood = 'calm'; },
      stand: () => { const o = this.stand(this.t * .7, { x: Math.sin(t * .9) * .04, roll: Math.sin(t * .9) * .04 }); put([-.47 + o.x, .5 + o.y, -.05], [.47 + o.x, .5 + o.y, -.05]); mood = 'calm'; },
      shock: () => { const j = Math.sin(t * 40) * .02; this.stand(0, { x: j, y: .1 }); B.position.y = Math.max(0, Math.sin(Math.min(1, t * 3) * Math.PI)) * .3; put([-.5, 1.15, -.15], [.5, 1.15, -.15]); mood = 'shock'; },
      hands: () => { this.stand(this.t * .6); const b = Math.sin(t * 3) * .03; put([-.27, .72 + b, -.5, [-.5, 0, 0]], [.27, .72 - b, -.5, [-.5, 0, 0]]); },
      hop: () => { const h = Math.abs(Math.sin(t * 6.5)); this.stand(0, { roll: Math.sin(t * 6.5) * .16, y: h * .04 }); B.position.y = h * .24; put([-.44, 1.12 + h * .2, -.1], [.44, 1.12 + h * .2, -.1]); },
      flex: () => { const n = Math.floor(t / .7), s = n % 2 ? 1 : -1, u = ease(clamp((t % .7) / .22)); this.stand(0, { twist: s * .5 * u, roll: s * .12 * u, y: -.05 + .07 * u }); const big = [.52, .78 + .45 * u, -.02], low = [.36, .5, -.2]; put(s < 0 ? [-big[0], big[1], big[2]] : [-low[0], low[1], low[2]], s > 0 ? big : low); const g = this.gloves[s < 0 ? 'left' : 'right']; g.to[6] = g.to[7] = g.to[8] = 1 + .3 * u; mood = 'angry'; },
      spin: () => { this.stand(0, { y: .03 }); B.rotation.y = t * 11; B.position.y = .08 + Math.sin(t * 5) * .06; put([-.66, .82 + Math.sin(t * 5) * .15, 0], [.66, .82 - Math.sin(t * 5) * .15, 0]); },
      rock: () => { const b = Math.sin(t * 13); this.stand(0, { nod: .25 + b * .45, y: -.05 + b * .03 }); put([-.42, 1.05 + b * .1, -.2], [.42, 1.05 + b * .1, -.2]); mood = 'shock'; },
      robot: () => { const A = [[[-.6, .8, 0], [.35, 1.15, -.35], .4], [[-.35, 1.15, -.35], [.6, .8, 0], -.4], [[-.3, .7, -.55], [.3, .7, -.55], 0], [[-.55, 1.2, 0], [.55, .45, 0], .25], [[-.55, .45, 0], [.55, 1.2, 0], -.25]][Math.floor(t * 2.6) % 5]; this.stand(0, { twist: A[2] }); put(A[0], A[1]); for (const g of [this.gloves.left, this.gloves.right]) g.vel = g.vel.map(v => v * .8); mood = 'calm'; },
      floss: () => { const a = Math.sin(t * 9), f = Math.sin(t * 4.5) > 0 ? -.35 : .32; this.stand(0, { x: -a * .16, roll: a * .12 }); put([a * .6 - .14, .58, f], [a * .6 + .14, .58, f]); this.feet.left.to[1] += Math.max(0, a) * .06; this.feet.right.to[1] += Math.max(0, -a) * .06; },
      break: () => { const u = ease(clamp(t / .45)); this.stand(0); B.rotation.set(Math.PI * u, Math.max(0, t - .3) * 9, 0); B.position.y = (this.S.head[1] + .3) * u; put([-.6, .62, 0], [.6, .62, 0]); const k = Math.sin(t * 6) * .25; this.feet.left.to[0] = -.3 - k; this.feet.right.to[0] = .3 - k; },
      moon: () => { const s = Math.sin(t * 7); this.stand(0, { nod: -.12, roll: .1, y: -.03 }); B.position.x = Math.sin(t * 1.5) * .42; B.rotation.y = Math.cos(t * 1.5) > 0 ? .7 : -.7; put([-.38, .5, .1 + s * .15], [.2, 1.2, -.26]); this.feet.left.to[2] = s * .2; this.feet.right.to[2] = -s * .2; this.feet.left.to[1] += Math.max(0, s) * .08; this.feet.right.to[1] += Math.max(0, -s) * .08; mood = 'calm'; },
    };
    (D[kind] || D.hop)(); { const k = extra.out ?? 1, a = B.rotation.y; B.position.multiplyScalar(k); B.rotation.x *= k; B.rotation.y = Math.atan2(Math.sin(a), Math.cos(a)) * k; } // eases in and out of a dance
    mood = extra.mood || mood; if (mood === 'calm' && (this.t % 3.1) < .13) mood = 'nap'; /* a blink */ this.mood(mood); this.trim(dt); this.finish(dt);
  }
  trim(dt) { // the loose bits: ribbons, wings, capes and propellers
    if (this.c.tail) { this.c.tail.rotation.x = -.5 - this.head.vel[2] * .1 + Math.sin(this.t * 5) * .1; this.c.tail.rotation.z = this.head.vel[0] * .12; }
    for (const [m, s, live] of this.c.torso.flaps || []) if (live) live(m, this, dt); else if (s) m.rotation.y = s * (.35 + Math.sin(this.t * 9) * .3); else m.rotation.x = .16 + Math.sin(this.t * 3) * .06 + clamp(Math.abs(this.torso.vel[0]) * .12 + this.torso.vel[1] * -.12, 0, .7);
    if (this.c.head.spin) this.c.head.spin.rotation.y += dt * (6 + Math.abs(this.head.vel[0] + this.head.vel[1]) * 12);
  }

  super(q, dt) {
    const u = q.t / SPECIAL[q.kind].len, K = this.S.scale, hx = (this.aimX || 0) / K, hy = (this.aimY || 1.8) / K, z = -1.3 / K, R = this.gloves.right, L = this.gloves.left; const o = this.stand(0, { twist: .7, nod: .1 });
    this.glove('left', [o.x - .35, .9, -.2]); for (const g of [R, L]) g.obj.skin.emissive.setRGB(.4, .55, .05);
    if (q.kind === 'haymaker') { const v = clamp(q.t / .24), e = v * v * v; if (q.t < .5) { const from = q.from ||= R.now.slice(0, 3); R.snap(curve(from, [.95, 1.3, -.2], [hx, hy, z], e)); R.to[6] = R.to[7] = R.to[8] = 2.7; this.body.position.z = -.45 * e; this.torso.to[4] = -1.1 * e; } }
    else if (q.kind === 'rocket') { const h = q.t < .16 ? -.25 * Math.sin(q.t / .16 * Math.PI) : Math.sin(clamp((q.t - .16) / .6) * Math.PI) * 1.05; this.body.position.set(0, h, -.75 * clamp(q.t / .2) * (1 - clamp((u - .8) / .2))); this.body.rotation.y = clamp((q.t - .16) / .5) * Math.PI * 4; const c = Math.cos(-this.body.rotation.y), s = Math.sin(-this.body.rotation.y), x = .1, d = -.35; R.snap([x * c + d * s, q.t < .16 ? .4 : 1.65, -x * s + d * c]); R.to[6] = R.to[7] = R.to[8] = 2; }
    else { const a = q.t * 24, k = clamp(q.t / .12) * (1 - clamp((u - .86) / .14)); this.body.position.z = -.95 * k; this.body.position.y = .12 * k; this.body.rotation.y = a * (u < .97 ? 1 : 0); for (const [g, s] of [[R, 1], [L, -1]]) { g.snap([s * (.35 + .62 * k), 1.0 + Math.sin(a * .5) * .35, 0]); g.to[6] = g.to[7] = g.to[8] = 1.7; } }
    this.finish(dt);
  }

  // ---------------------------------------------------------------- the opponent
  foe(sim, dt) {
    const f = sim.foe, a = f.atk; this.t += dt; let mood = 'calm', glow = 0; const [, hy] = this.S.head, w = this.S.stance;
    for (const h of ['left', 'right']) { this.gloves[h].obj.skin.emissive.set('#000'); this.gloves[h].obj.skin.color.set('#fff'); }
    if (this.S.hop) roo.loose(this, sim, dt); else bosses.loose(this, sim, dt); if (f.state === 'ko') return this.launch(f, dt);
    this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.setScalar(1); this.root.visible = true;
    if (f.state === 'enter') { // drops in from above and lands with a squash
      const u = clamp(f.t / .55); this.shadow.visible = true; this.body.position.y = (1 - u * u) * 6; this.stand(0); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', f.t < .6 ? [s * .95, 2.1, .2] : f.t < 1.1 ? [s * .8, 1.95 + Math.sin(f.t * 22) * .15, .3] : [s * .3, 1.45, .6]);
      if (u >= 1 && !f.landed) { f.landed = true; for (const p of [this.torso, this.head]) p.kick([0, -4, 0], [0, 0, 0], [5, -8, 5]); this.onLand?.(); } this.mood('glee'); return this.finish(dt);
    }
    if (this.S.float) this.body.position.y = this.S.float + Math.sin(this.t * 1.7) * .07; // weightless
    if (this.S.hop) roo.hop(this, sim, dt);
    if (a?.counter && (f.state === 'wind' || f.state === 'strike')) { const m = counters.FOE.counter(this, sim, dt); if (m) { this.mood(m); this.aimX = this.head.to[0]; return this.finish(dt); } }
    { const act = bosses.ACT[f.name]?.[f.state] || FOE[f.state === 'stun' ? 'stun:' + f.why : f.state === 'wind' || f.state === 'strike' ? a.kind : f.state]; if (act) { this.mood(act(this, sim, dt) || 'shock'); this.aimX = this.head.to[0]; return this.finish(dt); } }
    let o; const guard = () => { // his gloves go over in the time the rules give them, lean towards a spot he begins to suspect, close up when he has read the player, and sag when he gives that up
      const up = f.guard === 'high', gone = clamp((sim.t - (f.moved ?? -9)) / guardOf(f).late), k = up ? gone : 1 - gone, w = f.wise || 0, tight = f.tight > 0 ? 1 : 0, sag = Math.sin(clamp((sim.t - (f.fell ?? -9)) / .45) * Math.PI) * .2, y = mix(.92, hy - .22 + o.y, k) + (up ? Math.min(0, w) : Math.max(0, w)) * .16 - sag;
      for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * (mix(.33, .25, k) - tight * .05) + o.x, y, mix(.72, .62, k) + tight * .06], [mix(.1, -.5, k), 0, s * .15]); };
    if (f.state === 'dizzy') {
      o = this.stand(0, { x: Math.sin(this.t * 3.2) * .22, y: -.06, roll: Math.sin(this.t * 3.2 + .6) * .3, nod: Math.cos(this.t * 3.2) * .2 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .72 + o.x * .5, .5 + Math.sin(this.t * 4 + s) * .06, .25]); mood = 'dizzy';
    } else if (f.state === 'wind' || f.state === 'strike') {
      const s = a.hand === 'left' ? -1 : 1, other = a.hand === 'left' ? 'right' : 'left', u = ease(clamp(f.t / Math.min(.35, a.T * .5))), late = f.state === 'wind' ? clamp(f.t / a.T) : 1, g = this.gloves[a.hand], shake = late * late * .035, j = () => (Math.random() - .5) * shake; mood = 'angry';
      const K = a.kind === 'kick' ? 'straight' : a.kind, W = { straight: [s * .72, hy - .42, -.35], hook: [s * 1.12, hy - .5, .15], upper: [s * .55, .3, .2], overhead: [s * .5, hy + 1.0, .05] }[K];
      o = this.stand(this.t * .4, { x: { straight: s * .1, hook: s * .2, upper: s * .16, overhead: s * .08 }[K] * u, y: a.kind === 'upper' ? -.28 * u : a.kind === 'overhead' ? .1 * u : 0, twist: -s * { straight: .5, hook: .7, upper: .3, overhead: .2 }[K] * u, roll: -s * (a.kind === 'upper' ? .25 : .08) * u, nod: a.kind === 'overhead' ? -.15 * u : .05 });
      this.glove(other, [-s * .3 + o.x, hy - .35 + o.y, .55], [-.4, 0, 0]);
      if (f.state === 'wind') { this.glove(a.hand, [W[0] + j(), W[1] + j(), W[2] + j()], [a.kind === 'overhead' ? -.9 : 0, 0, 0]); g.to[6] = g.to[7] = g.to[8] = 1 + late * .4; glow = .25 + late * .5 + (a.cued ? .25 * Math.sin(this.t * 40) : 0); }
      else { // the glove flies the whole way to the player and past
        const v = clamp(f.t / STRIKE), e = v * v, end = { straight: [0, .95, 1.95], hook: [-s * .5, .95, 1.75], upper: [0, 1.35, 1.75], overhead: [-s * .22, .55, 1.75] }[K], via = { straight: [s * .3, 1.2, .9], hook: [s * 1.1, 1.0, 1.9], upper: [s * .15, .1, 1.5], overhead: [s * .1, hy + 1.0, 1.4] }[K];
        const from = a.from ||= g.now.slice(0, 3); g.snap(curve(from, via, end, e)); g.to[6] = g.to[7] = g.to[8] = 1.5; glow = 1; this.torso.to[2] += .3 * v; this.head.to[2] += .35 * v; this.head.to[4] = -this.head.to[4];
      }
      { const k = clamp(glow), m = g.obj.skin; m.color.setRGB(1, 1 - k * .85, 1 - k * .6); m.emissive.setRGB(k * .55, 0, k * .12); } // red hot
    } else if (f.state === 'nap') { // out like a light, on his feet
      const b = Math.sin(this.t * 2.2); o = this.stand(0, { y: -.1 + b * .03, nod: .55 + b * .08, roll: .22, x: .06 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .58, .55 + b * .03, .25]); mood = 'nap';
    } else if (f.state === 'stun') { o = this.stand(0, { z: -.12, nod: -.25 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .85, 1.35 + Math.sin(this.t * 30 + s) * .05, .1]); mood = 'shock';
    } else if (f.state === 'recover') { // off balance after missing
      const s = a.hand === 'left' ? -1 : 1; o = this.stand(this.t, { x: -s * .22, y: -.12, z: .35, roll: s * .35, nod: .4 }); this.glove(a.hand, [-s * .45, .7, .95]); this.glove(a.hand === 'left' ? 'right' : 'left', [-s * .85, 1.0, -.1]); mood = 'shock';
    } else if (f.state === 'gloat') { o = this.stand(this.t * 1.6, { y: .04, nod: -.2 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .62, 1.0 + Math.sin(this.t * 14 + s) * .08, .4]); mood = 'glee'; }
    else { const wise = f.state === 'idle' && f.tight > 0; o = this.stand(this.t, { x: Math.sin(this.t * 1.3) * .1 * (wise ? .4 : 1), nod: wise ? .14 + Math.sin(this.t * 9) * .03 : 0 }); guard(); if (wise) mood = 'angry'; }
    if (f.combo) mood = calls.groove(this, sim) || mood; // his whole body keeps time
    if (f.flinch > 0) mood = f.combo ? 'angry' : 'ouch'; if (mood === 'calm' && sim.angry) mood = 'angry'; this.mood(mood); this.aimX = o.x; this.finish(dt);
  }
  // being hit throws the parts about; the springs bring them back
  flinch(kind, hand, big = 1) {
    const s = hand === 'left' ? 1 : -1, b = big;
    if (kind === 'body') { this.torso.kick([s * .8 * b, .4, -3.2 * b], [0, s * 3, 0], [3.5 * b, -4 * b, 3 * b]); this.head.kick([0, -1.6, 1.6], [6 * b, 0, 0]); }
    else if (kind === 'hook') { this.head.kick([s * 4.2 * b, 0, -.8], [0, s * 12 * b, -s * 9 * b], [2, -2, 1]); this.torso.kick([s * 1.5, 0, 0], [0, s * 5, 0]); }
    else if (kind === 'upper') { this.head.kick([0, 5.5 * b, -1.5], [-13 * b, 0, 0], [-2, 4, -1]); this.torso.kick([0, 2.2, -1], [-3, 0, 0], [-1, 3, -1]); }
    else { this.head.kick([s * .5, .3, -2.8 * b], [-6 * b, s * 3, 0], [1.2, -1, -1.5]); this.torso.kick([0, 0, -.9], [0, 0, 0]); }
  }
  block(hand) { for (const h of ['left', 'right']) this.gloves[h].kick([0, 0, -2.6]); this.torso.kick([0, 0, -.6]); }
  launch(f, dt) { // knocked out of the ring, turning into a twinkle
    const t = f.t, s = f.side === 'left' ? 1 : -1, up = f.by === 'upper'; this.mood('ouch'); this.shadow.visible = false;
    this.stand(0); for (const h of [-1, 1]) this.glove(h < 0 ? 'left' : 'right', [h * 1.0, 1.7 + Math.sin(t * 30 + h) * .2, 0]);
    const k = Math.max(0, t - .12), o = f.pose ||= [this.body.position.clone(), this.body.rotation.clone()], b = 1 - clamp(k / .8); this.body.position.set(s * (up ? .5 : 1.1) * k, (up ? 7 : 5.2) * k - 1.7 * k * k, -9 * k).addScaledVector(o[0], b); this.body.rotation.set(o[1].x - k * (up ? 9 : 5), o[1].y, o[1].z - s * k * (up ? 2 : 7)); // from wherever he was, also high in the air this.body.scale.setScalar(clamp(1.25 - k * .8, .001, 1));
    if (k > 1.15) { if (this.root.visible) this.onTwinkle?.(this.body.getWorldPosition(new THREE.Vector3())); this.root.visible = false; } for (const p of this.parts()) p.step(dt);
  }
  finish(dt) { for (const p of this.parts()) p.step(dt); const r = this.S.torso[1] * 1.5, up = this.body.position.y; this.shadow.visible = true; this.shadow.position.x = this.torso.now[0]; this.shadow.scale.setScalar(r * clamp(1 - up * .12, .3, 1)); }
}
