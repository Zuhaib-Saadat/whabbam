// The lessons. Pure, like the rules: they pose the opponent, watch the events and say what went wrong. gym.js starts and draws them.
import { Sim, COMBOS, BEAT, JUGGLE, STRIKE, MIN_GAP, beats } from './sim.js';
import { FOES } from './foes.js';
import { MODES, LADDER } from './modes.js';

// ---------------------------------------------------------------- the first lesson: one move at a time against a chef who cannot hurt you
const T = (touch, tilt) => [
  { say: touch ? 'TAP' : 'PRESS A AND D', sub: 'Tap left and right to jab', guard: 'low', kind: 'jab', n: 3 },
  { say: touch ? 'SWIPE UP' : 'PRESS W', sub: 'Uppercut!', guard: 'low', kind: 'upper', n: 1 },
  { say: touch ? 'SWIPE SIDEWAYS' : 'PRESS Q OR E', sub: 'A big hook', guard: 'low', kind: 'hook', n: 1 },
  { say: touch ? 'SWIPE DOWN' : 'PRESS S', sub: 'He is hiding his face, so hit his belly', guard: 'high', kind: 'body', n: 2 },
  { say: !touch ? 'LEFT OR RIGHT ARROW' : tilt ? 'TILT LEFT OR RIGHT' : 'SWIPE THE BOTTOM STRIP', sub: 'Dodge when the arrows shrink', attack: 'upper', n: 2 },
  { say: !touch ? 'DOWN ARROW' : tilt ? 'TIP THE TOP FORWARD' : 'SWIPE DOWN ON THE STRIP', sub: 'Duck under a wide punch', attack: 'hook', n: 1 },
  { say: touch ? 'HOLD, THEN LET GO' : 'HOLD SPACE, THEN LET GO', sub: touch ? 'Special! Or swipe up or sideways while holding' : 'Special! Or press W or Q while holding', special: true, guard: 'low', n: 1 },
  { say: 'WELL DONE!', sub: 'Want bigger moves? Visit the gym', read: 2.4, guard: 'low', n: 1 },
];
export class Tutorial {
  constructor(touch, tilt) { this.speak(touch, tilt); this.i = 0; this.got = 0; this.pause = 0; this.read = 0; }
  speak(touch, tilt) { this.tilt = tilt; this.steps = T(touch, tilt); } // also when the phone turns out to have no tilt sensor after all
  get step() { return this.steps[this.i]; }
  get done() { return this.i >= this.steps.length; }
  // before every rules step: keep the chef healthy and in the right pose
  hold(sim, dt) {
    const f = sim.foe, s = this.step; if (!s || f.state === 'enter') return; this.pause = Math.max(0, this.pause - dt);
    f.hp = f.max; f.daze = f.blocked = 0; sim.chain = 0; f.queue = []; if (s.special && !sim.p.special) sim.p.meter = 1; else if (!s.special) sim.p.meter = Math.min(sim.p.meter, .5);
    if (f.state === 'idle') { f.wait = 1e9; if (s.guard) { f.guard = s.guard; f.guardHits = 0; } if (s.attack && !this.pause && f.t > .7) sim.wind({ kind: s.attack, hand: sim.rand() < .5 ? 'left' : 'right', wind: 1.5 }); }
    if (s.read && this.read < s.read && (this.read += dt) >= s.read) sim.emit('told'); // nothing to do, only to read
  }
  // returns 'hit' for progress, 'next' when a step is finished
  on(e) {
    const s = this.step; if (!s) return ''; const ok = s.read ? e.type === 'told' : s.special ? e.type === 'hit' && e.special && e.last : s.attack ? e.type === 'dodge' : e.type === 'hit' && e.kind === s.kind && !e.special;
    if (!ok) return ''; if (++this.got < s.n) return 'hit'; this.i++; this.got = 0; this.pause = 1; return 'next';
  }
}

// ---------------------------------------------------------------- what the gym's lessons share
// For the display: marks = what to do and when, [{ icon, at: seconds, state: '' | 'on' | 'ok' | 'bad' }]; now = the moment on that same line, or null;
// count = 'x of y'; beeps goes up by one for every beep; rev goes up when there is something new to read, and mood says what it is: good | miss | hint (nothing went wrong).
const lagOf = (touch, tilt) => !touch ? .1 : tilt ? .18 : .14; // a tilt takes longer to register than a key
const goBy = (dir, touch, tilt) => { const d = dir === 'duck' ? 'down' : dir; return !touch ? `press the ${d} arrow` : !tilt ? `swipe ${d} on the strip` : dir === 'duck' ? 'tip the top forward' : 'tilt ' + dir; };
class Lesson {
  constructor() { this.i = this.got = this.rev = this.beeps = this.still = 0; this.pause = .3; this.mood = ''; this.marks = []; this.now = null; this.quiet = true; }
  get step() { return this.steps[this.i]; }
  get done() { return this.i >= this.steps.length; }
  // nobody gets hurt here, he never tires, and nothing happens by itself
  keep(sim) {
    const f = sim.foe, p = sim.p; this.sim = sim; f.hp = f.max; f.daze = f.blocked = f.tough = 0; f.queue = []; sim.chain = 0; p.hp = sim.maxHp; p.meter = Math.min(p.meter, .5);
    if (p.lean) { this.lean = p.lean; this.leanAt = sim.t - p.leanT; this.leanEnd = sim.t; } if (f.state === 'idle') { f.wait = 1e9; f.guardHits = 0; }
  }
  // how the last lean relates to the punch that just landed: '' none, 'way' the wrong way, 'early' the right way but over already
  slip(a, since = 0) { return !this.lean || this.sim.t - this.leanEnd > .7 || this.leanAt < since ? '' : a.beats.includes(this.lean) ? 'early' : 'way'; }
  tell(mood, sub) { this.mood = mood; if (sub) this.step.sub = sub; this.rev++; return mood === 'good' ? 'hit' : mood; }
  nudge(dt, sub) { if ((this.still += dt) > 5) { this.still = 0; this.tell('hint', sub); } } // whoever just stands there is told once more what to do
  lit(n, state = 'ok') { this.marks.forEach((m, i) => { m.state = i < n ? state : ''; }); }
  beep(i) { this.beeps++; if (i !== undefined && this.marks[i] && !this.marks[i].state) this.marks[i].state = 'on'; }
  // two beeps to count in, the third is the moment to dodge the punch that is coming
  countIn(f, help) { const left = f.state === 'wind' ? f.atk.T - f.t + STRIKE : STRIKE - f.t; this.now = Math.max(-.2, 1 + this.lag - left); if (help) while (this.told < 3 && this.now >= this.told * .5) this.beep(this.told++); }
  next() { this.i++; this.got = this.still = 0; this.pause = .8; this.mood = 'good'; this.rev++; this.lay?.(); return 'next'; }
}

