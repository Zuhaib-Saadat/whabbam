// The bosses who are only met on the way: Lady Landfill, Tidal Dave and Miss Connection. Their rules are in foes.js, how they look is in bosscasts.js.
// Each of them keeps to one rule, and something on them gives it away: a raccoon looks out of the bin when Lady Landfill starts to throw everything back, Dave pulls down his shades for his nap,
// and Miss Connection's wheels stand still while the last car is late.
import { ease, clamp, mix, pose, turn } from './motion.js';
const { sin, cos, abs, PI, max } = Math;
let G = null; // the game's toolbox

// ---------------------------------------------------------------- how they announce their combos, see ACT in calls.js
export const CALLS = {
  bins: [
    (F, t) => { const n = t < .3 ? 0 : 1, v = clamp((t - n * .3) / .3), up = 1 - v * v; pose(F, { nod: .1 + .25 * v, roll: n ? -.12 : .12 }, n ? [-.5, -.1 + up, .45] : [-.62, -.6, .55], n ? [.62, -.6, .55] : [.5, -.1 + up, .45], n ? 1.25 : 1, n ? 1 : 1.25); return 'glee'; }, // one in with the right, one in with the left
    (F, t) => { const b = sin(t * 27); pose(F, { nod: .26, y: -.1, roll: b * .08 }, [-.24, -.72 + b * .16, .72], [.24, -.72 - b * .16, .72], 1.1); return 'shock'; }, // it must be in here somewhere
    (F, t, e) => { turn(F, t - .12, .5); const u = ease(clamp(t / .5)); pose(F, { roll: .14 * e, nod: -.1 }, [-.62, -.75, .2], [.55 + .4 * sin(u * PI), .25 + .3 * sin(u * PI), .55 - .5 * u], 1, 1.3); return 'glee'; }, // and off it goes, round the back
  ],
  tide: [
    (F, t, e, B) => { const a = t * 13; B.position.x = sin(a * .6) * .14 * e; pose(F, { roll: sin(a) * .1, nod: -.08 }, [-.7, -.1 + sin(a) * .34, .3], [.7, -.1 - sin(a) * .34, .3], 1.05); return 'glee'; }, // a wave runs from one hand to the other
    (F, t, e, B) => { const u = clamp((t - .34) / .4); B.position.y = sin(u * PI) * .3; B.rotation.x = 0; pose(F, { y: t < .34 ? -.2 : .08, nod: .05 }, [-.34, .95, .1], [.07, -.1, .7], 1.05, .9); return t < .3 ? 'calm' : 'shock'; }, // holds his nose and jumps
    (F, t, e, B) => { B.position.x = sin(t * 7.8) * .24 * e; pose(F, { y: -.24, nod: .22, roll: sin(t * 7.8) * .1 }, [-.13, .84, .1], [.13, .84, .1], .95); return 'angry'; }, // a fin, going round in circles
  ],
  express: [
    (F, t, e, B) => { const a = t * 20; B.position.y = abs(sin(a)) * .04 * e; pose(F, { nod: .1 }, [-.6, -.62 + sin(a) * .2, .45 + cos(a) * .26], [.6, -.62 - sin(a) * .2, .45 - cos(a) * .26], 1.1); return 'angry'; }, // the rods on the wheels
    (F, t) => { const b = sin(t * 26) * .05; pose(F, { nod: .3, twist: -.15, roll: b }, [-.1, -.42, .82], [.72, .1 + b, .25], .95, 1.1); return t < .45 ? 'calm' : 'shock'; }, // looks at her watch. Oh dear
    (F, t) => { const d = max(0, sin(t * 15.7)); if (G && G.sim.foe.name === 'express' && d > .8 && G.him === F) steam(F, 2, 2.6); pose(F, { nod: -.18, y: .05 - d * .06 }, [-.58, -.85, .2], [.42, .95 - d * .34, .15], 1, 1.25); return 'glee'; }, // pulls the whistle: toot, toot
  ],
};
export const HIGH = { bins: [0], tide: [1, 2], express: [2] };
export const FEEL = { bins: { hop: .1, sway: .13 }, tide: { hop: .09, sway: .2 }, express: { hop: .06, sway: .07 } };

