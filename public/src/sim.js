// Pure fight rules: no drawing, no browser APIs. Runs in Node for the tests.
import { FOES } from './foes.js';
import { MODES } from './modes.js';
import { TAPS, ease, slipsBy, hurtThere, notice, watch, stance } from './guard.js';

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
// On the beat: the next punch of the row has to START this many seconds after the one before. The music's beat fits at any speed; a quick thumb does not.
// A row begins with a punch that comes after a short pause (more than REST since the last one). In the middle of a stream of punches nothing begins, so that nobody gets one without meaning it.
export const BEAT = [.4, .64], REST = .58;
export const COMBOS = {
  gut: { name: 'GUT BUSTER', seq: ['body', 'body', 'jab', 'body'], opens: { 2: 'low', 3: 'high' }, pts: 800, dmg: 6, stun: 2.8 }, // opens a high guard: after two he covers his belly, the jab brings his hands back up, and the belly is free again
  onetwo: { name: 'ONE-TWO-BOOM', seq: ['jab', 'jab', 'upper'], swap: true, pts: 600, dmg: 5, stun: 2.2 }, // opens a low one; the jabs need both hands
  spin: { name: 'TURNAROUND', pts: 800, dmg: 8, stun: 2.6, within: .55 }, // slip a punch at the very last moment, then hook the same way the body is already turning
  launch: { name: 'WHABBAM!', pts: 800, dmg: 8, within: .6 }, // a perfect duck, then an uppercut
};
const TOUGH = 6, STALE = .4; // for so many seconds after a stun he is ready for the first two: they hurt, but do not stun again and are worth less
const EARLY = .14; // a hook or uppercut started this shortly before the dodge is confirmed still turns into the big one
// Juggling: how long each flight lasts, and for how many seconds of it (wide) the punch can be THROWN (whichever punch it is, so the bar on the screen is the whole truth).
// Every hit makes that shorter, and every flight has it somewhere else, so it takes a look at the bar and not just a rhythm: it starts `from` seconds into the flight at the earliest, which leaves
// time to react, and ends when `to` of the flight is over at the latest, so that even the slowest punch still lands in the air. `apart`: its middle is at least so much of the bar away from the one before.
// Where it is this time: foe.air.zone, as parts of the flight. Too early drops him, too late and he has landed. With these widths somebody new gets all four in about 1 try of 20, after an evening of practice 1 in 5, an expert 2 in 3.
export const JUGGLE = { flights: [1.2, 1.1, 1, .95], wide: [.22, .14, .09, .065], from: .52, to: .82, apart: .06, free: .36, pts: [500, 700, 1000, 2000], dmg: [4, 5, 6, 9] };
const TOP = 1.15; // the highest point of a flight
Object.assign(PUNCH, { spin: { hit: .27, len: .56, pts: 0, dmg: 0, zone: 'high' }, launch: { hit: .15, len: .45, pts: 0, dmg: 0, zone: 'high' } });
// ---- the opponents' rhythm combos (see foes.js)
// He shouts its name first. Until it is over he is in his rhythm: punches still score, but do only ARMOR of their harm and cannot stun him, make
// him dizzy or knock him out, and a slip gives no turnaround before the last punch. Only a WHABBAM! breaks it; after a special he starts the same one over.
// Dodging all of it wears him out: points for every punch in it, and for as long as he is tired every hit is a counter.
export const CALL = .8, MIN_GAP = .46, ARMOR = .5, READ = { pts: 200, tired: 2.3 };
// A punch of it that hits does not end it: the player staggers, which is being off balance as after a counter (p.off: no punching, only dodging), until he dodges one or it is over. The first `hearts` hits of a combo cost what a hit
// costs, the ones after them only the streak. The next punch leaves him `gap` seconds to catch himself before its arrow: where the tune does not, it holds its breath for as long as it takes. In lessons and sparring a hit still ends it.
export const STAGGER = { hearts: 2, gap: .2 };
// ---- breath. Every punch costs some (nothing while he is helpless), and it comes back slowly after a short rest: about seven seconds from empty to full, so dodging one attack does not fill it. With enough of it nothing changes; below LOW punches get slower
// and go wide, more and more down to nothing left (slow, wide: with an empty bar; the part `step` of it comes at once, so that red means something). Against the first boxers it is only the part `shy` of that, and grows until the one who is number `upto`. The timed moves, the juggling and the specials never do either. Dodging never gets slower.
export const BREATH = { cost: { jab: .11, body: .12, hook: .14, upper: .17 }, helpless: 0, REST: .7, FILL: .165, dodge: .05, perfect: .14, move: .12, hurt: .7, LOW: .35, MISS: .15, slow: .45, wide: .45, step: .2, shy: .4, upto: 7, OK: .5 }; // MISS: hardly any left, he is spent
// A punch that goes wide with nothing left at all throws him off his feet: REEL seconds without a punch. From boxer `from` on the opponent helps himself (after T seconds, and there is no dodging it), and that leaves him giddy for a while and with `back` of his breath,
// so that it cannot happen twice running. On the last heart the punch comes with an arrow like any other: a miss alone never ends a fight. Not in lessons, not in his combos, not while seeing stars.
export const EMPTY = { REEL: 1.1, T: .3, from: 4, giddy: 3, back: .45 };
// ---- gear. It only does something for somebody who is out of breath: below LOW better gloves are slowed down less and go wide less often. With enough breath
// all gloves are the same, harm and points always are, and the big moves need no help. acc and speed: by rating, 1 (free) to 4. kit: one thing for the corner.
export const GEAR = {
  acc: [0, 1, 2, 3].map(i => BREATH.wide - i * .2 / 3), // how often a punch goes wide with no breath left
  speed: [0, 1, 2, 3].map(i => BREATH.slow - i * .2 / 3), // how much longer it takes
  kit: { none: {}, bottle: { tank: 1.1 }, towel: { back: 1.1 }, banana: { dodge: 4 / 3 }, tape: { wide: .75 } }, // factors: how much breath he has, how fast it comes back, what a dodge gives, how often he misses
};
// anything missing or broken is the free gloves and nothing in the corner
export const gearOf = g => { const at = (t, v) => t[Number.isInteger(v) && v > 0 && v <= t.length ? v - 1 : 0], k = GEAR.kit[typeof g?.kit === 'string' && Object.hasOwn(GEAR.kit, g.kit) ? g.kit : 'none']; return { slow: at(GEAR.speed, g?.speed), wide: at(GEAR.acc, g?.acc) * (k.wide || 1), tank: k.tank || 1, back: k.back || 1, dodge: k.dodge || 1 }; };
// ---- his counters. Now and then he evades a punch, which leaves the player off balance (p.off): no punching, only dodging, until the punch he sends straight back has come. Dodge that, and whatever you hit him with next is a WHABBAM!.
// GAP: seconds between two of them at least. The first boxers are shy: from level 1 (up to `shy` times longer in between, `easy` less often) to `upto` that wears off. odds: for a punch at a boxer who is
// standing there; more for the same punch again and again, and for one that goes wide. mercy: seconds without one after the player has been hit, and `hearts` more for every heart he has lost.
// peace: more on top when it was a counter that hit him, for the first, the second... (dodging one takes a step back), which spares those who cannot dodge them yet.
export const COUNTER = { GAP: 7, shy: 3.5, easy: .5, upto: 8, mercy: 5, hearts: 1, peace: [20, 50, 90, 120], odds: .8, same: 2, wide: 2, wind: .62, within: .7 };
// ---- SEEING STARS: when his counter has hit you. For secs seconds a punch costs `cost` times the breath, resting brings none back, and the next hit is the last one, however many hearts are left
// (extra hearts all go instead, and in the rush it costs STARS seconds, see modes.js). None of the big moves works meanwhile, not even after a perfect dodge: no rows, no turnaround, no WHABBAM!, no special, and nothing begun now
// counts later. Who tries one gets the event locked {id}: gut, onetwo, spin, launch or special. He plays fair meanwhile: no combos, no evading, and the usual arrows.
export const WOOZY = { secs: 5, cost: 2 };
// ---- PUMPED: every `after` opponents beaten in a row bring so many extra hearts for the next one. They go first, never heal, and what is left goes when he is beaten; he does not count for the next streak.
export const PUMP = { after: 3, hearts: 2 };
export const PTS = { dodge: 100, perfect: 250, ko: 1000, boss: 3000 };
// ACTIVE: how long a lean protects. PERFECT: leaning this late is a perfect dodge. GRACE: forgives a lean that starts just after the glove lands.
export const DODGE = { ACTIVE: .75, PERFECT: .2, GRACE: .06, REST: .1 };
// Special attacks. The meter fills with punches that land, see METER; holding winds one up. breath: what it costs. With less than that it works all the same and leaves nothing.
export const SPECIAL = {
  haymaker: { len: .62, hits: [.24], dmg: 13, pts: 600, breath: .35 }, // the hardest single hit
  rocket: { len: .8, hits: [.26], dmg: 8, pts: 500, breath: .3, dizzy: true }, // always leaves him dizzy
  hurricane: { len: 1.25, hits: [.15, .28, .41, .54, .67, .8, .93, 1.06], dmg: 1.3, pts: 80, breath: .4 }, // eight links for the streak
};
// The special is earned with punches that land, never by waiting. A dodge is worth something too, but it comes in with the next hit; SAVED is the most that can wait for it
export const METER = { jab: .031, body: .042, hook: .05, upper: .063, combo: .08, dodge: .045, perfect: .08, SAVED: .3, WIND: .6 };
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
    this.rand = rng(seed); this.opts = opts; this.gear = gearOf(opts.gear); this.events = []; this.t = 0;
    this.mode = opts.mode || MODES.gauntlet; this.maxHp = opts.hp || this.mode.hearts || HP;
    this.clock = this.mode.clock || 0; this.taken = 0; this.won = this.timeUp = false; this.score = 0; this.bosses = 0; this.chain = 0; this.bestChain = 0; this.kos = 0; this.hits = 0; this.dodges = 0; this.perfects = 0; this.round = 0;
    this.p = { hp: this.maxHp, meter: 0, saved: 0, charge: null, special: null, buff: null, item: null, lastBuff: '', punch: null, next: null, lean: null, leanT: 0, rest: 0, hurt: 0, inv: 0, counter: 0, dead: false, deadT: 0, last: 'right', flow: null, opening: null, breath: 1, rested: 9, extra: 0, woozy: 0, giddy: 0, reel: 0, off: false, offAt: 0, thrown: -9, dud: null, shut: null, held: false, /* a row, an opening and a held finger that came to nothing because he sees stars */ winded: false, same: 0, kind: '' }; this.combos = this.launches = this.reads = this.paybacks = this.misses = 0; this.trap = null; this.puffed = false; /* out of breath against this one */ this.sore = 0; this.spot = 9; /* the middle of the last range in the air */ // calm: seconds before he may evade a punch
    this.p.taps = 0; this.streak = this.counts && Number.isInteger(opts.streak) ? Math.max(0, Math.min(PUMP.after, opts.streak)) : 0; this.pumped = false; /* streak: opponents towards the next pump */ this.newFoe(); this.calm = COUNTER.GAP * (1 + COUNTER.shy * this.green);
  }
  get counts() { const o = this.opts; return !!o.pump || !o.safe && !o.drill && !o.foe; } // lessons, sparring and practice have no streak, unless a lesson asks for it
  get mult() { return Math.min(10, 1 + Math.floor(this.chain / STREAK_STEP)); }
  get heat() { return Math.floor(this.mult / 2); }
  has(buff) { return this.p.buff?.kind === buff; }
  get angry() { const f = this.foe; return !!f.d.boss && f.hp < f.max / 2; }
  // opponents quicken with the streak and, more slowly, with every knockout
  get pace() { return (1 + .07 * this.heat + .045 * Math.min(20, this.mode.level(this) - 1)) * (this.angry ? 1.12 : 1) / (this.has('eyes') ? 1.45 : 1); }
  // seconds between the arrow and the glove landing
  get lead() { return Math.max(.5, .72 / (1 + .06 * this.heat + .02 * Math.min(20, this.mode.level(this) - 1))) * (this.has('eyes') ? 1.35 : 1) * (this.opts.safe ? 1.2 : 1); } // safe: the tutorial
  // how fast the opponents play their combos: gentle at first, never faster than a person can follow
  get tempo() { return Math.min(1.25, .8 + .022 * Math.min(20, this.mode.level(this) - 1) + .03 * this.heat) * (this.angry ? 1.05 : 1) / (this.has('eyes') ? 1.35 : 1) * (this.opts.safe ? .92 : 1); }
  emit(type, data) { this.events.push({ type, ...data }); }

  newFoe() {
    this.round++; const name = this.opts.foe || this.mode.next(this), d = FOES[name];
    const hp = d.hp * this.mode.hp(this);
    this.foe = { name, d, hp, max: hp, state: 'enter', t: 0, guard: 'high', guardHits: 0, blocked: 0, daze: 0, wait: 1.2, queue: [], atk: null, flinch: 0, tough: 0, combo: null, again: null, plain: 0, tune: Math.floor(this.rand() * 9) };
    this.puffed = this.p.off = false; this.emit('enter', { name, boss: !!d.boss }); if (this.streak >= PUMP.after) this.pump();
  }
  pump() { this.pumped = true; this.p.extra = PUMP.hearts; this.emit('pumped', { hearts: PUMP.hearts }); }
  beaten() { if (this.pumped) { const left = this.p.extra; this.pumped = false; this.streak = this.p.extra = 0; this.emit('calmed', { left }); } else if (this.counts) this.streak++; }
  stars() { const p = this.p; p.woozy = WOOZY.secs; p.flow = p.opening = p.dud = p.shut = null; if (p.charge) { p.charge = null; this.emit('uncharged'); } this.emit('woozy', { secs: WOOZY.secs }); }
  go(state, data) { if (!['call', 'wind', 'strike'].includes(state)) this.foe.combo = null; Object.assign(this.foe, { state, t: 0 }, data); }

  // ---------------------------------------------------------------- breath
  // 0 with enough breath, 1 with none at all: how much slower the punches are, and how often they go wide
  get heavy() { const u = 1 - this.p.breath / BREATH.LOW; return u <= 0 ? 0 : (BREATH.step + (1 - BREATH.step) * u) * Math.min(1, BREATH.shy + (1 - BREATH.shy) * (this.nth - 1) / (BREATH.upto - 1)); }
  get nth() { return this.mode.single ? 1 + (this.opts.rung || 0) : this.round; } // which boxer this is, counted from 1
  get wild() { return this.heavy; }
  breathe(dt) {
    const p = this.p; if (this.opts.safe && !this.opts.breath) { p.breath = 1; return; } if ((p.rested += dt) * this.gear.back > BREATH.REST && !p.woozy) this.air(BREATH.FILL * this.gear.back * dt);
    if (p.breath < BREATH.MISS) this.puffed = true; if (!p.winded && p.breath < BREATH.LOW) { p.winded = true; this.emit('winded'); } else if (p.winded && p.breath > BREATH.OK) { p.winded = false; this.emit('fresh'); }
  }
  air(v) { const p = this.p; p.breath = Math.max(0, Math.min(1, p.breath + v / this.gear.tank)); }

  // inp: { punch: { kind, hand } and release: name of a special, for this step only; hold: a finger rests on the screen;
  //        lean: 'left' | 'right' | 'duck' | null for as long as it is held }
  fill(v) { const p = this.p; p.meter = Math.min(1, p.meter + v + p.saved); p.saved = 0; } // a punch has landed: that much more for the special
  step(dt, inp = {}) {
    const p = this.p; this.t += dt;
    if (p.dead) { p.deadT += dt; return; } if (this.won || this.timeUp) return;
    if (this.mode.clock && !['enter', 'ko'].includes(this.foe.state)) { // the clock rests between opponents
      const was = Math.ceil(this.clock); this.clock = Math.max(0, this.clock - dt); if (Math.ceil(this.clock) < was && this.clock < 10 && this.clock > 0) this.emit('tick', { left: was - 1 });
      if (!this.clock) { this.timeUp = true; this.p.off = false; return this.emit('timeUp'); }
    }
    if (p.giddy && !(p.giddy = Math.max(0, p.giddy - dt))) this.emit('clear'); for (const k of ['hurt', 'inv', 'counter', 'rest', 'reel']) p[k] = Math.max(0, p[k] - dt); if (p.shut && (p.shut.t += dt) > COMBOS[p.shut.id].within) p.shut = null; if (p.woozy && !(p.woozy = Math.max(0, p.woozy - dt))) { p.dud = p.shut = null; this.emit('steady'); }
    if (p.opening && (p.opening.t += dt) > (p.opening.any ? COUNTER.within : COMBOS[p.opening.id].within)) p.opening = null; if (p.flow && (p.punch && !p.punch.done ? p.punch.at : this.t) - p.flow.at > BEAT[1]) p.flow = null; // a punch thrown in time counts, even if it lands later
    this.calm = Math.max(0, this.calm - dt); this.breathe(dt); this.rewards(dt); this.lean(dt, inp.lean || null); this.special(dt, inp.hold, inp.release); this.punch(dt, inp.punch); this.fight(dt);
  }

  lean(dt, want) {
    const p = this.p;
    if (p.lean) {
      p.leanT += dt;
      if (want ? want !== p.lean : !this.answering) { p.lean = null; p.rest = DODGE.REST; } // straighten up first, then lean again
    } else if (want && !p.rest && !p.hurt) { p.lean = want; p.leanT = 0; this.emit('lean', { dir: want }); }
  }
  // a lean that answers the arrow lasts until the punch has passed, even if the phone is level again or the swipe is over
  get answering() { const f = this.foe, a = f.atk; return !!a?.cued && (f.state === 'wind' || f.state === 'strike') && a.beats.includes(this.p.lean) && this.p.leanT + STRIKE - f.t + (f.state === 'wind' ? a.T : 0) <= a.lead + .01; }
  // leaning the very moment the arrow shows must always work, however long the arrow is up
  get leanFor() { return Math.max(DODGE.ACTIVE, this.lead + .12, this.p.off ? this.t - this.p.offAt : 0); } // and who ducks away as soon as he has stumbled may stay down until the counter has passed
  get safeLean() { return this.p.lean && this.p.leanT < this.leanFor ? this.p.lean : null; }

  // ---------------------------------------------------------------- specials
  special(dt, hold, release) {
    if (!hold) this.p.held = false; const p = this.p, f = this.foe, q = p.special, full = p.meter >= 1; if (full && !p.told) this.emit('ready'); p.told = full;
    if (q) {
      const d = SPECIAL[q.kind]; q.t += dt;
      while (q.n < d.hits.length && q.t >= d.hits[q.n]) { q.n++; if (f.state !== 'ko') this.smash(q, d); }
      if (q.t >= d.len) { p.special = null; p.inv = .4; } return;
    }
    if (p.charge) {
      p.charge.t += dt; if (!p.charge.full && p.charge.t >= METER.WIND) { p.charge.full = true; this.emit('charged'); }
      if (release || !hold) {
        const go = release && p.charge.full && !['enter', 'ko', 'air', 'down'].includes(f.state); p.charge = null;
        if (go) { const d = SPECIAL[release]; p.special = { kind: release, t: 0, n: 0 }; p.meter = 0; this.air(-d.breath); p.rested = 0; p.punch = p.next = p.lean = null; f.queue = []; f.again = f.combo?.k ?? f.again; this.go('stun', { len: d.len + .5, why: 'special', atk: null }); this.emit('special', { kind: release }); } else this.emit('uncharged');
      }
    } else if (hold && full && p.woozy) { if (!p.held) this.emit('locked', { id: 'special' }); p.held = true; } else if (hold && full && !p.punch && !p.hurt && !p.off) { p.charge = { t: 0, full: false }; this.emit('charge'); }
  }
  smash(q, d) {
    const last = q.n === d.hits.length, hand = q.n % 2 ? 'right' : 'left', f = this.foe; this.p.taps = 0; f.flinch = .3; this.harm(d.dmg); this.hits++;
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
    if (want) { p.next = { ...want, keep: .22 }; if (p.off || p.reel) this.emit('wobble', { kind: want.kind, hand: want.hand }); } // wobble: he tried to punch while off balance
    if (p.next && (p.next.keep -= dt) <= 0) p.next = null;
    if (p.punch) {
      p.punch.t += dt * p.punch.pace; const d = PUNCH[p.punch.kind];
      if (!p.punch.done && p.punch.t >= d.hit) { p.punch.done = true; this.land(p.punch, d); }
      if (p.punch.t >= d.len) p.punch = null;
    }
    if (!p.punch && p.next && !p.hurt && !p.off && !p.reel) {
      const { kind, hand } = p.next; p.next = null; if (this.fits(kind, hand)) this.big(hand); else this.start(kind, hand);
    }
  }
  start(kind, hand) {
    const p = this.p, f = this.foe, fresh = this.t - p.thrown > REST, row = this.rowing(kind, hand, fresh), free = !(kind in BREATH.cost) || ['air', 'enter', 'ko'].includes(f.state) || this.opts.safe && !this.opts.breath;
    if (!free) { this.air(-BREATH.cost[kind] * (this.helpless || f.state === 'nap' ? BREATH.helpless : 1) * (p.woozy ? WOOZY.cost : 1)); p.rested = 0; }
    const sure = free || row; p.thrown = this.t; if (p.woozy && !free) this.tried(kind, hand, fresh); p.punch = { kind, hand, t: 0, done: false, at: this.t, dizzy: p.woozy > 0, fresh, row, pace: sure ? 1 : 1 / (1 + this.gear.slow * this.heavy), wide: !sure && this.wild > 0 && this.rand() < this.gear.wide * this.wild, empty: !free && !p.breath }; p.last = hand; this.emit('punch', { kind, hand });
  }
  // the next punch of a row, on the beat: neither tiredness nor a quick hand of his can spoil it
  rowing(kind, hand, fresh) { return this.p.flow && !this.p.woozy ? this.next(this.p.flow, { kind, hand, fresh, at: this.t })?.seq.length > 1 : false; }
  // the right punch at the right moment turns into something bigger
  fits(kind, hand, o = this.p.opening) { return !!o && this.foe.state !== 'ko' && (o.any || (o.id === 'spin' ? kind === 'hook' && hand !== o.dir : kind === 'upper')); }
  big(hand) { const p = this.p, { id, any } = p.opening, broke = this.foe.combo?.name; p.opening = null; this.foe.queue = []; this.go('stun', { len: .8, why: 'caught', atk: null }); this.start(id, hand); p.punch.broke = broke; p.punch.payback = !!any; }
  // a punch while he sees stars: would it have been a big move?
  tried(kind, hand, fresh, dodge) { const p = this.p, o = p.shut; if (this.fits(kind, hand, o)) { p.shut = p.dud = null; return this.emit('locked', { id: o.id }); } if (dodge) return; const w = p.dud = this.next(p.dud, { kind, hand, fresh, at: this.t }); if (w && w.seq.length === COMBOS[w.id].seq.length) { p.dud = null; this.emit('locked', { id: w.id }); } }
  // a dodge gives an opening for a moment; a punch that was already on its way may use it
  open(id, dir, any = false) { const p = this.p, q = p.punch; if (p.woozy) { p.shut = { id, dir, any, t: 0 }; if (q && this.t - q.at <= EARLY) this.tried(q.kind, q.hand, q.fresh, true); return; } p.opening = { id, dir, any, t: 0 }; if (q && !q.dizzy && this.t - q.at <= EARLY && this.fits(q.kind, q.hand)) this.big(q.hand); }

  land(q, d) {
    const f = this.foe, p = this.p;
    if (f.state === 'enter' || f.state === 'ko') return this.emit('whiff', q);
    if (f.state === 'air') return this.juggle(q); if (f.state === 'down') return this.emit('whiff', q); if (q.kind === 'spin' || q.kind === 'launch') return this.combo(q.kind, q);
    if (q.wide) { p.flow = null; this.misses++; const fall = q.empty && this.falls; this.emit('miss', { kind: q.kind, hand: q.hand, empty: !!fall, sure: fall === 'sure' }); if (fall) return this.fall(q, fall); if (this.ready && this.evades(COUNTER.wide)) this.evade(q); return; }
    p.same = q.kind === p.kind ? p.same + 1 : 1; p.kind = q.kind; if (q.kind !== 'jab') p.taps = 0; if (this.ready && !q.row && !this.has('fire') && this.evades(p.same > 2 ? COUNTER.same : 1)) return this.evade(q);
    const open = f.state !== 'idle', clean = open || q.row || this.has('fire') || slipsBy(this, q) || (f.guard === 'high' ? d.zone === 'low' : d.zone === 'high');
    if (!clean) {
      p.flow = null; const enough = ++f.blocked >= 3; if (enough && !this.calm && !p.woozy && !this.opts.safe && !this.opts.drill) return this.evade(q); this.emit('block', { kind: q.kind, hand: q.hand, guard: f.guard }); // hammering on his guard always gets an answer,
      if (enough) { f.blocked = 0; f.queue = []; this.wind({ kind: 'straight', hand: this.rand() < .5 ? 'left' : 'right', wind: COUNTER.wind }); } return; // but no second gift so soon after the last one
    }
    const counter = p.counter > 0, due = p.flow?.owed || 0, flow = this.flow(q), old = q.kind === 'jab' && ++p.taps > TAPS.full, worth = old ? TAPS.worth : 1; if (p.flow) p.flow.owed = (flow > 1 ? due : 0) + old; // jabs the row still owes him
    this.fill(METER[q.kind] * (old ? Math.max(worth, ease(this)) : 1)); if (f.state === 'nap') f.woken++;
    f.blocked = 0; f.flinch = .18; this.harm(d.dmg * (counter ? 1.5 : 1) * (old ? 1 + TAPS.soft * ease(this) : 1)); if (!this.helpless && !f.combo) f.daze += d.dmg; this.hits++; // one helplessness at a time
    if (!open && flow < 2 /* a row on the beat keeps the guard open */) hurtThere(this, q, d.zone); notice(this, q, d.zone, q.row);
    const to = COMBOS[p.flow?.id]?.opens?.[flow]; if (to && !open && f.guard !== to) { f.guard = to; f.guardHits = 0; this.emit('guard', { guard: to }); } // his hands go where it hurt last
    this.gain(d.pts * (counter ? 2 : 1) * worth, 'hit', { kind: q.kind, hand: q.hand, zone: d.zone, counter, armor: !!f.combo, stale: old }, old ? 0 : 1); // stale: one tap too many in a row, worth less
    if (f.hp <= 0) this.knockout(q.kind, q.hand); else if (flow === 9) this.combo(p.flow.id, q); else if (!this.helpless && !f.combo && f.state !== 'strike' && f.daze >= f.d.dizzyAt) this.daze();
  }
  // Nothing left, and it went wide. 'reel': he only stumbles (a punch may be on its way, and that can be dodged), 'cue': he is answered with a punch like any other, 'sure': with one that lands
  get falls() { const f = this.foe, p = this.p; if (this.opts.safe || this.opts.drill || f.combo || p.woozy || !['idle', 'wind', 'strike'].includes(f.state)) return null; if (f.state !== 'idle' || p.giddy || this.nth < EMPTY.from) return 'reel'; return p.hp > 1 || p.extra || this.mode.clock ? 'sure' : 'cue'; }
  fall(q, how) {
    const p = this.p, hand = q.hand === 'left' ? 'right' : 'left'; p.reel = EMPTY.REEL; p.next = p.opening = null; if (how === 'reel') return; this.foe.queue = []; if (how === 'cue') return this.wind({ kind: 'straight', hand, wind: COUNTER.wind });
    p.lean = null; p.rest = EMPTY.T + STRIKE + .1; this.go('wind', { atk: { kind: 'straight', hand, safe: null, T: EMPTY.T, lead: 0, cued: true, beats: [], sure: true } }); this.emit('wind', { atk: this.foe.atk });
  }
  // Does he evade this one? Rarely at first, more often as the opponents get better. A lesson can set a trap: he evades the next punch, and trap says how he answers.
  evades(k) { const f = this.foe; return !this.p.woozy && (!!this.trap || !this.calm && !this.opts.safe && !this.opts.drill && !!f.d.counter && this.rand() < COUNTER.odds * k * (f.d.counter.often || 1) * (1 - COUNTER.easy * this.green)); }
  get ready() { const f = this.foe; return f.state === 'idle'; }
  get green() { return Math.max(0, 1 - (this.mode.level(this) - 1) / (COUNTER.upto - 1)); } // 1 against the first boxer, 0 from the eleventh on
  evade(q) {
    const f = this.foe, c = f.d.counter, hand = this.rand() < .5 ? 'left' : 'right', back = { kind: c.kind, hand, wind: COUNTER.wind, ...this.trap, counter: true }; this.trap = null; this.p.flow = this.p.next = this.p.opening = null; this.p.off = true; this.p.offAt = this.t; this.p.same = 0; this.calm = COUNTER.GAP * (1 + COUNTER.shy * this.green); f.plain++; f.blocked = f.guardHits = 0;
    this.emit('evade', { kind: q.kind, hand: q.hand, foe: f.name }); f.queue = c.fake ? [back] : []; this.wind(c.fake ? { kind: c.fake, hand: hand === 'left' ? 'right' : 'left', wind: 1, fake: .34 } : back);
  }
  get helpless() { return ['stun', 'dizzy', 'air', 'down'].includes(this.foe.state); }
  harm(dmg) { const f = this.foe; if (this.has('iron')) dmg *= 2; f.hp = f.combo ? Math.max(Math.min(1, f.hp), f.hp - dmg * ARMOR) : f.hp - dmg; } // in his rhythm he always stays on his feet
  // The row `was` with one more punch: { id, seq, at, hand }, a new one if it does not fit but comes after a pause, or null.
  next(was, q) {
    const gap = was ? q.at - was.at : 0, tries = gap >= BEAT[0] && gap <= BEAT[1] ? [[...was.seq, q.kind]] : []; if (tries.length && was.fresh && was.seq.length > 1) tries.push([was.seq.at(-1), q.kind]); /* the one before came after a pause as well: maybe that was the beginning */ if (q.fresh) tries.push([q.kind]);
    for (const seq of tries) for (const id of Object.keys(COMBOS)) { const c = COMBOS[id]; if (c.seq && seq.every((k, i) => c.seq[i] === k) && !(c.swap && seq.length === 2 && was.hand === q.hand)) return { id, seq, at: q.at, hand: q.hand, fresh: q.fresh }; }
    return null;
  }
  // Is this punch the next one of a row, on the beat? Returns how many are in so far, or 9 when the row is complete.
  flow(q) {
    const w = this.p.flow = q.dizzy || this.p.woozy ? null : this.next(this.p.flow, q); if (!w) return 0; const n = w.seq.length;
    if (n === COMBOS[w.id].seq.length) return 9; if (n > 1) this.emit('flow', { id: w.id, n }); return n;
  }
  combo(id, q) {
    const f = this.foe, p = this.p, c = COMBOS[id], ground = !!c.seq, tired = ground && (f.tough > 0 || !!f.combo), owed = p.flow?.owed || 0; p.flow = null; p.taps = 0; f.flinch = .3; this.harm(c.dmg); this.combos++; if (!tired) this.air(BREATH.move); if (!ground) this.hits++; this.fill(METER.combo);
    if (id === 'launch') this.launches++; if (q.payback) this.paybacks++; if (q.broke) this.time(this.mode.READ); this.gain(c.pts * (tired ? STALE : 1) + owed * PUNCH.jab.pts * (1 - TAPS.worth), 'combo', { id, name: c.name, hand: q.hand, stun: c.stun && !tired ? c.stun : 0, broke: q.broke, payback: !!q.payback, armor: !!f.combo }, 1 + owed); /* armor: it landed in the middle of his combo and did not stop him */
    if (f.hp <= 0) return this.knockout(id === 'spin' ? 'hook' : 'upper', q.hand);
    if (tired) return; /* it hurts, but he carries on with what he was doing */ f.queue = []; f.daze = 0; f.plain++; /* and he wants revenge: his next combo comes sooner */ if (id === 'launch') this.fly(0, 0); else { if (ground) f.tough = c.stun + TOUGH; this.go('stun', { len: c.stun, why: id, atk: null }); }
  }
  // ---------------------------------------------------------------- juggling
  fly(n, from) { const T = JUGGLE.flights[n], h = JUGGLE.wide[n] / T / 2, a = JUGGLE.from / T + h, b = JUGGLE.to - h, lo = Math.max(a, Math.min(b, this.spot - JUGGLE.apart)), hi = Math.max(lo, Math.min(b, this.spot + JUGGLE.apart)); let m = a + this.rand() * (b - a - hi + lo); if (m >= lo) m += hi - lo; // anywhere but near the last spot
    this.spot = m; this.go('air', { air: { n, T, from, zone: [m - h, m + h] }, dropped: false, atk: null, queue: [] }); }
  get height() { const f = this.foe; if (f.state !== 'air') return 0; const u = Math.min(1, f.t / f.air.T), h = f.air.from, up = 2 * TOP - h + Math.sqrt(2 * TOP * (2 * TOP - 2 * h)); return (1 - u) * (h + up * u); } // every flight peaks at TOP, whatever height it starts from
  juggle(q) {
    const f = this.foe, { n, T, zone: [from0, to] } = f.air, u = (f.t - this.t + q.at) / T; if (f.dropped || f.t < JUGGLE.free || u > to + 1e-6) return this.emit('whiff', q);
    if (u < from0 - 1e-6 /* the first instant of NOW! counts, whatever the rounding does */) { f.dropped = true; return this.emit('drop', { early: true }); }
    const last = n === JUGGLE.flights.length - 1, from = this.height; f.flinch = .3; this.harm(JUGGLE.dmg[n]); this.hits++; this.p.taps = 0; this.gain(JUGGLE.pts[n], 'juggle', { kind: q.kind, hand: q.hand, n: n + 1, last });
    if (f.hp <= 0) this.knockout('upper', q.hand); else if (last) this.go('down', { len: 1.5, slam: from }); else this.fly(n + 1, from);
  }
  // What the player could do right now, for the display: { id, wait: seconds until the best moment to throw the punch, total, open }.
  // open: thrown now, it works. The best moment is in the middle of that, so it opens shortly before wait runs out.
  get prompt() {
    const f = this.foe, p = this.p, until = (now, from, to) => { const best = (from + to) / 2; return { wait: Math.max(0, best - now), total: best, open: now >= from && now <= to }; };
    if (f.state === 'air') return f.dropped ? null : { id: 'juggle', n: f.air.n, ...until(f.t, ...f.air.zone.map(z => z * f.air.T)) };
    if (p.opening) return { id: p.opening.id, dir: p.opening.dir, any: p.opening.any, wait: 0, total: 1, open: true };
    return p.flow ? { id: p.flow.id, n: p.flow.seq.length, ...until(this.t - p.flow.at, ...BEAT) } : null;
  }

  knockout(by, side) { const boss = this.foe.d.boss, from = this.height; this.kos++; if (boss) this.bosses++; this.p.opening = this.p.flow = null; this.go('ko', { hp: 0, atk: null, by, side, from }); /* from: how high he was */ this.time(this.mode.KO * (boss ? 2 : 1)); this.gain(boss ? PTS.boss : PTS.ko, 'ko', { kind: by, hand: side, boss, fit: !this.puffed }, 0); this.beaten(); }
  time(secs) { if (!this.mode.clock) return; this.clock = Math.max(.01, this.clock + secs); this.emit('time', { secs }); } // only the rush has a clock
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
    const f = this.foe, c = f.d.combos[k], speed = Math.min(this.tempo, ...c.beats.slice(1).map(b => b.gap / MIN_GAP)); // the whole tune keeps its shape: it never gets faster than its shortest gap allows
    let t = CALL + Math.max(this.lead, .75); const beats = c.beats.map((b, i) => { if (i) t += b.gap / speed; return { ...b, at: t }; });
    f.queue = []; f.plain = 0; f.again = null; this.go('call', { atk: null }); f.combo = { k, name: c.name, beats, i: 0, t: 0, total: t, hit: [], hold: 0 }; this.emit('call', { foe: f.name, k, name: c.name });
  }
  beat() { // wind up for the next punch of the combo, so that it lands exactly on its moment
    const f = this.foe, c = f.combo, b = c.beats[c.i], left = Math.max(STRIKE + .02, b.at - c.t + c.hold), a = { kind: b.kind, hand: b.hand, fake: b.fake, combo: true, safe: b.kind === 'overhead' ? b.hand : null };
    this.go('wind', { atk: { ...a, T: b.fake ? left : left - STRIKE, lead: Math.min(this.lead, left), cued: false, beats: beats(a) } }); this.emit('wind', { atk: f.atk });
  }
  after() { // one punch of the combo has been dealt with
    const f = this.foe, c = f.combo; if (++c.i < c.beats.length) return this.beat();
    this.reads++; this.go('stun', { len: READ.tired, why: 'tired', atk: null }); this.p.counter = READ.tired; this.time(this.mode.READ); this.gain(READ.pts * c.beats.filter(b => !b.fake).length, 'read', { foe: f.name, k: c.k, name: c.name });
  }
  fight(dt) {
    const f = this.foe, p = this.p, d = f.d; f.t += dt; f.flinch = Math.max(0, f.flinch - dt); f.daze = Math.max(0, f.daze - dt * .5); f.tough = Math.max(0, f.tough - dt); if (f.combo) { const c = f.combo, h = Math.min(c.hold, dt); c.hold -= h; c.t += dt - h; }
    watch(this, dt); if (p.off && !f.atk?.counter && !f.queue[0]?.counter && !f.combo) p.off = false; // whatever took his punch away, a lesson for example, gives the player his feet back
    switch (f.state) {
      case 'enter': if (f.t > 1.3) { this.go('idle', { wait: 1 }); this.emit('bell'); } break;
      case 'idle':
        if (f.t >= f.wait) {
          if (!f.queue.length && d.combos && !p.woozy && (this.opts.drill || f.again !== null || f.plain >= 1 && this.rand() < f.plain * .24)) { this.call(this.opts.drill ? this.opts.drill.k : f.again ?? f.tune++ % d.combos.length); break; } // now and then a combo, each in turn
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
          const perfect = p.leanT < DODGE.PERFECT; this.dodges++; p.taps = 0; if (perfect) { this.perfects++; p.counter = 1.5; } p.saved = Math.min(METER.SAVED, p.saved + METER[perfect ? 'perfect' : 'dodge']); this.air(BREATH[perfect ? 'perfect' : 'dodge'] * this.gear.dodge);
          const c = f.combo, more = !!c && c.i < c.beats.length - 1; this.gain(perfect ? PTS.perfect : PTS.dodge, 'dodge', { dir: s, perfect, combo: !!c, more, counter: !!a.counter });
          if (c) p.off = false; if (c && (more || !c.hit.length)) this.after(); else this.go('recover', { len: (perfect ? 1.35 : f.queue.length ? .4 : .95) / Math.sqrt(this.pace), atk: a });
          if (a.counter) { p.off = false; this.sore = Math.max(0, this.sore - 1); this.open('launch', s, true); } else if (perfect && s === 'duck') this.open('launch'); else if (perfect && !more) this.open('spin', s);
        } else if (a.sure || f.t >= STRIKE + DODGE.GRACE) this.struck(a);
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
    const how = stance(this); this.go('idle', { wait, atk: null, guard: how.guard, guardHits: 0 }); this.emit('guard', how);
  }
  struck(a) {
    const p = this.p, chain = this.chain, mult = this.mult, stars = p.woozy > 0, extra = p.extra > 0, safe = !!this.opts.safe, f = this.foe, c = safe || this.opts.drill ? null : f.combo; if (c) c.hit.push(c.i); const free = !!c && !stars && c.hit.length > STAGGER.hearts; this.chain = 0; if (!free) this.taken++;
    if (free) { /* he has paid for this combo already */ } else if (extra) { p.extra = stars ? 0 : p.extra - 1; this.emit('spent', { left: p.extra }); } else if (this.mode.clock) this.time(-(stars ? this.mode.STARS : this.mode.HIT)); else if (!safe) p.hp = stars ? 0 : p.hp - 1;
    if (p.charge) { p.charge = null; p.meter = .5; this.emit('uncharged'); } p.hurt = .38; p.punch = p.next = null; p.off = false; p.counter = 0; p.flow = p.opening = null; p.lean = null; p.rest = DODGE.REST;
    if (a.counter) this.sore = Math.min(COUNTER.peace.length, this.sore + 1); else if (!stars) p.breath = Math.max(p.breath, a.sure ? EMPTY.back : BREATH.hurt); this.calm = Math.max(this.calm, COUNTER.mercy + COUNTER.hearts * (this.maxHp - p.hp) + (a.counter ? COUNTER.peace[this.sore - 1] : 0));
    const on = !!c && p.hp > 0 && c.i + 1 < c.beats.length; f.queue = []; this.go('gloat', { atk: a }); this.emit('hurt', { atk: a, chain, mult, hp: p.hp, extra: extra && !free, woozy: stars, free, on }); // on: his combo goes on
    if (p.hp <= 0) { p.dead = true; this.streak = 0; this.emit('dead', { woozy: stars }); } else if (a.counter && !stars && !this.opts.drill && (!safe || this.opts.stars)) this.stars(); // a lesson has to ask for it
    if (a.sure && !p.dead) { p.giddy = EMPTY.giddy; this.emit('giddy'); }
    if (on) { f.combo = c; c.i++; c.hold = Math.max(0, STAGGER.gap + this.lead - c.beats[c.i].at + c.t); p.off = true; p.offAt = this.t; this.beat(); }
  }
}
