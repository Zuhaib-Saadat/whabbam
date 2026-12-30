// The exercises of the gym, only their rules: when the rope comes, which spot is lit, when a clock rings. Nothing is drawn here (gympage.js runs them, rope.js, bag.js and clocks.js show them), so the tests can play them.
// step(dt) moves an exercise on. do(at, what) is a touch at that exact moment on its own clock, which may lie a little before or after the last step: a phone draws 60 pictures a second, but a finger comes whenever it likes.
// Three mistakes and it is over, before the end: miss() counts them, and a while after the last one comes 'lost' instead of 'over'. Whoever gets to the end has marks from 1 to 3 for how it went. wish: what a good player would do next, { at, what }, for the one who shows how it is done and for the players in the tests.
import { PUNCH } from './sim.js';
const mean = a => a.reduce((n, x) => n + x, 0) / (a.length || 1), pick = (a, r) => a[Math.floor(r() * a.length)];
export const LIMIT = 3, OUT = 1.7; // so many mistakes, and so many seconds to see what the last one did to him
class Workout {
  constructor(rand = Math.random) { this.rand = rand; this.t = 0; this.events = []; this.over = false; this.worth = []; this.misses = 0; this.out = null; this.where = null; } // worth: of every single thing, from 0 to 1. out: when the last mistake was made
  // where: what it was about. Two mistakes with the same thing count as one
  miss(where) { if (this.out !== null || where === this.where) return; this.where = where; const last = ++this.misses >= LIMIT; if (last) this.out = this.t; this.emit('miss', { n: this.misses, last }); }
  // true once the last mistake has been made: then nothing else happens any more
  lost(dt) { if (this.out === null) return false; this.t += dt; if (this.t - this.out > OUT) { this.over = true; this.emit('lost'); } return true; }
  emit(type, data = {}) { this.events.push({ type, ...data }); }
  get quality() { return mean(this.worth); }
  get marks() { const [two, three] = this.constructor.GRADES, q = this.quality; return q >= three ? 3 : q >= two ? 2 : 1; }
}

