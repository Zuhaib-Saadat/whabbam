import * as THREE from 'three';
import { Sim, STEP, HEATS } from './sim.js';
import { Gestures } from './gestures.js';
import { Tilt } from './tilt.js';
import { Fighter } from './fighter.js';
import { Arena } from './arena.js';
import { Fx } from './fx.js';
import { hud } from './hud.js';
import { audio } from './audio.js';

const $ = id => document.getElementById(id), qs = new URLSearchParams(location.search);
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('slipslam.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('slipslam.' + k, JSON.stringify(v)); } catch {} } };
const set = { dodge: 'tilt', need: 12, swipe: 26, music: .7, sfx: .8, vibrate: true, ...store.get('set', {}) }, touch = matchMedia('(pointer:coarse)').matches || qs.has('touch');
const buzz = p => { if (touch && set.vibrate) try { navigator.vibrate?.(p); } catch {} };

// ---------------------------------------------------------------- scene
const gl = new THREE.WebGLRenderer({ canvas: $('view'), antialias: true, powerPreference: 'high-performance' }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 1, .1, 60);
const arena = new Arena(scene), me = new Fighter('hero', 1.05, -1), him = new Fighter('chef', -.75, 1), fx = new Fx(scene, cam); scene.add(me.root, him.root);
const eye = new THREE.Vector3(0, 2.95, 4.85), look = new THREE.Vector3(0, 1.5, -.3), V = new THREE.Vector3(), W = new THREE.Vector3(); let camX = 0, menuA = 0;
function resize() { const w = innerWidth, h = innerHeight; gl.setPixelRatio(Math.min(2, devicePixelRatio || 1)); gl.setSize(w, h, false); cam.aspect = w / h; cam.fov = Math.max(46, Math.atan(Math.tan(13.2 * Math.PI / 180) / cam.aspect) * 360 / Math.PI); cam.updateProjectionMatrix(); Object.assign(hands.o, { w, h }); const side = touch && w > h && h < 500; document.body.classList.toggle('sideways', side); if (side && state === 'play') pause(); }
const at = v => { W.copy(v).project(cam); return [(W.x + 1) / 2 * innerWidth, (1 - W.y) / 2 * innerHeight]; };

// ---------------------------------------------------------------- input
let state = 'title', sim = new Sim(1), punch = null, pulse = null, wantTilt = false, sensorAt = 0, askedAt = 0; const tilt = new Tilt(set.need), keys = new Set(), queue = [];
const hands = new Gestures(e => { if (state !== 'play') return; if (e.dodge) pulse = { dir: e.dodge, t: .5 }; else queue.push({ kind: e.punch, hand: e.hand }); }, { swipe: set.swipe });
const byTouch = () => touch && (set.dodge === 'touch' || (wantTilt === false && set.dodge === 'tilt' && askedAt > 0));
function applyDodge() { const t = byTouch(); hands.o.strip = t ? .17 : 0; hands.o.swipe = set.swipe; tilt.need = set.need; hud.touch(t || !touch); $('strip').hidden = !touch; }
function onTilt(e) { if (e.beta == null) return; sensorAt = performance.now(); if (!wantTilt && set.dodge === 'tilt') { wantTilt = true; tilt.reset(); applyDodge(); } /* a sensor that woke up late */ if (state === 'play') tilt.feed(e.alpha, e.beta, e.gamma, sensorAt / 1000); }
// iPhones ask the player first, and only right after a tap
async function askTilt() {
  if (!touch || set.dodge !== 'tilt') { applyDodge(); return; }
  let ok = typeof DeviceOrientationEvent !== 'undefined'; try { if (ok && DeviceOrientationEvent.requestPermission) ok = await DeviceOrientationEvent.requestPermission() === 'granted'; } catch { ok = false; }
  askedAt = performance.now(); wantTilt = ok; if (ok) { removeEventListener('deviceorientation', onTilt); addEventListener('deviceorientation', onTilt); setTimeout(() => { if (sensorAt < askedAt) { wantTilt = false; applyDodge(); if (state === 'play') hud.word('NO TILT', 'SWIPE THE BOTTOM STRIP TO DODGE', '#fff4dc', 2.6); } }, 1500); }
  applyDodge(); if (!ok) hud.word('NO TILT', 'SWIPE THE BOTTOM STRIP TO DODGE', '#fff4dc', 2.6);
}
document.addEventListener('pointerdown', e => { if (state === 'play' && !e.target.closest('button')) { hands.down(e.pointerId, e.clientX, e.clientY, e.timeStamp / 1000); } });
document.addEventListener('pointermove', e => { for (const q of e.getCoalescedEvents?.() || []) hands.move(e.pointerId, q.clientX, q.clientY); hands.move(e.pointerId, e.clientX, e.clientY); });
document.addEventListener('pointerup', e => hands.up(e.pointerId, e.clientX, e.clientY)); document.addEventListener('pointercancel', e => hands.cancel(e.pointerId));
for (const n of ['contextmenu', 'gesturestart', 'dblclick']) document.addEventListener(n, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest?.('#ui')) e.preventDefault(); }, { passive: false });
const KEY = { KeyA: ['jab', 'left'], KeyD: ['jab', 'right'], KeyQ: ['hook', 'left'], KeyE: ['hook', 'right'], KeyW: ['upper'], KeyS: ['body'] }, LEAN = { ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'duck' };
addEventListener('keydown', e => { if (e.repeat) return; if (e.code === 'Escape' || e.code === 'KeyP') return state === 'play' ? pause() : state === 'pause' ? resume() : 0; if (state !== 'play') { if ((e.code === 'Enter' || e.code === 'Space') && e.target.tagName !== 'BUTTON') $('go')?.click(); return; } const k = KEY[e.code]; if (k) queue.push({ kind: k[0], hand: k[1] || (sim.p.last === 'left' ? 'right' : 'left') }); if (LEAN[e.code]) { keys.add(e.code); e.preventDefault(); } });
addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => { keys.clear(); hands.clear(); });
const leaning = () => { const k = [...keys].at(-1); return k ? LEAN[k] : pulse ? pulse.dir : byTouch() ? null : tilt.dir; };

