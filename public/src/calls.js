// The opponents' rhythm combos (the rhythms are in foes.js): how each boxer announces one, how his body keeps time, and what it looks like when you got through it.
// Every boxer has his own act for the call, with a different sign for each of his combos, so the pose alone tells you what is coming.
import { ease, clamp } from './motion.js';
import { STRIKE, CALL } from './sim.js';
const { sin, cos, abs, PI, max } = Math;
// o: how the body stands; l and r: his gloves, x and z from the middle and y from the centre of his head; then how big they are
function pose(F, o, l, r, big = 1, bigR = big) { const s = F.stand(0, o), w = F.S.stance / 1.2, y = F.S.head[1]; for (const [hand, p, k] of [['left', l, big], ['right', r, bigR]]) { F.glove(hand, [p[0] * w + s.x, y + p[1] + s.y, p[2]], p[3]); const g = F.gloves[hand].to; g[6] = g[7] = g[8] = k; } }
const turn = (F, t, len = .4) => { F.body.rotation.y = 2 * PI * ease(clamp(t / len)); }, step = (F, foot, up) => { F.feet[foot].to[1] += max(0, up); };
// (F, t: seconds since the start of the call, e: swells to 1 and is back at 0 when the call is over, for moves of the whole body, B: the body)
const ACT = {
  chef: [ // twirls like a plate, and then
    (F, t) => { turn(F, t); const b = sin(t * 18) * .1; pose(F, { y: .05, nod: -.2 }, [-.74, .1 + b, .35], [.74, .1 - b, .35], 1.2); return 'glee'; }, // a scoop on either hand
    (F, t) => { turn(F, t); const b = sin(t * 46); pose(F, { x: -.08, roll: -.16, nod: .22 }, [-.62, -.85, .25], [.42 + b * .09, 1.02 + b * .06, .45], 1, 1.2); return 'glee'; }, // sprinkles from on high
    (F, t, e, B) => { turn(F, t); const b = sin(t * 26); B.position.y = abs(sin(t * 13)) * .12 * e; pose(F, { roll: b * .1, y: .04 }, [-.36, -.25 + b * .36, .62], [.36, -.25 - b * .36, .62]); return 'shock'; }, // ow, hot, ow, hot
  ],
  snooze: [ // half asleep
    (F, t) => { const hit = t > .42; pose(F, { nod: hit ? .35 : -.45, y: hit ? -.08 : .1, roll: -.12 }, [-.5, -.05, .3], hit ? [.5, -.72, .8] : [.72, .95, 0], 1, hit ? 1.35 : 1); return hit ? 'angry' : 'nap'; }, // slaps the alarm clock
    (F, t, e, B) => { B.rotation.z = sin(t * 8) * .1 * e; step(F, 'left', sin(t * 16) * .14); step(F, 'right', -sin(t * 16) * .14); pose(F, { nod: -.18 }, [-.42, -.28, 1.05], [.42, -.28, 1.05], 1.15); return 'nap'; }, // arms out, eyes shut
    (F, t, e, B) => { B.rotation.z = -.16 * e; pose(F, { x: .1, roll: -.5, nod: .15, y: -.03 }, [.2, -.42, .5], [.5, -.24, .38], 1.05); return 'nap'; }, // his gloves for a pillow
  ],
  disco: [
    (F, t, e, B) => { const b = abs(sin(t * 12)); B.position.x = .1 * e; pose(F, { x: .1, roll: -.18, y: b * .06, nod: -.15 }, [-.6, -.86, .25], [.78, .72 + b * .14, .15], 1, 1.25); return 'glee'; }, // that finger, that ceiling
    (F, t, e, B) => { const a = t * 17; B.position.x = sin(t * 9) * .2 * e; pose(F, { roll: sin(t * 9) * .12, y: -.05 }, [cos(a) * .26, -.55 + sin(a) * .24, .78], [-cos(a) * .26, -.55 - sin(a) * .24, .78], 1.1); return 'glee'; }, // rolls his hands
    (F, t, e, B) => { const n = t < .24 ? 0 : t < .46 ? 1 : 2, v = n === 0 ? t / .24 : (t - .24) / .22; if (n < 2) step(F, n ? 'right' : 'left', sin(v * PI) * .34); B.rotation.z = n < 2 ? (n ? 1 : -1) * sin(v * PI) * .1 : 0; if (n < 2) pose(F, { y: -.06 }, [-.66, -.5, .3], [.66, -.5, .3]); else pose(F, { y: .1, nod: -.25 }, [-.17, .92, .25], [.17, .92, .25], 1.2); return 'glee'; }, // stamp, stamp, CLAP
  ],
  lumber: [
    (F, t) => { const a = abs(cos(t * 3 * PI / .8)); pose(F, { twist: -.5 * a, nod: .3 - .4 * a, y: -.1 + .15 * a }, [.12 + .3 * a, -.6 + 1.25 * a, .85 - .75 * a], [.3 + .42 * a, -.68 + 1.2 * a, .8 - .8 * a], 1.1); return 'angry'; }, // swings an axe three times
    (F, t, e, B) => { const r = sin(t * 30); step(F, 'left', r * .3); step(F, 'right', -r * .3); B.rotation.z = sin(t * 11) * .14 * e; pose(F, { y: .04, roll: sin(t * 11) * .12 }, [-.95, -.2 + sin(t * 11) * .3, .15], [.95, -.2 - sin(t * 11) * .3, .15]); return 'shock'; }, // runs on a rolling log
    (F, t, e, B) => { const u = clamp((t - .22) / .3) ** 2 * clamp((.8 - t) / .14); B.rotation.z = -.42 * u; B.position.x = -.3 * u; pose(F, { y: .08, nod: -.1 }, [-.2, .95, .1], [.2, .95, .1], 1.05); return t < .3 ? 'calm' : 'shock'; }, // stiff as a pine, and over she goes
  ],
  nana: [
    (F, t) => { const b = sin(t * 34); pose(F, { nod: .4, y: -.04 }, [-.2 - b * .05, -.52 + b * .15, .8], [.2 - b * .05, -.52 - b * .15, .8], 1.12); return 'calm'; }, // knits like mad
    (F, t, e, B) => { B.position.x = sin(t * 7.5) * .24 * e; pose(F, { nod: .5, y: -.24, roll: sin(t * 7.5) * .14 }, [-.62, -.75, .75], [.3, .2, .55], 1, .95); return 'shock'; }, // where did it go? A hand above her eyes
    (F, t) => { const u = ease(clamp(t / .4)); pose(F, { nod: -.12 - .4 * u, roll: .1 }, [-.24, -.72, .72], [.2, -.62 + .5 * u, .74], 1, .95); return u > .8 ? 'nap' : 'calm'; }, // one sip
  ],
  orbit: [
    (F, t, e, B) => { B.position.y += .3 * e; B.position.x = .3 * e; B.rotation.z = .42 * e; step(F, 'left', .16); step(F, 'right', .3); pose(F, { nod: -.2 }, [-.72, .3 + sin(t * 6) * .1, .1], [.85, -.1 - sin(t * 6) * .1, .3]); return 'nap'; }, // adrift
    (F, t) => { const n = Math.min(2, Math.floor(t / .26)); pose(F, { y: -.09 * n, nod: .08 * n }, [-.36, -.88, .35], [.66, .9 - n * .42, .35], 1, 1.35 - n * .15); return n < 2 ? 'calm' : 'angry'; }, // three, two, one
    (F, t, e, B) => { B.position.y += .12 * e; const a = t * 15; pose(F, { nod: -.5, y: .06 }, [-.56 + sin(a) * .14, .5 + cos(a) * .28, .35], [.56 + sin(a) * .14, .5 - cos(a) * .28, .35], 1.1); return 'shock'; }, // look what is falling out of the sky
  ],
  magic: [ // with a swirl of the cape
    (F, t, e, B) => { B.rotation.y = -.35 * e; pose(F, { roll: .16, nod: .1, x: .06 }, [-.36, -.34, 1.0], [.62, -.72, -.25], 1.4, .8); return 'glee'; }, // take one
    (F, t, e, B) => { const shut = t < .55; B.scale.setScalar(1 - .14 * e); if (shut) pose(F, { y: -.08, nod: .2 }, [-.15, -.02, .62], [.15, -.02, .64], 1.35); else pose(F, { y: .06, nod: -.15 }, [-.85, .1, .4], [.85, .1, .4]); return 'glee'; }, // peekaboo
    (F, t, e, B) => { const h = abs(sin(t * 12)); B.position.y = h * .16 * e; pose(F, { y: -.02 }, [-.33, .82 + h * .08, .12], [.33, .82 - h * .12, .12], .85); for (const g of [F.gloves.left, F.gloves.right]) g.to[7] = 1.6; return 'shock'; }, // rabbit's ears
  ],
  roo: [
    (F, t, e, B) => { const n = t < .2 ? 0 : t < .46 ? 1 : 2, v = [t / .2, (t - .2) / .26, (t - .46) / .34][n], h = sin(clamp(v) * PI); B.position.y = h * [.12, .22, .36][n]; const s = n % 2 ? -1 : 1; pose(F, { roll: s * .1 * h, y: .04 }, [-.6, -.3 + s * .4 * h, .4], [.6, -.3 - s * .4 * h, .4]); return 'glee'; }, // three hops, each higher
    (F, t) => { const b = sin(t * 30); pose(F, { nod: .4, y: -.06, roll: b * .05 }, [-.2 + b * .05, -.95, .72], [.2 + b * .05, -.95, .72], 1.1); return 'glee'; }, // rummages in the pouch
    (F, t, e, B) => { B.position.y = abs(sin(t * 4 * PI / 1.6)) * .4 * (t < .4 ? .6 : 1) * clamp((.8 - t) / .1); pose(F, { nod: -.3, y: .08 }, [-.62, .55, .15], [.62, .55, .15], 1.15); return 'glee'; }, // the sky is the limit
  ],
  fizz: [
    (F, t) => { const up = t > .3; pose(F, { nod: up ? -.22 : .3, y: up ? .08 : -.06, roll: up ? -.1 : 0 }, [-.5, -.72, .45], up ? [.55, .82, .3] : [.24, -.2, .62], 1, up ? 1.4 : 1); return up ? 'glee' : 'calm'; }, // hm... AHA!
    (F, t) => { const b = sin(t * 16); pose(F, { roll: b * .08 }, [-.62, -.3 + b * .2, .5], [.62, -.3 - b * .2, .5], 1.25 + b * .4, 1.25 - b * .4); return 'shock'; }, // two glasses, bubbling over in turn
    (F, t, e, B) => { const b = sin(t * 52); B.scale.set(1 + .08 * e, 1 + b * .02, 1 + .08 * e); pose(F, { x: .05, y: b * .02, nod: -.08 }, [.36, .28 + b * .16, .45], [.72, .32 + b * .16, .4], 1.1); return 'angry'; }, // shakes it by his ear
  ],
  maestro: [
    (F, t, e, B) => { const a = t * 7.85; B.position.x = sin(a) * .2 * e; B.rotation.y = sin(a) * .5 * e; pose(F, { roll: -sin(a) * .16, nod: -.1 }, [-.72, .05, .45], [.3, -.5, .72]); return 'nap'; }, // with a lady only he can see
    (F, t) => { const u = ease(clamp(t / .35)), b = sin(t * 30) * .03; pose(F, { nod: -.38 * u, roll: .1, y: .05 + b }, [-.05, -.62, .62], [.4 + .52 * u, -.3 + .6 * u, .4], 1, 1.1); return 'shock'; }, // hand on the heart, and sing
    (F, t) => { const up = t > .6; pose(F, up ? { y: .14, nod: -.3 } : { y: -.26, nod: .25, x: sin(t * 9) * .06 }, up ? [-.8, .6, .2] : [-.5, -.7, .5], up ? [.8, .6, .2] : [.05, -.2, .66], up ? 1.3 : 1, up ? 1.3 : .85); return up ? 'glee' : 'calm'; }, // shhh... BOO
  ],
  champ: [
    (F, t) => { const b = sin(t * 20) * .05; pose(F, { nod: -.28, y: .06, twist: .25 }, [-.68, -.9, .15], [.22, -.32 + b, 1.25], 1, 1.45); return 'angry'; }, // YOU there
    (F, t) => { const b = sin(t * 26); pose(F, { nod: -.1, y: .05, roll: b * .04 }, [-.5, .52 + b * .1, .2], [.5, .52 - b * .1, .2], 1.05); return 'glee'; }, // polishes the crown
    (F, t, e, B) => { const u = ease(clamp((t - .28) / .22)); B.rotation.y = (.5 - u) * .5 * e; pose(F, { nod: .1, twist: .5 - u }, [-.68, -.9, .15], [-.75 + 1.6 * u, -.12, .85 - .3 * u], 1, 1.25); return t < .3 ? 'calm' : 'angry'; }, // and off it goes
  ],
};
// The calls in which his gloves are above his head: there the words go under his chin, so that they never hide the sign.
const HIGH = { chef: [1], disco: [0, 2], lumber: [0, 2], orbit: [0, 1, 2], magic: [2], roo: [2], fizz: [0], champ: [1] };
// While a combo runs he keeps time with his whole body, so the rhythm can be seen: he comes down exactly when the glove does. Long gaps are counted out in small steps.
// hop: how high; sway: from side to side, step by step; drift: no counting, he hangs in the air and always falls for the last .38 s; sag: he nods off instead, and starts up just before the beat
// Returns a mood where the usual angry one will not do: asleep, or, and that is worth knowing, grinning while he only pretends.
const FEEL = { chef: { hop: .13, sway: .06 }, snooze: { hop: .06, sag: .22, sway: .1 }, disco: { hop: .12, sway: .16 }, lumber: { hop: .13, sway: .12 }, nana: { hop: .1, sway: .08 }, orbit: { hop: .36, sway: .05, drift: .38 }, magic: { hop: .11, sway: .1 }, roo: { hop: .26, sway: .04 }, fizz: { hop: .14, sway: .04 }, maestro: { hop: .07, sway: .17 }, champ: { hop: .15, sway: .08 } };
export function groove(F, sim) {
  const f = sim.foe, c = f.combo; if (!c || f.state === 'call') return; const m = FEEL[f.name] || FEEL.chef, b = c.beats[c.i], from = c.i ? c.beats[c.i - 1].at : CALL, gap = b.at - from, n = m.drift || m.sag || b.gap < 1.05 ? 1 : Math.round(b.gap / .6);
  const u = clamp((c.t - from) / gap) * n, k = Math.min(n - 1, Math.floor(u)), v = u - k, last = k === n - 1 ? 1 : .55, side = (c.i + k) % 2 ? 1 : -1, land = c.i || k ? max(0, 1 - v * gap / n / .13) : 0, B = F.body;
  let arc = 4 * v * (1 - v); if (m.drift) { const d = m.drift / gap; arc = d > .6 ? arc * .6 : v < 1 - d ? ease(v / (1 - d)) : 1 - ((v - 1 + d) / d) ** 2; }
  if (F.S.hop) B.position.y = 0; // his everyday hop would be out of step
  B.position.y += (m.hop || 0) * arc * last; B.rotation.z += side * m.sway * sin(v * PI) * last;
  const doze = m.sag && gap > .8 ? clamp((v - .1) / .6) * clamp((1 - v) * gap / .16) : 0, s = land * .12 + (m.sag || 0) * doze; B.scale.set(1 + s * .6, 1 - s, 1 + s * .6); F.head.to[3] += doze * .5; F.head.to[5] += doze * side * .2;
  return b.fake ? 'glee' : doze > .5 ? 'nap' : null;
}
let box = null, on = false, drip = 0; // box: the game's toolbox
export const FOE = {
  call(F, sim) { const f = sim.foe, t = f.t, act = ACT[f.name] || ACT.chef; return act[(f.combo?.k || 0) % act.length](F, t, ease(clamp(t / .16)) * ease(clamp((CALL - t) / .16)), F.body); },
  'stun:tired'(F, sim, dt) { // hands on his knees, blowing like a whale, and wide open
    const f = sim.foe, t = f.t, left = f.len - t, puff = sin(t * 10.5), up = left < .3; // at the end he wipes his forehead and is back
    F.body.scale.set(1 + puff * .035, 1 - puff * .02, 1 + puff * .035); if (F.S.float) F.body.position.y = max(0, F.S.float - t * .5); // even the astronaut comes down
    if (up) pose(F, { nod: -.15, y: .02 }, [-.5, -.7, .4], [.12, .3, .55]); else { const s = F.stand(0, { y: -.2 + puff * .05, z: .16, nod: .2 - puff * .2, roll: sin(t * 2.6) * .1, x: sin(t * 2.6) * .07 }), w = F.S.stance / 1.2; for (const k of [-1, 1]) F.glove(k < 0 ? 'left' : 'right', [k * .56 * w + s.x * .4, .56 + puff * .03, .5], [.5, 0, 0]); }
    if (box && (drip -= dt) <= 0 && !up) { drip = .26; F.world(F.head, box.V); box.V.y += .15; box.V.z += .3; box.fx.spray(box.V, 3, ['#9be8ff', '#fff'], 1.7, 1.9); }
    return f.flinch > 0 ? 'ouch' : puff > 0 ? 'shock' : 'nap';
  },
};
export function show(e, g) {
  const { sim, him, V } = g, c = sim.foe.combo; box = g; if (on && !c) { on = false; g.sfx('hush', 0); if (e.type === 'punch') g.sfx('scratch'); } // over, one way or the other: the band comes back in
  if (e.type === 'call' && c) {
    on = true; g.sfx('hush', c.total * 1.4 + 1); /* at the latest */ him.head.kick([0, 2.6, 0], [0, 0, 0], [-1.5, 3, -1.5]); him.torso.kick([0, 1, 0]); him.world(him.head, V); V.y += .1; g.fx.wave(V, 1.5, '#ff9f1c');
    const [x, y] = g.at(V), up = HIGH[sim.foe.name]?.includes(c.k); g.bubble(up ? x : x + innerWidth * .17, up ? y + 90 : y - 74, e.name + '!', 'shout'); // his own words
    const buzz = []; for (const b of c.beats) { if (b.gap) buzz.push(Math.round(b.gap * 230)); buzz.push(b.fake ? 6 : 26); } g.buzz(buzz); // the rhythm in the palm of your hand
  }
  if (e.type === 'wind' && c && e.atk.fake) g.sfx('beat', { foe: sim.foe.name, note: c.beats[c.i].note, fake: true, wait: max(0, e.atk.T - STRIKE) }); // a feint sounds hollow, but it keeps the time
  if (e.type === 'strike' && c) { g.sfx('beat', { foe: sim.foe.name, note: c.beats[c.i].note }); g.buzz(22); }
  if (e.type === 'read') {
    drip = 0; him.world(him.head, V); V.z += .2; g.fx.wave(V, 1.9, '#3ddbb4'); g.fx.spray(V, 22, ['#9be8ff', '#fff', '#3ddbb4'], 3.2, 2.4); g.joy(.9); g.buzz([15, 40, 15, 40, 60]); him.torso.kick([0, -2, 0], [0, 0, 0], [4, -5, 4]); him.head.kick([0, -2.4, 0]);
    g.hud.word('GOT IT!', 'WORN OUT! HIT NOW!', '#3ddbb4', .9);
  }
}
