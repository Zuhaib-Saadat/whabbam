// Jabaroo Jack, the kangaroo: he hops all the time, and he kicks with both feet. His ears, tail and joey follow by themselves.
import { STRIKE } from './sim.js';
import { ease, clamp, mix } from './motion.js';
const HOPS = { idle: 1, call: 1.1, gloat: 1.25, wind: .3 }, Q = Math.PI / 2; // how high, in the states in which he can hop at all
const EARS = { idle: [.3, 0], call: [.12, .1], gloat: [.2, 0], wind: [.5, -.5], strike: [.35, -.8], recover: [.8, .3], dizzy: [1.25, 0], stun: [1.0, -.2], air: [.9, 0], down: [1.3, -.2], ko: [.9, -.4], enter: [.05, 0], kick: [.45, -.75] }; // out to the side, forward
const new_ = () => ({ u: 0, a: 0, k: 0, y: 0, was: 0, rx: 0, ky: 0, kz: 0, at: -1, seen: 0, hang: 0, hurt: 0, ears: [0, 1, 2, 3].map(i => ({ x: i < 2 ? .3 : 0, v: 0 })), tail: { x: 0, v: 0 }, joey: { x: 0, v: 0 } });
const pull = (s, to, k, d, dt) => { const n = Math.ceil(dt / .009), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((to - s.x) * k - s.v * d) * h; s.x += s.v * h; } return s.x; };

export function hop(F, sim, dt) { // called before his pose, every frame
  const f = sim.foe, J = F.jack ||= new_(), B = F.body, st = f.state, kicking = (st === 'wind' || st === 'strike') && f.atk?.kind === 'kick', want = kicking ? 0 : HOPS[st] || 0;
  if (F.t - J.seen > .15) { J.k = J.a = 0; J.from = null; } J.seen = F.t; // back in the ring: forget how the last fight ended
  if (want && J.a < .05) { J.u = 0; J.side = J.side > 0 ? -1 : 1; } J.a += (want - J.a) * Math.min(1, dt * (want ? 8 : 14)); if (J.a < .01) J.a = 0;
  if (J.a) { const was = J.u; J.u = (J.u + dt / (st === 'gloat' ? .44 : .58)) % 1; if (J.u < was) J.side = -J.side; } // each hop goes the other way
  // on the ground he is squashed, in the air he is stretched while he moves fast
  const g = .34, v = clamp((J.u - g) / (1 - g)), low = J.u < g ? Math.sin(J.u / g * Math.PI) : 0, fast = J.u < g ? 0 : Math.abs(1 - 2 * v), sq = J.a * (low * .13 - fast * .075), side = (J.side || 1) * mix(-1, 1, ease(v)) * J.a;
  J.y = 4 * v * (1 - v) * .27 * J.a; J.k *= Math.exp(-dt * 11); if (J.k < .01) J.k = 0; // the last of the kick
  B.position.set(side * .07, J.y + J.ky * J.k, J.kz * J.k); B.rotation.set(J.rx * J.k, 0, -side * .05); B.scale.set(1 + sq * .7, 1 - sq, 1 + sq * .7);
  J.hang = 4 * v * (1 - v) * .75 * J.a;
  loose(F, sim, dt);
}
// Ears, tail and the joey in the pouch. Safe to call twice in a frame.
export function loose(F, sim, dt) {
  const f = sim.foe, J = F.jack ||= new_(), { ears, tail, joey } = F.c.loose, t = F.t, st = f.state, kick = f.atk?.kind === 'kick' && (st === 'wind' || st === 'strike'); if (J.at === t || !dt) return; J.at = t;
  const y = st === 'air' ? sim.height : st === 'enter' || st === 'ko' ? F.body.position.y : J.y + J.ky * J.k, vy = clamp((y - J.was) / dt, -4, 4); J.was = y;
  const hit = f.flinch > 0, H = F.head.vel, limp = st === 'dizzy' || st === 'down' || (st === 'stun' && f.why === 'tired'), [out, fore] = EARS[kick ? 'kick' : st] || EARS.idle; if (hit && !J.hurt) for (const e of J.ears) e.v += 14 * (Math.random() - .3); J.hurt = hit;
  { const a = st === 'air' || st === 'ko' ? .55 : st === 'enter' ? (y > .05 ? .8 : 0) : J.hang; F.feet.left.obj.inner.rotation.x = F.feet.right.obj.inner.rotation.x = a; } // toes hang down
  ears.forEach((e, i) => { const s = i ? 1 : -1, twitch = st === 'idle' && (t + i * 1.7) % 3.4 < .3 ? Math.sin(t * 42) * .12 : 0;
    e.rotation.z = -s * pull(J.ears[i], out + vy * .17 + (limp ? Math.sin(t * 3.2 + i) * .16 : 0) + twitch, 170, 11, dt) + clamp(H[0] * .07, -.6, .6); e.rotation.x = pull(J.ears[i + 2], fore - clamp(H[2] * .06, -.6, .6), 170, 12, dt); });
  const wag = st === 'gloat' || st === 'call' ? Math.sin(t * 15) * .22 : Math.sin(t * 3.4) * .1; tail.rotation.z = pull(J.tail, kick ? -.62 : st === 'down' ? -.35 : limp ? -.3 : wag - vy * .11, 150, 11, dt); tail.rotation.y = kick ? .75 * J.k : Math.sin(t * 2.1) * .12;
  // the joey copies him, and hides when it gets rough
  const s = f.atk?.hand === 'left' ? 0 : 1, fight = !kick && f.atk && (st === 'wind' || st === 'strike'), up = hit ? -.34 : kick ? .07 : { gloat: .07 + Math.abs(Math.sin(t * 9)) * .06, call: .08, dizzy: .05, stun: .04, air: .12, ko: .1, down: -.3, strike: .06 }[st] ?? 0, at = pull(J.joey, up - vy * .035, hit ? 500 : 190, hit ? 40 : 13, dt);
  joey.position.set(0, .1 + at, .45 + Math.min(0, at) * .95); joey.rotation.set(limp ? -.35 : 0, st === 'idle' ? Math.sin(t * .9) * .2 : 0, Math.sin(t * 2.3) * .08); const eek = hit || ['air', 'down', 'ko'].includes(st); joey.eek.visible = eek; joey.calm.visible = !eek;
  joey.mitts.forEach((m, i) => { const q = i ? 1 : -1, box = st === 'idle' && t % 5 > 3.4 ? Math.max(0, Math.sin(t * 13 + i * Math.PI)) : 0, mine = fight && i === s ? (st === 'strike' ? 1 : -.35) : 0, cheer = kick || ['gloat', 'call', 'air', 'ko'].includes(st) ? 1 : 0; m.position.set(q * (.175 + cheer * .05), -.04 + cheer * (.17 + Math.sin(t * 16 + i * 2) * .04) + Math.max(0, mine) * .06, .1 + (box + mine) * .13); });
}