// ---------------------------------------------------------------- the timed moves
const TICK = (BEAT[0] + BEAT[1]) / 2; // seconds between two beeps, so that a slip to either side still counts
const ENOUGH = 2; // hits in a row in the air are enough to go on; the fourth is for those who want it
const high = air => air ? (air.zone[0] + air.zone[1]) / 2 * air.T : (JUGGLE.from + JUGGLE.to * JUGGLE.flights[0]) / 2; // the best moment to throw the punch, in seconds of that flight; without one, about where it is in the first
const SOON = .25; // a punch this shortly before the dodge may still turn into the big one, so nobody is told off before that
export const MOVES = {
  gut: { name: 'Gut Buster', does: 'When he hides his face', use: 'Use it when he hides his face', icons: ['body', 'body', 'jab', 'body'], guard: 'high', steps: (touch, tilt) => [
    { say: touch ? 'SWIPE DOWN TWICE' : 'PRESS S TWICE', sub: 'Once on each beep', beep: true, two: true, marks: ['body', 'body'] },
    { say: touch ? 'DOWN, DOWN, TAP, DOWN' : 'PRESS S, S, A, S', sub: (touch ? 'The tap' : 'A') + ' lifts his hands. Then hit low!', beep: true, marks: ['body', 'body', 'jab', 'body'] },
    { say: 'NOW WITHOUT BEEPS', sub: 'Same beat: ' + (touch ? 'down, down, tap, down' : 'S, S, A, S'), n: 2, marks: ['body', 'body', 'jab', 'body'] },
  ] },
  onetwo: { name: 'One-Two-Boom', does: 'When he hides his belly', use: 'Use it when he hides his belly', icons: ['jabL', 'jabR', 'upper'], guard: 'low', steps: (touch, tilt) => [
    { say: touch ? 'TAP LEFT, TAP RIGHT' : 'PRESS A, THEN D', sub: 'One on each beep', beep: true, two: true, marks: ['jabL', 'jabR'] },
    { say: touch ? 'TAP, TAP, SWIPE UP' : 'A, D, THEN W', sub: 'Left, right, boom!', beep: true, marks: ['jabL', 'jabR', 'upper'] },
    { say: 'NOW WITHOUT BEEPS', sub: 'Same beat: left, right, boom!', n: 2, marks: ['jabL', 'jabR', 'upper'] },
  ] },
  spin: { name: 'Turnaround', does: 'Dodge, then punch the same way', use: 'In his combos: after the last punch', icons: ['left', 'hookL'], guard: 'low', steps: (touch, tilt) => {
    const way = (dir, key) => ({ say: !touch ? `${dir} ARROW, THEN ${key}` : `${tilt ? 'TILT' : 'DODGE'} ${dir}, SWIPE ${dir}`, sub: touch && !tilt ? 'Dodge on the strip, then swipe above it' : 'Dodge, and punch at once', attack: { kind: 'overhead', hand: dir.toLowerCase() } });
    return [{ ...way('LEFT', 'E'), marks: ['left', 'hookL'] }, { ...way('RIGHT', 'Q'), marks: ['right', 'hookR'] }, { say: 'NOW YOU CHOOSE', sub: touch ? 'Dodge either way, swipe the same way' : 'Left arrow and E, or right arrow and Q', n: 2, attack: { kind: 'upper' }, marks: ['side', 'hook'] }];
  } },
  launch: { name: 'WHABBAM!', does: 'Breaks his combos!', use: 'Only this breaks his combos!', icons: ['duck', 'upper', 'fist'], guard: 'low', steps: (touch, tilt) => {
    const duck = goBy('duck', touch, tilt), attack = { kind: 'hook' };
    return [
      { say: 'BEEP, BEEP, DUCK!', sub: 'Third beep: ' + duck, want: 'duck', n: 2, beep: true, attack, marks: ['beep', 'beep', 'duck'] },
      { say: touch ? 'DUCK, THEN SWIPE UP' : 'DOWN ARROW, THEN W', sub: 'Duck on the third beep, then punch', want: 'launch', beep: true, attack, marks: ['beep', 'beep', 'duck', 'upper'] },
      { say: 'HIT HIM AS HE FALLS', sub: 'Watch the bar. Punch when it says NOW!', want: 'juggle', n: 2, beep: true, fly: true, marks: ['fist', 'fist'] },
      { say: 'KEEP HIM UP!', sub: 'NOW! gets shorter with every hit', want: 'slam', beep: true, fly: true, marks: ['fist', 'fist', 'fist', 'fist'] },
      { say: 'ALL TOGETHER', sub: 'Duck late, uppercut, hit him as he falls', want: 'all', n: 2, beep: true, attack, marks: ['beep', 'beep', 'duck', 'upper', 'fist'] },
    ];
  } },
};
export class Move extends Lesson {
  constructor(id, touch, tilt) { super(); this.id = id; this.name = MOVES[id].name; this.use = MOVES[id].use; this.soon = null; this.seq = COMBOS[id].seq; this.row = 0; this.last = null; this.open = null; this.clock = -1; this.halt = -9; this.bye = this.up = this.tries = 0; this.ahead = .18; /* how long before the best moment in the air it beeps: follows the pupil, some wait for the beep and some know it */ this.speak(touch, tilt); }
  speak(touch, tilt) { this.touch = touch; this.tilt = tilt; this.steps = MOVES[this.id].steps(touch, tilt); this.lag = lagOf(touch, tilt); this.lay(); }
  get count() { const n = this.step?.n || 1; return n > 1 ? `${this.got} of ${n}` : ''; }
  lay() { // the marks of this step on their line
    const s = this.step; this.now = null; this.row = this.bye = this.tries = 0; this.last = this.open = this.soon = null; if (this.sim?.foe.state === 'air') this.sim.foe.dropped = true; /* he lands in peace while the new line is read */ if (!s) return;
    const T = this.seq ? s.marks.map((_, i) => i * TICK) : s.fly || !s.beep ? s.marks.map((_, i) => i) : [0, .5, 1, 1.45, 1.45 + high()]; this.marks = s.marks.map((icon, i) => ({ icon, at: T[i], state: '' }));
  }
  miss(why) { return this.tell('miss', why); }
  well(more) { if (++this.got >= (this.step.n || 1)) return this.next(); return this.tell('good', more || 'Yes! Once more'); }

