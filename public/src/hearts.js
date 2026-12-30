// The hearts at the top, being PUMPED (two extra hearts, which are balloons) and SEEING STARS. The rules are in sim.js (PUMP, WOOZY).
// draw() shows what the rules say right now, so the hearts can never show anything else; the events only add the show around it.
import * as THREE from 'three';
import { toy, paint, starShape } from './toy.js';
import { PUMP, WOOZY } from './sim.js';
const { sin, cos, max, min, PI } = Math;
const HEART = 'M50 88 L10 46 C-10 18 26 -10 50 18 C74 -10 110 18 90 46 Z', CRACK = 'L42 34 L58 46 L44 60 L54 73', LEFT = `M50 88 L10 46 C-10 18 26 -10 50 18 ${CRACK} Z`, RIGHT = 'M50 88 L54 73 L44 60 L58 46 L42 34 L50 18 C74 -10 110 18 90 46 Z', BOLT = 'M58 14 L28 52 H46 L38 82 L72 40 H53 Z', PLUS = 'M42 22 H58 V37 H73 V53 H58 V68 H42 V53 H27 V37 H42 Z', SHINE = 'M20 34 C17 23 25 15 34 17';
const BANG = (() => { let d = ''; for (let i = 0; i < 18; i++) { const a = i / 9 * PI, r = i % 2 ? 26 : 58; d += `${i ? 'L' : 'M'}${(50 + cos(a) * r).toFixed(0)} ${(46 + sin(a) * r).toFixed(0)}`; } return d + 'Z'; })();
const p = (c, d) => `<path class="${c}" d="${d}"/>`, svg = (inner, box = '0 0 100 92') => `<svg viewBox="${box}">${inner}</svg>`;
const REAL = `<i>${svg(p('hole', HEART) + p('whole', HEART) + p('shine', SHINE) + p('crack', 'M50 18 ' + CRACK + ' L50 88') + p('half l', LEFT) + p('half r', RIGHT))}</i>`, AIR = svg(p('knot', 'M50 84 L39 104 H61 Z') + p('skin', HEART) + p('shine', SHINE) + p('plus', PLUS) + p('bang', BANG), '0 0 100 104');

