// Pure fight rules: no drawing, no browser APIs. Runs in Node for the tests.
import { FOES } from './foes.js';
import { MODES } from './modes.js';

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
// ---- the player's own manoeuvres. All of them are about timing, so none can be done by mashing.
// On the beat: the next punch of the row has to START this many seconds after the one before (the music's beat fits at any speed).
export const BEAT = [.31, .68];
export const COMBOS = {
  gut: { name: 'GUT BUSTER', seq: ['body', 'body', 'body'], pts: 400, dmg: 3, stun: 2.5 }, // opens a high guard
  onetwo: { name: 'ONE-TWO-BOOM', seq: ['jab', 'jab', 'upper'], swap: true, pts: 400, dmg: 3, stun: 2.2 }, // opens a low one; the jabs need both hands
  spin: { name: 'TURNAROUND', pts: 500, dmg: 5, stun: 2.6, within: .55 }, // slip a punch, then hook the same way the body is already turning
  launch: { name: 'WHABBAM!', pts: 600, dmg: 4, within: .6 }, // a perfect duck, then an uppercut
};
const TOUGH = 6; // seconds after a stun in which the first two hurt but do not stun again
// Juggling: how long each flight lasts, and which part of it he can be hit in. Too early drops him, too late and he has landed.
export const JUGGLE = { flights: [1.2, 1.05, .95], zone: [.56, .92], free: .36, pts: [200, 300, 600], dmg: [2, 2.5, 5] };
Object.assign(PUNCH, { spin: { hit: .27, len: .56, pts: 0, dmg: 0, zone: 'high' }, launch: { hit: .15, len: .45, pts: 0, dmg: 0, zone: 'high' } });
// ---- the opponents' rhythm combos (see foes.js)
export const CALL = .8, MIN_GAP = .46, READ = { pts: 500, tired: 2.3 }; // he shouts its name first; dodging all of it wears him out
export const PTS = { dodge: 100, perfect: 250, ko: 1000, boss: 3000 };
// ACTIVE: how long a lean protects. PERFECT: leaning this late is a perfect dodge. GRACE: forgives a lean that starts just after the glove lands.
export const DODGE = { ACTIVE: .75, PERFECT: .2, GRACE: .06, REST: .1 };
// Special attacks. The meter fills by itself in FILL seconds and faster with good moves; holding winds one up.
export const SPECIAL = {
  haymaker: { len: .62, hits: [.24], dmg: 13, pts: 600 }, // the hardest single hit
  rocket: { len: .8, hits: [.26], dmg: 8, pts: 500, dizzy: true }, // always leaves him dizzy
  hurricane: { len: 1.25, hits: [.15, .28, .41, .54, .67, .8, .93, 1.06], dmg: 1.3, pts: 80 }, // eight links for the streak
};
export const METER = { FILL: 50, jab: .022, body: .03, hook: .035, upper: .045, dodge: .045, perfect: .09, WIND: .6 };
// Every REWARD in a row the corner man throws something in: a heart when hurt (at most one
// every HEART_GAP opponents), otherwise one of these, unless one is still working.
export const BUFFS = { iron: { secs: 9 }, fire: { secs: 9 }, eyes: { secs: 10 }, gold: { secs: 9 } }, REWARD = 10;
const HEART_GAP = 3; // opponents between two hearts
export const HP = 5, STREAK_STEP = 4, STRIKE = .13;
// What beats each attack. An overhead comes down on one side, so only the other side is safe.
export const beats = a => a.kind === 'hook' ? ['duck'] : a.kind === 'upper' || a.kind === 'kick' ? ['left', 'right'] : a.kind === 'overhead' ? [a.safe] : ['left', 'right', 'duck'];
export const HEATS = ['CALM', 'WARM', 'HOT', 'FIERCE', 'INFERNO', 'DEMON'];

