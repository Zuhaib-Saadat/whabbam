import * as THREE from 'three';
import { Sim, STEP, COMBOS } from './sim.js';
import { Gestures } from './gestures.js';
import { Tilt } from './tilt.js';
import { Fighter } from './fighter.js';
import { Arena } from './arena.js';
import * as places from './places.js';
import { Fx } from './fx.js';
import { hud, BUFF } from './hud.js';
import { audio } from './audio.js';
import { sound } from './sound.js';
import { net, cleanName, NAME_MAX } from './net.js';
import { Tutorial } from './tutorial.js';
import { ITEMS } from './casts.js';
import { heroCast } from './wardrobe.js';
import { Club, newTally, count } from './club.js';
import { item, gear } from './look.js';
import { Stage } from './stage.js';
import { Locker, scrap } from './locker.js';
import { ICON, coin } from './icons.js';
import { FOES } from './foes.js';
import { MODES, LADDER, starsFor } from './modes.js';
import * as ground from './ground.js';
import * as air from './air.js';
import * as calls from './calls.js';
import * as bubbles from './bubbles.js';
import * as breath from './breath.js';
import * as counters from './counters.js';
import * as stagger from './stagger.js';
import * as hearts from './hearts.js';
import * as giddy from './giddy.js';
import * as gym from './gym.js';
import * as gift from './present.js';
import * as levels from './levelpages.js';
import * as tips from './tips.js';
import * as belts from './beltpages.js';
import * as endpage from './endpage.js';
import * as workout from './gympage.js';
import * as hints from './hints.js';
import { NAME, logo } from './brand.js';
import { SAVES } from './trial.js';

const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(SAVES + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(SAVES + k, JSON.stringify(v)); } catch {} } };
const set = { dodge: 'tilt', need: 12, swipe: 26, music: .7, sfx: .8, vibrate: true, hints: true, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, ...store.get('set', {}), count: store.get('count', true) !== false }, touch = matchMedia('(pointer:coarse)').matches || qs.has('touch');
sound(set, store, audio);
const buzz = p => { if (touch && set.vibrate) try { navigator.vibrate?.(p); } catch {} };

// ---------------------------------------------------------------- scene
const gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 60);
const arena = new Arena(scene, gl), fx = new Fx(scene, cam), club = new Club(store, () => store.get('ladder', {})), present = new gift.Present(store, club); // present.look: what he has on right now
let me = new Fighter(heroCast(club.look), 1.05, -1); scene.add(me.root); me.root.rotation.y = me.face = Math.PI; fx.dress(club.look.sparks);
function dress(look = present.look) { const old = me; me = new Fighter(heroCast(look), 1.05, -1); me.root.rotation.y = old.root.rotation.y; me.face = old.face; me.t = old.t; scene.remove(old.root); scrap(old.root); scene.add(me.root); fx.dress(look.sparks); }
const crew = {}; let him; // every opponent is built once and then waits off stage
function meet(name) { const f = crew[name] ||= recruit(name); f.root.position.set(0, 0, -.75); if (him === f) return; if (him) him.root.visible = false; him = f; him.root.visible = true; him.settle(); }
function recruit(name) { const f = new Fighter(name, -.75, 1); f.root.visible = false; f.onLand = landed; f.onTwinkle = twinkled; scene.add(f.root); return f; }
const toys = {}; let flying = null;
let sharp = 2; const eye = new THREE.Vector3(0, 2.95, 4.85), look = new THREE.Vector3(0, 1.5, -.3), V = new THREE.Vector3(), W = new THREE.Vector3(); let camX = 0, menuA = 1, view = 'menu'; const shot = { d: 9, y: 2.2, shift: 0 }, room = { d: 3.5, shift: 0, y: .74 };
// your boxer fills the space between the name of the game and the FIGHT button, whatever the screen
function fit() { const a = ui.querySelector('h1, .who'), b = ui.querySelector('.sill') || $('go'); if (!a || !b) return; const top = (a.offsetTop + a.offsetHeight) / innerHeight - .03, low = b.offsetTop / innerHeight; const tall = Math.max(1.55, me.root.scale.y * me.S.head[1] + new THREE.Box3().setFromObject(me.head.obj).max.y - me.world(me.head, V).y + .1); /* with his hat on */ room.y = (tall - .07) / 2; room.d = Math.max(3.1, Math.min(8, (tall + .07) / Math.max(.15, low - top) / (2 * Math.tan(cam.fov * Math.PI / 360)))); room.shift = .5 - (top + low) / 2; }
function resize() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(Math.min(sharp, devicePixelRatio || 1)); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = Math.max(46, Math.atan(Math.tan(13.2 * Math.PI / 180) / cam.aspect) * 360 / Math.PI); cam.updateProjectionMatrix(); fit(); endpage.fit(ui); Object.assign(hands.o, { w, h }); const side = touch && w > h && h < 500 && document.activeElement?.tagName !== 'INPUT'; /* a keyboard can make an upright phone look wide */ document.body.classList.toggle('sideways', side); if (side && state === 'play') pause(); }
const at = v => { W.copy(v).project(cam); return [(W.x + 1) / 2 * innerWidth, (1 - W.y) / 2 * innerHeight]; };

