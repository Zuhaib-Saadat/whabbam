// Getting tired: the breath bar with its little face on top of the SPECIAL bar, how he stands, pants and swings when he is short of breath, and a punch that goes wide.
// The rules are in sim.js (BREATH) and the words MISS! and PUFF! PUFF! in bubbles.js. Three states: fine, tired (sim.p.winded) and spent (hardly any left, punches go wide).
// An average player is tired for a quarter of the fight, so that state has to be bearable: every time the bar turns red and grows, his body sags and he gasps once; the panting fades to a murmur when it lasts;
// the buzz and the opponent's chuckle come now and then; and BREATHE!, the blinking and the reeling are kept for when hardly anything is left. Seeing stars (sim.p.woozy) freezes the bar: nothing comes in and everything costs double.
import * as THREE from 'three';
import { BREATH, SPECIAL } from './sim.js';
import { ease, clamp, mix } from './motion.js';
import { merge, paint, ball } from './toy.js';
import { swish } from './counters.js';
const { sin, abs, max, min, PI } = Math, TRIP = .62, SIDE = { left: -1, right: 1 };

// ---------------------------------------------------------------- his body
// One breath for everything: his chest, the clouds, the sound and the face beside the bar all follow this clock. n: whole breaths so far, v: how full his chest is, -1 to 1
const lung = { at: 0, n: 0, v: 0 }, P = { x: 0, y: 0, z: 0, nod: 0, roll: 0, twist: 0 };
let spent = false;
// How far he is from his fresh stance: F.tired and F.spent go from 0 to 1 each, so that all three are postures of their own and he never jumps from one to the other.
export function droop(F, sim, dt) {
  const p = sim.p, to = (k, v, r) => F[k] = (F[k] || 0) + (v - (F[k] || 0)) * min(1, dt * r); spent = p.winded && !p.dead && p.breath < BREATH.MISS + (spent ? .07 : 0);
  const m = to('ease', p.lean || p.hurt ? .3 : p.charge ? .25 : 1, 14), a = to('tired', p.winded && !p.dead ? 1 : 0, 5) * m, b = to('spent', spent ? 1 : 0, 5) * m; // a dodge and a wind-up have to look the way they always do
  lung.at += dt * mix(1.05, 2.1, F.spent); if (lung.at >= 1) { lung.at %= 1; lung.n++; } lung.v = sin(lung.at * 2 * PI);
  const w0 = to('dazed', p.dead ? 0 : p.woozy > 0 ? .75 : p.giddy > 0 ? .6 : 0, 6) * m, reel = sin(F.t * 3.1) * max(b, w0), v = lung.v * a; P.x = reel * .15 + sin(F.t * 1.9) * .03 * a; P.y = -.1 * a - .1 * b + v * .035; P.z = -.05 * a - .13 * b; P.nod = .26 * a + .3 * b - v * .1; P.roll = reel * .22; P.twist = -reel * .15;
  if (F.sigh) { const u = F.sigh = max(0, F.sigh - dt), k = sin(min(1, u / .5) * PI) * m; P.y += .09 * k; P.nod -= .34 * k; } // a deep breath, and he is back
  const T = F.trip; if (T && ((T.t += dt) > TRIP || p.lean || p.hurt || p.charge || p.dead)) F.trip = null; else if (T) { // his own punch pulls him along
    const e = T.e = ease(clamp(T.t / .1)) * (1 - ease(clamp((T.t - .22) / .4))), w = sin(T.t * 19) * (1 - T.t / TRIP); P.x += T.s * (.36 * e + .06 * w); P.z -= .42 * e; P.y -= .1 * e; P.nod += .34 * e; P.roll += T.s * .56 * e + .2 * w; P.twist += T.s * 1.35 * e;
  }
  F.gloves.left.k = F.gloves.right.k = 420; F.gloves.left.damp = F.gloves.right.damp = 27; return P;
}
// After stand(): his chest goes up and down, his feet look for support, and his arms get as limp as noodles.
export function brace(F) {
  const a = (F.tired || 0) * F.ease, b = (F.spent || 0) * F.ease, t = F.torso.to, v = lung.v * (.05 * a + .03 * b), T = F.trip, L = F.feet.left.to, R = F.feet.right.to; t[6] *= 1 + v; t[7] *= 1 + v * .6; t[8] *= 1 + v; L[0] -= .07 * b; R[0] += .07 * b; F.torso.to[3] -= .3 * b; F.head.to[1] -= .07 * b; F.head.to[2] -= .08 * b; // bent double
  if (T) { const near = T.s < 0 ? L : R, far = T.s < 0 ? R : L; near[2] -= .34 * T.e; near[0] += T.s * .1 * T.e; far[1] += .2 * T.e; far[2] += .16 * T.e; } // one big step after it, and the other leg in the air
  for (const h in SIDE) { const g = F.gloves[h]; g.k = 420 - 250 * a; g.damp = 27 - 12 * a; if (a && g.now[1] < .15) { g.now[1] = .15; g.vel[1] = abs(g.vel[1]) * .4; } } // and bounce on the mat
}
// Where a glove hangs that is not punching: up in front of his face when he is fresh, at his belt when tired, just above the mat when he is spent.
export function hang(F, to, hand) {
  const s = SIDE[hand], a = (F.tired || 0) * F.ease, b = (F.spent || 0) * F.ease, T = F.trip, sway = sin(F.t * 3.1 - .9) * b; to[0] += s * (.13 * a + .06 * b) + sway * .1; to[1] = max(.13, to[1] - .3 * a - .2 * b + lung.v * .03 * a); to[2] += .22 * a - .02 * b;
  if (T) { const K = F.S.scale; if (T.s === s && T.t < .28) { to[0] = ((F.aimX || 0) + s * .92) / K; to[1] = (T.low ? F.aimLow || .95 : F.aimY || 1.8) / K; to[2] = -1.95 / K; } else if (T.s !== s) { to[0] += s * .3 * T.e; to[1] += (.5 + .2 * sin(T.t * 24)) * T.e; to[2] += .3 * T.e; } } // the punch flies on, the other arm rows for balance
  return to;
}
// How heavy this punch is, from 0 to 1, and how far on its way the glove is: he drags it along and then hurls it. It lands at the same moment as ever.
export const heft = (q, sim) => q.heft ??= q.pace < 1 ? sim.heavy : 0, heave = (v, h) => mix(ease(v), v * v * v, h);
// Where a tired punch goes instead of his face, sideways and up; s is -1 for the left hand and 1 for the right.
export const stray = (q, s) => q.wide ? [s * .6, .1] : [0, 0];