const STARS = 'SEEING<br>STARS!'; let row = null, real = [], air = [], pips = [], fly = [], tag = null, veil = null, badge = null, ring = null, digit = null, words = null, halo = null, was = {}, T = 0, party = 9, puff = 0, daze = 0, nope = 0, beat = 0, spark = 0, roll = 0, out = 0, bx = 0, by = 0;
const set = (k, v, f) => { if (was[k] !== v) { const old = was[k]; was[k] = v; f(v, old); } }, again = (e, c) => { e.classList.remove(c); void e.offsetWidth; e.classList.add(c); };
function build(g) {
  const hud = g.$('hud'), div = (id, html) => Object.assign(document.createElement('div'), { id, innerHTML: html }); row = g.$('hearts'); veil = div('veil', ''); badge = div('woozy', `<svg viewBox="0 0 44 44"><circle r="17" cx="22" cy="22"/><circle r="17" cx="22" cy="22" pathLength="100"/></svg><u></u><b>SEEING<br>STARS!</b>`);
  hud.before(g.$('flash'), veil); /* a flash colours the picture and not the display: red hearts on a red flash are how a hit goes unnoticed */ hud.append(badge); [, ring] = badge.querySelectorAll('circle'); [, digit, words] = badge.children;
  fly = [0, 1].map(() => { const d = div('', AIR); d.className = 'loose'; hud.append(d); return d; });
  // four stars on one ring round the head, each of them two crossed ones, so that they are stars from every side: one shape, two drawing calls, and only while you are seeing them
  const st = () => new THREE.ExtrudeGeometry(starShape(.13, .06), { depth: .06, bevelEnabled: false }).translate(0, 0, -.03); halo = toy([0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i % 4 * PI / 2; return paint(st(), i % 2 ? '#fff4dc' : '#ffd23f', [cos(a) * .64, i % 2 * .07, sin(a) * .5], i % 2 ? .8 : 1.05, [0, i > 3 ? PI / 2 : 0, 0]); }), { ink: .018 }); halo.visible = false; g.me.root.parent.add(halo);
}
// a new fight: the right number of places, and nothing left over from the last one
function fresh(g) {
  const { sim } = g, bare = !!sim.mode.clock || !!sim.opts.safe; was = { sim }; party = 9; puff = daze = roll = out = 0; for (const f of fly) f.getAnimations().forEach(a => a.cancel());
  row.innerHTML = `<div class="real">${bare ? '' : REAL.repeat(sim.maxHp)}</div><div class="pips">${svg(p('', BOLT), '18 6 64 84').repeat(PUMP.after)}</div><div class="air">${`<i>${AIR}</i>`.repeat(PUMP.hearts)}</div><b>LAST HEART!</b>`; row.className = bare ? 'bare' : ''; row.hidden = bare && !sim.counts;
  real = [...row.querySelectorAll('.real i')]; pips = [...row.querySelectorAll('.pips svg')]; air = [...row.querySelectorAll('.air i')]; tag = row.lastChild; badge.className = ''; halo.visible = false; veil.style.opacity = 0;
}
const face = (e, c) => { if (e.className !== c) e.className = c; };
function draw(g) {
  const { sim } = g, q = sim.p, stars = q.woozy > 0 && !q.dead, wait = sim.pumped && party < 1.05 && !g.set.calm;
  set('hp', q.hp, (n, old) => { real.forEach((e, i) => face(e, i < n ? old !== undefined && i >= old ? 'back' : '' : old !== undefined && i < old ? 'broke' : 'empty')); if (old === undefined) return; row.classList.toggle('last', n === 1); if (n !== 1) row.classList.remove('say'); if (n < old) { again(row, 'look'); if (n === 1) again(row, 'say'); g.sfx('crack', old - n); } });
  set('streak', sim.pumped || !sim.counts ? -1 : sim.streak, (n, old) => { row.classList.toggle('nopips', n < 0); row.classList.toggle('ready', n >= PUMP.after); pips.forEach((e, i) => e.setAttribute('class', i >= n ? '' : old >= 0 && i >= old ? 'on new' : 'on')); });
  set('air', wait ? -1 : q.extra, (n, old) => { air.forEach((e, i) => face(e, i < n ? 'on' : n < 0 ? 'soon' : old > i && sim.pumped ? 'pop' : '')); if (old > n && n >= 0 && sim.pumped) again(row, 'look'); }); set('full', q.extra > 0 || wait, v => g.$('hud').classList.toggle('pumped', v));
  set('stars', stars, v => row.classList.toggle('shaky', v)); set('clock', stars && !q.extra, v => g.$('hud').classList.toggle('shaking', v)); set('safe', q.extra > 0, v => row.classList.toggle('covered', v)); // which hearts the next hit would take: the balloons, if there are any
}
// The balloons on their way: from your head into the row, or off into the wide world. Two elements, used again and again.
const spot = e => { const r = e.getBoundingClientRect(), h = fly[0].parentNode.getBoundingClientRect(); return [r.left - h.left, r.top - h.top, r.width]; };
function arrive(g) {
  g.me.world(g.me.head, g.V); const [hx, hy] = g.at(g.V), off = g.$('hud').offsetLeft;
  fly.forEach((f, i) => { const [x, y, w] = spot(air[i]), s = i ? 1 : -1, k = (X, Y, K, r, offset) => ({ opacity: 1, transform: `translate(${X}px, ${Y}px) scale(${K / 40}) rotate(${r}deg)`, offset }), sx = hx - off - 20 + s * 44, sy = hy - 60; f.animate([k(sx, sy + 40, 4, -s * 40, 0), k(sx + s * 14, sy - 10, 66, s * 14, .3), k(sx + s * 10, sy - 26, 62, -s * 8, .45), k(x + (sx - x) * .35 - 40, y + 60, 54, -30, .78), k(x + (w - 40) / 2, y + (w - 40) / 2, w, 0, 1)], { duration: 640, delay: i * 90, easing: 'ease-in-out' }).onfinish = () => g.sfx('squeak', i); });
}
function leave(g, n) {
  const W = innerWidth, H = innerHeight, off = g.$('hud').offsetLeft; for (let i = 0; i < n; i++) { const [x, y, w] = spot(air[i]), s = w / 40, k = (X, Y, K, r, offset, opacity = 1) => ({ opacity, transform: `translate(${X}px, ${Y}px) scale(${K}) rotate(${r}deg)`, offset });
    fly[i].animate(g.set.calm ? [k(x, y, s, 0, 0), k(x, y - 30, s, 0, 1, 0)] : i ? [k(x, y, s, 0, 0), k(x + 30, y + 40, s * 1.4, 70, .12), k(W * .16, H * .27, s * 1.3, -160, .34), k(W * .7, H * .2, s * 1.1, 130, .6), k(W * .45, H * .1, s * .9, -90, .8), k(-off - 90, H * .3, s * .6, -400, 1)] : [k(x, y, s, 0, 0), k(x - 10, y + 50, s * 1.4, -70, .14), k(W * .62, H * .3, s * 1.3, 120, .4), k(W * .25, H * .16, s * 1.1, -150, .64), k(W * .6, H * .07, s * .8, 60, .82), k(W + off + 90, H * .2, s * .6, 420, 1)], { duration: g.set.calm ? 500 : 1250 - i * 120, easing: 'linear' }); }
}