// ---------------------------------------------------------------- how they get out of the way of a punch before they counter, written like ACT in counters.js: (your punch, seconds since, the same from 0 to 1, the height of the head)
const lean = (r, z, o) => ({ b: [[0, 0, z], [-r, 0, 0]], ...o });
export const EVADE = {
  bins: (k, t, u, y) => k === 'body' ? { b: [[.62, .05, -.15], [0, 2 * PI * ease(clamp(u * 1.1)), -.22]], near: [.7, 1.2, .1], far: [-.7, 1.2, .1], mood: 'glee' } // rolls aside on the edge of the bin
    : k === 'upper' ? lean(.48, -.12, { o: { nod: -.12 }, near: [.34, y + .5, .16], far: [-.72, 1.1, .2], mood: 'shock' }) // holds on to her lid
    : { head: [0, -.64, .02, 0, 0, 0], near: [.68, 1.08, .16], far: [-.68, 1.08, .16], mood: 'shock', miss: [0, .22] }, // down into the bin, and the lid falls shut
  tide: (k, t, u, y) => k === 'body' ? { b: [[0, .42 * sin(PI * clamp(.2 + u * .8)), -.62], [-.16, 0, 0]], o: { nod: .2 }, near: [.72, 1.4, .1], far: [-.72, 1.4, .1], feet: [[.1, .2, .15], [-.1, .2, .15]], mood: 'glee' } // a wave lifts him over it
    : k === 'upper' ? lean(.74, .1, { o: { nod: .1 }, near: [.56, y + .1, -.16], far: [-.56, y + .1, -.16], feet: [[.05, .2, .3], [-.05, .1, .2]], mood: 'glee' }) // floats on his back
    : { o: { y: -.84, x: .1, roll: .16, nod: -.1 }, near: [.42, y + .12 + sin(t * 20) * .1, .1], far: [-.72, .8, .2], mood: 'shock', miss: [0, .1] }, // dives under it, one hand still waving
  express: (k, t, u, y) => { const a = t * 24; return k === 'body' ? { b: [[0, .05, -.7], [.08, 0, 0]], o: { nod: .25 }, near: [.84, .96, .1], far: [-.84, .96, .1], mood: 'shock' } // gathers up her skirt
    : k === 'upper' ? lean(.5, -.12, { o: { nod: -.1 }, near: [.36, y + .34, .14], far: [-.72, 1.1, .2], mood: 'shock' })
    : { b: [[.74, 0, -.12], 0, 0], o: { nod: .04 }, near: [.56, .95 + sin(a) * .12, .5 + cos(a) * .16], far: [-.56, .95 - sin(a) * .12, .5 - cos(a) * .16], look: -1, mood: 'calm' }; }, // changes to the other track, without moving a muscle
};

// ---------------------------------------------------------------- poses of their own, by the state they are in
export const ACT = {
  bins: { gloat(F) { const b = sin(F.t * 13); pose(F, { nod: -.28 + b * .06, y: .05, roll: b * .05 }, [-.7, -.88, .15], [.24, -.3 + b * .05, .72], 1, 1.05); return 'glee'; } }, // a very fine laugh, behind her glove
  tide: {
    nap(F, sim) { const b = sin(F.t * 1.9); F.body.rotation.x = -.2; F.body.position.y = .05 + b * .025; pose(F, { nod: -.24, roll: .1 + b * .03, y: b * .02 }, [-.6, .16, -.16], [.6, .16, -.16], .95); F.feet.right.to[1] += .3; F.feet.right.to[2] += .42; F.feet.right.to[3] = -.7; return sim.foe.flinch > 0 ? 'ouch' : 'glee'; }, // hands behind his head, one flipper up
    gloat(F) { const u = abs(sin(F.t * 7)); pose(F, { y: .05, nod: -.12 }, [-.64, .08 + u * .12, .1], [.64, .08 + u * .12, .1], 1 + u * .2); return 'glee'; }, // kisses his muscles
  },
  express: { gloat(F) { const b = sin(F.t * 16); pose(F, { nod: -.12, y: .04 }, [-.62, -.85, .2], [.66, .4 + b * .16, .3], 1, 1.05); return 'glee'; } }, // waves you off
};

