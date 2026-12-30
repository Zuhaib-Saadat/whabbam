// The gym: short exercises that cost a few coins and bring XP, each of them once every WORK.hours, and in between just for fun. Here are its page and the way through an exercise: how it goes, 3-2-1, the exercise, what it brought. Three mistakes, and it is over before that.
// The rules are in workouts.js, the look of each exercise in a file of its own: { face, open, close, start, view, step, hear }. (The lessons and the sparring, called Tutorials in the game, are in gym.js.)
import * as THREE from 'three';
import { audio } from './audio.js';
import { Gestures } from './gestures.js';
import { ICON, coin } from './icons.js';
import { WORK } from './levels.js';
import * as levels from './levelpages.js';
import * as places from './places.js';
import { WORKOUTS, LIMIT, praise } from './workouts.js';
import { icon } from './gym.js';
import rope from './rope.js'; import bag from './bag.js'; import clocks from './clocks.js';
import speedbag from './speedbag.js'; import weights from './weights.js'; import treadmill from './treadmill.js';

const svg = d => `<svg viewBox="0 0 100 100" aria-hidden="true">${d}</svg>`, BELL = '<path class="g" d="M50 27 A32 32 0 1 1 49.9 27 Z M20 32 A15 15 0 0 1 42 16 Z M80 32 A15 15 0 0 0 58 16 Z"/>';
const LOOK = {
  // way: what a finger means there. tap: when, side: when and on which side, punch: as in a fight, swipe: where to, hold: from when until when
  rope: { way: 'tap', look: rope, c: '#e0359f', pic: svg('<path class="s" d="M22 40 C-6 104 106 104 78 40"/><path class="g" d="M15 12 H30 V44 H15 Z M70 12 H85 V44 H70 Z"/>'), how: t => [t ? 'TAP as the rope comes down to his feet.' : 'Press SPACE as the rope comes down to his feet.', 'The ring on the floor closes at the right moment.'] },
  bag: { way: 'punch', look: bag, c: '#d8433f', pic: svg('<path class="s" d="M50 4 V22"/><path class="g" d="M30 22 H70 Q78 22 78 32 V80 Q78 95 50 95 Q22 95 22 80 V32 Q22 22 30 22 Z"/><path class="k" d="M36 46 L46 56 M46 46 L36 56 M56 46 L66 56 M66 46 L56 56 M40 72 H60"/>'), how: t => ['Hit the bag where it lights up.', t ? 'A dot is a tap, an arrow is a swipe.' : 'The keys are those of a fight.'], keys: ['jab', 'upper', 'body', 'hookL', 'hookR'] },
  clocks: { way: 'side', look: clocks, c: '#2291c9', pic: svg(BELL + '<path class="k" d="M50 40 V60 L64 68"/>'), how: t => [`An alarm clock rings? ${t ? 'TAP that side' : 'Press LEFT or RIGHT'}, as fast as you can.`, 'Hands off the cactus!'] },
  speed: { way: 'side', look: speedbag, c: '#e07a1c', pic: svg('<path class="g" d="M14 10 H86 V24 H14 Z"/><path class="s" d="M50 24 V38"/><path class="g" d="M50 36 Q58 44 66 56 A19 19 0 1 1 34 56 Q42 44 50 36 Z"/><path class="k" d="M12 52 L4 64 L12 76 M88 52 L96 64 L88 76"/>'), how: t => [t ? 'TAP the side where the ball swings.' : 'Press LEFT or RIGHT where the ball swings.', 'One tap a beat: the ring shows when.'] },
  weights: { way: 'hold', look: weights, c: '#6a4be0', pic: svg('<path class="s" d="M14 42 H86"/><path class="g" d="M10 20 H26 V64 H10 Z M74 20 H90 V64 H74 Z"/><path class="g" d="M14 76 H86 V92 H14 Z"/><path class="k" d="M58 76 V92 M72 76 V92"/>'), how: t => [t ? 'HOLD your finger down, and he pulls.' : 'HOLD the space bar, and he pulls.', 'Let go in the green!'] },
  cardio: { way: 'swipe', look: treadmill, c: '#1f9f7a', pic: svg('<path class="g" d="M58 6 A11 11 0 1 1 57.900 6 Z M40 32 L62 30 L74 46 L86 48 L84 58 L68 56 L62 48 L56 60 L70 74 L64 94 L52 92 L56 78 L40 64 L30 80 L8 80 L8 69 L24 68 L38 42 L28 46 L24 58 L14 54 L20 38 Z"/>'), how: t => [t ? 'SWIPE up to jump, down to duck, or to the side.' : 'The ARROW KEYS jump, duck and step aside.', 'Late is good, too late is not.'], keys: ['upper', 'body', 'hookL', 'hookR'] },
};
export const clock = { now: () => performance.now() }; // the tests hold it still
const when = ms => { const d = new Date(ms), t = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); return (d.getDate() === new Date().getDate() ? '' : 'tomorrow at ').concat(t); };