// ---------------------------------------------------------------- what the rules report
let freeze = 0, slow = 0, slowTo = .3, joy = .2; const words = ['', '', 'NICE!', 'SHARP!', 'SLICK!', 'FIERCE!', 'SAVAGE!', 'BRUTAL!', 'UNREAL!', 'INSANE!', 'LEGEND!'];
const COL = { jab: '#ffd23f', body: '#3ddbb4', hook: '#ff9f1c', upper: '#ff4b4b' }, SIZE = { jab: .42, body: .55, hook: .7, upper: .9 };
function react(e) {
  switch (e.type) {
    case 'punch': audio.sfx('punch', e.kind); break;
    case 'hit': {
      const high = e.zone === 'high'; him.world(high ? him.head : him.torso, V); V.z += high ? .5 : .62; if (!high) V.y -= .02; const k = e.kind, s = e.hand === 'left' ? -1 : 1; if (k === 'hook') V.x += s * .3; if (k === 'upper') V.y -= .3;
      fx.pop(V, SIZE[k] * (e.counter ? 1.35 : 1), e.counter ? '#ff4bd8' : COL[k]); fx.spray(V, { jab: 5, body: 8, hook: 12, upper: 20 }[k], [COL[k], '#fff', '#9be8ff'], { jab: 2.4, body: 3, hook: 3.8, upper: 4.6 }[k]); if (k !== 'jab') fx.wave(V, SIZE[k] * 1.3, '#fff');
      him.flinch(k, e.hand, e.counter ? 1.4 : 1); freeze = Math.max(freeze, { jab: .025, body: .045, hook: .06, upper: .09 }[k]); fx.shake = Math.max(fx.shake, { jab: .1, body: .25, hook: .4, upper: .6 }[k]); fx.zoom = { jab: .1, body: .2, hook: .35, upper: .6 }[k];
      const [x, y] = at(V); hud.pop(x + s * 46, y - 34, (e.counter ? 'COUNTER ' : '') + '+' + e.pts, COL[k], { jab: 25, body: 28, hook: 32, upper: 38 }[k]); hud.bump({ jab: .35, body: .5, hook: .7, upper: 1 }[k]); audio.sfx('hit', e); buzz({ jab: 8, body: 14, hook: 20, upper: 32 }[k]); break;
    }
    case 'block': him.block(e.hand); him.world(him.gloves[e.hand === 'left' ? 'left' : 'right'], V); fx.pop(V, .22, '#c9b8e8'); audio.sfx('block'); { const [x, y] = at(V); hud.pop(x, y - 30, e.guard === 'high' ? 'HIT LOW!' : 'HIT HIGH!', '#d9ccf0', 23); } break;
    case 'wind': him.t0 = 0; audio.sfx('wind', e.atk.kind); break;
    case 'cue': audio.sfx('cue', e.atk.beats[0] === 'duck' ? 'hook' : e.atk.kind); buzz(12); break;
    case 'strike': audio.sfx('strike'); break;
    case 'lean': audio.sfx('lean'); break;
    case 'dodge': me.world(me.head, V); V.y += .5; { const [x, y] = at(V); hud.pop(x, y, (e.perfect ? 'PERFECT +' : 'DODGE +') + e.pts, e.perfect ? '#3ddbb4' : '#fff4dc', e.perfect ? 36 : 26); } if (e.perfect) { slow = .55; slowTo = .28; fx.wave(V, 1.3, '#3ddbb4'); hud.flash('#3ddbb4', .55); audio.sfx('perfect'); buzz([10, 20, 10]); joy = .5; } else audio.sfx('dodge'); hud.bump(.6); break;
    case 'hurt': me.head.kick([0, .4, 3.4], [12, 0, e.atk.hand === 'left' ? -8 : 8], [2, -2, 2]); me.torso.kick([0, 0, 2.6]); me.world(me.head, V); fx.pop(V, .75, '#ff4b4b'); fx.spray(V, 14, ['#ff4b4b', '#ffd23f', '#fff'], 3.2); freeze = .1; fx.shake = 1; hud.hurt(e.hp); audio.sfx('hurt'); buzz([40, 30, 60]); if (e.chain > 3) { hud.lost(); audio.sfx('streakLost'); hud.pop(innerWidth / 2, innerHeight * .3, e.chain + ' STREAK LOST', '#ff8a9a', 28); } break;
    case 'multUp': hud.multUp(); audio.sfx('multUp', e.mult); hud.word('X' + e.mult, words[e.mult], ['#ffd23f', '#3ddbb4', '#ff9f1c', '#ff4b4b', '#ff4bd8'][e.mult % 5], .85); audio.heat = sim.heat; audio.sfx('cheer', .5); joy = .6; break;
    case 'dizzy': hud.word('DIZZY!', 'LET HIM HAVE IT', '#ff4bd8', .9); audio.sfx('dizzy'); joy = .7; break;
    case 'ko': freeze = .16; slow = 1; slowTo = .22; fx.shake = 1.3; fx.zoom = 1.2; hud.word('K.O.!', '+' + e.pts, '#ff4b4b', 1.9); audio.sfx('ko'); audio.sfx('cheer', 1.4); buzz([60, 40, 120]); joy = 1; him.world(him.head, V); fx.pop(V, 1.25, '#ffd23f'); fx.wave(V, 3, '#fff'); fx.spray(V, 40, ['#ffd23f', '#ff4b4b', '#fff', '#3ddbb4'], 5.5, 2.5); break;
    case 'enter': if (state === 'play') hud.word(sim.round > 1 ? 'ROUND ' + sim.round : 'FIGHT!', sim.foe.d.line, '#ffd23f', 1.2); break;
    case 'bell': audio.sfx('bell'); break;
    case 'dead': audio.sfx('over'); audio.play(false); slow = 1.2; slowTo = .3; setTimeout(over, 1500); break;
  }
  if (e.type === 'hurt') audio.heat = 0;
}
him.onLand = () => { V.set(0, .05, -.75); fx.wave(V, 2.4, '#fff4dc', true); fx.shake = Math.max(fx.shake, .7); if (state === 'play') { audio.sfx('land'); buzz(30); } me.torso.kick([0, 1.2, 0]); };
him.onTwinkle = v => { fx.pop(v, 1.1, '#fff'); audio.sfx('twinkle'); };

