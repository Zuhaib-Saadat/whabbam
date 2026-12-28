// His counters: he catches a punch and sends one straight back. The rules are in sim.js (COUNTER), who throws what is in foes.js, and the words are in bubbles.js.
// 1. The catch: his glove closes on yours and really keeps it for a blink, and every boxer does that in his own way (ACT).
// 2. The answer: one hand is winding up before the other lets go, bigger and wilder than for an ordinary punch (windup).
// 3. Dodged: a door of light flies open behind him, for exactly as long as any punch is a WHABBAM! (the sign in front of him is in hud.js).
import * as THREE from 'three';
import { STRIKE, COUNTER, JUGGLE } from './sim.js';
import { ease, clamp, mix } from './motion.js';
import { toy, paint, merge, ball, tube, ring, box, cone, starShape } from './toy.js';
import * as roo from './roo.js';
const { sin, cos, abs, PI, max, min, random } = Math, sgn = h => h === 'left' ? -1 : 1, INK = '#1c0f2e';
const SHUT = .045, KEEP = .3, LEAVE = .12; // seconds: until the glove has closed, until he lets go, and when the hand that will punch leaves the game
let G = null, H = null, kit = null, drip = 0; // G: the game's toolbox, H: the glove he is holding

// ---------------------------------------------------------------- the things some of them catch it with: made once for each boxer, shown for a blink
const pair = f => [...f(-1), ...f(1)];
const PROP = {
  chef: () => toy([paint(tube(.45, .42, .07, 28), '#5b6078', [0, 0, 0], 1, [PI / 2, 0, 0]), paint(ring(.445, .04, PI * 2, 30), '#8c93ad', [0, 0, .035]), paint(tube(.38, .38, .02, 28), '#3a3f55', [0, 0, .04], 1, [PI / 2, 0, 0]), paint(tube(.05, .06, .42, 10), '#c8683a', [.64, 0, 0], 1, [0, 0, PI / 2])]), // a frying pan, the handle to the right
  snooze: () => toy([paint(ball(.5, 22, 14), '#fff4dc', [0, 0, 0], [1.16, .86, .44]), ...pair(s => [paint(ball(.15, 12, 10), '#ff8ad8', [s * .5, .32, 0], [1, .8, .7]), paint(ball(.15, 12, 10), '#ff8ad8', [s * .5, -.32, 0], [1, .8, .7])])]),
  magic: () => toy([paint(ball(.33, 20, 12), '#3ddbb4', [0, .03, 0], [1, .82, 1]), paint(cone(.42, .5, 9), '#3ddbb4', [0, -.12, 0]), ...[0, 1, 2, 3, 4].map(i => paint(ball(.045, 8, 6), '#ffd23f', [sin(i * 1.3 - 2.6) * .27, -.08 + (i % 2) * .16, cos(i * 1.3 - 2.6) * .27]))]), // a silk handkerchief
  lumber: () => toy([paint(tube(.36, .42, .5, 18), '#8a5230', [0, -.25, 0]), paint(tube(.35, .35, .04, 18), '#ffd9a0', [0, .01, 0]), paint(ring(.22, .018), '#c98d52', [0, .035, 0], 1, [PI / 2, 0, 0]), paint(ring(.1, .018), '#c98d52', [0, .035, 0], 1, [PI / 2, 0, 0])]), // the chopping block
  nana: () => toy([...pair(s => [paint(tube(.026, .034, 1.3, 8), '#ffd23f', [0, .06, .2 + s * .03], 1, [0, 0, s * .8]), paint(ball(.07, 10, 8), '#ff4bd8', [-s * .47, .51, .2 + s * .03])]), ...[-1, 0, 1].map(i => paint(ring(.265 - i * .012, .05, PI * 2, 22), i ? '#5fe0c8' : '#ff8ad8', [0, 0, i * .09 + .02], 1, [i * .16, .14, 0]))]), // two needles, and it is already half a sock
  orbit: () => toy([paint(ring(.36, .045, PI * 2, 30), '#ffd23f', [0, 0, 0], [1, 1, .5], [PI / 2, 0, 0]), paint(ring(.45, .025, PI * 2, 30), '#9be8ff', [0, 0, 0], [1, 1, .5], [PI / 2, 0, 0]), paint(ball(.06, 10, 8), '#fff', [.45, 0, 0])]), // your glove is a planet now
  fizz: () => { const m = new THREE.Mesh(merge([paint(ball(.37, 24, 16), '#7dffb0'), paint(ball(.06, 10, 8), '#ffffff', [-.17, .19, .24], [1.3, 1, .6])]), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .5, depthWrite: false })), g = new THREE.Group(), o = new THREE.Mesh(new THREE.RingGeometry(.36, .4, 30), new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide })); g.add(m, o); return g; }, // a bubble
};
// ---------------------------------------------------------------- how each of them does it
// (t: seconds since it closed, e: swells to 1 and is back at 0 when he lets go, B: his body, c: the side of the hand that keeps it, F: the figure)
// at: where your glove is held; own: the glove that holds it; help: the one that is about to punch, or nothing if that goes straight to work. All with x counted towards the holding hand and y from the middle of his head.
// o: how he stands, x, roll and twist counted the same way; size: your glove; big: his; spin: turns your glove; prop: where the thing is, if not at your glove
const ACT = {
  chef: (t, e) => { const b = sin(t * 95) * .035 * (1 - t * 2); return { at: [0, -.38 + b, .86], own: [.72, -.4 + b, .68], help: [-.36, -.46, .98], prop: [0, -.38 + b, .72, 0, 0, b * 2], o: { roll: .06, nod: -.12 }, size: [1.25, 1.25, .5], mood: 'glee' }; }, // CLANG, flat as a pancake
  disco: (t, e) => { const a = 2.4 + t * 25; return { at: [0, -.42, .98], own: [cos(a) * .42, -.42 + sin(a) * .34, .66], help: [-cos(a) * .42, -.42 - sin(a) * .34, .66], big: .95, spin: a, o: { x: sin(t * 21) * .1, roll: sin(t * 21) * .14, y: -.04 }, mood: 'glee' }; }, // rolls it round and round
  snooze: (t, e) => { const up = t > .2; return { at: [.02, -.44, .92], own: [.58, -.5, .62], help: [-.58, -.5, .62], prop: [0, -.4, .76, -.2, 0, .08], o: up ? { y: .04, nod: -.1 } : { nod: .5, roll: -.24, y: -.1, x: .04 }, size: [1.1, 1.1, .8], mood: up ? 'shock' : 'nap' }; }, // right into the pillow, and he hardly wakes
  magic: (t, e) => { const gone = t > .13, k = ease(clamp((t - .11) / .12)); return { at: [0, -.42, .84], own: gone ? [.35 + .5 * k, -.42 + .75 * k, .7] : [.24, -.2, .86], help: [-.4 - .3 * k, -.45, .7], prop: gone ? [.35 + .5 * k, -.5 + .75 * k, .74, 0, 0, -.9 * k] : [0, -.38, .86], gone, o: { nod: gone ? -.2 : .12, y: gone ? .06 : -.03, roll: .08 }, mood: 'glee' }; }, // under the silk... and gone
  lumber: (t, e) => ({ at: [-.02, -.42, .94], own: [.36, -.44, .8], prop: [-.02, -.62, .86], o: { y: -.04, nod: .12, roll: .08 }, size: [1.2, .85, 1.2], mood: 'glee' }), // on the chopping block with it
  nana: (t, e) => { const b = sin(t * 70); return { at: [0, -.42, .88], own: [.42 - b * .05, -.62 + b * .1, .8], help: [-.42 - b * .05, -.62 - b * .1, .8], prop: [0, -.42, .88, 0, 0, b * .12], spin: t * 26, o: { nod: .32, y: -.05 }, mood: 'calm' }; }, // knit one, purl one, and round it goes
  orbit: (t, e, B) => { B.position.y += .12 * e; return { at: [0, -.34 + sin(t * 9) * .07, .9], own: [.64, -.3 + sin(t * 12) * .06, .62], help: [-.64, -.3 - sin(t * 12) * .06, .62], prop: [0, -.34 + sin(t * 9) * .07, .9, .42, t * 14, .3], spin: t * 5, o: { nod: -.1, y: .05 }, mood: 'shock' }; }, // it hangs between his gloves
  fizz: (t, e) => { const b = sin(t * 60) * .07; return { at: [.05, -.36 + b, .88], own: [.44, -.5 + b, .72], help: [-.4, -.5 + b, .72], prop: [.05, -.36 + b, .88], spin: b * 6, o: { y: b * .3, nod: -.06, roll: .08 }, mood: 'shock' }; }, // shake well
  maestro: (t, e) => ({ at: [.03, -.26, .7], own: [.26, -.44, .74], help: [-.86, -.3, .1], o: { nod: .4 * e, y: -.04, z: .06, roll: -.06 }, size: [1.1, 1.1, 1.1], mood: 'nap' }), // enchanté
  roo: (t, e) => { const b = sin(t * 40) * .05; return { at: [0, -.74 + b * .4, .74], own: [.42, -.8 + b, .56], help: [-.42, -.8 - b, .56], big: 1, size: [1, 1, 1], mood: 'glee' }; }, // into the pouch
  champ: (t, e, B, c, F) => ({ at: [.5, -.3, .74], own: [.72, -.33, .66], big: 1.3, o: { nod: -.22, y: .06, x: -.04 }, look: -1, mood: 'nap' }), // without even looking
};
const FIST = { straight: [.95, -.34, -.32], hook: [1.06, -.42, .32], upper: [.6, -1.38, .34], overhead: [.5, 1.04, .1] }, BODY = { straight: [.1, 0, .6, .08, .05], hook: [.2, 0, .8, .1, .05], upper: [.18, -.3, .35, .28, .12], overhead: [.1, .12, .25, .1, -.2] }; // x, y, twist, roll, nod
// The same places as for his usual punches, so that they are known, only bigger, hotter and with sparks. full: his body is in it too, otherwise only the arm.
function windup(F, f, a, dt, full) {
  const s = sgn(a.hand), other = s < 0 ? 'right' : 'left', late = clamp(f.t / a.T), g = F.gloves[a.hand], hy = F.S.head[1], q = late * late * .05, j = () => (random() - .5) * q, [x, y, z] = FIST[a.kind], k = 1.1 + late * .5;
  if (full) { const [bx, by, twist, roll, nod] = BODY[a.kind], o = F.stand(F.t * .4, { x: s * bx, y: by, twist: -s * twist, roll: -s * roll, nod }); F.glove(other, [-s * .3 + o.x, hy - .35 + o.y, .55], [-.4, 0, 0]); }
  F.glove(a.hand, [s * x + j(), hy + y + j(), z + j()], [a.kind === 'overhead' ? -.9 : 0, 0, 0]); g.to[6] = g.to[7] = g.to[8] = k; hot(g, .3 + late * .5 + (a.cued ? .22 * sin(F.t * 40) : 0));
  if ((drip -= dt) < 0) { drip = .05; F.world(g, G.V); G.fx.spray(G.V, 1, ['#ff4b4b', '#ffd23f'], 1.5, 1.4); }
}
const hot = (g, k) => { const m = g.obj.skin; k = clamp(k); m.color.setRGB(1, 1 - k * .85, 1 - k * .6); m.emissive.setRGB(k * .55, 0, k * .12); };