// ---------------------------------------------------------------- input
let tally = newTally(), beaten = [], partying = false, state = 'title', sim = new Sim(1), punch = null, pulse = null, release = null, lesson = null, wantTilt = false, sensorAt = 0, askedAt = 0; const tilt = new Tilt(set.need), keys = new Set(), queue = [];
const hands = new Gestures(e => { if (state !== 'play') return; if (e.dodge) pulse = { dir: e.dodge, t: .5 }; else if (e.release) release = e.release; else queue.push({ kind: e.punch, hand: e.hand }); }, { swipe: set.swipe, ready: () => state === 'play' && (sim.p.meter >= 1 || !!sim.p.charge), eager: () => state === 'play' && sim.foe.state === 'air' && !sim.foe.dropped, dodging: () => !!sim.foe.atk?.cued && ['wind', 'strike'].includes(sim.foe.state) });
const byTouch = () => touch && (set.dodge === 'touch' || (wantTilt === false && set.dodge === 'tilt' && askedAt > 0));
function applyDodge() { const t = byTouch(); hands.o.strip = t ? .17 : 0; hands.o.swipe = set.swipe; tilt.need = set.need; hud.touch(t || !touch); $('strip').hidden = !touch; }
function onTilt(e) { if (e.beta == null) return; sensorAt = performance.now(); if (!wantTilt && set.dodge === 'tilt') { wantTilt = true; tilt.reset(); applyDodge(); } /* a sensor that woke up late */ if (state === 'play') tilt.feed(e.alpha, e.beta, e.gamma, sensorAt / 1000); }
// iPhones ask the player first, and only right after a tap
async function askTilt() {
  if (!touch || set.dodge !== 'tilt') { applyDodge(); return; }
  let ok = typeof DeviceOrientationEvent !== 'undefined'; try { if (ok && DeviceOrientationEvent.requestPermission) ok = await DeviceOrientationEvent.requestPermission() === 'granted'; } catch { ok = false; }
  askedAt = performance.now(); wantTilt = ok; if (ok) { removeEventListener('deviceorientation', onTilt); addEventListener('deviceorientation', onTilt); setTimeout(() => { if (sensorAt < askedAt) { wantTilt = false; applyDodge(); if (state === 'play') { hud.word('NO TILT', 'SWIPE THE BOTTOM STRIP TO DODGE', '#fff4dc', 2.6); if (lesson) { lesson.speak?.(touch, false); hud.lesson(lesson); } } } }, 1500); }
  applyDodge(); if (!ok) hud.word('NO TILT', 'SWIPE THE BOTTOM STRIP TO DODGE', '#fff4dc', 2.6);
}
let grip = null; // turning your boxer round with a finger, or poking him
document.addEventListener('pointerdown', e => { if (state === 'title') { if (e.target === $('view')) grip = { x: e.clientX, y: e.clientY, far: 0 }; } if (state === 'play' && !e.target.closest('button')) { hands.down(e.pointerId, e.clientX, e.clientY, e.timeStamp / 1000); } });
document.addEventListener('pointermove', e => { if (grip) { const d = e.clientX - grip.x; grip.x = e.clientX; grip.far += Math.abs(d); if (view === 'locker') locker.yaw += d * .012; } for (const q of e.getCoalescedEvents?.() || []) hands.move(e.pointerId, q.clientX, q.clientY); hands.move(e.pointerId, e.clientX, e.clientY); });
document.addEventListener('pointerup', e => { if (grip && grip.far < 8 && state === 'title') { const y = grip.y / innerHeight; if (view === 'menu' ? y > .28 && y < .8 : y < .5) view === 'menu' ? stage.poke() : (bounce(), burst()); } grip = null; }); document.addEventListener('pointercancel', () => { grip = null; });
document.addEventListener('pointerup', e => hands.up(e.pointerId, e.clientX, e.clientY)); document.addEventListener('pointercancel', e => hands.cancel(e.pointerId));
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest?.('#ui')) e.preventDefault(); }, { passive: false });
let spacing = false; const KEY = { KeyA: ['jab', 'left'], KeyD: ['jab', 'right'], KeyQ: ['hook', 'left'], KeyE: ['hook', 'right'], KeyW: ['upper'], KeyS: ['body'] }, LEAN = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'duck' };
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') return state === 'play' ? pause() : state === 'pause' ? resume() : 0; if (e.target.tagName === 'INPUT') return; if (state !== 'play') { if ((e.code === 'Enter' || e.code === 'Space') && e.target.tagName !== 'BUTTON') $('go')?.click(); return; } const k = KEY[e.code]; if (e.code === 'Space') { spacing = true; return e.preventDefault(); } if (k && spacing && sim.p.charge) { release = { hook: 'hurricane', upper: 'rocket' }[k[0]] || 'haymaker'; spacing = false; return; } if (k) queue.push({ kind: k[0], hand: k[1] || (sim.p.last === 'left' ? 'right' : 'left') }); if (LEAN[e.code]) { keys.add(e.code); e.preventDefault(); } });
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'Space' && spacing) { spacing = false; if (sim.p.charge) release = 'haymaker'; } }); addEventListener('blur', () => { keys.clear(); spacing = false; hands.clear(); });
const leaning = () => { const k = [...keys].at(-1); return k ? LEAN[k] : pulse ? pulse.dir : byTouch() ? null : tilt.dir; };