// ---------------------------------------------------------------- the jump rope
// He is in the air for a moment after every tap, and when the rope comes past he has to be. That is all; it is judged by exactly what you see.
// Every hop plays the next note of 'Pop Goes the Weasel', so whoever knows the tune knows when the big one comes.
export const TUNE = [0, 0, 2, 2, 4, 7, 4, 0, 0, 0, 2, 2, 4, 0, 0, 0, 2, 2, 4, 7, 4, 0], POP = [9, 2, 5, 4, 0]; // half tones above the key: the hops of a verse, and what comes after them. The first of those is the POP
export const ROPE = { late: .08, lead: .105, sharp: .06, air: .4, share: .64, big: .74, whirl: .3, trip: .9, rest: .8, kind: .09, slow: [.86, .7], fast: [.64, .5], hang: [.3, .44] };
// late: so long after the rope has reached his feet a tap still counts. lead: the best moment is this much before it, sharp: give or take. air: how long a hop lasts, at most this share of a turn, and the big one. whirl: the second turn of the rope under a big one
// trip, rest: seconds lost by a stumble, and to breathe after a verse. kind: how much slower the rope gets with every stumble; it picks up again by and by. slow, fast: seconds for one turn at the start and the end of each verse. hang: now and then he holds the rope up there to tease you
export class Rope extends Workout {
  static GRADES = [.7, .885];
  constructor(rand) {
    super(rand); const R = ROPE; this.plan = [];
    for (const [v, [a, b]] of [R.slow, R.fast].entries()) { const tease = v ? [8, 14].filter(() => this.rand() < .75) : []; if (v && !tease.length) tease.push(8); TUNE.forEach((note, i) => this.plan.push({ P: a + (b - a) * i / (TUNE.length - 1), hang: tease.includes(i) ? R.hang[0] + this.rand() * (R.hang[1] - R.hang[0]) : 0, note, v })); this.plan.push({ P: b, hang: .5, note: POP[0], v, big: true }); }
    this.i = 0; this.run = this.best = this.hops = this.taps = 0; this.jump = null; this.bias = 0; this.ease = 0; this.down = null; this.wait = 0; this.start(.55);
  }
  // the rope sets off from above his head, after so many seconds
  start(wait) { this.next(this.t); this.up += wait; this.from = this.t - this.P / 2; }
  next(from) { const p = this.pass; this.P = p.P * (1 + this.ease); this.up = p.hang; this.from = from; this.told = false; } // the turn that has begun: P seconds, and up of them more above his head
  get pass() { return this.plan[Math.min(this.i, this.plan.length - 1)]; }
  get due() { return this.from + this.P + this.up; } // when it reaches his feet
  get u() { return Math.min(1, (this.i + (this.wait ? 0 : Math.max(0, this.turn - .5))) / this.plan.length); }
  get turn() { const P = this.P, t = this.t - this.from; return t < P / 2 ? t / P : t < P / 2 + this.up ? .5 : (t - this.up) / P; } // where the rope is: 0 at his feet, .5 above his head, 1 at his feet again
  get hanging() { const t = this.t - this.from - this.P / 2; return t > 0 && t < this.up ? t / this.up : 0; }
  get height() { const j = this.jump; if (!j) return 0; const u = (this.t - j.at) / j.len; return u <= 0 || u >= 1 ? 0 : Math.sin(u * Math.PI) ** .62 * (j.big ? .82 : .27 * j.len / ROPE.air + .02); }
  get wish() { return this.over || this.wait || this.down !== null || this.jump?.n === this.i ? null : { at: this.due - ROPE.lead }; }
  flies(at) { const j = this.jump; return !!j && at >= j.at && at < j.at + j.len; }
  do(at) {
    if (this.over || this.wait || this.down !== null) return this.emit('idle'); this.taps++; if (this.flies(at)) return;
    const p = this.pass, big = !!p.big && at > this.due - ROPE.big * .6, off = at - (this.due - ROPE.lead), sharp = Math.abs(off - this.bias) <= ROPE.sharp; this.jump = { at, n: this.i, big, len: big ? ROPE.big : Math.min(ROPE.air, this.P * ROPE.share) }; this.emit('hop', { note: p.note, big, sharp, off, v: p.v });
  }
  step(dt) {
    if (this.over || this.lost(dt)) return; this.t += dt; if (this.wait) { if ((this.wait -= dt) <= 0) { this.wait = 0; if (this.i >= this.plan.length) { this.over = true; this.emit('over'); } else this.start(.35); } return; }
    if (this.down !== null) { if (this.t - this.down > ROPE.trip) { this.down = null; this.i < this.plan.length ? this.start(.3) : this.breathe(.2); } return; }
    if (!this.told && this.t > this.due - .1) { this.told = true; this.emit('soon', { wait: Math.max(0, this.due - this.t), big: !!this.pass.big, half: this.P / 2 }); }
    if (this.t < this.due) return; const j = this.jump, p = this.pass, due = this.due, wild = this.taps > (p.hang ? 3 : 2), ok = !wild && (this.flies(due) || !!j && j.at >= due && j.at <= due + ROPE.late);
    if (!ok) { if (!wild && this.t < due + ROPE.late) return; this.worth.push(0); this.run = this.taps = 0; this.ease = Math.min(.3, this.ease + ROPE.kind); this.i++; this.down = this.t; this.emit('trip', { wild, early: !!j && j.at > due - .8, big: !!p.big, rest: this.plan.length - this.i }); return this.miss(this.i); }
    const off = j.at - (due - ROPE.lead), once = this.taps < 2, sharp = once && Math.abs(off - this.bias) <= ROPE.sharp; this.bias = Math.max(-.07, Math.min(.07, this.bias + (off - this.bias) * .16)); // every phone shows and feels things a little late, and every thumb has a habit: what counts is that you keep time
    this.worth.push(sharp ? 1 : once ? .62 : .35); this.taps = 0; /* one hop for one turn: hammering away is not skipping, and somebody who does nothing else gets caught in the rope (wild) */ this.hops++; this.best = Math.max(this.best, ++this.run); this.emit('pass', { sharp, big: !!p.big, note: p.note, run: this.run, v: p.v }); this.i++;
    if (this.run % 5 === 0) this.ease = Math.max(0, this.ease - ROPE.kind / 2); if (p.big) return this.breathe(ROPE.rest); this.next(due);
  }
  breathe(secs) { this.wait = secs + (this.i < this.plan.length ? .5 : .9); this.emit('verse', { last: this.i >= this.plan.length }); }
  get says() { return `${this.hops} of ${this.plan.length} hops`; }
}