// The opponent while he winds up and throws the punch he sends back. Returns his mood, or nothing for the usual pose of that punch.
export const FOE = {
  counter(F, sim, dt) {
    const f = sim.foe, a = f.atk; if (!G) return;
    if (f.state === 'strike') { drip -= dt; F.world(F.gloves[a.hand], G.V); G.fx.spray(G.V, 2, ['#ff4b4b', '#ffd23f', '#fff'], 1.6, .8); return; }
    if (a.kind === 'kick') { roo.FOE.kick(F, sim); if (!H) return 'angry'; } else if (!H || H.t >= SHUT) { if (!a.fake) windup(F, f, a, dt, !H); else if (!H) return; }
    if (!H || H.F !== F) return a.fake ? undefined : 'angry';
    H.t += dt; const t = max(0, H.t - SHUT), c = -sgn(a.hand), e = ease(clamp(t / .08)) * ease(clamp((H.len - H.t) / .1)), p = (ACT[f.name] || ACT.disco)(t, e, F.body, c, F), hy = F.S.head[1], own = c < 0 ? 'left' : 'right', busy = a.kind !== 'kick';
    const o = busy ? F.stand(0, { ...p.o, x: (p.o.x || 0) * c, roll: (p.o.roll || 0) * c }) : { x: 0, y: 0 }, set = (hand, [x, y, z], k = 1) => { const g = F.gloves[hand], to = [x * c + o.x, hy + y + o.y, z]; F.glove(hand, to, [-.2, 0, 0]); g.to[6] = g.to[7] = g.to[8] = k; if (H.t < SHUT) { const u = H.t / SHUT, q = H.was[hand] ||= g.now.slice(0, 3); g.snap(q.map((v, i) => mix(v, to[i], u * u))); } };
    if (p.look) F.head.to[4] = p.look * c * -.85;
    set(own, p.own, p.big || 1.12); if (p.help && (t < LEAVE || !busy || a.fake)) set(own === 'left' ? 'right' : 'left', p.help, 1.12);
    H.at[0] = p.at[0] * c + o.x; H.at[1] = hy + p.at[1] + o.y; H.at[2] = p.at[2]; H.size = p.size || H.size; H.spin = (p.spin || 0) * c; H.gone = !!p.gone; H.pose = p; H.c = c; H.o = o;
    if (!H.shut && H.t >= SHUT) { H.shut = true; clap(F); }
    return p.mood;
  },
};
// the moment it closes: everything stands still
function clap(F) {
  const { me, fx, V } = G, s = sgn(H.hand); me.world(H.part, V); V.z -= .35; V.y -= .05; star(V, .95); me.world(H.part, V); if (G.sim.foe.name === 'snooze') fx.spray(V, 20, ['#fff', '#fff4dc'], 2.2, 2.4); fx.spray(V, 14, ['#fff', '#ff4b4b', '#ffd23f'], 3, 1.6); fx.shake = max(fx.shake, .5); G.stop(.13);
  F.torso.kick([0, 0, .8]); F.head.kick([0, 1, 1.2], [4, 0, 0]); me.torso.kick([s * .6, 0, -2.4], [0, -s * 5, 0]); me.head.kick([0, .4, -1.6], [-6, 0, 0], [1, 2, 1]); // you are pulled along by your own arm
}