  hold(sim, dt) {
    this.keep(sim); const f = sim.foe, s = this.step, w = sim.p.flow; if (!s || f.state === 'enter') return; this.pause = Math.max(0, this.pause - dt); if (this.bye && (this.bye = Math.max(0, this.bye - dt)) === 0) sim.emit('enough');
    if (f.state === 'idle') {
      if (!w || sim.t - w.at > 1.1) f.guard = MOVES[this.id].guard; // in the middle of a row his hands go where the rules put them: that is the picture to learn
      if (!this.pause && !this.bye && f.t > .55) { if (s.attack) { sim.wind({ hand: sim.rand() < .5 ? 'left' : 'right', wind: 1.5, ...s.attack }); this.told = 0; this.lit(0); this.open = null; } else if (s.fly) { sim.fly(0, 0); this.told = this.up = 0; this.slow = false; if (s.want === 'slam' || !this.got) this.lit(0); } }
    }
    if (f.state === 'stun' && !this.seq) f.len = Math.min(f.len, 1.5); // no long wait for the next try
    if (this.seq) this.metronome(sim, dt, s); else this.count3(sim, dt, s);
    if (this.open && !sim.p.opening) { this.open = null; if (sim.p.punch?.kind !== this.id) sim.emit('late'); } // the chance is gone, used or not
    if (this.soon !== null && sim.t - this.soon > SOON) { this.soon = null; sim.emit('early'); }
    if (this.last && this.row && sim.t - this.last.at > 1.1) { const left = (s.two ? 2 : this.seq.length) - this.row; this.last = null; this.row = 0; this.lit(0); if (left > 0) sim.emit('stopped', { left }); }
  }
  // rows: beep, beep, beep, rest, over and over; the first beep waits until there is something to hit
  metronome(sim, dt, s) {
    if (!s.beep || this.pause) { this.now = null; this.clock = -TICK; return; } const was = this.clock, n = this.marks.length; this.clock += dt; if (this.clock >= (n + 2) * TICK) this.clock = 0;
    const i = Math.floor(this.clock / TICK + 1e-6); if (i >= 0 && i < n && (was < 0 || this.clock === 0 || Math.floor(was / TICK + 1e-6) !== i)) { if (!i && !this.row) this.lit(0); this.beep(this.row && this.row !== i ? undefined : i); } this.now = this.clock < (n - .5) * TICK ? this.clock : null;
  }
  // against a punch: two beeps to count in, the third is the moment. In the air: one beep for each flight.
  count3(sim, dt, s) {
    const f = sim.foe, help = s.beep && !(s.want === 'all' && this.got); if (!s.beep) return;
    if (f.state === 'air') { if (help && !this.told && !f.dropped && f.t >= high(f.air) - this.ahead + (f.air.n ? 0 : .04) /* the first moment is long */) { this.told = 1; this.beep(s.want === 'slam' ? f.air.n : s.want === 'all' ? 4 : this.got); } if (f.t < .1) this.told = 0; this.now = s.want === 'all' && !f.dropped ? 1.45 + f.t : null; return; }
    if (f.state !== 'wind' && f.state !== 'strike') { if (this.now !== null && (this.now += dt) > 1.7) this.now = null; return; }
    this.countIn(f, help);
  }

