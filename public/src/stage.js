// The little show behind the main menu: the player's own boxer shadowboxes, dances, dodges, gets ambushed and shows how a WHABBAM! is done.
import * as THREE from 'three';
import { Sim, STEP, PUNCH } from './sim.js';
import { FOES } from './foes.js';
import { ease, clamp } from './motion.js';
import { LAND, shown, still, boom, aside } from './brand.js';
const V = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), BOX = [[.25, 'jab', 'left'], [.6, 'jab', 'right'], [.95, 'jab', 'left'], [1.45, 'hook', 'right'], [2.15, 'upper', 'left']], names = Object.keys(FOES), LEN = { launch: 9.6, ambush: 6.2, box: 3, dance: 4, dodge: 3.3 }, TURN = .94, LOW = .85; // LOW: he flies a little lower than in a fight, or the name would hide him
export class Stage {
  constructor(g) { this.g = g; this.bag = ['ambush', 'launch']; /* the best one first */ this.last = ''; this.pokes = 0; this.sim = g.sim(); this.go('hello', 2.9); } // g: ways to reach the boxers, effects and sounds
  go(act, len) { this.act = act; this.t = 0; this.len = len; this.n = 0; const me = this.g.me(), r = me.root.rotation; r.y = (r.y % 6.2832 + 6.2832) % 6.2832; me.face = Math.PI; me.root.position.set(0, 0, 1.05); if (act !== 'ambush') this.g.hide(); this.g.ball(false); const p = this.g.sim().p; p.punch = null; p.lean = null; if (this.bout) aside(false); this.bout = null; }
  next() {
    if (this.act !== 'idle') return this.go('idle', 1.8 + Math.random() * 1.4);
    if (!this.bag.length) this.bag = Object.keys(LEN).sort(() => Math.random() - .5); const a = this.bag.pop(); this.go(a, LEN[a]); if (a === 'launch') return this.challenge();
    if (a === 'ambush') { this.g.meet(this.pick()); this.side = Math.random() < .5 ? -1 : 1; this.g.him().root.position.set(this.side * .62, 0, -1.7); /* beside him and further back, so that both can be seen */ Object.assign(this.g.sim().foe, { state: 'enter', t: 0, landed: false, atk: null, flinch: 0, guard: 'high' }); }
  }
  pick() { let n = this.last ? names[Math.floor(Math.random() * names.length)] : 'roo'; while (n === this.last) n = names[Math.floor(Math.random() * names.length)]; return this.last = n; }
  // The big one, played by the real rules: somebody throws a hook, your boxer ducks at the last moment, WHABBAM!, three hits in the air and down he goes.
  // It has rules of its own (bout), so that nothing of it is left behind in the game's when somebody presses FIGHT! halfway.
  challenge() {
    const name = this.pick(), g = this.g, b = this.bout = new Sim(Math.floor(Math.random() * 1e6), { foe: name, safe: true }); b.foe.hp = b.foe.max = 999; b.events = []; g.meet(name); this.acc = this.stop = this.slow = this.over = this.sink = 0; this.gone = false; this.side = Math.random() < .5 ? -1 : 1;
    const c = g.fx.camera; this.at = clamp(c.position.z - Math.max(3.1, 1.3 / c.aspect) * Math.max(1, g.him().root.scale.x) / Math.tan(c.fov * Math.PI / 360), -2.1, -.3); aside(true); // as close as both of them still fit on the screen; the name makes room for the one who flies
  }
  // Both stand turned to the side, so that you see one hit the other. The opponent's root is never turned, only his body, which every pose resets.
  face(F, along, yaw) { F.root.position.set(this.side * .2 - Math.sin(yaw) * along, 0, this.at - Math.cos(yaw) * along); if (F.front < 0) return; Q.setFromAxisAngle(UP, yaw); F.body.quaternion.premultiply(Q); F.body.position.applyQuaternion(Q); }
  fight(real) {
    const g = this.g, me = g.me(), him = g.him(), b = this.bout, f = b.foe, p = b.p, yaw = this.side * TURN, down = f.state === 'down'; let dt = real; if (this.stop > 0) { this.stop -= real; dt = real * .05; } else if (this.slow > 0) { this.slow -= real; dt = real * .3; }
    for (this.acc += dt; this.acc >= STEP; this.acc -= STEP) { // what a good player would do
      const inp = {}, w = f.atk; if (f.state === 'idle' && b.t > 1.7) b.wind({ kind: 'hook', hand: this.side < 0 ? 'left' : 'right', wind: 1 }); if (w && ((f.state === 'wind' && f.t > w.T - .04) || f.state === 'strike') || (p.opening && p.opening.t < .2)) inp.lean = 'duck';
      else if (p.opening && !p.punch) inp.punch = { kind: 'upper', hand: 'right' }; else if (b.prompt?.id === 'juggle' && b.prompt.open && !b.prompt.wait && !p.punch) inp.punch = { kind: ['jab', 'jab', 'hook'][f.air.n] || 'upper', hand: f.air.n % 2 ? 'right' : 'left' };
      const was = f.t; b.step(STEP, inp); for (const e of b.events) this.hear(e); b.events = []; if (f.state === 'down') { f.len = 99; if (f.t > .95) f.t -= .24; /* stays down */ if (was < .22 && f.t >= .22) { V.copy(him.root.position); V.y = .05; g.fx.wave(V, 2.6, '#fff4dc', true); g.fx.spray(V, 18, ['#fff4dc', '#ffd23f'], 3.4, 2.2); g.fx.shake = Math.max(g.fx.shake, .8); g.joy(1); } }
    }
    if (down) this.over += dt; const t = b.t, over = this.over - .75, out = ease(clamp(over / .5)), go = ease(clamp((t - 1.25) / .45)) * (1 - out);
    // the poses count on both standing where they do in a fight, so that is where they strike them; only then are they put where you see them
    him.root.position.set(0, 0, -.75); him.foe(b, dt); { const k = him.S.scale || 1; me.aimX = him.head.now[0] * k; me.aimY = (him.head.now[1] + him.body.position.y) * k; } this.sink += (b.height * (1 - LOW) - this.sink) * Math.min(1, dt * 14); him.body.position.y -= this.sink; this.face(him, .9, yaw);
    if (t < .6) me.show('idle', t, dt); else if (t < 1.25) me.show('shock', t - .6, dt); else if (!out) { const y = me.root.rotation.y; me.root.position.set(0, 0, 1.05); me.root.rotation.y = me.face = 0; me.hero(b, dt); me.root.rotation.y = y; me.face = yaw; me.turn(dt); } else { me.face = this.side * Math.PI; me.show(g.look().dance, over, dt, { out: Math.min(1, over / .25, (this.len - this.t) / .3) }); }
    if (t >= 1.25 && this.side < 0 && me.root.rotation.y > Math.PI / 2 && go && !out) me.root.rotation.y -= Math.PI * 2; /* the short way round */ this.face(me, -.9, yaw); V.set(0, 0, 1.05); me.root.position.lerpVectors(V, me.root.position, go); if (go && go < 1) me.body.position.y += Math.sin(go * Math.PI) * .3;
    if (down && this.len - this.t < .3 && !this.gone) { this.gone = true; him.world(him.torso, V); g.fx.pop(V, .8, '#fff4dc'); g.fx.spray(V, 16, ['#fff4dc', '#c9b8e8'], 2); g.hide(); }
    return over > 0 && !this.gone ? him.world(him.head, V) : null;
  }
  hear(e) { // the effects of a fight, without its sounds and words: this is only the menu
    const g = this.g, him = g.him(), me = g.me(), fx = g.fx;
    if (e.type === 'dodge') { this.slow = .5; me.world(me.head, V); V.y += .3; fx.wave(V, 1.2, '#3ddbb4'); fx.spray(V, 8, ['#3ddbb4', '#fff'], 2.4); }
    else if (e.type === 'combo' || e.type === 'juggle') {
      const n = e.n || 0; him.world(n ? him.torso : him.head, V); V.z += .4; fx.pop(V, n ? .5 : .75, n ? '#ffd23f' : '#ff4bd8'); fx.wave(V, n ? 1.4 : 2.2, '#fff'); fx.spray(V, n ? 16 : 34, ['#ff4bd8', '#ffd23f', '#fff', '#3ddbb4'], 4.4, 2.2); fx.shake = Math.max(fx.shake, e.last ? 1 : n ? .5 : .9); this.stop = n ? .07 : .15; boom(n ? .45 : 1); g.joy(n ? .7 : 1); if (e.last) this.len = this.t + 4;
    }
  }
  poke() { // tapping your boxer
    if (this.act === 'ambush' || this.act === 'launch') return; const me = this.g.me(); this.pokes++; this.g.sfx('hit', { kind: 'body', chain: this.pokes }); if (this.pokes % 6 === 0) { this.go('dizzy', 2.4); this.g.sfx('dizzy'); } else this.go('poke', .8);
    me.torso.kick([0, -1.5, -2], [0, 0, 0], [6, -7, 6]); me.head.kick([0, 3, -1], [(Math.random() - .5) * 14, 0, (Math.random() - .5) * 16], [2, -3, 2]); me.world(me.torso, V); this.g.fx.spray(V, 14, ['#ffd23f', '#fff', '#3ddbb4'], 3); this.g.fx.wave(V, .9, '#fff');
  }
  step(dt) {
    const g = this.g, me = g.me(), sim = g.sim(), p = sim.p, f = sim.foe, was = this.t; if (sim !== this.sim) { this.sim = sim; const fresh = performance.now() - shown < 900; this.hit = !fresh; this.go(fresh ? 'hello' : 'idle', fresh ? 2.9 : 1.6); return null; } /* back from a fight or another page */ this.t += dt; const t = this.t, at = s => was < s && t >= s; let stars = null;
    const edge = Math.min(1, t / .25, Math.max(0, this.len - t) / .3);
    if (!this.hit && performance.now() - shown > LAND * 1000) { this.hit = true; if (!still() && performance.now() - shown < LAND * 1000 + 700) { g.fx.shake = Math.max(g.fx.shake, .55); g.sfx('smash'); me.head.kick([0, -4.5, 0], [5, 0, 0], [5, -7, 5]); me.torso.kick([0, -2, 0], [0, 0, 0], [4, -5, 4]); } } // the name lands on his head
    if (this.act === 'launch') stars = this.fight(dt);
    else if (this.act === 'dance' || (this.act === 'hello' && t > 1.1)) { me.show(this.act === 'hello' ? 'hop' : g.look().dance, this.act === 'hello' ? t - 1.1 : t, dt, { out: this.act === 'hello' ? Math.min(1, (t - 1.1) / .25, (this.len - t) / .3) : edge }); g.joy(.8); if (Math.floor(t * 2.5) !== Math.floor(was * 2.5)) { V.set((Math.random() - .5) * 1.8, 2.3, 1.1); g.fx.spray(V, 9, ['#ffd23f', '#ff5fae', '#3ddbb4', '#4fb6ff', '#fff'], 1.3, .4); } }
    else if (this.act === 'box') {
      for (const [s, kind, hand] of BOX) if (at(s)) { p.punch = { kind, hand, t: 0, n: 0 }; }
      if (p.punch) { const d = PUNCH[p.punch.kind], b = p.punch.t; p.punch.t += dt; if (b < d.hit && p.punch.t >= d.hit) { me.world(me.gloves[p.punch.hand], V); V.z += .1; g.fx.pop(V, p.punch.kind === 'upper' ? .5 : .26, p.punch.kind === 'upper' ? '#ff4b4b' : '#ffd23f'); if (p.punch.kind === 'upper') { g.fx.spray(V, 22, ['#ff4b4b', '#ffd23f', '#fff'], 3); g.fx.shake = Math.max(g.fx.shake, .5); g.joy(.7); } } if (p.punch.t >= d.len) p.punch = null; }
      me.aimX = 0; me.aimY = 1.2; me.hero(sim, dt);
    } else if (this.act === 'dodge') { // somebody in the crowd throws things
      const k = Math.floor(t / 1), u = t % 1, way = ['left', 'right', 'duck'][k]; p.lean = way && u > .1 && u < .7 ? way : null; p.leanT = 0; g.ball(k < 3 && u < .75, u / .55, k); me.aimX = 0; me.aimY = 1.6; me.hero(sim, dt); me.root.position.x = me.head.now[0] * .4; if (at(3)) g.joy(.8);
    } else if (this.act === 'ambush') {
      f.t += dt; { const k = Math.max(0, Math.min(1, (t - 2.05) / .45, (3.75 - t) / .4)), e = k * k * (3 - 2 * k); me.root.position.set(this.side * .55 * e, 0, 1.05 - 1.45 * e); } // runs at him and back
      if (at(.6)) { g.fx.shake = Math.max(g.fx.shake, .6); } if (at(1.2)) Object.assign(f, { state: 'gloat', t: 0 }); if (at(2.05)) me.face = 0;
      if (at(2.5)) p.punch = { kind: 'upper', hand: 'right', t: 0, n: 0 };
      if (p.punch) { p.punch.t += dt; if (f.state !== 'ko' && p.punch.t >= PUNCH.upper.hit) { Object.assign(f, { state: 'ko', t: 0, by: 'upper', side: 'right' }); g.him().world(g.him().head, V); g.fx.pop(V, 1.2, '#ffd23f'); g.fx.spray(V, 34, ['#ffd23f', '#ff4b4b', '#fff', '#3ddbb4'], 5, 2.4); g.fx.wave(V, 2.4, '#fff'); g.fx.shake = 1; g.joy(1); } if (p.punch.t >= PUNCH.upper.len) p.punch = null; }
      if (at(3.5)) me.face = Math.PI; g.him().foe(sim, dt);
      if (t < .65) me.show('idle', t, dt); else if (t < 2.05) me.show('shock', t - .65, dt); else if (t < 3.7) { me.aimX = 0; me.aimY = g.him().S.head[1]; me.hero(sim, dt); } else me.show(g.look().dance, t - 3.7, dt, { out: Math.min(1, (t - 3.7) / .25, (this.len - t) / .3) });
    } else if (this.act === 'dizzy') { me.show('idle', t * 4, dt, { mood: 'dizzy' }); stars = me.world(me.head, V); }
    else if (this.act === 'poke') me.show('shock', Math.max(.35, t), dt, { mood: 'ouch' }); else me.show('idle', t, dt);
    if (t >= this.len) this.next(); return stars;
  }
}