// How far the picture leans while you see stars, in radians: enough to feel it, never enough to miss an arrow.
export const sway = g => g.state === 'play' || g.state === 'pause' ? roll : roll *= .85;
// One line for the result page, when it was the stars and not the hearts.
export const why = () => out > 1 ? `<p class="note">Seeing stars, then hit again: that is a knockout, even with ${out} hearts left.</p>` : '';

export function step(g, dt) {
  if (!row) build(g); const { sim, me, V } = g, q = sim.p, calm = g.set.calm; if (was.sim !== sim) fresh(g); T += dt;
  if (party < 9) { const t = party; party += dt; for (const [i, at] of [0, .2, .4].entries()) if (t <= at && party > at) { me.torso.kick([0, .5, 0], [0, 0, 0], [4, 1.5, 4]); for (const h of ['left', 'right']) me.gloves[h].kick([0, .8, 0], [0, 0, 0], [5, 5, 5]); me.head.kick([0, 1.4 + i * .4, 0]); } if (t < .55 && party >= .55) { me.world(me.torso, V); V.y += .3; g.fx.wave(V, 1.7, '#ffd23f'); g.fx.spray(V, 22, ['#ffd23f', '#fff', '#ff9f1c'], 3.6, 2.2); if (!calm) arrive(g); g.hud.word('PUMPED!', '2 EXTRA HEARTS', '#ffd23f', 1.15); g.joy(.8); } }
  draw(g); const stars = q.woozy > 0 && !q.dead, giddy = stars || q.giddy > 0 && !q.dead; // giddy: the same stars and the same swaying, but smaller, and nothing else of it (giddy.js)
  puff += ((party < .5 ? party * 2 : q.extra / PUMP.hearts) - puff) * min(1, dt * 9); daze += ((stars ? 1 : giddy ? .6 : 0) - daze) * min(1, dt * (giddy ? 6 : 3.5)); roll = calm ? 0 : daze * (sin(T * 1.9) * .017 + sin(T * 3.1) * .006);
  if (dt && puff > .01) { const b = 1 + max(0, sin(T * 9)) * .03, k = puff * b; me.torso.obj.scale.x *= 1 + .2 * k; me.torso.obj.scale.z *= 1 + .2 * k; me.torso.obj.scale.y *= 1 + .04 * k; for (const h of ['left', 'right']) me.gloves[h].obj.scale.multiplyScalar(1 + .2 * k); if (q.extra && (spark -= dt) <= 0) { spark = calm ? 1 : .32; me.world(me.gloves[Math.random() < .5 ? 'left' : 'right'], V); g.fx.spray(V, 2, ['#ffd23f', '#fff'], .9, 1.7); } } // bigger by what is still in him: every balloon that pops lets some of it out
  if (dt && daze > .01) { const k = daze * (calm ? .3 : q.punch || q.special ? .4 : 1); me.body.rotation.z += sin(T * 3.3) * .085 * k; me.body.position.x += sin(T * 3.3 + .5) * .05 * k; me.head.obj.rotation.z += sin(T * 3.3 - .9) * .24 * k; me.head.obj.rotation.x += cos(T * 3.3 - .9) * .13 * k; }
  set('halo', giddy, v => { halo.visible = v; }); if (giddy) { me.world(me.head, V); const k = me.root.scale.y; halo.position.set(V.x, V.y + .3 * k, V.z); halo.rotation.set(.12, -T * 3.4, .1); halo.scale.setScalar(k * (.6 + .4 * min(1, daze * 1.2)) * (stars ? 1 : .8)); }
  set('badge', stars, v => { badge.classList.toggle('on', v); if (v) { beat = .35; bx = by = 0; } });
  if (stars) {
    me.world(me.head, V); const k = me.root.scale.y;
    if ((beat -= dt) <= 0) { beat = .8; g.sfx('lubdub'); g.buzz([16, 110, 12]); }
    V.y += .5 * k; const [x, y] = g.at(V), u = min(1, dt * 12), W = min(innerWidth, 620), f = sim.foe, a = f.atk, cue = (f.state === 'wind' || f.state === 'strike') && a?.cued || !!a?.counter && f.state === 'gloat' && f.t < .65, /* the red arrow of the counter that hit him counts too */ X = cue ? W / 2 : x - g.$('hud').offsetLeft; set('mute', cue && a.beats.includes('duck') || !!q.opening, v => badge.classList.toggle('mute', v)); /* between the arrows to the sides, and out of the way of the one that points down and of the big moves */ if (!bx) { bx = X; by = y; } bx += (X - bx) * u; by += (min(y, innerHeight * .83 - (q.flow ? 107 : 76)) - by) * u; /* never down on the bars or on the row of beats */ badge.style.transform = `translate(${max(70, min(W - 70, bx)).toFixed(1)}px, ${by.toFixed(1)}px)`;
    if (nope > 0 && (nope -= dt) <= 0) { words.innerHTML = STARS; badge.classList.remove('nope'); }
    ring.style.strokeDashoffset = (100 - q.woozy / WOOZY.secs * 100).toFixed(1); set('secs', Math.ceil(q.woozy), v => { digit.textContent = v; });
  }
  set('veil', (daze < .02 ? 0 : daze * (calm ? .45 : .5 + .5 * max(0, 1 - (.8 - beat) * 3.2))).toFixed(2), v => { veil.style.opacity = v; });
}
export function show(e, g) {
  if (!row) build(g); const { me, fx, hud, sim, V } = g; if (was.sim !== sim) fresh(g);
  switch (e.type) {
    case 'pumped': party = 0; g.sfx('pumped'); g.buzz([18, 180, 18, 180, 30, 90, 60]); break;
    case 'spent': { // a pop and not a wound: yellow scraps, and he stands there a little smaller
      me.world(me.head, V); V.y += .2; const [x, y] = g.at(V); fx.pop(V, .6, '#ffd23f'); fx.wave(V, 1.5, '#fff'); fx.spray(V, 16, ['#ffd23f', '#ff9f1c', '#fff'], 3.4); g.sfx('pop'); g.buzz([8, 30, 24]); g.bubble(x + (e.left ? 1 : -1) * min(innerWidth * .28, 150), y - 26, 'POP!', 'burst', { color: '#ffd23f' }); break; }
    case 'calmed': if (e.left) { leave(g, e.left); g.sfx('letgo'); } break; // the job is done: what is left is let go
    case 'woozy': g.sfx('stars'); g.sfx('hush', e.secs); fx.spray((me.world(me.head, V), V), 10, ['#ffd23f', '#fff4dc'], 2.6, 2.4); words.innerHTML = STARS; nope = 0; badge.className = ''; break;
    case 'locked': if (!sim.p.woozy || sim.p.dead) break; if (nope <= 0) g.sfx('block'); nope = .8; words.innerHTML = 'TOO<br>DIZZY!'; again(badge, 'nope'); break; // nothing big while he sees stars: the same label says it, so there is never one sign more
    case 'steady': g.sfx('steady'); g.sfx('hush', 0); words.textContent = 'PHEW!'; again(badge, 'phew'); again(row, 'well'); me.world(me.head, V); fx.wave(V, 1.2, '#3ddbb4'); me.torso.kick([0, .6, 0]); break;
    case 'hurt': if (e.woozy && e.extra) hud.word('SAVED!', 'THE EXTRA HEARTS TOOK IT', '#ffd23f', 1.2); else if (e.woozy) { if (sim.mode.clock) hud.word(`-${sim.mode.STARS} SECONDS!`, 'HIT WHILE SEEING STARS', '#ff6b6b', 1.3); else out = was.hp || 0; } break;
    case 'dead': if (e.woozy) { g.sfx('hush', 0); g.sfx('lightsout'); fx.spray((me.world(me.head, V), V), 26, ['#ffd23f', '#fff4dc', '#fff'], 4.2, 3); hud.word('LIGHTS OUT!', 'SEEING STARS + HIT = OUT', '#c9a6ff', 1.6, 'mid'); } break;
  }
}