  on(e) {
    const s = this.step; if (!s || !this.sim || this.sim.foe.state === 'enter') return '';
    return this.seq ? this.inRow(e, s) : this.id === 'spin' ? this.inTurn(e, s) : this.inAir(e, s);
  }
  inRow(e, s) {
    const { seq, touch } = this, gut = this.id === 'gut', tap = touch ? 'the tap' : 'A';
    if (e.type === 'stopped') { this.halt = this.sim.t; return this.miss(gut ? !s.two && e.left === 2 ? `Do not stop! Now ${tap}` : 'Do not stop! Down once more' : e.left > 1 ? 'Keep going! Two more' : s.two ? 'Now the other hand' : touch ? 'Do not stop! Swipe up' : 'Do not stop! Press W'); }
    if (e.type === 'flow' && e.id === this.id && s.two) return this.well();
    if (e.type === 'combo' && e.id === this.id && !s.two) return this.well();
    if (e.type !== 'punch') return ''; const at = this.sim.p.punch?.at ?? this.sim.t, gap = this.last ? at - this.last.at : 9; let n = gap > 1.1 ? 0 : this.row, why = '';
    if (e.kind !== seq[n]) why = !n && this.sim.t - this.halt < 1.5 ? 'Too slow! Start again and do not wait' : gut ? [touch ? 'Start low: swipe down' : 'Start low: press S', 'Not yet! Down once more', `Now ${touch ? 'a tap' : 'A'}! It lifts his hands`, touch ? 'His belly is free: swipe down' : 'His belly is free: press S'][n] : !n ? touch ? 'Start with a tap on the left' : 'Start with A' : n === 1 ? 'First one more jab' : touch ? 'Now swipe up!' : 'Now press W!';
    else if (n && gap < BEAT[0]) why = 'Too fast! Leave a little gap'; else if (n && gap > BEAT[1]) why = gut && n === 2 ? `Too slow! Do not wait with ${tap}` : s.beep ? 'Too slow! One on every beep' : 'Too slow! A bit quicker';
    else if (n === 1 && COMBOS[this.id].swap && this.last.hand === e.hand) why = 'Use the other hand!';
    this.last = { at, hand: e.hand }; if (why) { this.row = e.kind === seq[0] ? 1 : 0; this.lit(this.row); return this.miss(why); }
    this.row = n + 1; this.lit(this.row); if (this.row === seq.length) this.row = 0; return '';
  }
  inTurn(e, s) {
    const dir = this.open?.dir, key = { left: 'E', right: 'Q' }[dir], hook = this.touch ? 'swipe ' + dir : 'press ' + key;
    if (e.type === 'dodge') { this.open = { dir: e.dir }; this.lit(1); return ''; }
    if (e.type === 'combo' && e.id === 'spin') { this.lit(2); return this.well('Yes! Now once more'); }
    if (e.type === 'early') return this.miss('Too early! Dodge first, then punch');
    if (e.type === 'late') return this.miss(this.touch ? 'Too slow! Swipe right after the dodge' : 'Too slow! Punch right after the dodge');
    if (e.type === 'hurt') return this.miss(this.slip(e.atk) === 'early' ? 'Too early! Wait until the arrow shrinks' : s.attack.kind === 'upper' ? 'Dodge first: left or right' : `Dodge first: go ${e.atk.beats[0]}`);
    if (e.type !== 'punch') return ''; if (e.kind === 'spin') { this.open = this.soon = null; return ''; }
    if (this.open) return this.miss(e.kind === 'hook' ? `Wrong way! Dodged ${dir}? Then ${hook}` : `Not that one: ${hook}`);
    if (e.kind === 'hook' && ['wind', 'strike'].includes(this.sim.foe.state)) this.soon = this.sim.t; return '';
  }
  inAir(e, s) {
    const up = this.touch ? 'swipe up' : 'press W', w = s.want, air = w === 'juggle' || w === 'slam' || (w === 'all' && this.real);
    if (e.type === 'dodge') {
      if (!e.perfect) return this.miss(this.sim.t - this.leanAt > .5 ? 'Much too early! Wait for the third beep' : 'A bit too early! Wait for the third beep'); this.lit(3); if (w === 'duck') return this.well('Perfect! Once more'); this.open = {}; return '';
    }
    if (e.type === 'hurt') { const how = this.slip(e.atk); return this.miss(how === 'way' ? 'Not sideways: duck!' : how === 'early' ? 'Much too early! Wait for the third beep' : 'Too late! Duck a bit sooner'); }
    if (e.type === 'early') return this.miss(`Duck first, then ${up}`); if (e.type === 'late') return this.miss(`Too slow! Duck and ${up} at once`);
    if (e.type === 'punch') { if (e.kind === 'launch') this.open = this.soon = null; else if (this.open && e.kind !== 'upper') return this.miss(this.touch ? 'Not that one: swipe up' : 'Not that one: press W'); else if (s.attack && w !== 'duck' && ['wind', 'strike'].includes(this.sim.foe.state)) { if (e.kind === 'upper') this.soon = this.sim.t; else return this.miss(`Duck first, then ${up}`); } return ''; }
    if (e.type === 'combo' && e.id === 'launch') { this.real = true; this.up = 0; this.slow = false; this.lit(4); return w === 'launch' ? this.well() : ''; }
    if (e.type === 'enough') return this.next(); if (e.type === 'whiff' && this.told && !this.sim.foe.dropped) this.slow = true; // after the beep, but too late
    if (e.type === 'juggle') {
      this.up = e.n; this.slow = false;
      if (w === 'slam') { this.lit(e.n); if (e.last) this.bye = 1.3; return this.tell('good', e.last ? 'ALL FOUR! That is as good as it gets!' : ['One! The next one is shorter', 'Two! That is enough. More?', 'Three! The last one is tiny'][e.n - 1]); }
      if (w === 'juggle') { this.lit(this.got + 1); return this.well('Got him! Again'); } if (w === 'all' && this.real) { this.real = false; this.lit(5); return this.well('WHABBAM! Now without beeps'); } return '';
    }
    if (e.type === 'drop' && air) {
      const n = this.up; this.real = false; if (e.early) this.ahead = Math.max(0, this.ahead - .07); else if (this.slow) this.ahead = Math.min(.3, this.ahead + .07); if (w === 'juggle' && n) return ''; // he got one: fine for now
      if (w === 'slam' && n >= (this.tries++ < 3 ? ENOUGH : 1)) { this.bye = 1.2; return this.tell('good', n > 1 ? `${n} hits in the air! Well done` : 'That will do! It takes practice'); }
      if (w === 'slam') this.lit(0); return this.miss(e.early ? 'Too early! Wait until it says NOW!' : n ? 'Too late! The second one is shorter' : 'Too late! Hit him before he lands');
    } return '';
  }
}

