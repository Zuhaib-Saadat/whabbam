// The little show behind the main menu: the player's own boxer shadowboxes, dances, dodges and gets ambushed.
import * as THREE from 'three';
import { PUNCH } from './sim.js';
import { FOES } from './foes.js';
const V = new THREE.Vector3(), BOX = [[.25, 'jab', 'left'], [.6, 'jab', 'right'], [.95, 'jab', 'left'], [1.45, 'hook', 'right'], [2.15, 'upper', 'left']], names = Object.keys(FOES);
export class Stage {
  constructor(g) { this.g = g; this.bag = []; this.last = ''; this.pokes = 0; this.go('hello', 2.6); } // g: ways to reach the boxers, effects and sounds
  go(act, len) { this.act = act; this.t = 0; this.len = len; this.n = 0; this.g.me().face = Math.PI; this.g.me().root.position.set(0, 0, 1.05); if (act !== 'ambush') this.g.hide(); this.g.ball(false); const p = this.g.sim().p; p.punch = null; p.lean = null; }
  next() {
    if (this.act !== 'idle') return this.go('idle', 1.8 + Math.random() * 1.4);
    if (!this.bag.length) this.bag = ['ambush', 'box', 'dance', 'dodge'].sort(() => Math.random() - .5); const a = this.bag.pop(); this.go(a, { ambush: 6.2, box: 3, dance: 4, dodge: 3.3 }[a]);
    if (a === 'ambush') { let n; do n = names[Math.floor(Math.random() * names.length)]; while (n === this.last); this.last = n; this.g.meet(n); this.side = Math.random() < .5 ? -1 : 1; this.g.him().root.position.set(this.side * .62, 0, -1.7); /* beside him and further back, so that both can be seen */ Object.assign(this.g.sim().foe, { state: 'enter', t: 0, landed: false, atk: null, flinch: 0, guard: 'high' }); }
  }
  poke() { // tapping your boxer
    if (this.act === 'ambush') return; const me = this.g.me(); this.pokes++; this.g.sfx('hit', { kind: 'body', chain: this.pokes }); if (this.pokes % 6 === 0) { this.go('dizzy', 2.4); this.g.sfx('dizzy'); } else this.go('poke', .8);
    me.torso.kick([0, -1.5, -2], [0, 0, 0], [6, -7, 6]); me.head.kick([0, 3, -1], [(Math.random() - .5) * 14, 0, (Math.random() - .5) * 16], [2, -3, 2]); me.world(me.torso, V); this.g.fx.spray(V, 14, ['#ffd23f', '#fff', '#3ddbb4'], 3); this.g.fx.wave(V, .9, '#fff');
  }
  step(dt) {
    const g = this.g, me = g.me(), sim = g.sim(), p = sim.p, f = sim.foe, was = this.t; this.t += dt; const t = this.t, at = s => was < s && t >= s; let stars = null;
    const edge = Math.min(1, t / .25, Math.max(0, this.len - t) / .3);
    if (this.act === 'dance' || this.act === 'hello') { me.show(this.act === 'hello' ? 'hop' : g.look().dance, t, dt, { out: edge }); g.joy(.8); if (Math.floor(t * 2.5) !== Math.floor(was * 2.5)) { V.set((Math.random() - .5) * 1.8, 2.3, 1.1); g.fx.spray(V, 9, ['#ffd23f', '#ff5fae', '#3ddbb4', '#4fb6ff', '#fff'], 1.3, .4); } }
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