// ---------------------------------------------------------------- what the rules report
let freeze = 0, slow = 0, slowTo = .3, joy = .2; const words = ['', '', 'NICE!', 'SHARP!', 'SLICK!', 'FIERCE!', 'SAVAGE!', 'BRUTAL!', 'UNREAL!', 'INSANE!', 'LEGEND!'];
const COL = { jab: '#ffd23f', body: '#3ddbb4', hook: '#ff9f1c', upper: '#ff4b4b' }, SIZE = { jab: .42, body: .55, hook: .7, upper: .9 };
// The toolbox handed to the files that each look after one mechanic.
const g = {
  get me() { return me; }, get him() { return him; }, get sim() { return sim; }, get lesson() { return lesson; }, get state() { return state; }, fx, hud, arena, net, club, present, store, set, touch, V: new THREE.Vector3(), at, buzz, sfx: (n, v) => audio.sfx(n, v), bubble: bubbles.bubble,
  stop(secs) { freeze = Math.max(freeze, secs); }, slow(secs, to = .3) { slow = secs; slowTo = to; }, joy(v) { joy = Math.max(joy, v); },
  show: (...a) => show(...a), on: (...a) => on(...a), $, face: n => face(n), stars: (...a) => stars(...a), ring: (m, r) => { mode = m; rung = r; fight(); }, title: () => title(), modes: () => modes(), fight: o => fight(o), byTouch: () => byTouch(), leave() { state = 'title'; title(); },
  enter: v => enter(v), dress: () => dress(), fit: () => fit(), room, choose: () => choose(), idle: () => idle(), tryOn: (k, back) => { idle(); openLocker(back || (listed() ? toList : title), k.split(':')); }, train(...a) { if (!practice) levels.keep(club.train(...a)); }, enrol: id => practice ? 'fun' : club.enrol(id), workout: (...a) => practice ? null : club.workout(...a),
}, PARTS = [ground, air, calls, counters, stagger, breath, giddy, hearts, bubbles, gym, places];
function react(e) {
  if (state === 'play' && !lesson) { count(tally, e, sim.foe.d); if (e.type === 'ko') beaten.push(sim.foe.name); }
  for (const part of PARTS) part.show(e, g);
  switch (e.type) {
    case 'flow': case 'juggle': audio.sfx(e.type, e.n); if (e.type === 'juggle') hud.bump(1); break;
    case 'combo': if (e.armor && !e.stun && e.id !== 'launch') { audio.sfx('block'); buzz(10); break; } /* he shrugs it off */ audio.sfx('combo', e.id); hud.bump(1.2); joy = .8; buzz([20, 20, 40]); break;
    case 'drop': case 'call': case 'read': audio.sfx(e.type, e); break;
    case 'punch': audio.sfx('punch', e.kind); break;
    case 'hit': {
      const high = e.zone === 'high'; him.world(high ? him.head : him.torso, V); V.z += high ? .5 : .62; if (!high) V.y -= .02; const k = e.kind, s = e.hand === 'left' ? -1 : 1; if (k === 'hook') V.x += s * .3; if (k === 'upper') V.y -= .3;
      fx.pop(V, SIZE[k] * (e.counter ? 1.35 : 1), e.counter ? '#ff4bd8' : COL[k]); fx.spray(V, { jab: 5, body: 8, hook: 12, upper: 20 }[k], [COL[k], '#fff', '#9be8ff'], { jab: 2.4, body: 3, hook: 3.8, upper: 4.6 }[k]); if (k !== 'jab') fx.wave(V, SIZE[k] * 1.3, '#fff');
      him.flinch(k, e.hand, e.armor ? .5 : e.counter ? 1.4 : 1); if (!e.armor) freeze = Math.max(freeze, { jab: .025, body: .045, hook: .06, upper: .09 }[k]); fx.shake = Math.max(fx.shake, { jab: .1, body: .25, hook: .4, upper: .6 }[k]); fx.zoom = { jab: .1, body: .2, hook: .35, upper: .6 }[k];
      const [x, y] = at(V); hud.pop(x + s * 46, y - 34, (e.counter ? 'COUNTER ' : '') + (lesson ? 'POW!' : '+' + e.pts), e.stale && !lesson ? '#b9aecb' : COL[k], e.stale && !lesson ? 17 : { jab: 25, body: 28, hook: 32, upper: 38 }[k]); hud.bump({ jab: .35, body: .5, hook: .7, upper: 1 }[k]); audio.sfx('hit', e); if (e.special) { fx.shake = e.last ? 1.2 : .6; if (e.last) { fx.wave(V, 2.4, '#ffd23f'); fx.spray(V, 30, ['#ffd23f', '#fff', '#ff4b4b'], 5); freeze = e.special === 'hurricane' ? .08 : .15; hud.flash('#ffd23f', .7); audio.sfx('smash'); } } buzz({ jab: 8, body: 14, hook: 20, upper: 32 }[k]); break;
    }
    case 'block': him.block(e.hand); him.world(him.gloves[e.hand === 'left' ? 'left' : 'right'], V); fx.pop(V, .22, '#c9b8e8'); audio.sfx('block'); if (set.hints || lesson) { const [x, y] = at(V); hud.pop(x, y - 30, e.guard === 'high' ? 'HIT LOW!' : 'HIT HIGH!', '#d9ccf0', 23); } break;
    case 'wind': him.t0 = 0; audio.sfx('wind', e.atk.kind); break;
    case 'cue': audio.sfx('cue', e.atk.beats[0] === 'duck' ? 'hook' : e.atk.kind); buzz(12); break;
    case 'strike': audio.sfx('strike'); break;
    case 'lean': audio.sfx('lean'); break;
    case 'dodge': me.world(me.head, V); V.y += .5; { const [x, y] = at(V); hud.pop(x, y, (e.perfect ? 'PERFECT' : 'DODGE') + (lesson ? '!' : ' +' + e.pts), e.perfect ? '#3ddbb4' : '#fff4dc', e.perfect ? 36 : 26); } if (e.perfect) { if (!e.more) { slow = .55; slowTo = .28; } /* never bend time in the middle of his tune */ fx.wave(V, 1.3, '#3ddbb4'); hud.flash('#3ddbb4', .55); audio.sfx('perfect'); buzz([10, 20, 10]); joy = .5; } else audio.sfx('dodge'); hud.bump(.6); break;
    case 'hurt': me.head.kick([0, .4, 3.4], [12, 0, e.atk.hand === 'left' ? -8 : 8], [2, -2, 2]); me.torso.kick([0, 0, 2.6]); freeze = .1; fx.shake = e.extra || e.free ? .5 : 1; if (!e.extra) { me.world(me.head, V); fx.pop(V, e.free ? .5 : .75, '#ff4b4b'); fx.spray(V, 14, ['#ff4b4b', '#ffd23f', '#fff'], 3.2); hud.hurt(e.free ? .4 : 1); /* free: the third hit of a combo costs no heart */ audio.sfx('hurt'); buzz([40, 30, 60]); } /* an extra heart pops instead, see hearts.js */ if (e.chain > 3) { hud.lost(); audio.sfx('streakLost'); hud.pop(innerWidth / 2, innerHeight * .3, e.chain + ' STREAK LOST', '#ff8a9a', 28); } break;
    case 'multUp': hud.multUp(); audio.sfx('multUp', e.mult); hud.word('X' + e.mult, words[e.mult], ['#ffd23f', '#3ddbb4', '#ff9f1c', '#ff4b4b', '#ff4bd8'][e.mult % 5], .85); audio.heat = sim.heat; audio.sfx('cheer', .5); joy = .6; break;
    case 'dizzy': hud.word('DIZZY!', 'LET HIM HAVE IT', '#ff4bd8', .9); audio.sfx('dizzy'); joy = .7; break;
    case 'ko': freeze = .16; slow = 1; slowTo = .22; fx.shake = 1.3; fx.zoom = 1.2; hud.word('K.O.!', '+' + e.pts, '#ff4b4b', 1.9); audio.sfx('ko'); audio.sfx('cheer', 1.4); buzz([60, 40, 120]); joy = 1; him.world(him.head, V); fx.pop(V, 1.25, '#ffd23f'); fx.wave(V, 3, '#fff'); fx.spray(V, 40, ['#ffd23f', '#ff4b4b', '#fff', '#3ddbb4'], 5.5, 2.5); break;
    case 'enter': meet(e.name); audio.boss = e.boss; if (state === 'play' && !lesson) { if (e.boss) { hud.word('BOSS!', sim.foe.d.title, '#ff4b4b', 1.7); hud.flash('#ff2a2a', .9); audio.sfx('boss'); joy = 1; } else hud.word(sim.mode.single && sim.round < 2 ? 'FIGHT ' + (rung + 1) : sim.round > 1 ? 'ROUND ' + sim.round : 'FIGHT!', sim.foe.d.line, '#ffd23f', 1.2); } break;
    case 'ready': audio.sfx('ready'); buzz(20); hud.pop(innerWidth / 2, innerHeight * .8, 'SPECIAL READY!', '#ffd23f', 30); break;
    case 'charge': audio.sfx('charge'); break;
    case 'charged': audio.sfx('charged'); buzz([15, 25, 15]); me.world(me.gloves.right, V); fx.wave(V, .8, '#ffd23f'); break;
    case 'special': hud.word({ haymaker: 'HAYMAKER!', rocket: 'ROCKET!', hurricane: 'HURRICANE!' }[e.kind], '', '#ffd23f', .8); audio.sfx('special', e.kind); slow = .25; slowTo = .45; joy = .8; break;
    case 'item': { const m = flying = { kind: e.kind, t: 0, mesh: toys[e.kind] ||= scene.add(ITEMS[e.kind]()) && scene.children.at(-1) }; m.mesh.visible = true; audio.sfx('item'); break; }
    case 'caught': if (e.kind === 'heart') { hud.heal(sim.p.hp); audio.sfx('heart'); me.world(me.head, V); const [x, y] = at(V); hud.pop(x, y - 40, '+1 HEART', '#ff8a9a', 32); } else { const [n, s, c] = BUFF[e.kind]; hud.word(n, s, c, 1); hud.flash(c, .7); audio.sfx('buff'); } me.world(me.head, V); fx.wave(V, 1.4, '#fff'); fx.spray(V, 16, ['#ffd23f', '#fff', '#3ddbb4'], 3); buzz(25); break;
    case 'buffEnd': audio.sfx('buffEnd'); break;
    case 'nap': audio.sfx('snore'); break;
    case 'wake': audio.sfx('wake'); him.world(him.head, V); { const [x, y] = at(V); hud.pop(x, y - 60, 'WAKES UP!', '#fff4dc', 28); } him.head.kick([0, 3, 0]); break;
    case 'fake': him.world(him.gloves[e.atk.hand], V); fx.pop(V, .5, '#b388ff'); fx.spray(V, 14, ['#b388ff', '#fff', '#8a2be2'], 2.4); audio.sfx('poof'); break;
    case 'bell': audio.sfx('bell'); break;
    case 'tick': audio.sfx('tick'); break;
    case 'time': hud.pop(158, 44, (e.secs > 0 ? '+' : '') + e.secs + ' SEC', e.secs > 0 ? '#3ddbb4' : '#ff6b6b', 30); if (e.secs > 0) audio.sfx('heart'); break;
    case 'timeUp': hud.word('TIME!', '', '#ffd23f', 1.4); audio.sfx('over'); audio.play(false); joy = 1; setTimeout(over, 1500); break;
    case 'won': audio.play(false); audio.sfx('bell'); over(); break;
    case 'dead': audio.sfx('over'); audio.play(false); slow = 1.2; slowTo = .3; setTimeout(over, 1500); break;
  }
  if (e.type === 'hurt') audio.heat = 0;
  if (lesson) { const r = lesson.on(e); if (r === 'next') { audio.sfx('multUp', lesson.i); if (lesson.done) { const was = lesson; if (!was.quiet) hud.word('READY!', 'NOW FOR REAL', '#3ddbb4', 1.4); if (!was.end) { store.set('taught', true); g.train('first', 'First steps'); } setTimeout(() => { if (lesson === was) leaveLesson(); }, 1500); } else hud.lesson(lesson, true), setTimeout(() => lesson && hud.lesson(lesson), 700); } }
}
// a lesson can say where to go afterwards with end(); the first one leads to the fights
function leaveLesson() { const end = lesson?.end; state = 'title'; title(); end ? end() : modes(); }
function landed() { V.copy(him.root.position); V.y = .05; fx.wave(V, 2.4, '#fff4dc', true); fx.shake = Math.max(fx.shake, .7); if (state === 'play') { audio.sfx('land'); buzz(30); } me.torso.kick([0, 1.2, 0]); }
function twinkled(v) { fx.pop(v, 1.1, '#fff'); audio.sfx('twinkle'); }