// ---------------------------------------------------------------- menus
const ui = $('ui'), best = () => store.get('best', 0); const show = (html, dim) => { ui.className = 'on' + (dim ? ' dim' : ''); ui.innerHTML = html; ui.scrollTop = 0; }, hide = () => { ui.className = ''; ui.textContent = ''; }; const on = (id, f) => $(id)?.addEventListener('click', () => { audio.start(); audio.sfx('ui'); f(); });
function title() {
  state = 'title'; hud.show(false); sim = new Sim(Date.now() % 1e6); sim.foe.landed = false; sim.events = []; audio.play(false);
  const D = touch ? [['TAP', 'jab'], ['SWIPE UP', 'uppercut'], ['SWIPE SIDE', 'hook'], ['SWIPE DOWN', 'body blow'], set.dodge === 'tilt' ? ['TILT SIDE', 'slip'] : ['STRIP: SIDE', 'slip'], set.dodge === 'tilt' ? ['TIP FORWARD', 'duck'] : ['STRIP: DOWN', 'duck']] : [['A  D', 'jab'], ['W', 'uppercut'], ['Q  E', 'hook'], ['S', 'body blow'], ['LEFT RIGHT', 'slip'], ['DOWN', 'duck']];
  show(`<h1><span>SLIP</span><span>SLAM</span></h1><div class="how">${D.map(([a, b]) => `<div><b>${a}</b>${b}</div>`).join('')}</div>${best() ? `<p class="note">Your best: ${best().toLocaleString('en-US')}</p>` : ''}<button class="btn main" id="go">FIGHT!</button><button class="btn" id="opts">Settings</button>`); on('go', fight); on('opts', () => options(title)); window.checkUpdate?.();
}
async function fight() {
  audio.start(); hide(); state = 'wait'; await askTilt(); tilt.reset(); sim = new Sim((Date.now() ^ performance.now() * 1000) >>> 0); hud.reset(sim); hud.show(true); audio.heat = 0; audio.play(true); queue.length = 0; pulse = null; acc = 0; freeze = slow = 0; me.settle(); state = 'play'; resize();
}
function pause() { if (state !== 'play') return; state = 'pause'; audio.suspend(); hands.clear(); show(`<h2>PAUSED</h2><button class="btn main" id="go">KEEP FIGHTING</button><button class="btn" id="opts">Settings</button><button class="btn" id="quit">Leave the fight</button><p class="note">Hold the phone the way you like. That becomes the new middle.</p>`, true); on('go', resume); on('opts', () => options(() => { state = 'play'; pause(); })); on('quit', title); }
async function resume() { hide(); audio.resume(); await askTilt(); tilt.reset(); state = 'play'; resize(); }
function options(back) {
  const seg = (k, l) => `<div class="seg" role="group">${l.map(([v, n]) => `<button data-k="${k}" data-v='${JSON.stringify(v)}' class="${set[k] === v ? 'on' : ''}">${n}</button>`).join('')}</div>`, row = (n, s) => `<div class="row"><span>${n}</span>${s}</div>`;
  show(`<h2>SETTINGS</h2>${touch ? row('Dodge by', seg('dodge', [['tilt', 'Tilting'], ['touch', 'Swiping']])) + row('Tilt needed', seg('need', [[8, 'Small'], [12, 'Normal'], [17, 'Big']])) + row('Swipe length', seg('swipe', [[18, 'Short'], [26, 'Normal'], [38, 'Long']])) + row('Vibration', seg('vibrate', [[true, 'On'], [false, 'Off']])) : ''}${row('Music', seg('music', [[0, 'Off'], [.35, 'Low'], [.7, 'High']]))}${row('Sounds', seg('sfx', [[0, 'Off'], [.4, 'Low'], [.8, 'High']]))}<button class="btn" id="back">Done</button>`, true);
  ui.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { set[b.dataset.k] = JSON.parse(b.dataset.v); store.set('set', set); b.parentNode.querySelectorAll('button').forEach(x => x.className = x === b ? 'on' : ''); audio.start(); audio.volume(set); audio.sfx('ui'); applyDodge(); }); on('back', back);
}
function over() {
  if (state !== 'play') return; state = 'over'; hud.show(false); const top = sim.score > best(); if (top) store.set('best', sim.score);
  show(`<h2>${top ? 'NEW BEST!' : 'KNOCKED OUT'}</h2><div class="big">${sim.score.toLocaleString('en-US')}</div>${top ? '' : `<p class="note">Your best: ${best().toLocaleString('en-US')}</p>`}<div class="stats"><div><b>${sim.kos}</b>knockouts</div><div><b>${sim.bestChain}</b>best streak</div><div><b>${sim.dodges}</b>dodges</div><div><b>${sim.perfects}</b>perfect dodges</div></div><button class="btn main" id="go">AGAIN!</button><button class="btn" id="quit">Main menu</button>`, true); on('go', fight); on('quit', title);
}
$('pause').addEventListener('click', pause); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }); addEventListener('resize', resize); window.gameBusy = () => state === 'play' || state === 'pause';