// ---------------------------------------------------------------- staying on your feet: breath, his counters, the stars after one that hit, and the extra hearts
// drill: what the result page offers to practise. asks (in the lessons below): what the rules leave out of a lesson unless it asks for it.
export const SKILLS = {
  breathe: { name: 'Breathe', does: 'Tired punches miss', use: 'Rest a little, dodge late', drill: 'your breathing', icons: ['jabL', 'jabR', 'rest'], make: (touch, tilt) => new Breathe(touch, tilt) },
  payback: { name: 'Payback', does: 'When he shouts GOTCHA!', use: 'GOTCHA! Dodge, then hit back', drill: 'beating GOTCHA!', icons: ['fist', 'duck', 'fist'], make: (touch, tilt) => new Payback(touch, tilt) },
  stars: { name: 'Seeing Stars', does: 'When GOTCHA! hits you', use: 'Stars? Do not punch, just dodge', drill: 'seeing stars', icons: ['star', 'nofist', 'side'], make: (touch, tilt) => new Stars(touch, tilt) },
  pumped: { name: 'Pumped Up', does: 'Beat 3 in a row', use: '3 wins in a row: 2 extra hearts', drill: 'getting pumped', icons: ['three', 'extra', 'extra'], make: (touch, tilt, crew) => new Pumped(touch, tilt, crew) },
};
class Skill extends Lesson {
  constructor(id, touch, tilt) { super(); Object.assign(this, { id, name: SKILLS[id].name, use: SKILLS[id].use, at: 0 /* when he began his punch */, busy: 0 /* punches thrown at him since */, hitAt: -9 /* when the pupil was last hit without having moved */ }); this.speak(touch, tilt); }
  speak(touch, tilt) { this.touch = touch; this.tilt = tilt; this.lag = lagOf(touch, tilt); this.steps = this.words(touch, tilt); this.lay(); }
  get count() { const n = this.step?.n || 1; return n > 1 ? `${this.got} of ${n}` : ''; }
  // Any punch will do in these two, so his guard is never where it lands. Nobody has to wait long for him to get up, either.
  easy(sim) {
    const f = sim.foe, q = sim.p.punch; if (f.state === 'idle') f.guard = q?.kind === 'body' ? 'high' : 'low'; if (f.state === 'stun') f.len = Math.min(f.len, 1.2); if (f.state === 'down' || f.state === 'recover') f.len = Math.min(f.len, .7);
    if (f.state === 'air' && f.t > f.air.T - .02) f.dropped = true; // he may land in peace: juggling is not what this is about, so no word about being too late
  }
  // has the pupil dodged at all since he began this punch, whichever way?
  get moved() { return !!this.lean && this.leanEnd > this.at; }
  hitWhy(a) { return this.moved ? a.beats.includes(this.lean) ? 'Too early! Wait for the arrow' : `Wrong way! The arrow said ${a.beats[0]}` : ''; }
  poke(dt) { if (!this.pause) this.nudge(dt, this.touch ? 'Tap left or right to punch him' : 'Press A or D to punch him'); }
  scold(gap) { const T = this.sim.t; if (T - (this.scoldAt ?? -9) < gap) return false; this.scoldAt = T; return true; } // not at every tap of somebody who hammers
  // this one is meant to hit: no arrow comes up, and no dodge helps
  sure(a) { a.beats = []; a.lead = 0; }
  // a dodge that starts just after the blow: then being late was the mistake, whatever was said before
  tardy(e) { return e.type === 'lean' && this.sim.t - this.hitAt < .6; }
}
export class Payback extends Skill {
  constructor(touch, tilt) { super('payback', touch, tilt); this.open = false; }
  words() {
    return [
      { say: 'PUNCH HIM', sub: 'He shouts GOTCHA! and hits back. Dodge!', want: 'dodge', wind: 1.35, kinds: ['hook'], marks: ['fist', 'duck'] },
      { say: 'DODGE, THEN HIT BACK', sub: 'Any punch, right after the dodge', want: 'payback', n: 2, wind: 1.1, kinds: ['hook', 'straight'], marks: ['fist', 'any', 'fist'] },
      { say: 'WATCH FOR GOTCHA!', sub: 'Keep punching. He picks the moment', want: 'payback', n: 2, wind: .8, free: 2, kinds: ['overhead', 'hook'], marks: ['fist', 'any', 'fist'] },
    ];
  }
  lay() { this.marks = (this.step?.marks || []).map((icon, i) => ({ icon, at: i, state: '' })); this.now = null; this.free = this.step?.free || 0; } // free: so many punches before he catches one
  hold(sim, dt) {
    this.keep(sim); this.easy(sim); const f = sim.foe, s = this.step; if (!s || f.state === 'enter') { sim.trap = null; return; } this.pause = Math.max(0, this.pause - dt);
    if (f.state === 'idle') { sim.trap = this.pause || this.free ? null : { kind: s.kinds[this.got % s.kinds.length], wind: s.wind }; this.poke(dt); }
    if (this.open && !sim.p.opening) { this.open = false; if (sim.p.punch?.kind !== 'launch') sim.emit('late'); }
  }
  well(more) { if (++this.got >= (this.step.n || 1)) return this.next(); this.free = this.step.free ? 1 + Math.floor(this.sim.rand() * 3) : 0; return this.tell('good', more); }
  on(e) {
    const s = this.step; if (!s || !this.sim) return ''; const pay = s.want === 'payback', a = e.atk;
    if (e.type === 'punch') { this.still = 0; if (this.sim.foe.atk?.counter) this.busy++; }
    if ((e.type === 'hit' || e.type === 'block') && this.free) this.free--;
    if (e.type === 'evade') { this.lit(1); this.at = this.sim.t; this.busy = 0; }
    if (e.type === 'dodge') { this.lit(2); if (!pay) return this.well(); this.open = true; }
    if (e.type === 'combo' && e.payback) { this.open = false; this.lit(3); return pay ? this.well('WHABBAM! Once more') : ''; }
    if (e.type === 'late') return this.tell('miss', 'Too slow! Hit him right after the dodge');
    if (this.tardy(e)) { this.hitAt = -9; return this.tell('miss', 'Too late! Go as soon as the arrow comes'); }
    if (e.type !== 'hurt') return ''; this.free = 0; if (!this.moved) this.hitAt = this.sim.t;
    return this.tell('miss', this.hitWhy(a) || (this.busy > 1 ? 'Stop punching! After GOTCHA! you dodge' : a.beats[0] === 'duck' ? `GOTCHA! So dodge: ${goBy('duck', this.touch, this.tilt)}` : 'GOTCHA! means dodge: follow the arrow'));
  }
}
export class Breathe extends Skill {
  constructor(touch, tilt) { super('breathe', touch, tilt); this.asks = { breath: true }; this.gifts = this.tries = this.since = this.dry = 0; this.told = 3; } // gifts goes up when a late dodge gave breath, for the display
  words(touch) {
    return [
      { say: 'PUNCH LIKE CRAZY', sub: 'The blue bar is your breath', want: 'tired', marks: [] },
      { say: 'STOP AND BREATHE', sub: 'Tired punches miss! Let the bar fill up', want: 'rest', marks: [] },
      { say: 'DODGE ON THE THIRD BEEP', sub: 'A late dodge gives you breath', want: 'late', marks: ['beep', 'beep', 'any'] },
      { say: 'STAY IN THE BLUE', sub: 'Punch, but rest before it turns red', want: 'last', n: 8, marks: ['jabL', 'jabR', 'rest'] },
    ];
  }
  lay() { this.marks = (this.step?.marks || []).map((icon, i) => ({ icon, at: i / 2, state: '' })); this.now = null; }
  hold(sim, dt) {
    this.keep(sim); this.easy(sim); const s = this.step, f = sim.foe, p = sim.p; if (!s) return; if (f.state === 'enter') { p.breath = 1; return; } this.pause = Math.max(0, this.pause - dt); p.flow = p.opening = null; // one thing at a time: no rows and no turnaround here
    if (s.want === 'tired') {
      if (!this.since) return this.pause ? 0 : this.nudge(dt, this.touch ? 'Tap, tap, tap! As fast as you can' : 'A, D, A, D! As fast as you can');
      if ((this.since += dt) > 6) { p.rested = 0; if (!this.pushed) { this.pushed = true; this.tell('hint', this.touch ? 'Faster! Use both thumbs' : 'Faster! Do not stop'); } } // too slow to run out: from now on he does not get any back
      if (p.breath < .08 && p.punch && !p.punch.done) p.punch.wide = true; // in a fight that is a matter of luck, here everybody gets to see it
    } else if (s.want === 'rest') { if (p.breath > .5) sim.emit('rested'); }
    else if (s.want === 'late') {
      if (f.state === 'idle' && !this.pause && f.t > .55) { sim.wind({ kind: 'straight', hand: sim.rand() < .5 ? 'left' : 'right', wind: 1.5 }); this.told = this.busy = 0; this.at = sim.t; this.lit(0); p.breath = Math.max(p.breath, .6); }
      if (f.state === 'wind' || f.state === 'strike') this.countIn(f, true); else this.now = null;
      if (['idle', 'wind', 'strike'].includes(f.state)) p.breath = Math.min(p.breath, .7); // room in the bar, so that the gift can be seen
    } else {
      const was = this.weary; if (p.breath < .48) this.weary = true; else if (p.breath > .75) this.weary = false; if (was !== undefined && was !== this.weary && !p.winded) this.tell('good', this.weary ? 'Good! Now a short rest' : 'Enough breath again! Go on'); this.marks.forEach((m, i) => { m.state = (i === 2) === !!this.weary ? 'on' : ''; }); // what to do right now
      if (!this.weary && !this.pause) this.nudge(dt, 'Go on, punch! Then rest a little');
    }
  }
  on(e) {
    const s = this.step, p = this.sim?.p, T = this.sim?.t; if (!s || !p) return ''; if (e.type === 'punch') { this.still = 0; this.busy++; this.kind = e.kind; }
    if (s.want === 'tired') { if (e.type === 'punch') this.since ||= .01; return e.type === 'miss' ? this.next() : ''; }
    if (s.want === 'rest') { if (e.type === 'rested') return this.next(); if (e.type !== 'punch' || this.pause || !this.scold(1.2)) return ''; return this.tell('miss', this.touch ? 'No punching! Thumbs off the screen' : 'No punching! Hands off the keys'); }
    if (s.want === 'late') {
      if (e.type === 'dodge') { p.opening = null; if (e.perfect) { this.lit(3); this.gifts++; return this.next(); } if (++this.tries > 2) return this.next(); /* good enough, this is not the WHABBAM! lesson */ return this.tell('hint', T - this.leanAt > .5 ? 'Much too early! Wait for the third beep' : 'Good, but go a tiny bit later'); }
      if (this.tardy(e)) { this.hitAt = -9; return this.tell('miss', 'Too late! Go right on the third beep'); }
      if (e.type !== 'hurt') return ''; p.breath = .7; /* being hit gives breath too, but that is not the lesson */ if (!this.moved) this.hitAt = T;
      return this.tell('miss', this.moved ? 'Much too early! Wait for the third beep' : this.busy > 2 ? 'No punching now! Only dodge' : `Third beep: ${goBy('left', this.touch, this.tilt)}`);
    }
    if (e.type === 'winded' || e.type === 'punch' && p.winded && this.scold(1.6)) { this.scold(0); if (e.type === 'winded') this.dry++; return this.tell('miss', ['upper', 'hook'].includes(this.kind) ? 'Tired! Big punches need longer rests' : this.dry > 1 ? 'Tired again! Rest a bit sooner' : 'Tired! Stop and let the bar fill up'); }
    if (e.type !== 'hit' || p.winded) return ''; if (++this.got >= s.n) return this.next(); return this.weary || this.got % 4 ? 'hit' : this.tell('good', 'Good! Keep going');
  }
}