// ---------------------------------------------------------------- your glove
// For this blink it belongs to him: it goes where his act wants it, whatever the punch was going to do. You get it back at once when you dodge or throw the next one.
function keep(e, a) {
  const { him: F, me, sim } = G, part = me.gloves[e.hand]; free(); F.toy ||= PROP[e.foe] ? F.body.add(PROP[e.foe]()) && F.body.children.at(-1) : null;
  H = { F, me, part, sim, hand: e.hand, punch: sim.p.punch, t: 0, len: min(KEEP, a.T * (a.fake ? .5 : .45)) + SHUT, was: {}, at: [0, 0, 0], size: [1.1, 1.1, 1.1], spin: 0, start: null, now: new THREE.Vector3() }; const P = H.now;
  part.step = dt => {
    const f = sim.foe, p = sim.p; if (!H || H.part !== part || G.state !== 'play' || G.sim !== sim || f.state !== 'wind' || p.lean || p.hurt || p.special || p.charge || p.punch && p.punch !== H.punch && p.punch.hand === H.hand || H.t >= H.len) { delete part.step; if (H?.part === part) free(true); return part.step(dt); }
    if (!H.pose) return; F.body.updateWorldMatrix(true, false); me.body.updateWorldMatrix(true, false); if (!H.start) { P.set(part.now[0], part.now[1], part.now[2]); H.start = F.body.worldToLocal(me.body.localToWorld(P)).toArray(); }
    const u = ease(clamp(H.t / .1)), k = clamp(H.t / SHUT), r = H.t < SHUT ? 0 : (G.set.calm ? .012 : .035) * clamp(1 - (H.t - SHUT) / .12), n = part.now; P.set(...H.at.map((v, i) => mix(H.start[i], v, u) + (random() - .5) * r)); me.body.worldToLocal(F.body.localToWorld(P));
    n[0] = P.x; n[1] = P.y; n[2] = P.z; n[3] = 0; n[4] = 0; n[5] = H.spin; for (let i = 0; i < 3; i++) n[6 + i] = mix(1.3, H.size[i] * 1.15, k); part.vel.fill(0); part.obj.visible = !H.gone; if (H.gone && !H.poof) { H.poof = true; G.me.world(part, G.V); G.fx.spray(G.V, 16, ['#b388ff', '#fff', '#ffd23f'], 2.4, 1.6); G.sfx('poof'); }
    part.obj.position.set(n[0], n[1], n[2]); part.obj.rotation.set(0, part.yaw || 0, n[5]); part.obj.scale.set(n[6], n[7], n[8]);
    if (F.toy) { const [x, y, z, rx = 0, ry = 0, rz = 0] = H.pose.prop || H.pose.at, q = F.toy, big = ease(clamp(H.t / SHUT)) * ease(clamp((H.len - H.t) / .05)); q.visible = big > .02; q.position.set(x * H.c + H.o.x, F.S.head[1] + y + H.o.y, z); q.rotation.set(rx, ry, rz * H.c); q.scale.set(max(.01, big) * (H.c < 0 ? -1 : 1), max(.01, big), max(.01, big)); }
  };
}
function free(fling) {
  const h = H; H = null; if (!h) return; delete h.part.step; h.part.obj.visible = true; if (h.F.toy) h.F.toy.visible = false; if (!fling) return;
  h.part.kick([sgn(h.hand) * 2, 5, 6], [0, 0, sgn(h.hand) * -14]); h.me.torso.kick([0, 0, 1.8]); h.me.head.kick([0, .3, 1.4], [6, 0, 0]);
}