// ---------------------------------------------------------------- loop
let then = performance.now(), acc = 0, T = 0, fps = 60; const dbg = qs.has('debug') && document.body.appendChild(Object.assign(document.createElement('div'), { id: 'dbg' }));
function frame(now) {
  requestAnimationFrame(frame); const real = Math.min(.05, (now - then) / 1000); then = now; if (window.gameHold) return; tick(real); if (dbg) { fps += (1 / Math.max(.001, real) - fps) * .05; dbg.textContent = `${fps.toFixed(0)} fps  ${gl.info.render.calls} draws  ${(gl.info.render.triangles / 1000).toFixed(0)}k tris\nside ${tilt.side.toFixed(1)} pitch ${tilt.pitch.toFixed(1)} ${tilt.dir || ''}\n${sim.foe.state} ${sim.foe.guard}`; }
}
function tick(real) {
  T += real; let dt = real; if (pulse && (pulse.t -= real) <= 0) pulse = null;
  if (freeze > 0) { freeze -= real; dt = real * .04; } else if (slow > 0) { slow -= real; dt = real * (slow > .15 ? slowTo : slowTo + (1 - slowTo) * (1 - slow / .15)); }
  if (state === 'pause') dt = 0;
  if (state === 'play') { acc += dt; while (acc >= STEP) { acc -= STEP; sim.step(STEP, { punch: queue.shift(), lean: leaning() }); } const ev = sim.events; sim.events = []; ev.forEach(react); }
  else if (state !== 'pause' && state !== 'over') { sim.foe.state = 'idle'; sim.foe.guard = Math.sin(T * .8) > 0 ? 'high' : 'low'; sim.foe.t = 0; } // both bounce on the spot behind the menu
  if (dt > 0) { him.foe(sim, dt); me.aimX = him.head.now[0]; me.aimY = him.head.now[1]; me.hero(sim, dt); arena.dizzy(sim.foe.state === 'dizzy' ? him.world(him.head, V) : null, T); }
  joy += (.15 + sim.heat * .1 - joy) * Math.min(1, real * .8); arena.step(T, real, joy); fx.step(dt || 0); if (state === 'play') hud.step(sim, real, tilt, true);
  // camera: drifts with the lean, jumps on hits
  camX += (me.head.now[0] * .3 - camX) * Math.min(1, real * 7); const s = fx.shake * fx.shake * .09, menu = state === 'title' || state === 'wait'; menuA += ((menu ? 1 : 0) - menuA) * Math.min(1, real * 3.5);
  cam.position.set(eye.x + camX + (Math.random() - .5) * s + Math.sin(T * .5) * .5 * menuA, eye.y + (Math.random() - .5) * s - .5 * menuA, eye.z - fx.zoom * .4 - .1 * menuA); V.set(look.x + camX * .5, look.y - .85 * menuA, look.z); cam.lookAt(V); cam.rotateZ(-camX * .06); gl.render(scene, cam);
}
resize(); applyDodge(); title(); requestAnimationFrame(frame);
if (qs.has('debug')) window.game = { cam, scene, get sim() { return sim; }, tilt, gl, me, him, tick, get state() { return state; } };