export class Stars extends Skill {
  constructor(touch, tilt) { super('stars', touch, tilt); this.asks = { stars: true, breath: true }; this.taps = 0; } // taps: punches thrown while seeing stars
  words() {
    return [
      { say: 'PUNCH HIM', sub: 'GOTCHA! This time he will hit you', want: 'stars', marks: ['fist', 'star'] },
      { say: 'DO NOT PUNCH! DODGE!', sub: 'You see stars! One more hit is a K.O.', want: 'safe', kinds: ['straight', 'overhead'], marks: ['side', 'side'] },
      { say: 'NOW HIT HIM!', sub: 'The stars are gone', want: 'hit', n: 3, marks: ['fist', 'fist', 'fist'] },
    ];
  }
  lay() { this.marks = (this.step?.marks || []).map((icon, i) => ({ icon, at: i, state: '' })); this.now = null; }
  hold(sim, dt) {
    this.keep(sim); this.easy(sim); const f = sim.foe, s = this.step; if (!s || f.state === 'enter') { sim.trap = null; return; } this.pause = Math.max(0, this.pause - dt); sim.p.flow = null; /* no big moves, they would only keep him from doing his part */ if (f.state !== 'idle') return;
    sim.trap = s.want === 'stars' && !this.pause ? { kind: 'straight', wind: .62 } : null;
    if (s.want === 'safe') { if (f.t > .35) { this.busy = 0; this.at = sim.t; sim.wind({ kind: s.kinds[this.got % 2], hand: sim.rand() < .5 ? 'left' : 'right', wind: 1 }); } } else this.poke(dt);
  }
  again() { this.got = this.taps = 0; this.lit(0); this.sim.stars(); }
  on(e) {
    const s = this.step, a = e.atk; if (!s || !this.sim) return ''; if (e.type === 'punch') { this.still = 0; this.busy++; }
    if (s.want === 'stars') { if (e.type === 'evade') { this.lit(1); this.sure(this.sim.foe.atk); } return e.type === 'woozy' ? this.next() : ''; }
    if (s.want === 'hit') { if (e.type !== 'hit') return ''; this.lit(++this.got); return this.got >= s.n ? this.next() : 'hit'; }
    if (e.type === 'dodge') { this.sim.p.opening = null; this.lit(++this.got); return this.tell('good', 'Good! Stay calm, keep dodging'); }
    if (e.type === 'steady') { if (this.taps < 3) return this.next(); this.again(); return this.tell('miss', 'Too many punches! Only dodge this time'); }
    if (e.type === 'punch' && !this.pause) { this.taps++; return this.scold(1.2) ? this.tell('miss', 'No punching! It costs double breath now') : ''; }
    if (this.tardy(e)) { this.hitAt = -9; return this.tell('miss', 'Too late! Go as soon as the arrow comes'); }
    if (e.type !== 'hurt') return ''; if (!this.moved) this.hitAt = this.sim.t; const why = this.hitWhy(a) || (this.busy > 1 ? 'K.O.! Stop punching, only dodge' : 'That is a K.O.! Follow the arrow'); this.again(); return this.tell('miss', why);
  }
}
const WEAK = 4, OWN = Array(5).fill('heart'); // a few jabs and he is gone; the pupil's own hearts, which nobody touches here
export class Pumped extends Skill {
  constructor(touch, tilt, crew) { super('pumped', touch, tilt); this.asks = { pump: true }; this.crew = crew?.length ? crew : ['chef']; this.k = 0; } // crew: whom the pupil has met already
  words() {
    return [
      { say: 'BEAT 3 IN A ROW', sub: 'They are weak. Just punch!', want: 'ko', n: 3, marks: ['ko', 'ko', 'ko'] },
      { say: 'PUMPED! 2 EXTRA HEARTS', sub: 'He will hit you now. Watch your hearts', want: 'spent', marks: [...OWN, 'extra', 'extra'] },
      { say: 'EXTRA HEARTS GO FIRST!', sub: 'Now beat him, and the pump is over', want: 'calm', marks: [...OWN, 'extra', 'spent'] },
    ];
  }
  lay() { this.marks = (this.step?.marks || []).map((icon, i) => ({ icon, at: i, state: '' })); this.now = null; }
  hold(sim, dt) {
    const f = sim.foe, s = this.step, hp = f.hp; this.keep(sim); if (s?.want === 'spent') sim.p.flow = null; /* he has to stay until he has hit, so no big moves either */ else f.hp = Math.min(hp, WEAK); this.easy(sim); if (!s) return;
    if (f.state === 'ko' && f.t > .8) { sim.opts.foe = this.crew[++this.k % this.crew.length]; sim.newFoe(); return; } if (f.state !== 'idle') return; this.pause = Math.max(0, this.pause - dt); // the next one is quick to come
    if (s.want !== 'spent') this.poke(dt); else if (f.t > 1.2) { sim.wind({ kind: 'straight', hand: sim.rand() < .5 ? 'left' : 'right', wind: .8 }); this.sure(f.atk); }
  }
  on(e) {
    const s = this.step; if (!s || !this.sim) return ''; if (e.type === 'punch') this.still = 0;
    if (s.want === 'ko') { if (e.type !== 'ko') return ''; this.lit(++this.got); return this.got >= s.n ? this.next() : this.tell('good', this.got > 1 ? 'Two down! One to go' : 'One down! Two to go'); }
    return s.want === 'spent' ? e.type === 'spent' ? this.next() : '' : e.type === 'calmed' ? this.next() : '';
  }
}