// ---------------------------------------------------------------- the heavy bag
// Spots light up in rows, and each wants its own punch. The next one lights up when the glove lands. At the end the bag comes back at you.
export const SPOTS = { jab: { kind: 'jab' }, body: { kind: 'body' }, upper: { kind: 'upper' }, hookL: { kind: 'hook', hand: 'right' }, hookR: { kind: 'hook', hand: 'left' } }; // L, R: which way to swipe, as in gym.js. The glove comes from the other side
export const BAG = { secs: 28, rows: [2, 2, 3, 3, 4, 4, 4, 5, 5, 6], limit: [2.6, 1.25], quick: [.45, 1.35], gap: .62, first: .5, wind: 1.35, late: .14, early: .26 };
// secs: after so many no new row begins. rows: how long they are. limit: how long a spot stays lit, in the first row and from the last one on. quick: what is a full mark, and what only a little. gap: until the next row. wind: how long the bag takes to come back in the end, early, late: how far off the uppercut may be
const ROWS = { 2: ['jab jab', 'jab body', 'jab upper', 'body upper'], 3: ['jab jab body', 'jab jab upper', 'jab jab hookL', 'jab jab hookR', 'body body upper', 'hookL hookR jab'], 4: ['jab jab body body', 'hookL hookR hookL upper', 'jab jab hookL hookR', 'body body jab upper', 'jab hookR body upper'], 5: ['jab jab hookL hookR upper', 'body body jab jab hookR', 'jab body jab body upper', 'hookL hookR body body upper'], 6: ['jab jab jab jab body upper', 'jab jab hookL hookR body upper', 'body body hookL hookR jab upper'] };
export class Bag extends Workout {
  static GRADES = [.74, .935];
  constructor(rand) { super(rand); this.r = -1; this.row = []; this.i = 0; this.lit = null; this.next = BAG.first; this.free = 0; this.fly = null; this.kept = null; this.hits = this.all = 0; this.last = ''; this.end = null; this.missed = false; }
  get u() { return this.end ? 1 : Math.min(1, this.t / (BAG.secs + 2)); }
  get spot() { return this.lit !== null ? this.row[this.i] : null; }
  get limit() { const [a, b] = BAG.limit; return a + (b - a) * Math.min(1, this.r / (BAG.rows.length - 1)); }
  get left() { return this.lit === null ? 1 : Math.max(0, 1 - (this.t - this.lit) / this.limit); } // of the time for this spot
  get wish() { return this.end ? this.end.done ? null : { at: this.end.due - .05, what: { kind: 'upper', hand: 'right' } } : this.spot ? { at: this.lit + .42, what: { hand: this.i % 2 ? 'right' : 'left', ...SPOTS[this.spot] } } : null; }
  // what: { kind, hand }
  do(at, what) {
    if (this.over || this.out !== null) return; if (this.end) return this.finish(at, what); if (at < this.free || this.fly) { this.kept = { at, what }; return; } // faster than the glove: it goes out as soon as the hand is back
    if (this.lit === null) return this.throw(at, what, 'air'); const want = SPOTS[this.row[this.i]], ok = want.kind === what.kind && (!want.hand || want.hand === what.hand); this.throw(Math.max(at, this.free), what, ok ? 'hit' : 'wrong');
  }
  throw(at, what, how) { const d = PUNCH[what.kind]; this.fly = { at, land: at + d.hit, what, how, spot: this.spot }; this.free = at + d.len * .8; this.emit('throw', { ...what, how, spot: this.spot }); }
  finish(at, what) {
    const e = this.end; if (e.done || at < this.free) return; if (what.kind !== 'upper' || at < e.due - BAG.early || at > e.due + BAG.late) { this.free = at + PUNCH[what.kind].len; return this.emit('throw', { ...what, how: 'air' }); }
    e.done = at; e.off = at - e.due; this.worth.push(1, 1, 1); this.emit('throw', { ...what, how: 'boom' }); this.fly = { at, land: at + PUNCH.upper.hit, what, how: 'boom' };
  }
  step(dt) {
    if (this.over || this.lost(dt)) return; this.t += dt; const f = this.fly;
    if (f && this.t >= f.land) { this.fly = null; if (f.how === 'hit') this.land(f); else if (f.how === 'boom') { this.emit('boom', { off: this.end.off }); this.next = this.t + 2.4; } else { const bad = f.how === 'wrong'; if (bad) this.slip = (this.slip || 0) + 1; this.emit(bad ? 'wrong' : 'graze', { ...f.what, spot: f.spot }); if (bad) { this.miss(this.r + ':' + this.i); if (this.out !== null) { this.lit = null; return; } } } }
    if (this.kept && !this.fly && this.t >= this.free && !this.end) { const k = this.kept; if (this.lit !== null) { this.kept = null; this.do(Math.max(k.at, this.free), k.what); } else if (this.t - k.at > .3) this.kept = null; }
    if (this.end) { const e = this.end; if (!e.done && this.t > e.due + BAG.late) { e.done = this.t; this.worth.push(0, 0, 0); this.emit('bonk'); this.next = this.t + 2.2; this.miss('bonk'); if (this.out !== null) return; } if (e.done && !this.fly && this.t >= this.next) { this.over = true; this.emit('over'); } return; }
    if (this.lit === null) { if (this.t < this.next) return; if (this.i < this.row.length && this.r >= 0) { this.lit = this.t; this.slip = 0; return; } return this.t < BAG.secs ? this.deal() : this.windup(); }
    if (this.t - this.lit > this.limit && !this.fly) { this.worth.push(0); this.all++; this.missed = true; this.emit('slow', { spot: this.spot }); this.miss(this.r + ':' + this.i); if (this.out !== null) { this.lit = null; return; } this.on(.12); }
  }
  land(f) {
    const [a, b] = BAG.quick, late = f.at - this.lit, w = Math.max(.3, Math.min(1, 1 - (late - a) / (b - a) * .7)) * .55 ** this.slip; if (this.slip) this.missed = true; this.worth.push(w); this.all++; this.hits++; this.emit('land', { ...f.what, spot: f.spot, i: this.i, last: this.i === this.row.length - 1, quick: late <= a, clean: !this.missed, n: this.hits }); this.on(0);
  }
  on(wait) { this.lit = null; if (++this.i < this.row.length) { this.next = this.t + wait; if (!wait) { this.lit = this.t; this.slip = 0; } return; } this.emit('done', { clean: !this.missed, size: this.row.length }); this.next = this.t + BAG.gap; this.row = []; this.i = 0; this.kept = null; }
  deal() { this.r++; const n = BAG.rows[Math.min(this.r, BAG.rows.length - 1)]; do this.row = pick(ROWS[n], this.rand).split(' '); while (this.row.join() === this.last); this.last = this.row.join(); this.i = 0; this.missed = false; this.next = this.t + .3; this.emit('row', { row: this.row }); }
  windup() { this.row = []; this.end = { from: this.t, due: this.t + BAG.wind, done: 0, off: 0 }; this.emit('windup', { due: this.end.due }); }
  get says() { return `${this.hits} of ${this.all} spots hit`; }
}

