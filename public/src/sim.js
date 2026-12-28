// Pure fight rules: no drawing, no browser APIs. Runs in Node for the tests.
import { FOES } from './foes.js';

export const STEP = 1 / 120;
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// hit: when the glove lands, len: when the next punch may start
export const PUNCH = {
  jab: { hit: .06, len: .17, pts: 50, dmg: 1, zone: 'high' },
  body: { hit: .10, len: .27, pts: 75, dmg: 1.4, zone: 'low' },
  hook: { hit: .12, len: .31, pts: 100, dmg: 1.8, zone: 'high' },
  upper: { hit: .15, len: .42, pts: 150, dmg: 2.6, zone: 'high' },
};
export const PTS = { dodge: 100, perfect: 250, ko: 1000, boss: 3000 };
// ACTIVE: how long a lean protects. PERFECT: leaning this late is a perfect dodge. GRACE: forgives a lean that starts just after the glove lands.
export const DODGE = { ACTIVE: .75, PERFECT: .2, GRACE: .06, REST: .1 };
export const HP = 5, STREAK_STEP = 4, STRIKE = .13;
// What beats each attack. An overhead comes down on one side, so only the other side is safe.
export const beats = a => a.kind === 'hook' ? ['duck'] : a.kind === 'upper' ? ['left', 'right'] : a.kind === 'overhead' ? [a.safe] : ['left', 'right', 'duck'];
export const HEATS = ['CALM', 'WARM', 'HOT', 'FIERCE', 'INFERNO', 'DEMON'];

export class Sim {
  constructor(seed = 1, opts = {}) {
    this.rand = rng(seed); this.opts = opts; this.events = []; this.t = 0;
    this.score = 0; this.chain = 0; this.bestChain = 0; this.kos = 0; this.hits = 0; this.dodges = 0; this.perfects = 0; this.round = 0;
    this.p = { hp: opts.hp || HP, punch: null, next: null, lean: null, leanT: 0, rest: 0, hurt: 0, inv: 0, counter: 0, dead: false, deadT: 0, last: 'right' };
    this.newFoe();
  }
  get mult() { return Math.min(10, 1 + Math.floor(this.chain / STREAK_STEP)); }
  get heat() { return Math.floor(this.mult / 2); }
  // opponents quicken with the streak and, more slowly, with every knockout
  get pace() { return 1 + .07 * this.heat + .04 * Math.min(8, this.round - 1); }
  // seconds between the arrow and the glove landing
  get lead() { return Math.max(.5, .72 / (1 + .06 * this.heat + .02 * Math.min(8, this.round - 1))); }
  emit(type, data) { this.events.push({ type, ...data }); }

  newFoe() {
    const name = this.opts.foe || Object.keys(FOES)[0], d = FOES[name]; this.round++;
    const hp = d.hp * (1 + .15 * (this.round - 1));
    this.foe = { name, d, hp, max: hp, state: 'enter', t: 0, guard: 'high', guardHits: 0, blocked: 0, daze: 0, wait: 1.2, queue: [], atk: null, flinch: 0 };
    this.emit('enter', { name });
  }
  go(state, data) { Object.assign(this.foe, { state, t: 0 }, data); }

  // inp: { punch: { kind, hand } for this step only, lean: 'left' | 'right' | 'duck' | null for as long as it is held }
  step(dt, inp = {}) {
    const p = this.p; this.t += dt;
    if (p.dead) { p.deadT += dt; return; }
    for (const k of ['hurt', 'inv', 'counter', 'rest']) p[k] = Math.max(0, p[k] - dt);
    this.lean(dt, inp.lean || null); this.punch(dt, inp.punch); this.fight(dt);
  }

  lean(dt, want) {
    const p = this.p;
    if (p.lean) {
      p.leanT += dt;
      if (want !== p.lean) { p.lean = null; p.rest = DODGE.REST; } // straighten up first, then lean again
    } else if (want && !p.rest && !p.hurt) { p.lean = want; p.leanT = 0; this.emit('lean', { dir: want }); }
  }
  get safeLean() { return this.p.lean && this.p.leanT < DODGE.ACTIVE ? this.p.lean : null; }

  punch(dt, want) {
    const p = this.p;
    if (want) p.next = { ...want, keep: .22 };
    if (p.next && (p.next.keep -= dt) <= 0) p.next = null;
    if (p.punch) {
      p.punch.t += dt; const d = PUNCH[p.punch.kind];
      if (!p.punch.done && p.punch.t >= d.hit) { p.punch.done = true; this.land(p.punch, d); }
      if (p.punch.t >= d.len) p.punch = null;
    }
    if (!p.punch && p.next && !p.hurt) { p.punch = { kind: p.next.kind, hand: p.next.hand, t: 0, done: false }; p.last = p.next.hand; p.next = null; this.emit('punch', { kind: p.punch.kind, hand: p.punch.hand }); }
  }