// ---------------------------------------------------------------- one combo of one boxer, over and over
export const NEED = 3; // clean reads in a row that make a combo yours
const ORD = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth'], SIDE = 'go left or right';
const WHAT = { straight: 'a straight: dodge any way', hook: 'a wide hook: duck', upper: 'an uppercut: ' + SIDE, kick: 'a kick: ' + SIDE };
// which way to go, as the name of a picture
export const wayOf = b => b.fake ? 'trick' : b.kind === 'overhead' ? b.hand : { hook: 'duck', upper: 'side', kick: 'side' }[b.kind] || 'any';
export const tuneOf = c => { let at = 0; return c.beats.map((b, i) => ({ icon: wayOf(b), at: at += i ? b.gap : 0, state: '' })); };
export class Spar extends Lesson {
  constructor(foe, k) {
    super(); const d = FOES[foe], c = d.combos[k], real = new Sim(1, { mode: MODES.ladder, rung: LADDER.includes(foe) ? LADDER.indexOf(foe) : LADDER.length - 2 }); this.foe = foe; this.k = k; this.combo = c; this.name = c.name;
    this.speed = real.tempo; this.lead = real.lead; /* as fast as in his fight on the ladder */ this.marks = tuneOf(c); this.fails = 0; this.heard = -.5;
    const n = c.beats.filter(b => !b.fake).length, trick = n < c.beats.length; this.steps = [{ say: c.name, sub: 'Listen to the rhythm...', go: trick ? 'Slowly first. ? is a trick: do nothing' : `Slowly first. Dodge all ${n}` }, ...Array.from({ length: NEED }, () => ({ say: c.name, sub: `Now at fight speed! ${NEED} in a row` }))];
  }
  speak() {}
  get count() { return this.i ? `${Math.min(NEED, this.i - 1)} of ${NEED}` : ''; }
  get slow() { return this.i === 0; }
  hold(sim, dt) {
    this.keep(sim); const f = sim.foe, p = sim.p, c = f.combo, M = this.marks; p.opening = p.flow = null; if (this.done) return; // here he always gets to finish: reading him is the exercise
    if (this.heard !== null) { // first the rhythm alone, while he walks in
      const was = this.heard, t = this.heard = was + dt * this.speed; M.forEach((m, i) => { if (m.at > was && m.at <= t || (!i && was <= 0 && t > 0)) { m.state = 'on'; if (m.icon !== 'trick') this.beeps++; } }); this.now = t;
      if (t > M.at(-1).at + .5) { this.heard = null; this.lit(0); this.now = null; this.step.sub = this.step.go; this.mood = ''; this.rev++; this.pause = .5; } return;
    }
    this.pause = Math.max(0, this.pause - dt); if (f.state === 'idle') f.wait = f.t > .5 && !this.pause ? 0 : 1e9; if (f.state === 'stun') f.len = Math.min(f.len, 1.4);
    if (!c) { this.now = null; return; }
    if (c !== this.tuned) { // his combo starts: set its speed, slow to begin with
      this.tuned = c; this.beat = 0; this.since = sim.t; this.lit(0); const v = Math.min(this.slow ? this.speed * .74 : this.speed, ...c.beats.slice(1).map(b => b.gap / MIN_GAP)); let t = c.beats[0].at; c.beats.forEach((b, i) => { b.at = i ? t += b.gap / v : t; }); c.total = t;
      if (this.again) { this.again = false; this.step.sub = this.step.go; this.mood = ''; this.rev++; }
    }
    if (c.i > this.beat) { this.beat = c.i; this.since = sim.t; this.lit(c.i); } const a = f.atk; if (a && a !== this.seen) { this.seen = a; if (!this.slow) a.lead = Math.min(a.lead, this.lead); }
    const i = Math.min(c.i, M.length - 1), from = i ? c.beats[i - 1].at : c.beats[0].at - .6, u = Math.max(0, Math.min(1, (c.t - from) / (c.beats[i].at - from))), x = i ? M[i - 1].at : -.4; this.now = x + (M[i].at - x) * u; // where he is on the line
  }
  on(e) {
    if (this.done || !this.sim) return '';
    if (e.type === 'dodge') this.sim.p.opening = null;
    if (e.type === 'read') { this.lit(99); this.fails = 0; const r = this.next(), left = NEED + 1 - this.i; if (this.step && this.i > 1) this.step.sub = left > 1 ? `Clean! ${left} more in a row` : 'Clean! One more and it is yours'; return r; }
    if (e.type === 'combo' && e.id === 'launch') return this.tell('good', 'A WHABBAM! breaks it. Now dodge all of it');
    if (e.type !== 'hurt') return ''; const i = this.beat || 0, a = e.atk, n = ORD[i] || 'last', what = a.kind === 'overhead' ? `an overhead: go ${a.beats[0]}` : WHAT[a.kind] || 'different: watch the arrow';
    const why = this.slip(a, this.since) === 'early' ? `Too early! Wait for the ${n} one` : `The ${n} one is ${what}`; if (this.marks[i]) this.marks[i].state = 'bad';
    if (this.i) { this.i = 1; if (++this.fails >= 3) { this.fails = 0; this.i = 0; this.again = true; this.step.go = 'Once more slowly'; } } this.pause = .8; return this.tell('miss', why);
  }
}