const again = (club, id) => when(Date.now() + club.rests(id)).replace(/^(?!tomorrow)/, 'at '), price = rest => rest ? '<b>FREE</b>' : `<b>${coin}${WORK.cost}</b>`, BROKE = `That takes ${coin}${WORK.cost}. Every fight brings some!`, CROSS = svg('<path d="M22 22 L78 78 M78 22 L22 78"/>');

// ---------------------------------------------------------------- the page
export function openPage(g) {
  const { club } = g, card = id => { const { name, does } = WORKOUTS[id], { c, pic } = LOOK[id], rest = club.rests(id); return `<button class="work${rest ? ' rests' : ''}" data-w="${id}" style="--c:${c}">${pic}<span>${name}<small>${rest ? `XP again ${again(club, id)}` : does}</small></span>${price(rest)}</button>`; };
  g.show(`<h2>THE GYM</h2><p class="note purse">You have <b>${coin}${club.coins.toLocaleString('en-US')}</b></p><div class="works">${Object.keys(WORKOUTS).map(card).join('')}</div><p class="note" id="workNote">Each brings ${WORK.xp[0]} to ${WORK.xp.at(-1)} XP every ${WORK.hours} hours. In between it is free, just for fun.</p><button class="btn" id="back">Back</button>`, true);
  document.querySelectorAll('[data-w]').forEach(b => g.on(b, () => { if (club.coins < WORK.cost && !club.rests(b.dataset.w)) { g.$('workNote').innerHTML = BROKE; return; } enter(g, b.dataset.w); })); g.on('back', g.title);
}

// ---------------------------------------------------------------- an exercise from beginning to end
let act = null; export const now = () => act; const AT = new THREE.Vector3(), TO = new THREE.Vector3(), eye = new THREE.Vector3(), aim = new THREE.Vector3();
async function enter(g, id) {
  const { look } = LOOK[id]; g.enter('workout'); g.show('', 'live'); const me = act = { g, id, look, state: 'way', w: null, cut: true, low: 1, free: .6, last: clock.now(), off: [] }; listen(me); audio.band = .25; audio.volume(g.set);
  await places.travel(g, { gym: true }); if (act !== me) return; me.open = true; look.open(g); how(me);
}
function begin(a, demo) { a.w = new WORKOUTS[a.id].make(); a.look.demo = demo; a.look.start(a.g, a.w); a.key = null; const r = a.g.me.root; r.position.set(0, 0, 1.05); a.g.me.face = a.look.face; a.g.arena.dizzy(null); }
// He shows how it goes, with a hand that taps along, until START
function how(a, note = '') {
  const { g, id } = a, L = LOOK[id], [one, two] = L.how(g.touch); a.state = 'how'; begin(a, true); if (a.cut) { a.g.me.root.rotation.y = a.look.face; }
  g.show(`<div class="pitch"></div><div class="who"><small>The gym</small><h2>${WORKOUTS[id].name}</h2></div><div class="sill brief"><p class="note oops">${note}</p><p class="tell">${one}</p>${L.keys ? `<div class="keys">${L.keys.map(k => `<span>${icon(k, g.touch)}${g.touch ? '' : { jab: '●', upper: '↑', body: '↓', hookL: '←', hookR: '→' }[k]}</span>`).join('')}</div>` : ''}${two ? `<p class="tell">${two}</p>` : ''}<p class="note">${LIMIT} mistakes and you are out.${g.club.rests(id) ? ` XP again ${again(g.club, id)}.` : ''}</p>${start(a, 'START')}<button class="btn" id="later">Not now</button></div>${g.touch ? '<i id="finger"><svg viewBox="0 0 100 100"><path d="M38 96 L20 66 Q14 54 24 52 L36 62 V14 Q36 5 44 5 Q52 5 52 14 V42 L78 48 Q88 51 87 62 L82 96 Z"/></svg></i>' : ''}`, 'live workout');
  room(a); g.on('go', () => count(a)); g.on('later', () => leave(g));
}
const start = (a, say) => `<button class="btn main${say.length > 6 ? ' long' : ''}" id="go">${say}<small>${price(a.g.club.rests(a.id))}</small></button>`;
const room = a => { const e = document.querySelector('.brief'); a.free = 1 - (e.offsetHeight + 22) / innerHeight; };
// The coins are taken now. Whoever stops after GO! has had his round; before that, or if the phone rings, they come back
function count(a) {
  const { g } = a, deal = g.enrol(a.id); if (!deal) { document.querySelector('.oops').innerHTML = BROKE; return room(a); } a.deal = deal; a.state = 'count'; a.u = 0; a.n = 3; a.t = 0; begin(a, false); g.hud.hush();
  g.show(`<div class="pitch"></div><div class="wtop"><button id="stopWork">Stop</button><div class="wmid"><i><u></u></i><div class="crosses">${CROSS.repeat(LIMIT)}</div></div><b id="workCount"></b></div><div id="workRow"></div><div id="workBig">3</div>`, 'live workout on'); g.sfx('gymCount', 3); g.on('stopWork', () => stop());
}
// his: the phone rang or the screen went off
function stop(his = true) {
  const a = act; if (!a || !['count', 'run'].includes(a.state)) return; a.g.hud.hush(); if (a.w.out !== null) return lost(a); const paid = a.deal === 'paid', back = paid && (!his || a.state === 'count'); if (back) a.g.club.refund(); a.deal = null;
  how(a, (his ? 'Stopped.' : 'Interrupted.') + (back ? ' Your coins are back.' : paid ? ' That round is gone.' : ''));
}
function leave(g) { close(); g.title(); openPage(g); }
// Whatever way out there is, this one is taken: the page that comes next always calls enter() or idle() in main.js
export function close() { const a = act; act = null; if (!a) return; a.off.forEach(f => f()); if (a.open) a.look.close(); audio.band = 1; audio.volume(a.g.set); const { me, sim } = a.g; sim.p.punch = null; me.root.position.set(0, 0, 1.05); a.g.hud.hush(); }