// ---------------------------------------------------------------- what hangs loose on them
const spring = (s, to, k, d, dt) => { const n = Math.ceil(dt / .009), h = dt / n; for (let i = 0; i < n; i++) { s.v += ((to - s.x) * k - s.v * d) * h; s.x += s.v * h; } return s.x; }, S0 = () => ({ x: 0, v: 0 });
function steam(F, n, speed) { const { V, fx } = G; V.set(...F.c.loose.chimney); F.head.obj.localToWorld(V); fx.spray(V, n, ['#fff', '#e6edf7', '#c3cde0'], speed * .4, speed); }
const MOVE = {
  bins({ lid, guest }, F, sim, f, L, mad, dt) {
    if (f.atk !== L.atk) { L.atk = f.atk; if (f.atk && f.state === 'wind' && !f.combo) { const q = f.queue.length; if (!L.row || q !== L.left - 1) L.row = q + 1; L.left = q; if (!q) L.last = L.row; } }
    const c = f.combo, busy = f.state === 'wind' || f.state === 'strike', back = busy && !f.atk.counter && (c ? c.i + 1 > (c.beats.length + 1) / 2 : L.row > 2 && L.row - L.left > (L.row + 1) / 2); if (!busy && !f.queue.length) L.row = 0;
    const hit = f.flinch > 0, up = hit || ['stun', 'dizzy', 'air', 'down', 'ko', 'recover'].includes(f.state) && !c ? -.35 : back ? .3 : f.state === 'gloat' || f.state === 'call' ? .22 + sin(F.t * 16) * .04 : F.t % 6 > 4.4 ? .1 : -.35, y = spring(L.a, up, 230, 15, dt);
    guest.visible = y > -.2; guest.position.set(.66, .62 + y, -.02); guest.rotation.set(0, -.25, -.22 + (back ? sin(F.t * 18) * .16 : 0));
    if (hit && !L.hit) L.b.v += 2.4; L.hit = hit; const h = max(0, spring(L.b, mad && f.state !== 'ko' ? abs(sin(F.t * 19)) * .07 : f.state === 'gloat' ? abs(sin(F.t * 13)) * .1 : clamp(F.head.vel[1] * -.03, 0, .2), 210, 11, dt)); // it rattles when she is angry
    lid.position.y = .43 + h; lid.rotation.set(-.06 + F.head.vel[2] * .02, f.state === 'dizzy' ? F.t * 9 : 0, -.14 + sin(F.t * 19) * h * .9 + clamp(F.head.vel[0] * .05, -.4, .4));
  },
  tide({ duck, shades }, F, sim, f, L, mad, dt) {
    const sun = f.state === 'nap', k = clamp(spring(L.a, sun ? 1 : 0, 190, 17, dt), -.05, 1.1); shades.position.set(0, mix(.305, .075, k), mix(.33, .44, k)); shades.rotation.x = mix(-.55, 0, k);
    const hit = f.flinch > 0; if (hit && !L.hit) L.b.v += 5; L.hit = hit; const r = spring(L.b, 0, 120, 6, dt); duck.position.y = -.3 + sin(F.t * 2.6) * .02 + clamp(F.torso.vel[1] * -.03, -.08, .12); duck.rotation.set(sin(F.t * 2.1) * .04 + clamp(r * .25, -.2, .2), f.state === 'dizzy' ? sin(F.t * 3.2) * .6 : clamp(F.torso.vel[0] * -.06, -.4, .4), sin(F.t * 2.6) * .06);
    L.red = (L.red || 0) + ((mad ? 1 : 0) - (L.red || 0)) * clamp(dt * 3); const q = L.red * (.85 + .15 * sin(F.t * 5)); for (const p of [F.torso, F.head]) p.obj.skin.color.setRGB(1, 1 - q * .42, 1 - q * .5); // the sun has been too kind
  },
  express({ wheels }, F, sim, f, L, mad, dt) {
    const a = f.atk, c = f.combo, busy = f.state === 'wind' || f.state === 'strike', late = busy && !a.fake && !a.counter && (c ? c.i === c.beats.length - 1 : !f.queue.length) && f.t < a.T - .3, want = late || ['nap', 'down', 'stun'].includes(f.state) ? 0 : f.state === 'dizzy' ? -5 : busy || f.state === 'call' ? 13 : mad ? 8 : 2.5;
    L.a.x += (want - L.a.x) * clamp(dt * (late ? 12 : 6)); wheels.forEach((w, i) => { w.rotation.z += (i ? -1 : 1) * L.a.x * dt * -1; w.position.y = .02 + clamp(F.head.vel[1] * -.02, -.1, .1); });
    if (G?.him === F && G.state === 'play' && (L.puff = (L.puff || 0) - dt) < 0 && !['ko', 'enter', 'air', 'down'].includes(f.state)) { L.puff = late ? .07 : mad ? .12 : .55; steam(F, G.set.calm ? 1 : late || mad ? 2 : 1, late ? 2.4 : 1.6); } // letting off steam until it is time
  },
};
export function loose(F, sim, dt) { const f = sim.foe, m = MOVE[f.name], L = F.loose ||= { a: S0(), b: S0() }; if (m && dt && F.c.loose) m(F.c.loose, F, sim, f, L, !!sim.angry && f.hp > 0, dt); }

// ---------------------------------------------------------------- what they say: their rule when the bell rings, and something ruder at half health
export function show(e, g) {
  G = g; const f = g.sim.foe, d = f.d; if (!d?.boss || g.lesson || g.state !== 'play') return; const say = (words, ms) => { g.him.world(g.him.head, g.V); const [x, y] = g.at(g.V); g.bubble(x + innerWidth * .12, y - 74, words, 'shout', { ms, top: true }); };
  if (e.type === 'bell') say(d.line, 1500);
  if (e.type === 'guard' && d.rage && g.sim.angry && f.state === 'idle' && !f.mad) { f.mad = true; say(d.rage, 700); g.him.world(g.him.head, g.V); g.fx.wave(g.V, 2, '#ff4b4b'); g.him.head.kick([0, 2.4, 0], [0, 0, 0], [-1.5, 3, -1.5]); g.sfx('boss'); g.buzz([30, 30, 60]); }
}