// ---------------------------------------------------------------- reaction time
// Two alarm clocks are asleep. One of them rings: hit it, on that side of the screen. Now and then a cactus stands there instead, and nobody hits a cactus. In the end they both ring.
export const CLOCKS = { rings: 11, prickly: 3, wait: [.75, 2], limit: 1.5, stay: .95, fast: [.42, 1.05], after: .55, first: 1 };
// rings, prickly: how many alarms and how many cactuses. wait: how long it stays quiet. limit: then the clock gives up, stay: and the cactus leaves. fast: a full mark, and only a little
export class Clocks extends Workout {
  static GRADES = [.68, .91];
  constructor(rand) {
    super(rand); const C = CLOCKS, r = this.rand, list = [...Array(C.rings)].map(() => 'ring'); this.plan = list; for (let n = 0; n < C.prickly; n++) { let at; do at = 2 + Math.floor(r() * (list.length - 2)); while (list[at] === 'cactus' || list[at - 1] === 'cactus'); list.splice(at, 0, 'cactus'); } list.push('both');
    this.i = 0; this.sides = list.map(() => r() < .5 ? 'left' : 'right'); for (let i = 2; i < list.length; i++) if (this.sides[i] === this.sides[i - 1] && this.sides[i] === this.sides[i - 2]) this.sides[i] = this.sides[i] === 'left' ? 'right' : 'left'; this.on = null; this.times = []; this.early = 0; this.left = new Set(); this.hush(C.first);
  }
  hush(more = 0) { const [a, b] = CLOCKS.wait; this.next = this.t + more + a + (b - a) * this.rand() ** 1.4; }
  get u() { return Math.min(1, this.i / this.plan.length); }
  get what() { return this.plan[this.i]; }
  get wish() { return this.on === null || this.what === 'cactus' ? null : { at: this.on + .4 + (this.left.size < 2 && this.what === 'both' ? .12 : 0), what: [...this.left][0] }; }
  get average() { return mean(this.times); }
  // side: 'left' or 'right'
  do(at, side) {
    if (this.over || this.out !== null || !this.what) return; if (this.on === null || at < this.on) { if (this.t < this.quiet) return this.emit('swing', { side }); this.early++; this.emit('early', { side }); this.miss(this.i); if (this.out !== null) return; if (this.early > 2) { this.worth.push(0); return this.go(); } return this.hush(.35); } // hitting a sleeping clock does not help: it only takes longer
    if (this.what === 'cactus') { if (side !== this.side) return this.emit('swing', { side }); this.worth.push(0); this.emit('ouch', { side }); this.miss(this.i); return this.go(.5); }
    if (!this.left.has(side)) { this.slip++; this.emit('swing', { side, wrong: true }); return this.miss(this.i); } this.left.delete(side); const secs = at - this.on, more = this.left.size > 0; this.emit('snooze', { side, secs, more, both: this.what === 'both' }); if (more) return;
    const [a, b] = CLOCKS.fast, both = this.what === 'both'; if (!both) this.times.push(secs); this.worth.push(Math.max(.2, Math.min(1, 1 - (secs - (both ? .2 : 0) - a) / (b - a) * .8)) * .5 ** (this.slip + this.early)); this.go();
  }
  go(more = 0) { if (this.out !== null) return this.left.clear(); this.on = null; this.early = 0; this.i++; this.quiet = this.t + .3; if (this.i < this.plan.length) return this.hush(more + CLOCKS.after - .35); this.next = this.t + 1.9; this.emit('peace'); }
  step(dt) {
    if (this.over || this.lost(dt)) return; this.t += dt; if (this.i >= this.plan.length) { if (this.t >= this.next) { this.over = true; this.emit('over'); } return; }
    if (this.on === null) { if (this.t < this.next) return; this.on = this.t; this.slip = 0; this.side = this.sides[this.i]; this.left = new Set(this.what === 'both' ? ['left', 'right'] : this.what === 'ring' ? [this.side] : []); return this.emit(this.what === 'cactus' ? 'cactus' : 'ring', { side: this.side, both: this.what === 'both' }); }
    if (this.what === 'cactus') { if (this.t - this.on > CLOCKS.stay) { this.worth.push(1); this.emit('brave', { side: this.side }); this.go(); } } else if (this.t - this.on > CLOCKS.limit) { this.worth.push(0); this.times.push(CLOCKS.limit); this.emit('slept', { sides: [...this.left] }); this.left.clear(); this.miss(this.i); this.go(); }
  }
  get says() { return this.times.length ? `Average time: ${this.average.toFixed(2)} seconds` : ''; }
}