// ---------------------------------------------------------------- fingers and keys
const KEY = { KeyA: ['jab', 'left'], KeyD: ['jab', 'right'], KeyQ: ['hook', 'left'], KeyE: ['hook', 'right'], KeyW: ['upper'], KeyS: ['body'], ArrowLeft: ['jab', 'left'], ArrowRight: ['jab', 'right'], ArrowUp: ['upper'], ArrowDown: ['body'], Space: ['jab', 'right'], Enter: ['jab', 'right'] };
function listen(a) {
  const add = (to, n, f, o) => { to.addEventListener(n, f, o); a.off.push(() => to.removeEventListener(n, f, o)); }, moment = e => a.w.t + Math.max(-.1, Math.min(.1, (e.timeStamp - a.last) / 1000)); // the touch happened between two pictures: here is when, on the clock of the exercise
  const on = e => a.state === 'run' && !e.target.closest?.('button'), swipes = a.swipes = new Gestures(e => { if (a.state !== 'run' || !e.punch) return; if (way === 'punch') a.w.do(a.when, { kind: e.punch, hand: e.hand }); else a.w.do(a.when, GO[e.punch] || (e.punch === 'hook' ? e.hand === 'left' ? 'right' : 'left' : null)); /* the left glove swings to the right */ }, { swipe: a.g.set.swipe }), way = LOOK[a.id].way, fingers = way === 'punch' || way === 'swipe', GO = { upper: 'jump', body: 'duck' }; let held = null; const let_go = e => { if (held !== e.pointerId) return; held = null; if (a.state === 'run') a.w.do(moment(e), 'up'); };
  add(document, 'pointerdown', e => { if (!on(e)) return; if (fingers) { Object.assign(swipes.o, { w: innerWidth, h: innerHeight }); return swipes.down(e.pointerId, e.clientX, e.clientY, e.timeStamp / 1000); } if (way === 'hold') { if (held !== null) return; held = e.pointerId; } a.w.do(moment(e), way === 'hold' ? 'down' : way === 'side' ? e.clientX < innerWidth / 2 ? 'left' : 'right' : undefined); });
  if (way === 'hold') { add(document, 'pointerup', let_go); add(document, 'pointercancel', let_go); add(window, 'keyup', e => { if (KEY[e.code] && a.state === 'run') a.w.do(moment(e), 'up'); }); }
  add(document, 'pointermove', e => { if (!fingers) return; a.when = moment(e); swipes.move(e.pointerId, e.clientX, e.clientY); }); add(document, 'pointerup', e => { if (!fingers) return; a.when = moment(e); swipes.now = e.timeStamp / 1000; swipes.up(e.pointerId, e.clientX, e.clientY); }); add(document, 'pointercancel', e => swipes.cancel(e.pointerId));
  add(window, 'keydown', e => { if (e.code === 'Escape' && !e.repeat) return ['how', 'lost'].includes(a.state) ? leave(a.g) : stop(); const k = KEY[e.code]; if (a.state === 'count' || a.state === 'run') { if (k) e.preventDefault(); if (k && !e.repeat && a.state === 'run') a.w.do(moment(e), way === 'hold' ? 'down' : way === 'swipe' ? GO[k[0]] || k[1] : way === 'punch' ? { kind: k[0], hand: k[1] || (a.w.i % 2 ? 'right' : 'left') } : k[1]); } });
  add(document, 'visibilitychange', () => { if (document.hidden) stop(false); }); add(window, 'blur', () => { swipes.clear(); if (held !== null) { held = null; if (a.state === 'run') a.w.do(a.w.t, 'up'); } });
}