export class Sim {
  constructor(seed = 1, opts = {}) {
    this.rand = rng(seed); this.opts = opts; this.events = []; this.t = 0;
    this.mode = opts.mode || MODES.gauntlet; this.maxHp = opts.hp || this.mode.hearts || HP;
    this.clock = this.mode.clock || 0; this.taken = 0; this.won = this.timeUp = false; this.score = 0; this.bosses = 0; this.chain = 0; this.bestChain = 0; this.kos = 0; this.hits = 0; this.dodges = 0; this.perfects = 0; this.round = 0;
    this.p = { hp: this.maxHp, meter: 0, charge: null, special: null, buff: null, item: null, lastBuff: '', punch: null, next: null, lean: null, leanT: 0, rest: 0, hurt: 0, inv: 0, counter: 0, dead: false, deadT: 0, last: 'right', flow: null, opening: null }; this.combos = this.launches = this.reads = 0;
    this.newFoe();
  }
  get mult() { return Math.min(10, 1 + Math.floor(this.chain / STREAK_STEP)); }
  get heat() { return Math.floor(this.mult / 2); }
  has(buff) { return this.p.buff?.kind === buff; }
  get angry() { const f = this.foe; return !!f.d.boss && f.hp < f.max / 2; }
  // opponents quicken with the streak and, more slowly, with every knockout
  get pace() { return (1 + .07 * this.heat + .045 * Math.min(20, this.mode.level(this) - 1)) * (this.angry ? 1.12 : 1) / (this.has('eyes') ? 1.45 : 1); }
  // seconds between the arrow and the glove landing
  get lead() { return Math.max(.5, .72 / (1 + .06 * this.heat + .02 * Math.min(20, this.mode.level(this) - 1))) * (this.has('eyes') ? 1.35 : 1) * (this.opts.safe ? 1.2 : 1); } // safe: the tutorial
  // how fast the opponents play their combos: gentle at first, never faster than a person can follow
  get tempo() { return Math.min(1.25, .88 + .018 * Math.min(20, this.mode.level(this) - 1) + .03 * this.heat) * (this.angry ? 1.05 : 1) / (this.has('eyes') ? 1.35 : 1) * (this.opts.safe ? .92 : 1); }
  emit(type, data) { this.events.push({ type, ...data }); }

  newFoe() {
    this.round++; const name = this.opts.foe || this.mode.next(this), d = FOES[name];
    const hp = d.hp * this.mode.hp(this);
    this.foe = { name, d, hp, max: hp, state: 'enter', t: 0, guard: 'high', guardHits: 0, blocked: 0, daze: 0, wait: 1.2, queue: [], atk: null, flinch: 0, tough: 0, combo: null, plain: 0, tune: Math.floor(this.rand() * 9) };
    this.emit('enter', { name, boss: !!d.boss });
  }
  go(state, data) { if (!['call', 'wind', 'strike'].includes(state)) this.foe.combo = null; Object.assign(this.foe, { state, t: 0 }, data); }

  // inp: { punch: { kind, hand } and release: name of a special, for this step only; hold: a finger rests on the screen;
  //        lean: 'left' | 'right' | 'duck' | null for as long as it is held }
  step(dt, inp = {}) {
    const p = this.p; this.t += dt;
    if (p.dead) { p.deadT += dt; return; } if (this.won || this.timeUp) return;
    if (this.mode.clock && !['enter', 'ko'].includes(this.foe.state)) { // the clock rests between opponents
      const was = Math.ceil(this.clock); this.clock = Math.max(0, this.clock - dt); if (Math.ceil(this.clock) < was && this.clock < 10 && this.clock > 0) this.emit('tick', { left: was - 1 });
      if (!this.clock) { this.timeUp = true; return this.emit('timeUp'); }
    }
    for (const k of ['hurt', 'inv', 'counter', 'rest']) p[k] = Math.max(0, p[k] - dt);
    if (p.opening && (p.opening.t += dt) > COMBOS[p.opening.id].within) p.opening = null; if (p.flow && (p.punch && !p.punch.done ? p.punch.at : this.t) - p.flow.at > BEAT[1]) p.flow = null; // a punch thrown in time counts, even if it lands later
    this.rewards(dt); this.lean(dt, inp.lean || null); this.special(dt, inp.hold, inp.release); this.punch(dt, inp.punch); this.fight(dt);
  }

  lean(dt, want) {
    const p = this.p;
    if (p.lean) {
      p.leanT += dt;
      if (want !== p.lean) { p.lean = null; p.rest = DODGE.REST; } // straighten up first, then lean again
    } else if (want && !p.rest && !p.hurt) { p.lean = want; p.leanT = 0; this.emit('lean', { dir: want }); }
  }
  // leaning the very moment the arrow shows must always work, however long the arrow is up
  get leanFor() { return Math.max(DODGE.ACTIVE, this.lead + .12); }
  get safeLean() { return this.p.lean && this.p.leanT < this.leanFor ? this.p.lean : null; }