// ---------------------------------------------------------------- the speed bag
// The little ball swings from side to side, and on every beat it is out on one of them: hit it there. One punch a beat, so whoever hits too early has nothing left when it comes.
// Every hit plays the next note of the Can-Can. The second time round it is faster.
export const CANCAN = [0, 2, 5, 4, 2, 7, 7, 7, 9, 4, 5, 2, 2, 2, 5, 4, 2, 0, 12, 11, 9, 7, 5, 4, 2, 0]; // half tones above the key
export const SPEED = { slow: [.78, .58], fast: [.55, .41], win: .2, sharp: .055, twice: [2, 3], rest: 1.1, loose: 1.9 };
// slow, fast: seconds from beat to beat at the start and the end of each verse. win: so far off a hit may be, at most 42% of a beat. twice: how often in each verse the ball comes back to the same side. rest: to breathe between the verses, loose: after the last one the ball goes its own way
export class Speed extends Workout {
  static GRADES = [.7, .905];
  constructor(rand) {
    super(rand); this.plan = []; let side = this.rand() < .5 ? 'left' : 'right'; const flip = s => s === 'left' ? 'right' : 'left';
    for (const [v, [a, b]] of [SPEED.slow, SPEED.fast].entries()) { const same = new Set(); while (same.size < SPEED.twice[v]) { const k = 5 + Math.floor(this.rand() * (v ? 10 : 17)); if (![k - 1, k, k + 1].some(x => same.has(x))) same.add(k); } CANCAN.forEach((note, i) => { if (!same.has(i)) side = flip(side); this.plan.push({ side, note, v, same: same.has(i), P: a + (b - a) * i / (CANCAN.length - 1) }); }); } // never when it is at its fastest: nobody could see it coming
    this.i = 0; this.hits = this.run = 0; this.bias = 0; this.spent = null; this.wait = 0; this.last = flip(this.plan[0].side); this.from = .5; this.path = []; this.send(0, .5);
  }
  get beat() { return this.plan[Math.min(this.i, this.plan.length - 1)]; }
  get due() { return this.from + this.beat.P; }
  get win() { return Math.min(SPEED.win, this.beat.P * .42); }
  get u() { return Math.min(1, this.i / this.plan.length); }
  get key() { return this.i; }
  get wish() { return this.over || this.wait || this.spent || this.i >= this.plan.length ? null : { at: this.due, what: this.beat.side }; }
  // where the ball is: -1 out on the left, 1 out on the right
  get ball() { return this.at(this.t); }
  at(t) {
    const g = this.path.find(g => t < g.t1) || this.path.at(-1), T = t - g.t0; if (g.free) return Math.exp(-3 * T) * (g.a * Math.cos(5.5 * T) + (g.v + 3 * g.a) / 5.5 * Math.sin(5.5 * T)); if (t >= g.t1) return g.b * Math.cos(Math.PI * Math.min(.5, (t - g.t1) / g.P)); // nobody has hit it: it swings back by itself
    const D = g.t1 - g.t0, u = Math.max(0, T / D), h = u * u * (3 - 2 * u); return g.a + (g.b - g.a) * h + g.v * D * u * (1 - u) * (1 - u);
  }
  // It always starts from where it is and never jumps: hit too early or too late it only has a longer or a shorter way to the next beat, where it is on time again. v: how fast it is already, a hit stops it
  send(v = 0, t0 = this.t) {
    const side = this.beat.side === 'left' ? -1 : 1, t1 = this.due, P = this.beat.P, a = this.path.length ? this.ball : 0, D = t1 - t0, leg = (t0, t1, a, b, v = 0) => { const most = 3 * Math.abs(b - a) / (t1 - t0); return { t0, t1, a, b, P, v: Math.sign(v) === Math.sign(b - a) ? Math.max(-most, Math.min(most, v)) : 0 }; };
    if (this.last !== this.beat.side || !this.path.length) this.path = [leg(t0, t1, a, side, v)]; else { const out = -side * Math.min(1, D / P), mid = t0 + D * Math.abs(out - a) / (Math.abs(out - a) + Math.abs(side - out)); this.path = [leg(t0, mid, a, out, v), leg(mid, t1, out, side)]; } // back to the same side: over there and back again, not quite as far if time is short
  }
  hang(v = 0) { this.path = [{ free: true, t0: this.t, t1: Infinity, a: this.ball, v }]; }
  get pace() { return (this.at(this.t) - this.at(this.t - .004)) / .004; }
  do(at, side) {
    if (this.over || this.out !== null || this.wait || this.i >= this.plan.length) return; if (this.spent) return this.emit('swing', { side }); const off = at - this.due, b = this.beat;
    if (off < -this.win || side !== b.side) { this.spent = { side, early: side === b.side }; return this.emit('swing', { side }); }
    const sharp = Math.abs(off - this.bias) <= SPEED.sharp; this.bias = Math.max(-.07, Math.min(.07, this.bias + (off - this.bias) * .16)); this.worth.push(sharp ? 1 : .6); this.hits++; this.run++; this.emit('tap', { side, ball: this.ball, sharp, note: b.note, v: b.v, run: this.run, last: this.i === this.plan.length - 1 }); this.go();
  }
  go(v = 0) { const b = this.beat, due = this.due; this.last = b.side; this.from = due; this.spent = null; this.i++; if (this.i >= this.plan.length) { this.next = this.t + SPEED.loose; this.hang(v); return this.emit('loose'); } if (this.beat.v !== b.v) { this.wait = SPEED.rest; this.hang(v); return this.emit('verse'); } this.send(v); }
  step(dt) {
    if (this.over || this.lost(dt)) return; this.t += dt; if (this.i >= this.plan.length) { if (this.t >= this.next) { this.over = true; this.emit('over'); } return; }
    if (this.wait) { if ((this.wait -= dt) <= 0) { this.wait = 0; this.from = this.t; this.last = null; this.send(this.pace); } return; }
    if (this.t <= this.due + this.win) return; const s = this.spent; this.worth.push(0); this.run = 0; this.emit('gone', { side: this.beat.side, early: !!s?.early, wrong: !!s && !s.early }); this.miss(this.i); const v = this.pace; if (this.out === null) this.go(v); else this.hang(v);
  }
  get says() { return `${this.hits} of ${this.plan.length} hits`; }
}