// ---------------------------------------------------------------- menus
const ui = $('ui'), best = () => store.get('best', 0); const show = (html, how) => { ui.className = 'on ' + (how === true ? 'dim' : how || ''); ui.innerHTML = html; ui.scrollTop = 0; }, hide = () => { ui.className = ''; ui.textContent = ''; }; const on = (id, f) => (id.nodeType ? id : $(id))?.addEventListener('click', () => { audio.start(); audio.sfx('ui'); f(); });
let stage = null;
function idle() { // back from a fight, whatever comes next
  workout.close(); state = 'title'; hud.show(false); sim = new Sim(Date.now() % 1e6); sim.events = []; lesson = null; hud.lesson(null); partying = false; bare(); places.home(g); if (view !== 'menu' || !stage) { view = 'menu'; stage = new Stage(cast); } audio.boss = false; audio.heat = 0; if (!audio.menu || !audio.playing) { audio.menu = true; audio.play(true); } net.flush();
}
function title() {
  idle(); const left = [...club.today(), club.gymGoal()].filter(g => !g.done).length, hint = gym.nudge(g);
  show(`<div class="bar"><span class="chip">${coin}${num(club.coins)}</span>${levels.badge(g)}<span class="icos"><button class="ico" id="scores" aria-label="Top scores">${ICON.podium}</button><button class="ico" id="opts" aria-label="Settings">${ICON.gear}</button></span></div>${logo()}<button class="btn main" id="go">FIGHT!</button><div class="trio four"><button id="locker">${ICON.shirt}Locker room${club.fresh.size ? '<em>!</em>' : ''}</button><button id="goals">${ICON.cup}Goals${left ? `<em>${left}</em>` : ''}</button><button id="train"${hint ? ` aria-label="Tutorials. ${hint}"` : ''}>${ICON.book}Tutorials${hint ? '<em>!</em>' : ''}</button><button id="workout">${ICON.weights}The gym</button></div>`, 'live');
  on('go', () => store.get('taught', false) ? modes() : fight(true)); on('locker', () => openLocker(title)); on('goals', () => levels.goals(g)); on('lvl', () => levels.level(g)); on('scores', board); on('train', () => gym.openGym(g)); on('workout', () => workout.openPage(g)); on('opts', () => options(title)); fit(); window.checkUpdate?.();
}
const enter = v => { view = v; cast.hide(); cast.ball(false); sim.p.punch = sim.p.lean = null; }, bare = () => { gift.stow(g); if (present.off()) dress(); }; // bare: the outfit goes back into its box
// want: [slot, item] that he should have on: what is his he puts on, anything else he tries on
function openLocker(back, want) {
  enter('locker'); locker.open(back); if (!want) return; locker.tab = want[0]; locker.try = club.wear({ [want[0]]: want[1] }) ? {} : { [want[0]]: want[1] }; locker.changed(); locker.turnTo();
  const t = ui.querySelector('.tile.on'), s = t?.parentNode; if (s) s.scrollTop += t.getBoundingClientRect().top - s.getBoundingClientRect().top - 30;
}
const bounce = () => { me.torso.kick([0, 1.5, 0], [0, 0, 0], [-3, 5, -3]); me.head.kick([0, 3.5, 0]); }, burst = () => { V.set(0, 1, 1.5); fx.spray(V, 26, ['#ffd23f', '#ff4b4b', '#fff', '#3ddbb4'], 3.4, 2); fx.wave(V, 1.2, '#fff'); };
// A picture of your boxer to keep or send to a friend.
function photo() {
  gl.render(scene, cam); const c = gl.domElement, w = c.width, h = Math.round(Math.min(w * 1.12, c.height * .47)), k = w / 390, p = Object.assign(document.createElement('canvas'), { width: w, height: Math.round(h + 62 * k) }), x = p.getContext('2d'); x.fillStyle = '#2b1450'; x.fillRect(0, 0, w, p.height); x.drawImage(c, 0, 0, w, h, 0, 0, w, h);
  x.textAlign = 'center'; x.lineJoin = 'round'; x.strokeStyle = '#1c0f2e'; const put = (t, at, s, col) => { const y = h + 42 * k; x.font = `${s * k}px Lilita`; x.lineWidth = s * k * .28; x.strokeText(t, w * at, y); x.fillStyle = col; x.fillText(t, w * at, y); }; put(NAME.toUpperCase(), net.name ? .27 : .5, 32, '#ffd23f'); if (net.name) put(net.name, .75, 28, '#fff4dc'); hud.flash('#fff', 1); audio.sfx('charged');
  p.toBlob(async b => { const f = new File([b], 'my-boxer.png', { type: 'image/png' }); try { if (navigator.canShare?.({ files: [f] })) return await navigator.share({ files: [f] }); } catch (e) { if (e.name === 'AbortError') return; } const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(b), download: f.name }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); });
}
const locker = new Locker({ ui, show, club, gl, dress, bounce, burst, photo, me: () => me, sfx: (n, v) => audio.sfx(n, v), leave: f => f() });
let mode = MODES.gauntlet, rung = 0; const listed = () => mode.id === 'ladder' || !!mode.belt, toList = () => { title(); belts.page(g, mode.belt || 'title', ladder); }; // the fights with a page of their own
const step = r => mode.belt ? belts.start(g, mode.belt, r) : belts.before(g, 'title', r, () => { rung = r; fight(); }); // what the story says before that fight, and then the fight
// teach: true for the first lesson, or { lesson, sim } from the tutorials: a lesson object and the options for the rules
async function fight(teach) {
  audio.start(); hide(); state = 'wait'; await askTilt(); await places.travel(g, qs.has('foe') && !teach ? { mode: 'one', foe: qs.get('foe') } : mode.trip && !teach ? mode.trip : { mode: mode.id, foe: LADDER[rung], gym: !!teach, name: teach ? 'TUTORIAL' : '' }); tilt.reset(); lesson = teach === true ? new Tutorial(touch, !byTouch()) : teach?.lesson || null; lesson || present.spent ? bare() : gift.stow(g); bubbles.clear(); sim = new Sim((Date.now() ^ performance.now() * 1000) >>> 0, teach?.sim ? teach.sim : lesson ? { safe: true, foe: 'chef' } : qs.has('foe') && FOES[qs.get('foe')] ? { foe: qs.get('foe') } : { mode, rung, gear: gear(present.look), streak: mode.id === 'ladder' && !practice ? club.enter() : 0 }); hud.reset(sim); hud.lesson(lesson); release = null; if (flying) { flying.mesh.visible = false; flying = null; } hud.show(true); audio.menu = false; audio.heat = 0; audio.play(true); tally = newTally(); beaten = []; partying = false; me.face = 0; me.root.position.set(0, 0, 1.05); cast.ball(false); queue.length = 0; pulse = null; acc = 0; freeze = slow = 0; me.settle(); state = 'play'; resize();
}
const cast = { me: () => me, him: () => him, sim: () => sim, look: () => present.look, fx, meet, hide: () => { if (him) him.root.visible = false; }, sfx: (n, v) => audio.sfx(n, v), joy: v => { joy = Math.max(joy, v); }, ball(on, u = 0, k = 0) { const m = toys.gold ||= scene.add(ITEMS.gold()) && scene.children.at(-1); if (flying) return; m.visible = on; if (on) { m.position.set([-.5, .5, 0][k] * (1 - u), 1.35 - u * .25, 4.2 - u * 3.6); m.rotation.set(u * 6, 0, 0); m.scale.setScalar(.9); } } };
function pause() { if (state !== 'play') return; state = 'pause'; audio.suspend(); hands.clear(); const D = touch ? [['TAP', 'jab'], ['SWIPE UP', 'uppercut'], ['SWIPE SIDE', 'hook'], ['SWIPE DOWN', 'body blow'], byTouch() ? ['STRIP: SIDE', 'slip'] : ['TILT SIDE', 'slip'], byTouch() ? ['STRIP: DOWN', 'duck'] : ['TIP FORWARD', 'duck']] : [['A  D', 'jab'], ['W', 'uppercut'], ['Q  E', 'hook'], ['S', 'body blow'], ['LEFT RIGHT', 'slip'], ['DOWN', 'duck']];
  show(`<h2>PAUSED</h2><div class="how">${D.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div><button class="btn main" id="go">KEEP FIGHTING</button><button class="btn" id="opts">Settings</button><button class="btn" id="quit">Leave the fight</button><p class="note">Hold the phone the way you like. That becomes the new middle.</p>`, true); on('go', resume); on('opts', () => options(() => { state = 'play'; pause(); })); on('quit', title); }