  // ---------------------------------------------------------------- specials
  special(dt, hold, release) {
    const p = this.p, f = this.foe, q = p.special, full = p.meter >= 1; if (!q) p.meter = Math.min(1, p.meter + dt / METER.FILL); if (!full && p.meter >= 1) this.emit('ready');
    if (q) {
      const d = SPECIAL[q.kind]; q.t += dt;
      while (q.n < d.hits.length && q.t >= d.hits[q.n]) { q.n++; if (f.state !== 'ko') this.smash(q, d); }
      if (q.t >= d.len) { p.special = null; p.inv = .4; } return;
    }
    if (p.charge) {
      p.charge.t += dt; if (!p.charge.full && p.charge.t >= METER.WIND) { p.charge.full = true; this.emit('charged'); }
      if (release || !hold) {
        const go = release && p.charge.full && !['enter', 'ko', 'air', 'down'].includes(f.state); p.charge = null;
        if (go) { const d = SPECIAL[release]; p.special = { kind: release, t: 0, n: 0 }; p.meter = 0; p.punch = p.next = p.lean = null; f.queue = []; this.go('stun', { len: d.len + .5, why: 'special', atk: null }); this.emit('special', { kind: release }); } else this.emit('uncharged');
      }
    } else if (hold && full && !p.punch && !p.hurt) { p.charge = { t: 0, full: false }; this.emit('charge'); }
  }
  smash(q, d) {
    const last = q.n === d.hits.length, hand = q.n % 2 ? 'right' : 'left', f = this.foe; f.flinch = .3; f.hp -= d.dmg * (this.has('iron') ? 2 : 1); this.hits++;
    this.gain(d.pts, 'hit', { kind: q.kind === 'haymaker' ? 'hook' : q.kind === 'rocket' ? 'upper' : q.n % 3 ? 'hook' : 'body', hand, zone: 'high', special: q.kind, last });
    if (f.hp <= 0) this.knockout(q.kind === 'rocket' ? 'upper' : 'hook', hand); else if (d.dizzy) this.daze();
  }
  // ---------------------------------------------------------------- rewards for a streak
  rewards(dt) {
    const p = this.p; if (p.buff && (p.buff.t -= dt) <= 0) { this.emit('buffEnd', { kind: p.buff.kind }); p.buff = null; }
    if (p.item && (p.item.t += dt) >= .8) { const { kind } = p.item; p.item = null;
      if (kind === 'heart') { if (p.hp < this.maxHp) p.hp++; } else { p.buff = { kind, t: BUFFS[kind].secs }; p.lastBuff = kind; } this.emit('caught', { kind }); }
  }
  throwItem() { const p = this.p, heart = p.hp < this.maxHp && this.round >= (this.nextHeart || 0); if (p.item || !heart && p.buff) return; if (heart) this.nextHeart = this.round + HEART_GAP; const kinds = Object.keys(BUFFS).filter(k => k !== p.lastBuff), kind = heart ? 'heart' : kinds[Math.floor(this.rand() * kinds.length)]; p.item = { kind, t: 0 }; this.emit('item', { kind }); }

  punch(dt, want) {
    const p = this.p; if (p.special || p.charge) { p.next = null; return; }
    if (want) p.next = { ...want, keep: .22 };
    if (p.next && (p.next.keep -= dt) <= 0) p.next = null;
    if (p.punch) {
      p.punch.t += dt; const d = PUNCH[p.punch.kind];
      if (!p.punch.done && p.punch.t >= d.hit) { p.punch.done = true; this.land(p.punch, d); }
      if (p.punch.t >= d.len) p.punch = null;
    }
    if (!p.punch && p.next && !p.hurt) {
      let { kind, hand } = p.next; const o = p.opening, f = this.foe; // the right punch at the right moment turns into something bigger
      if (o && f.state !== 'ko' && (o.id === 'spin' ? kind === 'hook' && hand !== o.dir : kind === 'upper')) { kind = o.id; p.opening = null; f.queue = []; this.go('stun', { len: .8, why: 'caught', atk: null }); }
      p.punch = { kind, hand, t: 0, done: false, at: this.t }; p.last = hand; p.next = null; this.emit('punch', { kind, hand });
    }
  }