// ---------------------------------------------------------------- one picture. Returns where stars have to circle, if anywhere
export function step(g, real) {
  const a = act; if (!a || !a.w) { if (a) g.me.show('idle', a.g.me.t, real); return null; } const now = clock.now(), dt = Math.max(0, Math.min(.1, (now - a.last) / 1000)); a.last = now; const { w, look, state } = a; a.low += ((['how', 'end', 'lost'].includes(state) ? 1 : 0) - a.low) * Math.min(1, dt * 6);
  if (state === 'count') { a.t += dt; const n = 3 - Math.floor(a.t / .62); if (n !== a.n) { a.n = n; const e = g.$('workBig'); g.sfx('gymCount', Math.max(0, n)); if (e) { e.textContent = n > 0 ? n : 'GO!'; e.className = ''; void e.offsetWidth; e.className = 'bump'; } if (n <= 0) { a.state = 'run'; setTimeout(() => e?.remove(), 420); } } }
  if (state === 'how') show(a); if (state === 'how' || a.state === 'run' && state === 'run') w.step(dt); else if (state === 'end' || state === 'lost') w.t += dt; /* he goes on celebrating, or seeing stars */ let stars = null;
  for (let i = 0; i < w.events.length; i++) { const e = w.events[i]; look.hear(g, e, w); if (state === 'run') tell(a, e); if (state === 'run') { if (e.type === 'over') end(a); else if (e.type === 'lost') lost(a); } } w.events.length = 0; if (state === 'how' && w.over) begin(a, true); stars = look.step(g, a.w, dt);
  if (a.state === 'run') { const u = Math.round(w.u * 100); if (u !== a.u) { a.u = u; g.$('ui').querySelector('.wtop u')?.style.setProperty('transform', `scaleX(${u / 100})`); } } return stars;
}
// what stands on the page while it goes on: how many, and for the bag the row
function tell(a, e) {
  const { g, w } = a, n = g.$('workCount'), row = g.$('workRow'); if (!n) return; const num = v => { if (n.textContent === String(v)) return; n.textContent = v; n.className = ''; void n.offsetWidth; n.className = 'bump'; };
  if (e.type === 'miss') { const l = document.querySelector('.crosses'); l.children[e.n - 1]?.setAttribute('class', 'x'); if (e.n === LIMIT - 1) l.classList.add('last'); if (e.last) { g.sfx('gymOut'); g.hud.word('OUT!', 'THREE MISTAKES', '#ff6b6b', 1.6, 'high'); } }
  if (e.type === 'pass' || e.type === 'land' || e.type === 'snooze' && !e.more) num(e.type === 'pass' ? w.hops : e.type === 'land' ? w.hits : w.times.length); if (e.type === 'tap' || e.type === 'lift' || e.type === 'past') num(w.hits ?? w.done ?? w.past); if (a.id !== 'bag') return;
  if (e.type === 'row') { row.innerHTML = e.row.map(k => icon(k, g.touch)).join(''); row.className = 'in'; } const l = row.children; if (e.type === 'land') l[e.i]?.setAttribute('data-ok', e.quick ? '2' : '1'); else if (e.type === 'slow') l[w.i - (w.lit === null ? 0 : 1)]?.setAttribute('data-ok', '0'); if (e.type === 'done') row.className = e.clean ? 'out clean' : 'out'; if (e.type === 'windup') row.className = 'out';
}
// the hand on the page: what it would do, and when
function show(a) {
  const { w, g } = a, q = w.wish; if (!q || w.t < q.at) return; const key = w.key ?? (a.id === 'rope' ? w.i : a.id === 'bag' ? w.r + ':' + w.i + !!w.end : w.i + ':' + w.left.size); if (key === a.key) return; a.key = key; w.do(q.at, q.what); const f = g.$('finger'); if (!f) return;
  if (LOOK[a.id].way === 'hold') { f.getAnimations().forEach(m => m.cancel()); f.style.left = '74%'; f.animate(q.what === 'down' ? [{ transform: 'none', opacity: .35 }, { transform: 'scale(.78)', opacity: 1 }] : [{ transform: 'scale(.78)', opacity: 1 }, { transform: 'none', opacity: .35 }], { duration: 140, fill: 'forwards' }); return; }
  const k = q.what?.kind || { jump: 'upper', duck: 'body', left: 'hook', right: 'hook' }[LOOK[a.id].way === 'swipe' && q.what], over = q.what === 'left' || q.what?.hand === 'right', x = LOOK[a.id].way === 'swipe' ? 74 : LOOK[a.id].way === 'side' ? (q.what === 'left' ? 22 : 78) : k ? (q.what.hand === 'left' ? 36 : 64) : 74, [dx, dy] = { upper: [0, -70], body: [0, 70], hook: [over ? -70 : 70, 0] }[k] || [0, 0]; f.style.left = x + '%';
  f.animate(dx || dy ? [{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 1, offset: .5 }, { transform: `translate(${dx}px, ${dy}px)`, opacity: 0 }] : [{ transform: 'scale(.8)', opacity: 1 }, { transform: 'none', opacity: 1, offset: .5 }, { transform: 'none', opacity: .35 }], { duration: 380, easing: 'ease-out' });
}
// three mistakes: he sees stars, and it is up to you
function lost(a) {
  const { g, w, id } = a; a.state = 'lost'; a.deal = null;
  g.show(`<div class="pitch"></div><div class="who"><small>${WORKOUTS[id].name}</small><h2>OUT!</h2></div><div class="sill brief"><p class="note oops"></p><p class="tell">That was the third mistake.</p>${w.says ? `<p class="tell">${w.says}</p>` : ''}${start(a, 'TRY AGAIN')}<button class="btn" id="later">Not now</button></div>`, 'live workout'); room(a); g.on('go', () => count(a)); g.on('later', () => leave(g));
}
function end(a) {
  const { g, w, id } = a, marks = w.marks, up = a.deal === 'paid' ? g.workout(id, WORKOUTS[id].name, marks) : null, rest = g.club.rests(id); a.deal = null; a.state = 'end'; g.sfx('gymDone', marks); g.joy(1); // XP only now
  g.show(`<div class="pitch"></div><div class="who"><small>${WORKOUTS[id].name}</small><h2>${praise(w)}</h2></div><div class="sill brief"><p class="tell">${w.says}</p>${up ? levels.earned(up) : ''}<p class="note">${up ? '' : 'That one was just for fun. '}${rest ? `XP again ${again(g.club, id)}.` : ''}</p><button class="btn main" id="go">DONE</button><button class="btn" id="later">Once more${rest ? ', just for fun' : ''}</button></div>`, 'live workout'); room(a); g.on('go', () => leave(g)); g.on('later', () => how(a)); levels.run(g, () => leave(g));
}
// The view, instead of the menu's: called by main.js just before the picture is drawn. shake: from the effects
export function view(g, cam, V, dt) {
  const a = act; if (!a?.open) return; a.look.view(g, AT, TO, a.low, a.free); const k = a.cut ? 1 : Math.min(1, dt * 7); a.cut = false; eye.lerp(AT, k); aim.lerp(TO, k); const s = g.fx.shake * g.fx.shake * (g.set.calm ? .015 : .09); cam.position.set(eye.x + (Math.random() - .5) * s, eye.y + (Math.random() - .5) * s, eye.z - g.fx.zoom * .3); V.copy(aim);
}