  land(q, d) {
    const f = this.foe, p = this.p;
    if (f.state === 'enter' || f.state === 'ko') return this.emit('whiff', q);
    const open = f.state !== 'idle', clean = open || (f.guard === 'high' ? d.zone === 'low' : d.zone === 'high');
    if (!clean) {
      f.blocked++; this.emit('block', { kind: q.kind, hand: q.hand, guard: f.guard });
      if (f.blocked >= 3) { f.blocked = 0; f.queue = []; this.wind({ kind: 'straight', hand: this.rand() < .5 ? 'left' : 'right', wind: .62, counter: true }); }
      return;
    }
    const counter = p.counter > 0;
    f.blocked = 0; f.flinch = .18; f.hp -= d.dmg * (counter ? 1.5 : 1); f.daze += d.dmg; this.hits++;
    if (!open && ++f.guardHits >= (f.guard === 'high' ? 2 : 3)) { f.guardHits = 0; f.guard = f.guard === 'high' ? 'low' : 'high'; this.emit('guard', { guard: f.guard }); }
    this.gain(d.pts * (counter ? 2 : 1), 'hit', { kind: q.kind, hand: q.hand, zone: d.zone, counter });
    if (f.hp <= 0) {
      this.kos++; this.go('ko', { hp: 0, atk: null, by: q.kind, side: q.hand }); this.gain(PTS.ko, 'ko', { kind: q.kind, hand: q.hand }, 0);
    } else if (f.state !== 'dizzy' && f.state !== 'strike' && f.daze >= f.d.dizzyAt) { f.daze = 0; this.go('dizzy', { atk: null, queue: [] }); this.emit('dizzy'); }
  }

  // points are worth the multiplier from before this hit
  gain(pts, type, data, links = 1) {
    const m = this.mult, won = pts * m; this.score += won; this.chain += links; this.bestChain = Math.max(this.bestChain, this.chain);
    this.emit(type, { ...data, pts: won, chain: this.chain });
    if (this.mult > m) this.emit('multUp', { mult: this.mult });
  }

  wind(a) {
    const quick = Math.max(a.wind / this.pace, this.lead), beat = { ...a, safe: a.kind === 'overhead' ? (a.hand === 'left' ? 'left' : 'right') : null };
    this.go('wind', { atk: { ...beat, T: quick, lead: this.lead, cued: false, beats: beats(beat) } });
    this.emit('wind', { atk: this.foe.atk });
  }

  fight(dt) {
    const f = this.foe, p = this.p, d = f.d; f.t += dt; f.flinch = Math.max(0, f.flinch - dt); f.daze = Math.max(0, f.daze - dt * .5);
    switch (f.state) {
      case 'enter': if (f.t > 1.3) { this.go('idle', { wait: 1 }); this.emit('bell'); } break;
      case 'idle':
        if (f.t >= f.wait) {
          if (!f.queue.length) f.queue = d.moves[Math.floor(this.rand() * d.moves.length)].map(m => ({ ...m, hand: m.hand || (this.rand() < .5 ? 'left' : 'right') }));
          this.wind(f.queue.shift());
        }
        break;
      case 'wind': {
        const a = f.atk; if (!a.cued && f.t >= a.T + STRIKE - a.lead) { a.cued = true; this.emit('cue', { atk: a }); }
        if (f.t >= a.T) { this.go('strike'); this.emit('strike', { atk: a }); } break;
      }
      case 'strike': {
        if (f.t < STRIKE) break;
        const a = f.atk, s = this.safeLean;
        if (s && a.beats.includes(s)) {
          const perfect = p.leanT < DODGE.PERFECT; this.dodges++; if (perfect) { this.perfects++; p.counter = 1.5; }
          this.go('recover', { len: (perfect ? 1.35 : .95) / Math.sqrt(this.pace), atk: a }); this.gain(perfect ? PTS.perfect : PTS.dodge, 'dodge', { dir: s, perfect });
        } else if (f.t >= STRIKE + DODGE.GRACE) this.struck(a);
        break;
      }
      case 'recover': if (f.t >= f.len) this.rest(); break;
      case 'gloat': if (f.t >= .7) this.rest(); break;
      case 'dizzy': if (f.t >= d.dizzyFor) { f.daze = 0; this.rest(); } break;
      case 'ko': if (f.t >= 2.8) this.newFoe(); break;
    }
  }
  rest() {
    const f = this.foe, [a, b] = f.d.gap, wait = f.queue.length ? .12 : (a + (b - a) * this.rand()) / this.pace;
    this.go('idle', { wait, atk: null, guard: this.rand() < .5 ? 'high' : 'low', guardHits: 0 }); this.emit('guard', { guard: f.guard });
  }
  struck(a) {
    const p = this.p, chain = this.chain, mult = this.mult; this.chain = 0; p.hp--; p.hurt = .38; p.punch = p.next = null; p.counter = 0; p.lean = null; p.rest = DODGE.REST;
    this.foe.queue = []; this.go('gloat', { atk: a }); this.emit('hurt', { atk: a, chain, mult, hp: p.hp });
    if (p.hp <= 0) { p.dead = true; this.emit('dead'); }
  }
}