  land(q, d) {
    const f = this.foe, p = this.p;
    if (f.state === 'enter' || f.state === 'ko') return this.emit('whiff', q);
    if (f.state === 'air') return this.juggle(q); if (f.state === 'down') return this.emit('whiff', q); if (q.kind === 'spin' || q.kind === 'launch') return this.combo(q.kind, q);
    const open = f.state !== 'idle', clean = open || this.has('fire') || (f.guard === 'high' ? d.zone === 'low' : d.zone === 'high');
    if (!clean) {
      p.flow = null; f.blocked++; this.emit('block', { kind: q.kind, hand: q.hand, guard: f.guard });
      if (f.blocked >= 3) { f.blocked = 0; f.queue = []; this.wind({ kind: 'straight', hand: this.rand() < .5 ? 'left' : 'right', wind: .62, counter: true }); }
      return;
    }
    const counter = p.counter > 0, flow = this.flow(q);
    p.meter = Math.min(1, p.meter + METER[q.kind]); if (f.state === 'nap') f.woken++;
    f.blocked = 0; f.flinch = .18; f.hp -= d.dmg * (counter ? 1.5 : 1) * (this.has('iron') ? 2 : 1); f.daze += d.dmg; this.hits++;
    if (!open && flow < 2 /* a row on the beat keeps the guard open */ && ++f.guardHits >= (f.guard === 'high' ? 2 : 3)) { f.guardHits = 0; f.guard = f.guard === 'high' ? 'low' : 'high'; this.emit('guard', { guard: f.guard }); }
    this.gain(d.pts * (counter ? 2 : 1), 'hit', { kind: q.kind, hand: q.hand, zone: d.zone, counter });
    if (f.hp <= 0) this.knockout(q.kind, q.hand); else if (flow === 9) this.combo(p.flow.id, q); else if (f.state !== 'dizzy' && f.state !== 'strike' && f.daze >= f.d.dizzyAt) this.daze();
  }
  // Is this punch the next one of a row, on the beat? Returns how many are in so far, or 9 when the row is complete.
  flow(q) {
    const p = this.p, was = p.flow, gap = was ? q.at - was.at : 0, find = seq => Object.keys(COMBOS).find(id => COMBOS[id].seq && seq.every((k, i) => COMBOS[id].seq[i] === k));
    let seq = was && gap >= BEAT[0] && gap <= BEAT[1] ? [...was.seq, q.kind] : [q.kind], id = find(seq); if (id && COMBOS[id].swap && seq.length === 2 && was.hand === q.hand) id = null;
    if (!id) { seq = [q.kind]; id = find(seq); } if (!id) { p.flow = null; return 0; }
    p.flow = { id, seq, at: q.at, hand: q.hand }; if (seq.length === COMBOS[id].seq.length) return 9; if (seq.length > 1) this.emit('flow', { id, n: seq.length }); return seq.length;
  }
  combo(id, q) {
    const f = this.foe, p = this.p, c = COMBOS[id], ground = !!c.seq, tired = ground && f.tough > 0; p.flow = null; p.counter = 0; f.flinch = .3; f.hp -= c.dmg * (this.has('iron') ? 2 : 1); this.combos++; if (!ground) this.hits++; p.meter = Math.min(1, p.meter + .12);
    if (id === 'launch') this.launches++; this.gain(c.pts, 'combo', { id, name: c.name, hand: q.hand, stun: c.stun && !tired ? c.stun : 0 });
    if (f.hp <= 0) return this.knockout(id === 'spin' ? 'hook' : 'upper', q.hand);
    if (tired) return; /* it hurts, but he carries on with what he was doing */ f.queue = []; f.daze = 0; if (id === 'launch') this.fly(0, 0); else { if (ground) f.tough = c.stun + TOUGH; this.go('stun', { len: c.stun, why: id, atk: null }); }
  }
  // ---------------------------------------------------------------- juggling
  fly(n, from) { this.go('air', { air: { n, T: JUGGLE.flights[n], from }, dropped: false, atk: null, queue: [] }); }
  get height() { const f = this.foe; if (f.state !== 'air') return 0; const u = Math.min(1, f.t / f.air.T); return f.air.from * (1 - u) + 4.6 * u * (1 - u); }
  juggle(q) {
    const f = this.foe, { n, T } = f.air, u = f.t / T; if (f.dropped || f.t < JUGGLE.free || u > JUGGLE.zone[1]) return this.emit('whiff', q);
    if (u < JUGGLE.zone[0]) { f.dropped = true; return this.emit('drop', { early: true }); }
    const last = n === JUGGLE.flights.length - 1, from = this.height; f.flinch = .3; f.hp -= JUGGLE.dmg[n] * (this.has('iron') ? 2 : 1); this.hits++; this.gain(JUGGLE.pts[n], 'juggle', { kind: q.kind, hand: q.hand, n: n + 1, last });
    if (f.hp <= 0) this.knockout('upper', q.hand); else if (last) this.go('down', { len: 1.5, slam: from }); else this.fly(n + 1, from);
  }
  // what the player could do right now, for the display: { id, wait: seconds until the moment, total, open }
  get prompt() {
    const f = this.foe, p = this.p; if (f.state === 'air') { if (f.dropped) return null; const a = JUGGLE.zone[0] * f.air.T; return { id: 'juggle', n: f.air.n, wait: Math.max(0, a - f.t), total: a, open: f.t >= a && f.t <= JUGGLE.zone[1] * f.air.T }; }
    if (p.opening) return { id: p.opening.id, dir: p.opening.dir, wait: 0, total: 1, open: true };
    if (p.flow) { const w = this.t - p.flow.at; return { id: p.flow.id, n: p.flow.seq.length, wait: Math.max(0, BEAT[0] - w), total: BEAT[0], open: w >= BEAT[0] }; } return null;
  }