// ---------------------------------------------------------------- the weights
// Tap, and he pulls: every tap brings the bar a bit higher, and it sinks all the time, the heavier the faster. At his shoulders before his strength is gone? Then one tap in the green, and he pushes it up. Tapping decides whether he can lift it, that last tap only how well: tapping alone would be the same for everybody with fast fingers, and nothing to get better at.
export const LIFT = { loads: [[1.4, 6, 3.3, 0], [1.4, 6, 3.3, 0], [1.9, 7, 3.3, 1], [1.9, 7, 3.3, 1], [2.4, 8, 3.4, 2], [2.9, 9, 3.6, 3], [3.4, 10, 3.9, 4]], patience: 3.5, gap: .035, rack: .5, sweep: .95, at: [.5, .76], green: [.34, .22], best: .34, up: 1.05, ouch: 1.5, first: .5 };
// loads: taps a second that only just hold it, taps from the floor to his shoulders if it did not sink, seconds of strength, and what hangs on the bar. patience: so long he waits for you. gap: taps closer together than that are one. rack: seconds at his shoulders when nothing counts, so that nobody pushes by accident. sweep: how long the hand takes across the scale, at, green: where the middle of the green may be and how wide it is, for the first and the last one. best: this part of the green is worth everything. up, ouch: seconds for a lift that worked, and for one that did not
export class Weights extends Workout {
  static GRADES = [.64, .89];
  constructor(rand) { super(rand); const L = LIFT, n = L.loads.length; this.plan = L.loads.map(([need, top, secs, load], i) => ({ need, top, secs, load, green: L.green[0] + (L.green[1] - L.green[0]) * i / (n - 1), mid: L.at[0] + (L.at[1] - L.at[0]) * this.rand() })); this.i = this.done = this.h = this.taps = 0; this.beats = []; this.how = 'ready'; this.since = 0; this.free = L.first; this.was = 0; }
  get lift() { return this.plan[Math.min(this.i, this.plan.length - 1)]; }
  get left() { return this.how === 'pull' ? Math.max(0, 1 - (this.t - this.since) / this.lift.secs) : 1; } // of his strength
  get rate() { return this.beats.filter(x => x > this.t - .7).length / .7; } // taps a second just now
  get hand() { return this.how === 'push' ? Math.min(1, (this.t - this.since) / LIFT.sweep) : 0; }
  get u() { return Math.min(1, this.i / this.plan.length); }
  get key() { return this.i + this.how + this.taps; }
  get wish() { return this.over ? null : this.how === 'ready' ? { at: Math.max(this.free, this.since) + .4, what: 'tap' } : this.how === 'pull' ? { at: this.beats.at(-1) + 1 / (this.lift.need + 4), what: 'tap' } : this.how === 'push' ? { at: this.since + this.lift.mid * LIFT.sweep, what: 'tap' } : null; }
  do(at, what) {
    if (this.over || this.out !== null || what !== 'tap') return;
    if (this.how === 'push') return this.push((at - this.since) / LIFT.sweep); if (this.how !== 'pull' && (this.how !== 'ready' || at < this.free) || at - this.beats.at(-1) < LIFT.gap) return;
    if (this.how === 'ready') { this.set('pull'); this.h = 0; } this.beats.push(at); if (this.beats.length > 12) this.beats.shift(); this.taps++; this.h = Math.min(1, this.h + 1 / this.lift.top); this.emit('heave', { h: this.h }); if (this.h > .999) { this.set('rack'); this.emit('rack'); }
  }
  // p: where the hand was, from 0 to 1. Beside the green he gets it up all the same, but it is not a pretty sight
  push(p) { const { mid, green } = this.lift, off = Math.abs(p - mid) / (green / 2), sharp = off <= LIFT.best, good = this.pretty = off <= 1; this.was = Math.max(0, Math.min(1, p)); this.worth.push(sharp ? 1 : good ? .8 : .5); this.done++; this.set('up'); this.emit('lift', { sharp, good, soon: p < mid, n: this.done, last: this.i === this.plan.length - 1 }); }
  set(how) { this.how = how; this.since = this.t; }
  fail(why) { this.worth.push(0); this.set(why); this.emit('drop', { why }); this.miss(this.i); }
  step(dt) {
    if (this.over || this.lost(dt)) return; this.t += dt; const e = this.t - this.since;
    if (this.how === 'ready') { if (this.t > this.free + LIFT.patience) this.fail('asleep'); } else if (this.how === 'pull') { this.h = Math.max(0, this.h - this.lift.need / this.lift.top * dt); if (e >= this.lift.secs) this.fail('heavy'); }
    else if (this.how === 'rack') { if (e >= LIFT.rack) { this.set('push'); this.emit('ready'); } } else if (this.how === 'push') { if (e >= LIFT.sweep) this.push(1); }
    else if (e > (this.how === 'up' ? LIFT.up + (this.i === this.plan.length - 1 ? .6 : 0) : LIFT.ouch)) { this.i++; if (this.i >= this.plan.length) { this.over = true; return this.emit('over'); } this.set('ready'); this.h = 0; this.beats = []; this.free = this.t; this.emit('next', { i: this.i, load: this.lift.load }); }
  }
  get says() { return `${this.done} of ${this.plan.length} lifts`; }
}