// ---------------------------------------------------------------- the light behind him: a star when he claps, and rays when the door is open
function build(scene) {
  const flat = (list, order) => { const m = new THREE.Mesh(merge(list), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); m.renderOrder = order; m.frustumCulled = false; m.visible = false; scene.add(m); return m; }, st = (a, b, c, z) => paint(new THREE.ShapeGeometry(starShape(a, b, 11)), c, [0, 0, z]);
  const rays = []; for (let i = 0; i < 14; i++) { const a = i / 14 * PI * 2, w = PI / 14 * (i % 2 ? .55 : .8), r = i % 2 ? 2.6 : 3.3, sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(cos(a - w) * r, sin(a - w) * r); sh.lineTo(cos(a + w) * r, sin(a + w) * r); rays.push(paint(new THREE.ShapeGeometry(sh), i % 2 ? '#ffd23f' : '#fff4dc')); }
  kit = { rays: flat(rays, 1), star: flat([st(1.12, .62, INK, -.01), st(1, .56, '#ff4b4b', 0), st(.8, .46, '#fff', .01)], 2), open: 0, pay: 9, clap: 9, idle: 0, warm: 2 }; kit.rays.onBeforeRender = kit.star.onBeforeRender = () => { if (++kit.idle > 3) kit.rays.visible = kit.star.visible = false; };
}
function star(at, size) { const m = kit.star; kit.clap = 0; kit.size = size; m.position.copy(at); m.quaternion.copy(G.fx.camera.quaternion); m.rotateZ(random() * 6); }
// Called by the display on every picture of a fight. Returns where his head is on the screen, and how big half a step is there, while the player may hit back.
function tick(sim, dt) {
  const { rays, star } = kit, calm = G.set.calm, o = sim.p.opening, him = G.him; kit.idle = 0; if (kit.warm) { kit.warm--; for (const m of [rays, star]) { m.visible = true; m.scale.setScalar(1e-4); } return; } // drawn once out of sight, so that the first catch does not stutter
  kit.clap += dt; star.visible = kit.clap < .26; if (star.visible) { const u = kit.clap / .26; star.scale.setScalar(kit.size * (.5 + .55 * Math.sqrt(u))); star.material.opacity = (1 - u * u) * (calm ? .7 : 1); }
  const live = !!o?.any; kit.pay += dt; const paid = kit.pay < .55; if (live) kit.open += dt; else { if (kit.open && !paid && sim.foe.state === 'recover') G.sfx('parry', 'shut'); if (!paid) kit.open = 0; }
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
    case 'parry': { const a = g.sim.foe.atk; if (a.fake) a.counter = true; /* the rules never look at that on a feint: it only tells the figure whose turn it is */ keep(e, a); g.sfx('parry', { foe: e.foe }); g.buzz([12, 30, 44]); break; }
    case 'wind': if (e.atk.counter && !e.atk.fake) g.sfx('parry', { rise: e.atk.T + (H && !H.shut ? .13 : 0), way: e.atk.beats.length > 2 ? 'any' : e.atk.beats.length > 1 ? 'side' : e.atk.beats[0] }); break; // a crank that runs faster and faster until it is time to dodge
    case 'dodge': if (e.counter) { if (!e.perfect) g.slow(.3, .4); g.sfx('parry', 'open'); him.torso.kick([0, .5, 1.4], [0, 0, 0], [2, -2, 2]); him.head.kick([0, -.6, 2.2], [9, 0, 0]); g.joy(.7); } break;
    case 'punch': if (e.kind === 'launch' && g.sim.p.punch?.payback) g.slow(0); break; // slow until you swing, and then full speed
    case 'combo': if (e.payback) { kit.pay = 0; g.sfx('parry', 'back'); him.world(him.torso, V); fx.spray(V, 26, ['#ffd23f', '#ff4bd8', '#fff'], 7, 3); } break;
  }
}