  knockout(by, side) { const boss = this.foe.d.boss; this.kos++; if (boss) this.bosses++; this.go('ko', { hp: 0, atk: null, by, side }); if (this.mode.clock) { const s = this.mode.KO * (boss ? 2 : 1); this.clock += s; this.emit('time', { secs: s }); } this.gain(boss ? PTS.boss : PTS.ko, 'ko', { kind: by, hand: side, boss }, 0); }
  daze() { this.foe.daze = 0; this.go('dizzy', { atk: null, queue: [] }); this.emit('dizzy'); }

  // points are worth the multiplier from before this hit
  gain(pts, type, data, links = 1) {
    const m = this.mult, won = pts * m * (this.has('gold') ? 2 : 1), tens = Math.floor(this.chain / REWARD); this.score += won; this.chain += links; this.bestChain = Math.max(this.bestChain, this.chain);
    this.emit(type, { ...data, pts: won, chain: this.chain });
    if (this.mult > m) this.emit('multUp', { mult: this.mult }); if (Math.floor(this.chain / REWARD) > tens) this.throwItem();
  }

  wind(a) {
    const quick = a.fake ? a.fake : Math.max(a.wind / this.pace, this.lead), beat = { ...a, safe: a.kind === 'overhead' ? (a.hand === 'left' ? 'left' : 'right') : null };
    this.go('wind', { atk: { ...beat, T: quick, lead: this.lead, cued: false, beats: beats(beat) } });
    this.emit('wind', { atk: this.foe.atk });
  }

