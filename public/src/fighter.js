// A boxer made of loose toy parts on springs. The rules say what he is doing; this turns it into movement.
import * as THREE from 'three';
import { CASTS } from './casts.js';
import { PUNCH, SPECIAL, METER, STRIKE } from './sim.js';
const TINT = { iron: [.35, .8, 1, .3, .36, .42], fire: [1, 1, 1, .5, .3, 0], gold: [1, 1, 1, .35, .62, .02], none: [1, 1, 1, 0, 0, 0] };
const ease = t => t * t * (3 - 2 * t), clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
const curve = (a, b, c, t) => a.map((v, i) => (1 - t) * (1 - t) * v + 2 * (1 - t) * t * b[i] + t * t * c[i]);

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
  constructor(name, z, front) { // front: +1 faces the camera, -1 has his back to it
    const c = this.c = CASTS[name](), S = this.S = c.size; this.front = front; this.t = Math.random() * 9; this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.position.z = z; this.root.scale.setScalar(S.scale || 1); this.root.add(this.body);
    const add = (o, k, d) => { this.body.add(o); const p = new Part(o, k, d); p.yaw = front > 0 ? 0 : Math.PI; return p; };
    this.torso = add(c.torso, 240, 17); this.head = add(c.head, 210, 13);
    // left and right are always as seen on the screen
    this.gloves = { left: add(c.glove(-front), 420, 27), right: add(c.glove(front), 420, 27) }; this.feet = { left: add(c.foot(), 260, 24), right: add(c.foot(), 260, 24) };
    if (c.faces) for (const f of Object.values(c.faces)) { c.head.add(f); f.visible = false; }
    if (c.tail) { c.tail.position.set(0, .02, -.31); c.head.add(c.tail); }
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
    const dead = p.dead, hurt = p.hurt > 0;
    const sp = p.special, ch = p.charge, tint = TINT[p.buff?.kind] || TINT.none; for (const g of Object.values(this.gloves)) { const m = g.obj.skin; m.color.setRGB(tint[0], tint[1], tint[2]); m.emissive.setRGB(tint[3], tint[4], tint[5]); }
    this.body.position.set(0, 0, 0); this.body.rotation.y = 0; if (sp) return this.super(sp, dt);
    const o = this.stand(dead ? 0 : this.t * 1.15, dead ? { y: -.35, z: .3, nod: -.6, roll: .5 } : { x: side * .56 * k, y: duck ? -.42 * k : side ? -.09 : 0, roll: -side * .5, nod: hurt ? -.5 : duck ? .3 : .08, z: hurt ? .22 : 0, twist: q ? (q.hand === 'left' ? -1 : 1) * .45 : ch ? -.6 : 0 });
    for (const hand of ['left', 'right']) {
      const s = hand === 'left' ? -1 : 1, busy = q && q.hand === hand; let to = [o.x + s * .33, .86 + o.y * .9, -.3];
      if (dead) to = [s * .6, .2, .1];
      if (ch && s > 0) { // winding up: the glove swells and shakes behind him
        const u = clamp(ch.t / METER.WIND), g = this.gloves.right, j = () => (Math.random() - .5) * .05 * u, k = ch.full ? .75 + Math.sin(this.t * 24) * .25 : u * .5; this.glove('right', [o.x + .55 + j(), .95 + o.y + j(), .3 + j()]); g.to[6] = g.to[7] = g.to[8] = 1 + u * 1.1; g.obj.skin.emissive.setRGB(k * .4, k * .6, k * .1); continue;
      }
      if (busy) {
        const d = PUNCH[q.kind], g = this.gloves[hand], hx = this.aimX || 0, hy = this.aimY || 1.8, reach = -1.35;
        if (q.t < d.hit) {
          const u = ease(clamp(q.t / d.hit)), a = q.from ||= g.now.slice(0, 3);
          const hitAt = q.kind === 'body' ? [hx + s * .1, .95, reach] : [hx + s * .06, hy, reach + .08], K = this.S.scale, via = q.kind === 'hook' ? [s * 1.15, hy - .1, -.75] : q.kind === 'upper' ? [s * .3, .25, -1.1] : q.kind === 'body' ? [s * .5, .5, -.6] : null;
          { const end = hitAt.map(v => v / K); g.snap(via ? curve(a, via, end, u) : a.map((v, i) => mix(v, end[i], u))); } if (q.kind === 'hook') g.to[4] = s * 1.2; if (q.kind === 'upper') g.to[3] = 1.3; g.to[6] = g.to[7] = 1.25; g.to[8] = 1.35; continue;
        }
        const u = clamp((q.t - d.hit) / (d.len - d.hit)); if (u < .25) { if (q.kind === 'upper') g.to[1] = hy + .55; if (q.kind === 'hook') g.to[0] = -s * .35; continue; }
      }
      this.glove(hand, to, [.25, 0, 0]);
    }
    if (this.c.tail) { this.c.tail.rotation.x = -.5 - this.head.vel[2] * .1 + Math.sin(this.t * 5) * .1; this.c.tail.rotation.z = this.head.vel[0] * .12; }
    this.finish(dt);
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
    if (f.state === 'ko') return this.launch(f, dt);
    this.body.position.set(0, 0, 0); this.body.rotation.set(0, 0, 0); this.body.scale.setScalar(1); this.root.visible = true;
    if (f.state === 'enter') { // drops in from above and lands with a squash
      const u = clamp(f.t / .55); this.shadow.visible = true; this.body.position.y = (1 - u * u) * 6; this.stand(0); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', f.t < .6 ? [s * .95, 2.1, .2] : f.t < 1.1 ? [s * .8, 1.95 + Math.sin(f.t * 22) * .15, .3] : [s * .3, 1.45, .6]);
      if (u >= 1 && !f.landed) { f.landed = true; for (const p of [this.torso, this.head]) p.kick([0, -4, 0], [0, 0, 0], [5, -8, 5]); this.onLand?.(); } this.mood('glee'); return this.finish(dt);
    }
    if (this.S.float) this.body.position.y = this.S.float + Math.sin(this.t * 1.7) * .07; // weightless
    let o; const guard = () => { for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', f.guard === 'high' ? [s * .25 + o.x, hy - .22 + o.y, .62] : [s * .33 + o.x, .92, .72], [f.guard === 'high' ? -.5 : .1, 0, s * .15]); };
    if (f.state === 'dizzy') {
      o = this.stand(0, { x: Math.sin(this.t * 3.2) * .22, y: -.06, roll: Math.sin(this.t * 3.2 + .6) * .3, nod: Math.cos(this.t * 3.2) * .2 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .72 + o.x * .5, .5 + Math.sin(this.t * 4 + s) * .06, .25]); mood = 'dizzy';
    } else if (f.state === 'wind' || f.state === 'strike') {
      const s = a.hand === 'left' ? -1 : 1, other = a.hand === 'left' ? 'right' : 'left', u = ease(clamp(f.t / Math.min(.35, a.T * .5))), late = f.state === 'wind' ? clamp(f.t / a.T) : 1, g = this.gloves[a.hand], shake = late * late * .035, j = () => (Math.random() - .5) * shake; mood = 'angry';
      const W = { straight: [s * .72, hy - .42, -.35], hook: [s * 1.12, hy - .5, .15], upper: [s * .55, .3, .2], overhead: [s * .5, hy + 1.0, .05] }[a.kind];
      o = this.stand(this.t * .4, { x: { straight: s * .1, hook: s * .2, upper: s * .16, overhead: s * .08 }[a.kind] * u, y: a.kind === 'upper' ? -.28 * u : a.kind === 'overhead' ? .1 * u : 0, twist: -s * { straight: .5, hook: .7, upper: .3, overhead: .2 }[a.kind] * u, roll: -s * (a.kind === 'upper' ? .25 : .08) * u, nod: a.kind === 'overhead' ? -.15 * u : .05 });
      this.glove(other, [-s * .3 + o.x, hy - .35 + o.y, .55], [-.4, 0, 0]);
      if (f.state === 'wind') { this.glove(a.hand, [W[0] + j(), W[1] + j(), W[2] + j()], [a.kind === 'overhead' ? -.9 : 0, 0, 0]); g.to[6] = g.to[7] = g.to[8] = 1 + late * .4; glow = .25 + late * .5 + (a.cued ? .25 * Math.sin(this.t * 40) : 0); }
      else { // the glove flies the whole way to the player and past
        const v = clamp(f.t / STRIKE), e = v * v, end = { straight: [0, .95, 1.95], hook: [-s * .5, .95, 1.75], upper: [0, 1.35, 1.75], overhead: [-s * .22, .55, 1.75] }[a.kind], via = { straight: [s * .3, 1.2, .9], hook: [s * 1.1, 1.0, 1.9], upper: [s * .15, .1, 1.5], overhead: [s * .1, hy + 1.0, 1.4] }[a.kind];
        const from = a.from ||= g.now.slice(0, 3); g.snap(curve(from, via, end, e)); g.to[6] = g.to[7] = g.to[8] = 1.5; glow = 1; this.torso.to[2] += .3 * v; this.head.to[2] += .35 * v; this.head.to[4] = -this.head.to[4];
      }
      { const k = clamp(glow), m = g.obj.skin; m.color.setRGB(1, 1 - k * .85, 1 - k * .6); m.emissive.setRGB(k * .55, 0, k * .12); } // red hot
    } else if (f.state === 'nap') { // out like a light, on his feet
      const b = Math.sin(this.t * 2.2); o = this.stand(0, { y: -.1 + b * .03, nod: .55 + b * .08, roll: .22, x: .06 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .58, .55 + b * .03, .25]); mood = 'nap';
    } else if (f.state === 'stun') { o = this.stand(0, { z: -.12, nod: -.25 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .85, 1.35 + Math.sin(this.t * 30 + s) * .05, .1]); mood = 'shock';
    } else if (f.state === 'recover') { // off balance after missing
      const s = a.hand === 'left' ? -1 : 1; o = this.stand(this.t, { x: -s * .22, y: -.12, z: .35, roll: s * .35, nod: .4 }); this.glove(a.hand, [-s * .45, .7, .95]); this.glove(a.hand === 'left' ? 'right' : 'left', [-s * .85, 1.0, -.1]); mood = 'shock';
    } else if (f.state === 'gloat') { o = this.stand(this.t * 1.6, { y: .04, nod: -.2 }); for (const s of [-1, 1]) this.glove(s < 0 ? 'left' : 'right', [s * .62, 1.0 + Math.sin(this.t * 14 + s) * .08, .4]); mood = 'glee'; }
    else { o = this.stand(this.t, { x: Math.sin(this.t * 1.3) * .1 }); guard(); }
    if (f.flinch > 0) mood = 'ouch'; if (mood === 'calm' && sim.angry) mood = 'angry'; this.mood(mood); this.aimX = o.x; this.finish(dt);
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
    const k = Math.max(0, t - .12); this.body.position.set(s * (up ? .5 : 1.1) * k, (up ? 7 : 5.2) * k - 1.7 * k * k, -9 * k); this.body.rotation.set(-k * (up ? 9 : 5), 0, -s * k * (up ? 2 : 7)); this.body.scale.setScalar(clamp(1.25 - k * .8, .001, 1));
    if (k > 1.15) { if (this.root.visible) this.onTwinkle?.(this.body.getWorldPosition(new THREE.Vector3())); this.root.visible = false; } for (const p of this.parts()) p.step(dt);
  }
  finish(dt) { for (const p of this.parts()) p.step(dt); const r = this.S.torso[1] * 1.5, up = this.body.position.y; this.shadow.visible = true; this.shadow.position.x = this.torso.now[0]; this.shadow.scale.setScalar(r * clamp(1 - up * .12, .3, 1)); }
}