export const FOE = {
  // He sits back on his tail, brings up both feet, glowing and shaking, and shoots them straight out.
  kick(F, sim) {
    const f = sim.foe, a = f.atk, J = F.jack, B = F.body, hit = f.state === 'strike', u = hit ? 1 : clamp(f.t / a.T), late = u * u, v = hit ? clamp(f.t / STRIKE) : 0, e = v * v, dip = hit ? 0 : Math.sin(clamp(u / .24) * Math.PI);
    const k = J.k = Math.max(J.k, ease(clamp((u - .08) / .3))), shake = late * late * .045, j = () => (Math.random() - .5) * shake;
    J.rx = mix(-.52 - late * .1, -.8, e); J.ky = mix(.2, .4, e); J.kz = mix(-.2 - late * .12, .5, e); const rx = J.rx * k, by = J.ky * k, bz = J.kz * k, sq = dip * .16 - v * .1;
    B.position.set(j(), by, bz + j()); B.rotation.set(rx, 0, 0); B.scale.set(1 + sq * .6, 1 - sq, 1 + sq * .6); F.stand(F.t * .3, { nod: .5 * k, y: -.06 * k + .1 * v, z: -.05 });
    const c = Math.cos(rx), s = Math.sin(rx), own = ([x, y, z]) => { y -= by; z -= bz; return [x, y * c + z * s, z * c - y * s]; }; // from the ring's directions into his own, leaning ones
    for (const h of ['left', 'right']) {
      const q = h === 'left' ? -1 : 1, p = F.feet[h], turn = [-Q * .94 * k - rx, 0, -q * .16 * k], size = 1 + k * .12 + late * .33 + v * .5; p.obj.hot = hit ? 1 : .38 * k + late * .45 + (a.cued ? .25 * Math.sin(F.t * 40) : 0); p.obj.inner.rotation.x = 0;
      if (hit) { const from = (J.from ||= {})[h] ||= p.now.slice(0, 3), end = own([q * .24, .72, 1.95]); p.snap(from.map((w, i) => mix(w, end[i], e))); p.to.splice(3, 6, ...turn, size, size, size); }
      else if (k > .02) { p.aim(own([q * (.285 + late * .03) + j(), mix(.2, .98 - late * .04, k) + j(), mix(.1, .5 - late * .15, k)]), turn, [size, size, size]); J.from = null; }
      F.glove(h, hit ? [q * 1.05, 1.5, -.5] : [q * (.62 + .3 * k), mix(1.1, .82, k) + j(), mix(.4, -.25, k)], [.4 * k, 0, q * .3 * k]);
    }
    return 'angry';
  },
};