  // ---------------------------------------------------------------- their combos: a name, then punches at fixed moments
  call(k) {
    const f = this.foe, c = f.d.combos[k], speed = this.tempo; let t = CALL + Math.max(this.lead, .75); const beats = c.beats.map((b, i) => { if (i) t += Math.max(MIN_GAP, b.gap / speed); return { ...b, at: t }; });
    f.queue = []; f.plain = 0; this.go('call', { atk: null }); f.combo = { k, name: c.name, beats, i: 0, t: 0, total: t }; this.emit('call', { foe: f.name, k, name: c.name });
  }
  beat() { // wind up for the next punch of the combo, so that it lands exactly on its moment
    const f = this.foe, c = f.combo, b = c.beats[c.i], left = b.at - c.t, a = { kind: b.kind, hand: b.hand, fake: b.fake, combo: true, safe: b.kind === 'overhead' ? b.hand : null };
    this.go('wind', { atk: { ...a, T: b.fake ? left : Math.max(.02, left - STRIKE), lead: Math.min(this.lead, left), cued: false, beats: beats(a) } }); this.emit('wind', { atk: f.atk });
  }
  after() { // one punch of the combo has been dealt with
    const f = this.foe, c = f.combo; if (++c.i < c.beats.length) return this.beat();
    this.reads++; this.go('stun', { len: READ.tired, why: 'tired', atk: null }); this.gain(READ.pts, 'read', { foe: f.name, k: c.k, name: c.name });
  }
  fight(dt) {
    const f = this.foe, p = this.p, d = f.d; f.t += dt; f.flinch = Math.max(0, f.flinch - dt); f.daze = Math.max(0, f.daze - dt * .5); f.tough = Math.max(0, f.tough - dt); if (f.combo) f.combo.t += dt;
    switch (f.state) {
      case 'enter': if (f.t > 1.3) { this.go('idle', { wait: 1 }); this.emit('bell'); } break;
      case 'idle':
        if (f.t >= f.wait) {
          if (!f.queue.length && d.combos && (this.opts.drill || f.plain >= 1 && this.rand() < f.plain * .22)) { this.call(this.opts.drill ? this.opts.drill.k : f.tune++ % d.combos.length); break; } // now and then a combo, each in turn
          if (!f.queue.length) f.plain++;
          if (!f.queue.length) f.queue = d.moves[Math.floor(this.rand() * d.moves.length)].map(m => ({ ...m, hand: m.hand || (this.rand() < .5 ? 'left' : 'right') }));
          const m = f.queue.shift(); if (m.kind === 'nap') { this.go('nap', { len: m.secs, most: m.hits, woken: 0 }); this.emit('nap'); } else this.wind(m);
        }
        break;
      case 'call': if (f.t >= CALL) this.beat(); break;
      case 'wind': {
        const a = f.atk; if (a.fake) { if (f.t >= a.T) { this.emit('fake', { atk: a }); if (f.combo) this.after(); else this.wind(f.queue.shift()); } break; } // swap to the real punch
        if (!a.cued && f.t >= a.T + STRIKE - a.lead) { a.cued = true; this.emit('cue', { atk: a }); }
        if (f.t >= a.T) { this.go('strike'); this.emit('strike', { atk: a }); } break;
      }
      case 'strike': {
        if (f.t < STRIKE) break;
        const a = f.atk, s = this.safeLean;
        if (s && a.beats.includes(s)) {
          const perfect = p.leanT < DODGE.PERFECT; this.dodges++; if (perfect) { this.perfects++; p.counter = 1.5; } p.meter = Math.min(1, p.meter + METER[perfect ? 'perfect' : 'dodge']);
          if (s !== 'duck') p.opening = { id: 'spin', dir: s, t: 0 }; else if (perfect) p.opening = { id: 'launch', t: 0 };
          if (f.combo) { this.gain(perfect ? PTS.perfect : PTS.dodge, 'dodge', { dir: s, perfect }); this.after(); break; }
          this.go('recover', { len: (perfect ? 1.35 : f.queue.length ? .4 : .95) / Math.sqrt(this.pace), atk: a }); this.gain(perfect ? PTS.perfect : PTS.dodge, 'dodge', { dir: s, perfect });
        } else if (f.t >= STRIKE + DODGE.GRACE) this.struck(a);
        break;
      }
      case 'nap': if (f.t >= f.len || f.woken >= f.most) { this.emit('wake'); this.go('idle', { wait: .35, guard: 'high', guardHits: 0 }); } break;
      case 'recover': case 'stun': if (f.t >= f.len) this.rest(); break;
      case 'air': if (f.t >= f.air.T) { if (!f.dropped) this.emit('drop', { early: false }); this.go('down', { len: .9, slam: 0 }); } break;
      case 'down': if (f.t >= f.len) this.rest(); break;
      case 'gloat': if (f.t >= .7) this.rest(); break;
      case 'dizzy': if (f.t >= d.dizzyFor) { f.daze = 0; this.rest(); } break;
      case 'ko': if (f.t >= (this.mode.quick ? 1.7 : 2.8)) { if (this.mode.single) { this.won = true; this.emit('won'); } else this.newFoe(); } break;
    }
  }
  rest() {
    const f = this.foe, [a, b] = f.d.gap, wait = f.queue.length ? .12 : (a + (b - a) * this.rand()) / this.pace;
    this.go('idle', { wait, atk: null, guard: this.rand() < .5 ? 'high' : 'low', guardHits: 0 }); this.emit('guard', { guard: f.guard });
  }
  struck(a) {
    const p = this.p, chain = this.chain, mult = this.mult; this.chain = 0; this.taken++; if (this.mode.clock) { this.clock = Math.max(.01, this.clock - this.mode.HIT); this.emit('time', { secs: -this.mode.HIT }); } else if (!this.opts.safe) p.hp--; if (p.charge) { p.charge = null; p.meter = .5; this.emit('uncharged'); } p.hurt = .38; p.punch = p.next = null; p.counter = 0; p.flow = p.opening = null; p.lean = null; p.rest = DODGE.REST;
    this.foe.queue = []; this.go('gloat', { atk: a }); this.emit('hurt', { atk: a, chain, mult, hp: p.hp });
    if (p.hp <= 0) { p.dead = true; this.emit('dead'); }
  }
}