// ---------------------------------------------------------------- the clouds he blows and the sweat: one mesh for all of them, seen only while he is out of breath
const N = 14, bits = [...Array(N)].map(() => ({ t: 9, life: 1, size: 0, tall: 1, drop: 0, p: new THREE.Vector3(), v: new THREE.Vector3() })), M = new THREE.Matrix4(), C = new THREE.Color(); let mesh = null, next = 0;
function clouds(g) {
  const at = [[0, 0, 0, .1], [.09, -.02, .01, .072], [-.085, -.025, .01, .066], [.01, .07, 0, .068]], shell = r => { const b = ball(r, 9, 7), i = b.index.array; for (let k = 0; k < i.length; k += 3) { const x = i[k]; i[k] = i[k + 1]; i[k + 1] = x; } return b; }; // inside out, so that only its far side shows: an outline without a second mesh
  mesh = new THREE.InstancedMesh(merge(at.flatMap(([x, y, z, r]) => [paint(shell(r + .022), '#1c0f2e', [x, y, z]), paint(ball(r, 9, 7), '#fff', [x, y, z])])), new THREE.MeshBasicMaterial({ vertexColors: true }), N); mesh.frustumCulled = false;
  for (let i = 0; i < N; i++) { mesh.setMatrixAt(i, M.makeScale(0, 0, 0)); mesh.setColorAt(i, C); } mesh.onBeforeRender = () => { if (!['play', 'pause'].includes(g.state)) mesh.visible = false; }; g.me.root.parent.add(mesh); // drawn once with nothing in it, so that the first gasp does not stutter
}
function blow(g, size, x, y, z, vx, vy, drop = 0) { const i = next = (next + 1) % N, q = bits[i]; g.me.world(g.me.head, q.p); q.p.x += x; q.p.y += y; q.p.z += z; q.v.set(vx, vy, drop ? .5 : -.1); q.t = 0; q.life = drop ? .55 : .75; q.size = size; q.drop = drop; mesh.setColorAt(i, C.set(drop ? '#7fdcff' : '#fff')); mesh.instanceColor.needsUpdate = true; mesh.visible = true; }
function drift(dt) {
  if (!mesh.visible) return; let any = false; bits.forEach((q, i) => { if (q.t > q.life) return; q.t += dt; const u = q.t / q.life; if (u >= 1) M.makeScale(0, 0, 0); else { any = true; if (q.drop) q.v.y -= 7 * dt; else q.v.multiplyScalar(1 - min(1, dt * 2.2)); q.p.addScaledVector(q.v, dt); const k = q.size * (q.drop ? 1 - u * .5 : u < .3 ? .35 + ease(u / .3) * .65 : 1 - ease((u - .3) / .7)); M.makeScale(k * (q.drop ? .7 : 1), k * (q.drop ? 1.25 : 1), k).setPosition(q.p); } mesh.setMatrixAt(i, M); });
  mesh.instanceMatrix.needsUpdate = true; mesh.visible = any;
}