async function resume() { hide(); audio.resume(); await askTilt(); tilt.reset(); state = 'play'; resize(); }
function options(back) {
  const seg = (k, l) => `<div class="seg" role="group">${l.map(([v, n]) => `<button data-k="${k}" data-v='${JSON.stringify(v)}' class="${set[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div>`, row = (n, s) => `<div class="row"><span>${n}</span>${s}</div>`;
  show(`<h2>SETTINGS</h2>${touch ? row('Dodge by', seg('dodge', [['tilt', 'Tilting'], ['touch', 'Swiping']])) + row('Tilt needed', seg('need', [[8, 'Small'], [12, 'Normal'], [17, 'Big']])) + row('Swipe length', seg('swipe', [[18, 'Short'], [26, 'Normal'], [38, 'Long']])) + row('Vibration', seg('vibrate', [[true, 'On'], [false, 'Off']])) : ''}${row('Hints in a fight<small>Enemy Combo!, DUCK!, HIT LOW!</small>', seg('hints', [[true, 'On'], [false, 'Off']]))}${row('Shaking and flashes', seg('calm', [[false, 'Full'], [true, 'Less']]))}${document.fullscreenEnabled ? row('Full screen', '<div class="seg"><button id="full">Switch</button></div>') : ''}${row('Music', seg('music', [[0, 'Off'], [.35, 'Low'], [.7, 'High']]))}${row('Sounds', seg('sfx', [[0, 'Off'], [.4, 'Low'], [.8, 'High']]))}${row('Count arenas played<small>Only totals, nothing about you</small>', seg('count', [[true, 'On'], [false, 'Off']]))}<button class="btn" id="back">Done</button>`, true);
  ui.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { set[b.dataset.k] = JSON.parse(b.dataset.v); store.set('set', set); store.set('count', set.count); /* counting.js looks there */ b.parentNode.querySelectorAll('button').forEach(x => x.className = x === b ? 'on' : ''); audio.start(); audio.volume(set); audio.sfx('ui'); hud.calm = set.calm; document.body.classList.toggle('calm', set.calm); hints.apply(set); applyDodge(); }); on('back', back); on('full', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().then(() => screen.orientation?.lock?.('portrait')).catch(() => {}));
}
const num = n => n.toLocaleString('en-US'), esc = t => String(t).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const nameForm = `<form class="name" id="nameForm"><input id="nameIn" maxlength="${NAME_MAX}" placeholder="YOUR NAME" autocomplete="off" autocapitalize="characters" spellcheck="false" enterkeyhint="done" aria-label="Your name"><button class="btn">Save</button></form>`;
function askName(after) { const f = $('nameForm'); if (!f) return; $('nameIn').value = net.name; f.onsubmit = async e => { e.preventDefault(); const n = cleanName($('nameIn').value).trim(); if (!/[A-Z0-9]/.test(n)) return $('nameIn').focus(); $('nameIn').blur(); f.replaceWith(Object.assign(document.createElement('p'), { className: 'note', textContent: 'Saving...' })); await net.setName(n); after(); }; }
const STAR = '<path d="M50 6 L63 37 L96 40 L71 62 L79 95 L50 77 L21 95 L29 62 L4 40 L37 37 Z"/>', stars = (n, big) => `<span class="stars${big ? ' big' : ''}" role="img" aria-label="${n} of 3 stars">${[1, 2, 3].map(i => `<svg viewBox="0 0 100 100" class="${i <= n ? 'on' : ''}">${STAR}</svg>`).join('')}</span>`;
const face = n => `faces/${n}.png`, wins = () => store.get('ladder', {}), bestOf = id => id === 'gauntlet' ? best() : id === 'rush' ? store.get('best.rush', 0) : Object.values(wins()).reduce((a, w) => a + w.score, 0), open = () => { const w = wins(); let n = 0; while (n < LADDER.length && w[LADDER[n]]) n++; return n; }, shut = i => i > open() && !LADDER.slice(i).some(k => wins()[k]); /* a newcomer in the middle does not lock what was already beaten */ // how many have been beaten in a row
const practice = ['debug', 'foe'].some(q => qs.has(q)) && !qs.has('send'); // fights that do not count for anything
const pump = () => ['', '2 more wins in a row and you are PUMPED', '1 more win and you are PUMPED', 'PUMPED: 2 extra hearts'][club.row]; // ladder fights won in a row
const choose = () => { on('m-gauntlet', () => { mode = MODES.gauntlet; fight(); }); on('m-rush', () => { mode = MODES.rush; fight(); }); on('m-ladder', () => belts.again(g, ladder)); };
function modes() {
  if (present.on) return gift.page(g); // dressed up already: only the fight is missing
  const w = wins(), got = Object.values(w).reduce((a, x) => a + x.stars, 0), card = (id, c, img, t, s) => `<button class="mode" id="m-${id}" style="--c:${c}"><img src="${face(img)}" alt=""><span>${t}<small>${s}</small></span></button>`, b = id => bestOf(id) ? 'Best: ' + num(bestOf(id)) : '';
  show(`<h2>PICK A FIGHT</h2>${levels.tell()}${gift.card(g)}${card('gauntlet', '#ff4b4b', 'chef', 'Gauntlet', b('gauntlet') || 'How many can you knock out?')}${card('ladder', '#3d6bff', 'champ', 'Title Ladder', belts.note(g) || (club.row > 1 ? pump() : got ? `${open()} of ${LADDER.length} beaten, ${got} stars` : 'Eleven boxers between you and the belt'))}${card('rush', '#1fa98f', 'disco', '60-Second Rush', b('rush') || 'Knockouts win you more time')}${places.card(g)}<button class="btn" id="back">Back</button>`, true);
  choose(); levels.run(g, title); gift.wire(g); places.wire(g); on('back', title);
}
function ladder() {
  const w = wins(), n = open(); if (state !== 'title') { state = 'title'; hud.show(false); }
  show(`<h2>TITLE LADDER</h2>${belts.head(g, 'title')}${club.row ? `<p class="note pump">${pump()}</p>` : ''}<div class="rungs">${LADDER.map((k, i) => { const d = FOES[k], q = w[k]; return `<button class="rung${i === n ? ' next' : ''}" data-r="${i}" ${shut(i) ? 'disabled' : ''}><img src="${face(k)}" alt=""><span>${i + 1}. ${shut(i) ? '???' : d.title}<small>${shut(i) ? 'Beat the boxer before' : q ? 'Best: ' + num(q.score) : d.line}</small></span>${shut(i) ? '' : stars(q?.stars || 0)}</button>`; }).join('')}</div>${belts.foot}`, true); belts.wireHead(g, 'title', ladder);
  ui.querySelectorAll('.rung').forEach(b => b.onclick = () => { audio.start(); audio.sfx('ui'); mode = MODES.ladder; step(+b.dataset.r); }); ui.querySelector('.next')?.scrollIntoView({ block: 'center' }); on('back', modes);
}
async function board(edit, id = 'gauntlet') {
  show(`<h2>TOP SCORES</h2><div class="tabs">${[['gauntlet', 'Gauntlet'], ['ladder', 'Ladder'], ['rush', 'Rush']].map(([k, n]) => `<button data-m="${k}" class="${k === id ? 'on' : ''}">${n}</button>`).join('')}</div><p class="note" id="lbl">Loading...</p><ol class="board" id="list"></ol>${edit === true ? nameForm : net.name ? `<p class="note">Playing as ${esc(net.name)}</p><button class="btn" id="rename">Change name</button>` : ''}<button class="btn" id="back">Back</button>`, true);
  ui.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { audio.sfx('ui'); board(edit, b.dataset.m); }); on('back', title); on('rename', () => board(true, id)); if (edit === true) askName(() => board(false, id));
  const lbl = $('lbl'), list = $('list'); try { const { top, players } = await net.top(id); if (!list.isConnected) return; list.innerHTML = top.map((p, i) => `<li class="${p.name === net.name ? 'me' : ''}"><b>${i + 1}</b><span>${esc(p.name)}</span>${num(p.score)}</li>`).join(''); lbl.textContent = players ? `${players} boxer${players > 1 ? 's' : ''} so far` : 'Nobody yet. Be the first!'; } catch { lbl.textContent = 'The scoreboard cannot be reached right now. Your best score is kept and sent later.'; }
}
const statBox = () => `<div class="stats"><div><b>${sim.kos}</b>knockouts</div><div><b>${sim.bestChain}</b>best streak</div><div><b>${sim.dodges}</b>dodges</div><div><b>${sim.perfects}</b>perfect dodges</div></div>`;
// Coins, finished goals and new things to wear, shown on the result page.
function winnings(practice, extra) {
  if (practice) return ''; const r = club.finish({ ...tally, streak: sim.bestChain, score: sim.score, rush: mode.id === 'rush' ? sim.score : 0, secs: sim.t, mode: mode.id, beat: beaten }, extra), line = (t, g) => `<li><span>${t}</span><span>${g}</span></li>`, thing = (s, i) => `<b>NEW: ${item(s, i).name}</b>`;
  return `<div class="spoils"><div class="chip">${coin}<b id="earned" data-n="${r.total}">+${num(r.total)}</b></div>${gift.chip(g)}${levels.earned(r.up)}<ul>${r.goals.map(g => line(g.text, coin + g.coins)).join('')}${r.trophies.map(t => line('Trophy: ' + t.name, t.item ? thing(t.slot, t.item) : coin + t.coins)).join('')}${r.prizes.map(p => line('Won from ' + FOES[p.foe].title, thing(p.slot, p.id))).join('')}${levels.skill(r.skill)}</ul></div>`;
}
function countUp() { const e = $('earned'); if (!e) return; const n = +e.dataset.n, t0 = performance.now(); let was = -1; const go = () => { if (!e.isConnected) return; const u = Math.min(1, (performance.now() - t0) / 900), v = Math.round(n * u); e.textContent = '+' + num(v); const k = Math.floor(u * 9); if (k !== was && n) { was = k; audio.sfx('coin', k); } if (u < 1) requestAnimationFrame(go); }; go(); }
function over() {
  if (state !== 'play') return; state = 'over'; hud.show(false); const id = mode.id; let run = null, top = false, html = '', extra = 0; const lent = practice ? null : present.fought(), spoils = () => winnings(practice, extra), loans = () => lent ? gift.loans(g, lent) : '' /* under the big button, which stays where it always is */, closet = () => `<button class="btn" id="closet">${lent && gift.wish(g, lent) ? 'Try it on' : 'Locker room'}</button>`, tip = sim.won || lent ? null : gym.tip(g), drill = tip ? `<button class="btn" id="drill">Practise ${tip.name}</button>` : '';
  if (id === 'ladder') {
    const k = LADDER[rung], w = wins(), old = w[k], n = starsFor(sim.taken), last = rung === LADDER.length - 1;
    if (sim.won && !practice) club.won(sim.opts.streak || 0); if (sim.won) { extra = 25 * Math.max(0, n - (old?.stars || 0)); w[k] = { stars: Math.max(n, old?.stars || 0), score: Math.max(sim.score, old?.score || 0), secs: Math.max(1, Math.ceil(sim.score > (old?.score || 0) ? sim.t : old.secs)), streak: Math.max(sim.bestChain, old?.streak || 0) }; store.set('ladder', w); const all = Object.values(w); run = { mode: id, score: bestOf('ladder'), kos: all.length, streak: Math.max(...all.map(x => x.streak)), secs: all.reduce((a, x) => a + x.secs, 0) }; if (last) audio.sfx('cheer', 1.6); [...Array(n)].forEach((_, i) => setTimeout(() => audio.sfx('hit', { kind: 'upper', chain: i * 2 }), 250 + i * 250)); }
    html = `<h2>${sim.won ? last ? 'NEW CHAMPION!' : 'YOU WIN!' : 'KNOCKED OUT'}</h2>${sim.won ? stars(n, true) : `<img class="face" src="${face(k)}" alt="">`}<div class="big">${num(sim.score)}</div><p class="note" id="rank">${sim.won ? n === 3 ? 'Not a scratch!' : n === 2 ? 'No hits taken earns 3 stars' : 'Two hits or fewer earn 2 stars' : FOES[k].title + ' wins this one'}</p>${sim.won ? belts.told(g) : hearts.why()}${spoils()}${run && !net.name ? nameForm : ''}${sim.won && !last ? `<button class="btn main" id="next">NEXT FIGHT${club.row > 1 ? `<small class="pump">${pump()}</small>` : ''}</button>${lent?.length ? '' : '<button class="btn" id="go">Fight again</button>'}` : last && sim.won && belts.due(g, 'title') ? belts.takeIt : `<button class="btn main" id="go">${sim.won ? 'DEFEND THE BELT' : 'TRY AGAIN'}</button>`}${loans()}${drill}<div class="pair">${closet()}<button class="btn" id="quit">The ladder</button></div>`;
  } else if (mode.belt) { const r = belts.result(g, mode, rung); extra = r.extra; html = r.html(spoils(), loans() + drill, closet());
  } else {
    const was = bestOf(id); top = sim.score > was; if (top) store.set(id === 'rush' ? 'best.rush' : 'best', sim.score); if (sim.score) run = { mode: id, score: sim.score, kos: sim.kos, streak: sim.bestChain, secs: Math.ceil(sim.t) };
    html = `<h2>${top ? 'NEW BEST!' : id === 'rush' ? 'TIME IS UP' : 'KNOCKED OUT'}</h2><div class="big">${num(sim.score)}</div><p class="note" id="rank">${top ? '' : 'Your best: ' + num(bestOf(id))}</p>${hearts.why()}${spoils()}${run && !net.name ? nameForm : ''}${lent?.length ? '' : statBox()}<button class="btn main" id="go">AGAIN!</button>${loans()}${drill}<div class="pair">${closet()}<button class="btn" id="quit">Main menu</button></div>`;
  }
  partying = sim.won || top; show(html, true); endpage.settle(ui); countUp(); levels.run(g); gift.wireLoans(g); gift.wire(g, idle); on('closet', () => { const want = lent && gift.wish(g, lent); idle(); openLocker(listed() ? toList : title, want?.split(':')); }); on('drill', () => { title(); gym.openGym(g, tip); }); on('go', () => fight()); on('next', () => step(rung + 1)); belts.wireEnd(g, mode.belt || 'title', toList); on('quit', listed() ? toList : title);
  if (!run || practice) return; const tell = () => { const r = $('rank'); if (r && net.state === 'sent' && net.rank) r.textContent = `World rank ${net.rank}` + (id === 'ladder' ? ' on the ladder' : top ? '' : `. Your best: ${num(bestOf(id))}`); };
  const sent = net.submit(run); if (net.name) sent.then(tell); else askName(() => net.flush().then(tell));
}
$('skip').addEventListener('click', () => { if (!lesson?.end) store.set('taught', true); leaveLesson(); }); audio.listen(document);
$('pause').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', resize); window.gameBusy = () => state === 'play' || state === 'pause';