// ---------------------------------------------------------------- cardio
// He runs on the treadmill, and somebody keeps putting things on it. Each wants its own way out: jump, duck, or a step to the left or right. As with every dodge, the later the better, as long as it is in time.
export const RUN = { things: 24, gap: [1.75, .98], see: [2, 1.3], first: 1.9, len: .56, free: .3, late: .05, sharp: .36, sigh: 1.6 };
// gap: seconds from thing to thing at the start and the end. see: how long it is on its way. len: how long he stays up, down or on the side. free: when he can do something else. late: so long after it has arrived a move still counts. sharp: so much before it arrives is just in time
export const WAYS = ['jump', 'duck', 'left', 'right'];
export class Run extends Workout {
  static GRADES = [.76, .895];
  constructor(rand) {
    super(rand); let t = RUN.first; this.plan = []; const first = [...WAYS].sort(() => this.rand() - .5);
    for (let i = 0; i < RUN.things; i++) { const k = i / (RUN.things - 1), a = this.plan.at(-1)?.way, b = this.plan.at(-2)?.way, way = first[i] || pick(WAYS.filter(x => x !== a || x !== b), this.rand); this.plan.push({ way, due: t, see: RUN.see[0] + (RUN.see[1] - RUN.see[0]) * k, new: i < WAYS.length }); t += (RUN.gap[0] + (RUN.gap[1] - RUN.gap[0]) * k) * (.92 + this.rand() * .16); } // one of each to begin with, and never three times the same
    this.i = 0; this.act = null; this.past = 0;
  }
  get thing() { return this.plan[this.i]; }
  get u() { return Math.min(1, this.i / this.plan.length); }
  get key() { return this.i; }
  get wish() { return this.over || !this.thing ? null : { at: this.thing.due - .2, what: this.thing.way }; }
  doing(at) { const a = this.act; return a && at >= a.at && at < a.at + RUN.len ? a.way : null; }
  do(at, way) { if (this.over || this.out !== null || !way || this.act && at < this.act.at + RUN.free) return; this.act = { way, at }; this.emit('move', { way }); }
  step(dt) {
    if (this.over || this.lost(dt)) return; this.t += dt; const x = this.thing; if (!x) { if (this.t > this.next) { this.over = true; this.emit('over'); } return; } if (this.t < x.due) return;
    const a = this.act, ok = this.doing(x.due) === x.way || a?.way === x.way && a.at >= x.due && a.at <= x.due + RUN.late; if (!ok && this.t < x.due + RUN.late) return;
    if (ok) { const lead = x.due - a.at, sharp = lead <= RUN.sharp; this.past++; this.worth.push(sharp ? 1 : .6); this.emit('past', { way: x.way, sharp, n: this.past }); } else { this.worth.push(0); this.hit = this.t; this.emit('crash', { way: x.way, i: this.i, moved: this.doing(x.due) }); this.miss(this.i); }
    if (this.out === null && ++this.i >= this.plan.length) { this.next = this.t + RUN.sigh; this.emit('home'); }
  }
  get says() { return `${this.past} of ${this.plan.length} things dodged`; }
}

// ---------------------------------------------------------------- what the page needs to know. A new exercise is a class above, a file that shows it, and a line here (its picture and its look are in gympage.js)
export const WORKOUTS = { rope: { name: 'Jump rope', does: 'Hop to the tune', make: Rope }, bag: { name: 'Heavy bag', does: 'Hit what lights up', make: Bag }, clocks: { name: 'Reaction time', does: 'Whack what rings', make: Clocks }, speed: { name: 'Speed bag', does: 'Left, right, left', make: Speed }, weights: { name: 'Weights', does: 'Tap like crazy', make: Weights }, cardio: { name: 'Cardio', does: 'Run and dodge', make: Run } };
export const PRAISE = ['', 'GOOD WORK!', 'STRONG!', 'SUPERB!'], praise = w => w.marks === 3 && !w.misses ? 'FLAWLESS!' : PRAISE[w.marks]; // for 1, 2 and 3 marks