// ---------------------------------------------------------------- the bar
// The face says it without any colour: smiling, gasping, tongue out.
const FACE = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="43"/><g class="f0"><path d="M34 36v13M66 36v13M29 60q21 25 42 0"/></g><g class="f1"><path d="M24 36l15 -8M76 36l-15 -8M35 45v7M65 45v7"/><ellipse cx="50" cy="71" rx="13" ry="12"/><path class="d" d="M88 8q14 20 0 26q-14 -6 0 -26z"/></g><g class="f2"><path d="M25 33l17 15M42 33l-17 15M58 33l17 15M75 33l-17 15"/><path class="m" d="M28 60h44q-2 24 -22 24t-22 -24z"/><path class="t" d="M42 70h20v18q-10 11 -20 0z"/></g><g class="f3"><path d="M33 42m-3 0a4 4 0 0 1 8 0a8 8 0 0 1 -16 0a11 11 0 0 1 22 -2M67 42m-3 0a4 4 0 0 1 8 0a8 8 0 0 1 -16 0a11 11 0 0 1 22 -2M30 72q7 -9 14 0t14 0t14 0"/></g></svg>';
const MOST = Math.max(...Object.values(SPECIAL).map(d => d.breath)); let price = null, bar = null, fill = null, part = null, face = null, word = null, was = {}, lo = 1, hi = 1, hold = 0, last = 1, of = null, heard = 0, breaths = 0, smug = 0, chuckle = -9, nag = -99, drip = 0; const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
function build(g) { bar = document.createElement('div'); bar.id = 'breath'; bar.innerHTML = `<div><s></s><i><em></em></i><u></u><b></b><q></q></div>${FACE}`; g.$('meter').before(bar); const box = bar.firstChild; [part, fill, , word, price] = box.children; box.style.setProperty('--low', BREATH.LOW * 100 + '%'); face = bar.lastChild; clouds(g); }
const swell = (el, k, ms) => el.animate([{ scale: 1 }, { scale: k, offset: .35 }, { scale: 1 }], { duration: ms, easing: 'ease-out' });
export function step(g, dt) {
  if (!bar) build(g); const { sim, me, him } = g, p = sim.p, v = p.breath, calm = g.set.calm; if (of !== sim) { of = sim; lo = hi = last = v; hold = smug = heard = 0; chuckle = -9; nag = -99; breaths = lung.n; face.style.setProperty('--skin', g.club.look.skin); }
  const off = !!sim.opts.safe && !sim.opts.breath; set('off', off, x => { bar.hidden = x; }); drift(dt); if (off) return;
  // What a punch costs breaks off and falls behind; what a dodge or a big move gives back is swallowed in one gulp.
  const jump = v - last; last = v; if (abs(jump) > .028) { hold = jump > 0 ? .1 : .3; if (jump < 0) hi = v - jump; /* only what this punch took, however fast they come */ set('up', jump > 0, x => part.classList.toggle('up', x)); if (jump > 0 && !calm && !p.hurt) { swell(face, 1.5, 380); swell(bar.firstChild, '1 1.35', 300); } }
  if (hold > 0) hold -= dt; else { lo += min(max(0, v - lo), dt * 1.3); hi -= min(max(0, hi - v), dt * 1.1); } lo = min(lo, v); hi = max(hi, v); if (abs(jump) < .028 && was.up !== true) lo = v;
  set('lo', lo.toFixed(3), x => { fill.style.transform = `translateX(${(x - 1) * 100}%)`; }); set('hi', hi.toFixed(3), x => { part.style.transform = `translateX(${(x - 1) * 100}%)`; });
  set('price', p.charge ? Math.round(max(0, v - MOST / sim.gear.tank) * 100) + ' ' + Math.round(v * 100) : '', x => { price.className = x && 'on'; if (x) { const [a, b] = x.split(' '); price.style.left = a + '%'; price.style.width = b - a + '%'; } }); // what the special you are winding up may take
  const stars = p.woozy > 0, giddy = !stars && p.giddy > 0, air = !stars && v < 1 && p.rested * sim.gear.back > BREATH.REST; // air: it is coming back, which takes a while, so a gleam runs along the bar to show it
  set('c', (p.winded ? spent ? 'low empty' : 'low' : '') + (stars ? ' stars' : giddy ? ' giddy' : air ? ' air' : ''), x => { bar.className = x; }); set('b', stars ? 'NO AIR!' : giddy ? 'DIZZY!' : spent ? 'BREATHE!' : 'TIRED!', x => { word.textContent = x; });
  if (spent && was.gasp !== true && sim.t - nag > 15) { nag = sim.t; g.buzz([12, 70, 12, 70, 12]); } was.gasp = spent;
  if (!p.winded || p.dead) { heard = max(0, heard - dt * .12); breaths = lung.n; set('s', 1, x => { face.style.scale = x; }); } else if (dt) {
    if (!calm) set('s', (1 + lung.v * (spent ? .12 : .07)).toFixed(2), x => { face.style.scale = x; });
    if (lung.n !== breaths) { // blowing like a whale, on the side you can see him from
      breaths = lung.n; heard++; const s = breaths % 2 ? 1 : -1; g.sfx('puff', { spent, vol: max(.4, 1 - heard * .08) }); for (const k of spent ? [s, -s] : [s]) blow(g, spent ? .95 : .8, k * .3, -.06, -.2, k * (spent ? 1 : .75), .35);
    }
    if ((drip -= dt) <= 0) { drip = spent ? .2 : .5; const k = Math.random() < .5 ? -1 : 1; blow(g, .3, k * .2, .22, .1, k * (.4 + Math.random() * .7), 1.7, 1); }
  }
  if (smug > 0) { smug -= dt; const f = sim.foe; if (f.state === 'idle' && f.flinch <= 0) him.mood('glee'); else smug = 0; }
}
export function show(e, g) {
  const { me, him, sim, fx } = g, s = SIDE[e.hand];
  switch (e.type) {
    case 'punch': { const q = sim.p.punch; if (q && q.pace < 1 && lung.at > .3) { lung.at = 0; lung.n++; } break; } // a tired punch goes with a puff, so mashing never makes more noise than breathing does
    case 'miss': { // right past his ear, and the player after it. With nothing left there is more to it: giddy.js
      if (e.empty) break; swish(e, g); const k = ['wind', 'strike'].includes(sim.foe.state) ? .5 : 1.6; him.torso.kick([-s * 2.4 * k, 0, -.8 * k], [0, 0, s * 3 * k]); him.head.kick([-s * 4 * k, 0, -.6 * k], [0, 0, s * 6 * k]); me.trip = { t: 0, s, e: 0, low: e.kind === 'body' }; if (sim.foe.state === 'idle') { smug = .95; if (sim.t - chuckle > 7) { chuckle = sim.t; g.sfx('heh'); } }
      for (const i of [0, 1, 2]) blow(g, .34, s * .1, .2, 0, s * (.8 + i * .5), 1.2 + i * .5, 1); g.sfx('miss'); g.buzz(6); break;
    }
    case 'evade': me.trip = null; smug = 0; break; // he saw it coming, and that is another story: see counters.js
    case 'winded': g.sfx('winded'); if (sim.t - nag > 15) g.buzz([10, 60, 10]); breaths = lung.n; lung.at = 0; break;
    case 'fresh': me.sigh = .5; if (!me.trip) blow(g, 1.15, .24, .1, -.2, .35, .9); if (!g.set.calm) swell(face, 1.35, 420); g.sfx('fresh'); break;
  }
}