// ---------------------------------------------------------------- loop
let danceT = 0, zz = 0, then = performance.now(), acc = 0, T = 0, fps = 60; const dbg = qs.has('debug') && document.body.appendChild(Object.assign(document.createElement('div'), { id: 'dbg' }));
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - then) / 1000, real = Math.min(.05, raw); then = now; if (window.gameHold) return; tick(real); steady(raw); if (dbg) { fps += (1 / Math.max(.001, real) - fps) * .05; dbg.textContent = `${fps.toFixed(0)} fps  ${gl.info.render.calls} draws  ${(gl.info.render.triangles / 1000).toFixed(0)}k tris\nside ${tilt.side.toFixed(1)} pitch ${tilt.pitch.toFixed(1)} ${tilt.dir || ''}\n${sim.foe.state} ${sim.foe.guard}`; }
}
// A phone that cannot keep up gets a slightly softer picture instead of a slower fight.
let slowT = 0, seen = 0; function steady(real) { if (state !== 'play' || real > .25) return; slowT += real; if (++seen < 90) return; const avg = slowT / seen; seen = slowT = 0; const now = Math.min(sharp, devicePixelRatio || 1); if (avg > .0215 && now > 1) { sharp = Math.max(1, now - .35); resize(); } }
function tick(real) {
  T += real; let dt = real; if (pulse && (pulse.t -= real) <= 0) pulse = null;
  if (freeze > 0) { freeze -= real; dt = real * .04; } else if (slow > 0) { slow -= real; dt = real * (slow > .15 ? slowTo : slowTo + (1 - slowTo) * (1 - slow / .15)); }
  if (state === 'pause') dt = 0;
  if (state === 'play') { acc += dt; hands.tick(performance.now() / 1000); while (acc >= STEP) { acc -= STEP; lesson?.hold(sim, STEP); sim.step(STEP, { punch: queue.shift(), lean: leaning(), hold: hands.holding || spacing, release }); release = null; } const ev = sim.events; sim.events = []; ev.forEach(react); }
    if (state === 'title' || state === 'wait') { if (view === 'locker') { locker.step(real); arena.dizzy(null); } else if (view === 'present') { gift.step(g, real); arena.dizzy(null); } else if (view === 'workout') arena.dizzy(workout.step(g, real), T); else { arena.dizzy(stage.step(real), T); tips.step(g, real, stage, to => gym.openGym(g, to)); } dt = real; }
  else if (dt > 0) {
    him.foe(sim, dt); const f = sim.foe, p = sim.p, a = sim.mode.quick ? .55 : .8, b = sim.mode.quick ? 1.35 : 2.3; // a little dance while the next one is on his way
    if ((partying && state === 'over') || (state === 'play' && f.state === 'ko' && f.t > a && f.t < b && !p.dead && !p.punch && !p.special && !p.charge)) { danceT += dt; me.face = Math.PI; me.show(present.look.dance, danceT, dt, { out: Math.min(1, danceT / .25, state === 'over' ? 1 : (b - f.t) / .25) }); }
    else { danceT = 0; me.face = 0; if (f.state !== 'ko' && f.state !== 'enter') { const k = him.S.scale || 1, y = him.body.position.y; me.aimX = him.head.now[0] * k; me.aimY = (him.head.now[1] + y) * k; me.aimLow = (him.torso.now[1] * .93 + y) * k; } /* where his chin and his belly really are: some are big and one floats */ me.hero(sim, dt); } arena.dizzy(f.state === 'dizzy' || (f.state === 'down' && f.slam && f.t > .45) || (f.state === 'stun' && COMBOS[f.why]) ? him.world(him.head, V) : null, T);
  }
  if (flying) { const q = flying; q.t += dt; const u = Math.min(1, q.t / .8), e = u * u * (3 - 2 * u); me.world(me.head, V); q.mesh.position.set(-2.4 * (1 - e) + V.x * e, .9 + Math.sin(u * Math.PI) * 1.3 + (V.y + .25 - .9) * e, 2.2 * (1 - e) + (V.z + .1) * e); q.mesh.rotation.set(0, q.t * 7, (1 - u) * 1.5); q.mesh.scale.setScalar(.9 + Math.sin(u * Math.PI) * .7); if (u >= 1) { q.mesh.visible = false; flying = null; } }
  if (sim.foe.state === 'nap' && dt && (zz -= dt) <= 0) { zz = .5; him.world(him.head, V); const [x, y] = at(V); hud.pop(x + 50 + Math.random() * 20, y - 30, 'Z', '#cfe0ff', 24 + Math.random() * 16); }
  if (sim.has('fire') && dt && Math.random() < .5) { me.world(me.gloves[Math.random() < .5 ? 'left' : 'right'], V); fx.spray(V, 1, ['#ff7a3d', '#ffd23f'], .6, 1.6); }
  joy += (.15 + sim.heat * .1 - joy) * Math.min(1, real * .8); places.step(g); arena.step(T, real, joy); fx.step(dt || 0); if (state === 'play') { hud.step(sim, real, tilt, true); breath.step(g, dt); hearts.step(g, dt); giddy.step(g); hints.step(g); }
  // camera: drifts with the lean, jumps on hits
  camX += (me.head.now[0] * .3 - camX) * Math.min(1, real * 7); const s = fx.shake * fx.shake * (set.calm ? .015 : .09), menu = state === 'title' || state === 'wait'; menuA += ((menu ? 1 : 0) - menuA) * Math.min(1, real * 3.5);
  const rise = air.camera(g, real); // the view follows a boxer who is sent up
  const lift = Math.max(0, me.root.scale.y * me.S.head[1] - .95) * 1.1; // a tall boxer must not hide the other one
  cam.position.set(eye.x + camX + (Math.random() - .5) * s, eye.y + lift + (Math.random() - .5) * s, eye.z - fx.zoom * .4); cam.position.y += rise * .5; V.set(look.x + camX * .5, look.y + lift * .35 + rise, look.z); let tip = -camX * .06;
  if (menuA > .002) { // the menu and the locker room look him in the face from close by
    const L = view === 'locker', to = L ? { ...locker.shot, shift: .235 } : room, q = Math.min(1, real * (state === 'title' ? 4 : 0)); for (const k in shot) shot[k] += (to[k] - shot[k]) * q;
    const h = 2 * Math.tan(cam.fov * Math.PI / 360) * shot.d, u = menuA * menuA * (3 - 2 * menuA), sway = L ? 0 : 1; W.set(Math.sin(T * .45) * .32 * sway + (Math.random() - .5) * s * .5, shot.y + .32 + Math.sin(T * .6) * .06 * sway, 1.05 + shot.d - fx.zoom * .2); cam.position.lerp(W, u); W.set(0, shot.y - shot.shift * h, 1.05); V.lerp(W, u); tip *= 1 - u;
  }
  if (view === 'workout') { workout.view(g, cam, V, real); tip = 0; } cam.lookAt(V); cam.rotateZ(tip + hearts.sway(g)); gift.paint(locker); levels.paint(locker); gl.render(scene, cam);
}
store.get('best.rush', 0) > club.stats.rush && (club.stats.rush = store.get('best.rush', 0)); club.prizes(); club.trophies(); club.save(); // things already earned before there was a locker room
meet('chef'); him.root.visible = false; hud.calm = set.calm; document.body.classList.toggle('calm', set.calm); hints.apply(set); resize(); applyDodge(); title(); requestAnimationFrame(frame);
Object.keys(FOES).forEach((n, i) => setTimeout(() => { crew[n] ||= recruit(n); }, 500 + i * 180)); // build the others while the menu is up
if (qs.has('debug')) window.game = { react, g, arena, fight, modes, present, workout, get him() { return him; }, get lesson() { return lesson; },  cam, scene, club, locker, dress, get stage() { return stage; }, get sim() { return sim; }, tilt, gl, get me() { return me; }, tick, get state() { return state; } };
