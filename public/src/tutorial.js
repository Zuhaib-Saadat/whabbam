// The lessons. Pure, like the rules: they pose the opponent, watch the events and say what went wrong. gym.js starts and draws them.
import { Sim, COMBOS, BEAT, REST, STRIKE, MIN_GAP } from './sim.js';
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
    if (this.sim !== sim) { this.sim = sim; fence(sim, () => false); } const f = sim.foe, s = this.step; if (!s || f.state === 'enter') return; this.pause = Math.max(0, this.pause - dt);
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
// In a lesson only the move it is about exists, and only while the pupil is meant to do it: a row or an opening that nobody asked for is forgotten before it can turn into anything.
function fence(sim, allows) {
  const { flow, open } = sim; sim.flow = q => { const n = flow.call(sim, q), id = sim.p.flow?.id; if (!id || allows(id)) return n; sim.p.flow = null; return 0; };
  sim.open = (id, dir, any, ...more) => { if (any || allows(id)) open.call(sim, id, dir, any, ...more); };
}
class Lesson {
  constructor() { this.i = this.got = this.rev = this.beeps = this.still = this.starts = this.fails = this.rounds = this.fuss = 0; this.pause = .3; this.mood = ''; this.marks = []; this.now = null; this.quiet = true; this.hand = -9; /* when the last punch was thrown */ }
  get step() { return this.steps[this.i]; }
  get done() { return this.i >= this.steps.length; }
  allows() { return false; }
  // nobody gets hurt here, he never tires, and nothing happens by itself
  keep(sim) {
    const f = sim.foe, p = sim.p; if (this.sim !== sim) { this.sim = sim; fence(sim, id => !this.done && this.allows(id)); } f.hp = f.max; f.daze = f.blocked = f.tough = 0; f.queue = []; sim.chain = 0; p.hp = sim.maxHp; p.meter = Math.min(p.meter, .5); if (p.off) p.next = null; // a tap while off balance is not kept for later
    if (p.lean) { this.lean = p.lean; this.leanAt = sim.t - p.leanT; this.leanEnd = sim.t; } if (f.state === 'idle') { f.wait = 1e9; f.guardHits = 0; }
  }
  // how the last lean relates to the punch that just landed: '' none, 'way' the wrong way, 'early' the right way but over already
  slip(a, since = 0) { return !this.lean || this.sim.t - this.leanEnd > .7 || this.leanAt < since ? '' : a.beats.includes(this.lean) ? 'early' : 'way'; }
  tell(mood, sub) { this.mood = mood; if (sub) this.step.sub = sub; this.rev++; return mood === 'good' ? 'hit' : mood; }
  nudge(dt, sub) { if ((this.still += dt) > 5) { this.still = 0; this.tell('hint', sub); } } // whoever just stands there is told once more what to do
  // Has the pupil stopped punching and leaning? Nothing begins before that, so the end of one try is never the start of the next.
  calm(dt, sub) { const busy = this.sim.t - this.hand < REST + .05; /* the rules want this pause before a row, too */ if (!busy && !this.sim.p.lean) { this.fuss = 0; return true; } if ((this.fuss += dt) < 3) return false; this.fuss = 0; if (!busy) return true; /* the phone is only held askew */ this.tell('hint', sub); return false; }
  lit(n, state = 'ok') { this.marks.forEach((m, i) => { m.state = i < n ? state : ''; }); }
  beep(i) { this.beeps++; if (i !== undefined && this.marks[i] && !this.marks[i].state) this.marks[i].state = 'on'; }
  // two beeps to count in, the third is the moment to dodge the punch that is coming
  countIn(f, help) { const left = f.state === 'wind' ? f.atk.T - f.t + STRIKE : STRIKE - f.t; this.now = Math.max(-.2, 1 + this.lag - left); if (help) while (this.told < 3 && this.now >= this.told * .5) this.beep(this.told++); }
  next() { this.i++; this.got = this.still = this.fails = this.rounds = 0; this.aid = false; this.pause = 1; this.mood = 'good'; this.rev++; this.lay?.(); return 'next'; }
  // After two misses there is help: everything in slow motion, or the beeps again. What works with help is praised for what it is, and then it has to work without.
  flop(why) { if (++this.fails >= 2 && !this.aid) { this.aid = true; this.rounds++; } return this.tell('miss', why); }
  helped(say) { this.aid = false; this.fails = 0; return this.tell('good', say); }
  get speed() { return this.aid && !this.seq && ['wind', 'strike', 'recover', 'stun', 'air'].includes(this.sim?.foe.state) ? .6 : 1; } // how fast time runs, for the display
}

// ---------------------------------------------------------------- the timed moves
const TICK = (BEAT[0] + BEAT[1]) / 2; // seconds between two beeps, so that a slip to either side still counts
const ENOUGH = 2; // hits in a row in the air are enough to go on; the fourth is for those who want it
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
  spin: { name: 'Turnaround', does: 'Dodge late, punch the same way', use: 'Only after a perfect dodge!', icons: ['left', 'hookL'], guard: 'low', steps: (touch, tilt) => {
    const way = (dir, key) => ({ say: !touch ? `${dir} ARROW, THEN ${key}` : `${tilt ? 'TILT' : 'DODGE'} ${dir}, SWIPE ${dir}`, sub: touch && !tilt ? 'Dodge on the strip, then swipe above it' : 'Dodge on the third beep, then punch', want: 'spin', beep: true, attack: { kind: 'overhead', hand: dir.toLowerCase() } });
    return [
      { say: 'BEEP, BEEP, DODGE!', sub: 'Third beep: go where the arrow points', want: 'slip', n: 2, beep: true, attack: { kind: 'overhead' }, marks: ['beep', 'beep', 'side'] },
      { ...way('LEFT', 'E'), marks: ['beep', 'beep', 'left', 'hookL'] }, { ...way('RIGHT', 'Q'), marks: ['beep', 'beep', 'right', 'hookR'] },
      { say: 'NOW WITHOUT BEEPS', sub: 'Left or right, but wait for the green arrow', want: 'spin', n: 2, attack: { kind: 'upper' }, marks: ['side', 'hook'] }];
  } },
  launch: { name: 'WHABBAM!', does: 'Breaks his combos!', use: 'Only this breaks his combos!', icons: ['duck', 'upper', 'fist'], guard: 'low', steps: (touch, tilt) => {
    const attack = { kind: 'hook' }, go = ['beep', 'beep', 'duck', 'upper'];
    return [
      { say: 'BEEP, BEEP, DUCK!', sub: 'Third beep: ' + goBy('duck', touch, tilt), want: 'duck', n: 2, beep: true, attack, marks: go.slice(0, 3) },
      { say: touch ? 'DUCK, THEN SWIPE UP' : 'DOWN ARROW, THEN W', sub: 'Duck on the third beep, then punch', want: 'launch', beep: true, attack, marks: go },
      { say: 'HIT HIM AS HE FALLS', sub: 'First WHABBAM! Then watch the bar', want: 'juggle', n: 2, beep: true, attack, marks: [...go, 'fist'] },
      { say: 'KEEP HIM UP!', sub: 'Hit him twice. The bright part moves!', want: 'slam', beep: true, attack, marks: [...go, 'fist', 'fist'] },
      { say: 'NOW WITHOUT BEEPS', sub: 'Duck late, uppercut, hit him as he falls', want: 'juggle', attack, marks: ['duck', 'upper', 'fist'] },
    ];
  } },
};
export class Move extends Lesson {
  constructor(id, touch, tilt) { super(); this.id = id; this.name = MOVES[id].name; this.use = MOVES[id].use; this.seq = COMBOS[id].seq; this.clock = -1; this.bye = this.fresh = 0; this.speak(touch, tilt); }
  speak(touch, tilt) { this.touch = touch; this.tilt = tilt; this.steps = MOVES[this.id].steps(touch, tilt); this.lag = lagOf(touch, tilt); this.lay(); }
  get count() { const n = this.step?.n || 1; if (this.seq && (this.resting || this.fresh)) return this.resting ? 'Wait' : 'GO!'; return this.aid && !this.seq ? 'Slowly' : n > 1 ? `${this.got} of ${n}` : ''; }
  // over: this try has been judged, whatever still comes belongs to it. resting: between two rows, when punches are only punches
  allows(id) { return id === this.id && (this.seq ? !this.resting : !this.over && !['slip', 'duck'].includes(this.step.want)); }
  shut(secs) { this.over = this.resting = true; this.row = 0; this.last = this.open = this.soon = null; this.pause = secs; if (this.sim) this.sim.p.flow = null; }
  lay() { // the marks of this step on their line
    const s = this.step; this.now = null; this.bye = this.up = 0; this.shut(this.pause); if (this.sim?.foe.state === 'air') this.sim.foe.dropped = true; /* he lands in peace while the new line is read */ if (!s) return;
    const T = this.seq ? s.marks.map((_, i) => i * TICK) : s.beep ? [0, .5, 1, 1.5, 2.2, 2.9] : s.marks.map((_, i) => i * .7); this.marks = s.marks.map((icon, i) => ({ icon, at: T[i], state: '' }));
  }
  miss(why) { this.shut(1.1); return this.flop(why); }
  well(more) {
    this.shut(1); if (this.aid && !(this.seq && this.step.beep)) return this.helped(this.seq ? 'Yes! Now without beeps' : 'Yes! Now at full speed');
    this.aid = false; this.fails = 0; return ++this.got >= (this.step.n || 1) ? this.next() : this.tell('good', more || 'Yes! Once more');
  }

  hold(sim, dt) {
    this.keep(sim); const f = sim.foe, s = this.step; if (!s || f.state === 'enter') return; this.pause = Math.max(0, this.pause - dt); this.fresh = Math.max(0, this.fresh - dt); if (this.bye && (this.bye = Math.max(0, this.bye - dt)) === 0) sim.emit('enough');
    if (f.state === 'stun') f.len = Math.min(f.len, 1.5); // no long wait for the next try
    if (this.seq) this.rows(sim, dt, s); else this.duel(sim, dt, s);
  }
  // ---- rows: a breath, then a clear beginning, then the row. A wrong punch ends the try, and what is left of it does not count for the next one.
  rows(sim, dt, s) {
    const f = sim.foe, w = sim.p.flow; if (f.state === 'idle' && (!w || sim.t - w.at > 1.1)) f.guard = MOVES[this.id].guard; // in the middle of a row his hands go where the rules put them: that is the picture to learn
    if (this.resting) {
      sim.p.flow = null; this.now = null; if (!this.calm(dt, 'Short pause, then start again') || this.pause || f.state !== 'idle') return;
      this.resting = false; this.fresh = .8; this.starts++; this.lit(0); this.marks[0].state = 'on'; this.clock = -.4;
    }
    if (s.beep || this.aid) this.metronome(dt); if (this.last && sim.t - this.last.at > 1.1) sim.emit('stopped', { left: (s.two ? 2 : this.seq.length) - this.row });
  }
  // beep, beep, beep, rest, over and over. As soon as the pupil begins, it goes on from their first punch, so that the line, the beeps and the rules always mean the same punch.
  metronome(dt) {
    const was = this.clock, n = this.marks.length; this.clock += dt; if (this.clock >= (n + 2) * TICK) this.clock = 0; const i = Math.floor(this.clock / TICK + 1e-6);
    if (i >= 0 && i < n && Math.floor(was / TICK + 1e-6) !== i) { if (!i && !this.row) this.lit(0); this.beep(i); } this.now = this.clock < (n - .5) * TICK ? this.clock : null;
  }
  // ---- against a punch: two beeps to count in, the third is the moment to dodge. One try is one punch of his, from the first beep until he stands again.
  duel(sim, dt, s) {
    const f = sim.foe; if (f.state === 'idle') { f.guard = MOVES[this.id].guard; if (this.calm(dt, 'Hands still! First you dodge') && !this.pause && !this.bye && f.t > .55) { sim.wind({ hand: s.want === 'slip' ? this.got % 2 ? 'right' : 'left' : sim.rand() < .5 ? 'left' : 'right', wind: 1.5, ...s.attack }); this.starts++; this.told = this.up = 0; this.over = false; this.lit(0); this.open = this.soon = null; } }
    if (this.open && !sim.p.opening) { this.open = null; if (sim.p.punch?.kind !== this.id) sim.emit('late'); } // the chance is gone, used or not
    if (this.soon !== null && sim.t - this.soon > SOON) { this.soon = null; sim.emit('early'); }
    if (!s.beep && !this.aid) return; if (f.state === 'wind' || f.state === 'strike') this.countIn(f, true); else if (f.state === 'air' || this.now !== null && (this.now += dt) > 1.7) this.now = null; // in the air the bar says it all
  }

  on(e) {
    const s = this.step; if (!s || !this.sim) return ''; if (e.type === 'punch') this.hand = this.sim.t; if (this.sim.foe.state === 'enter') return '';
    return this.seq ? this.inRow(e, s) : this.inDuel(e, s);
  }
  inRow(e, s) {
    const { seq, touch } = this, gut = this.id === 'gut', tap = touch ? 'the tap' : 'A', long = s.two ? 2 : seq.length; if (this.resting) return '';
    if (e.type === 'stopped') return this.miss(e.left < 1 ? 'Once more!' : gut ? !s.two && e.left === 2 ? `Do not stop! Now ${tap}` : 'Do not stop! Down once more' : e.left > 1 ? 'Keep going! Two more' : s.two ? 'Now the other hand' : touch ? 'Do not stop! Swipe up' : 'Do not stop! Press W');
    if (e.type === (s.two ? 'flow' : 'combo') && e.id === this.id) return this.well();
    if (e.type !== 'punch' || this.row >= long) return ''; const at = this.sim.p.punch?.at ?? this.sim.t, gap = this.last ? at - this.last.at : 9, n = this.row; let why = '';
    if (e.kind !== seq[n]) why = gut ? [touch ? 'Start low: swipe down' : 'Start low: press S', 'Not yet! Down once more', `Now ${touch ? 'a tap' : 'A'}! It lifts his hands`, touch ? 'His belly is free: swipe down' : 'His belly is free: press S'][n] : !n ? touch ? 'Start with a tap on the left' : 'Start with A' : n === 1 ? 'First one more jab' : touch ? 'Now swipe up!' : 'Now press W!';
    else if (n && gap < BEAT[0]) why = 'Too fast! Leave a little gap'; else if (n && gap > BEAT[1]) why = gut && n === 2 ? `Too slow! Do not wait with ${tap}` : s.beep ? 'Too slow! One on every beep' : 'Too slow! A bit quicker';
    else if (n === 1 && COMBOS[this.id].swap && this.last.hand === e.hand) why = 'Use the other hand!';
    if (why) { this.lit(n); if (this.marks[n]) this.marks[n].state = 'bad'; return this.miss(why); }
    if (!n && (this.clock < -.15 || this.clock > .3)) this.clock = .08; this.last = { at, hand: e.hand }; this.row = n + 1; this.lit(this.row); return '';
  }
  inDuel(e, s) {
    const { touch, sim } = this, f = sim.foe, w = s.want, duck = this.id === 'launch', up = touch ? 'swipe up' : 'press W', at = s.beep ? 2 : 0, wait = s.beep || this.aid ? 'Wait for the third beep' : 'Wait for the green arrow', soon = duck ? `Duck first, then ${up}` : 'Too early! Dodge first, then punch';
    if (e.type === 'enough') return this.next(); if (this.over) return '';
    if (e.type === 'dodge') {
      if (!e.perfect) return this.miss(`${sim.t - this.leanAt > .5 ? 'Much too' : 'A bit too'} early! ${wait}`); this.lit(at + 1);
      if (w === 'duck' || w === 'slip') return this.well('Perfect! Once more'); this.open = { dir: e.dir }; return '';
    }
    if (e.type === 'hurt') { const how = this.slip(e.atk); return this.miss(how === 'way' ? duck ? 'Not sideways: duck!' : e.atk.beats.length > 1 ? 'Do not duck: left or right!' : `Wrong way! Go ${e.atk.beats[0]}` : how === 'early' ? 'Much too early! ' + wait : `Too late! ${duck ? 'Duck' : 'Dodge'} a bit sooner`); }
    if (e.type === 'early') return this.miss(soon); if (e.type === 'late') return this.miss(duck ? `Too slow! Duck and ${up} at once` : touch ? 'Too slow! Swipe right after the dodge' : 'Too slow! Punch right after the dodge');
    if (e.type === 'punch') {
      if (e.kind === this.id) { this.open = this.soon = null; return ''; } const right = e.kind === (duck ? 'upper' : 'hook'), dir = this.open?.dir;
      if (this.open) return this.miss(duck ? 'Not that one: ' + up : `${right ? `Wrong way! Dodged ${dir}? Then` : 'Not that one:'} ${touch ? 'swipe ' + dir : 'press ' + { left: 'E', right: 'Q' }[dir]}`);
      if (w !== 'duck' && w !== 'slip' && ['wind', 'strike'].includes(f.state)) { if (right) this.soon ??= sim.t; else return this.miss(soon); } return '';
    }
    if (e.type === 'combo' && e.id === this.id) { this.lit(at + 2); return w === 'spin' || w === 'launch' ? this.well() : ''; }
    if (e.type === 'juggle') {
      this.up = e.n; this.lit(at + 2 + e.n); if (w === 'juggle') return this.well('Got him! Again'); if (e.last) this.bye = 1.3; return this.tell('good', e.last ? 'ALL FOUR! That is as good as it gets!' : ['One! Now find the new bright part', 'Two! That is enough. More?', 'Three! The last one is tiny'][e.n - 1]);
    }
    if (e.type === 'drop') {
      const n = this.up; if (n < ENOUGH) return this.miss(e.early ? 'Too early! Hit inside the bright part' : n ? 'Too late! The second one is shorter' : 'Too late! Hit inside the bright part');
      if (this.aid && this.rounds < 2) return this.well(); this.over = true; this.bye = 1.2; return this.tell('good', this.aid ? 'Two hits! In a fight it goes faster' : `${n} hits in the air! Well done`); // who needed the slow motion twice has seen how it goes, and is told what is missing
    } return '';
  }
}

// ---------------------------------------------------------------- staying on your feet: breath, his counters, the stars after one that hit, and the extra hearts
// drill: what the result page offers to practise. asks (in the lessons below): what the rules leave out of a lesson unless it asks for it.
export const SKILLS = {
  breathe: { name: 'Breathe', does: 'Tired punches miss', use: 'Rest a little, dodge late', drill: 'your breathing', icons: ['jabL', 'jabR', 'rest'], make: (touch, tilt) => new Breathe(touch, tilt) },
  payback: { name: 'Payback', does: 'When he evades your punch', use: 'He evades? Dodge, then hit back', drill: 'hitting back', icons: ['fist', 'duck', 'fist'], make: (touch, tilt) => new Payback(touch, tilt) },
  stars: { name: 'Seeing Stars', does: 'When his counter hits you', use: 'Stars? Do not punch, just dodge', drill: 'seeing stars', icons: ['star', 'nofist', 'side'], make: (touch, tilt) => new Stars(touch, tilt) },
  pumped: { name: 'Pumped Up', does: 'Beat 3 in a row', use: '3 wins in a row: 2 extra hearts', drill: 'getting pumped', icons: ['three', 'extra', 'extra'], make: (touch, tilt, crew) => new Pumped(touch, tilt, crew) },
};
class Skill extends Lesson {
  constructor(id, touch, tilt) { super(); Object.assign(this, { id, name: SKILLS[id].name, use: SKILLS[id].use, at: 0 /* when he began his punch */, busy: 0 /* punches thrown at him since */, hitAt: -9 /* when the pupil was last hit without having moved */ }); this.speak(touch, tilt); }
  speak(touch, tilt) { this.touch = touch; this.tilt = tilt; this.lag = lagOf(touch, tilt); this.steps = this.words(touch, tilt); this.lay(); }
  get count() { const n = this.step?.n || 1; return this.aid ? 'Slowly' : n > 1 ? `${this.got} of ${n}` : ''; }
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
      { say: 'PUNCH HIM', sub: 'He evades and hits back. Dodge that!', want: 'dodge', wind: 1.35, kinds: ['hook'], marks: ['fist', 'duck'] },
      { say: 'DODGE, THEN HIT BACK', sub: 'Any punch, right after the dodge', want: 'payback', n: 2, wind: 1.1, kinds: ['hook', 'straight'], marks: ['fist', 'any', 'fist'] },
      { say: 'HE PICKS THE MOMENT', sub: 'Punch until he evades, then dodge', want: 'payback', n: 2, wind: .8, free: 2, kinds: ['overhead', 'hook'], marks: ['fist', 'any', 'fist'] },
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
    if (e.type === 'punch') this.still = 0; if (e.type === 'wobble') return ++this.busy > 1 && this.scold(1.5) ? this.tell('miss', 'You are off balance! Dodge first') : '';
    if ((e.type === 'hit' || e.type === 'block') && this.free) this.free--;
    if (e.type === 'evade') { this.lit(1); this.at = this.sim.t; this.busy = 0; }
    if (e.type === 'dodge') { this.lit(2); if (!pay) return this.well(); this.open = true; }
    if (e.type === 'combo' && e.payback) { this.open = false; this.lit(3); return pay ? this.well('WHABBAM! Once more') : ''; }
    if (e.type === 'late') return this.tell('miss', 'Too slow! Hit him right after the dodge');
    if (this.tardy(e)) { this.hitAt = -9; return this.tell('miss', 'Too late! Go as soon as the arrow comes'); }
    if (e.type !== 'hurt') return ''; this.free = 0; if (!this.moved) this.hitAt = this.sim.t;
    return this.tell('miss', this.hitWhy(a) || (this.busy > 1 ? 'Off balance? Do not punch, dodge!' : a.beats[0] === 'duck' ? 'He evades? Then ' + goBy('duck', this.touch, this.tilt) : 'He evades? Then dodge: follow the arrow'));
  }
}
export class Breathe extends Skill {
  constructor(touch, tilt) { super('breathe', touch, tilt); this.asks = { breath: true }; this.gifts = this.since = this.dry = 0; this.told = 3; } // gifts goes up when a late dodge gave breath, for the display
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
    this.keep(sim); this.easy(sim); const s = this.step, f = sim.foe, p = sim.p; if (!s) return; if (f.state === 'enter') { p.breath = 1; return; } this.pause = Math.max(0, this.pause - dt);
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
      if (e.type === 'dodge') { if (e.perfect) { this.lit(3); this.gifts++; if (!this.aid) return this.next(); this.pause = 1; return this.helped('Yes! Now at full speed'); } this.pause = .8; return this.flop(T - this.leanAt > .5 ? 'Much too early! Wait for the third beep' : 'Good, but go a tiny bit later'); }
      if (this.tardy(e)) { this.hitAt = -9; return this.tell('miss', 'Too late! Go right on the third beep'); }
      if (e.type !== 'hurt') return ''; p.breath = .7; /* being hit gives breath too, but that is not the lesson */ if (!this.moved) this.hitAt = T;
      return this.flop(this.moved ? 'Much too early! Wait for the third beep' : this.busy > 2 ? 'No punching now! Only dodge' : `Third beep: ${goBy('left', this.touch, this.tilt)}`);
    }
    if (e.type === 'winded' || e.type === 'punch' && p.winded && this.scold(1.6)) { this.scold(0); if (e.type === 'winded') this.dry++; return this.tell('miss', ['upper', 'hook'].includes(this.kind) ? 'Tired! Big punches need longer rests' : this.dry > 1 ? 'Tired again! Rest a bit sooner' : 'Tired! Stop and let the bar fill up'); }
    if (e.type !== 'hit' || p.winded) return ''; if (++this.got >= s.n) return this.next(); return this.weary || this.got % 4 ? 'hit' : this.tell('good', 'Good! Keep going');
  }
}

export class Stars extends Skill {
  constructor(touch, tilt) { super('stars', touch, tilt); this.asks = { stars: true, breath: true }; this.taps = 0; } // taps: punches thrown while seeing stars
  words() {
    return [
      { say: 'PUNCH HIM', sub: 'This time his counter will hit you', want: 'stars', marks: ['fist', 'star'] },
      { say: 'DO NOT PUNCH! DODGE!', sub: 'Seeing stars: no big moves, 1 hit is a K.O.', want: 'safe', kinds: ['straight', 'overhead'], marks: ['side', 'side'] },
      { say: 'NOW HIT HIM!', sub: 'The stars are gone', want: 'hit', n: 3, marks: ['fist', 'fist', 'fist'] },
    ];
  }
  lay() { this.marks = (this.step?.marks || []).map((icon, i) => ({ icon, at: i, state: '' })); this.now = null; }
  hold(sim, dt) {
    this.keep(sim); this.easy(sim); const f = sim.foe, s = this.step; if (!s || f.state === 'enter') { sim.trap = null; return; } this.pause = Math.max(0, this.pause - dt); if (f.state !== 'idle') return;
    sim.trap = s.want === 'stars' && !this.pause ? { kind: 'straight', wind: .62 } : null;
    if (s.want === 'safe') { if (f.t > .35) { this.busy = 0; this.at = sim.t; sim.wind({ kind: s.kinds[this.got % 2], hand: sim.rand() < .5 ? 'left' : 'right', wind: 1 }); } } else this.poke(dt);
  }
  allows() { return this.sim.p.woozy > 0; } // here the rules themselves say no, so that the pupil sees it
  again() { this.got = this.taps = 0; this.lit(0); this.sim.stars(); }
  on(e) {
    const s = this.step, a = e.atk; if (!s || !this.sim) return ''; if (e.type === 'punch') { this.still = 0; this.busy++; }
    if (s.want === 'stars') { if (e.type === 'evade') { this.lit(1); this.sure(this.sim.foe.atk); } return e.type === 'woozy' ? this.next() : ''; }
    if (s.want === 'hit') { if (e.type !== 'hit') return ''; this.lit(++this.got); return this.got >= s.n ? this.next() : 'hit'; }
    if (e.type === 'dodge') { this.lit(++this.got); return this.tell('good', 'Good! Stay calm, keep dodging'); }
    if (e.type === 'steady') { if (this.taps < 3) return this.next(); this.again(); return this.tell('miss', 'Too many punches! Only dodge this time'); }
    if (e.type === 'punch' && !this.pause) { this.taps++; return this.scold(1.2) ? this.tell('miss', 'No punching! It costs double breath now') : ''; }
    if (e.type === 'locked') return this.tell('miss', 'No big moves while you see stars!');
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
    const f = sim.foe, s = this.step, hp = f.hp; this.keep(sim); if (s?.want !== 'spent') /* until he has hit he has to stay */ f.hp = Math.min(hp, WEAK); this.easy(sim); if (!s) return;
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
    super(); const d = FOES[foe], c = d.combos[k], real = new Sim(1, { mode: MODES.ladder, rung: LADDER.includes(foe) ? LADDER.indexOf(foe) : LADDER.length - 2 /* a boss who is not on it */ }); this.foe = foe; this.k = k; this.combo = c; this.name = c.name;
    this.tempo = real.tempo; this.lead = real.lead; /* as fast as in his fight on the ladder */ this.marks = tuneOf(c); this.fails = 0; this.heard = -.5;
    const n = c.beats.filter(b => !b.fake).length, trick = n < c.beats.length; this.steps = [{ say: c.name, sub: 'Listen to the rhythm...', go: trick ? 'Slowly first. ? is a trick: do nothing' : `Slowly first. Dodge all ${n}` }, ...Array.from({ length: NEED }, () => ({ say: c.name, sub: `Now at fight speed! ${NEED} in a row` }))];
  }
  speak() {}
  get count() { return this.i ? `${Math.min(NEED, this.i - 1)} of ${NEED}` : ''; }
  get slow() { return this.i === 0; }
  hold(sim, dt) {
    this.keep(sim); const f = sim.foe, p = sim.p, c = f.combo, M = this.marks; if (this.done || f.state === 'enter') return; // here he always gets to finish: reading him is the exercise, so there are no big moves
    if (this.heard !== null) { // first the rhythm alone, while he walks in
      const was = this.heard, t = this.heard = was + dt * this.tempo; M.forEach((m, i) => { if (m.at > was && m.at <= t || (!i && was <= 0 && t > 0)) { m.state = 'on'; if (m.icon !== 'trick') this.beeps++; } }); this.now = t;
      if (t > M.at(-1).at + .5) { this.heard = null; this.lit(0); this.now = null; this.step.sub = this.step.go; this.mood = ''; this.rev++; this.pause = .5; } return;
    }
    this.pause = Math.max(0, this.pause - dt); if (f.state === 'idle' && f.t > .6 && !this.pause && this.calm(dt)) f.wait = 0; // only when the pupil stands ready again if (f.state === 'stun') f.len = Math.min(f.len, 1.4);
    if (!c) { this.now = null; return; }
    if (c !== this.tuned) { // his combo starts: set its speed, slow to begin with
      this.tuned = c; this.beat = 0; this.since = sim.t; this.lit(0); const v = Math.min(this.slow ? this.tempo * .74 : this.tempo, ...c.beats.slice(1).map(b => b.gap / MIN_GAP)); let t = c.beats[0].at; c.beats.forEach((b, i) => { b.at = i ? t += b.gap / v : t; }); c.total = t;
      if (this.again) { this.again = false; this.step.sub = this.step.go; this.mood = ''; this.rev++; }
    }
    if (c.i > this.beat) { this.beat = c.i; this.since = sim.t; this.lit(c.i); } const a = f.atk; if (a && a !== this.seen) { this.seen = a; if (!this.slow) a.lead = Math.min(a.lead, this.lead); }
    const i = Math.min(c.i, M.length - 1), from = i ? c.beats[i - 1].at : c.beats[0].at - .6, u = Math.max(0, Math.min(1, (c.t - from) / (c.beats[i].at - from))), x = i ? M[i - 1].at : -.4; this.now = x + (M[i].at - x) * u; // where he is on the line
  }
  on(e) {
    if (this.done || !this.sim) return '';
    if (e.type === 'read') { this.lit(99); this.fails = 0; const r = this.next(), left = NEED + 1 - this.i; if (this.step && this.i > 1) this.step.sub = left > 1 ? `Clean! ${left} more in a row` : 'Clean! One more and it is yours'; return r; }
    if (e.type !== 'hurt') return ''; const i = this.beat || 0, a = e.atk, n = ORD[i] || 'last', what = a.kind === 'overhead' ? `an overhead: go ${a.beats[0]}` : WHAT[a.kind] || 'different: watch the arrow';
    const why = this.slip(a, this.since) === 'early' ? `Too early! Wait for the ${n} one` : `The ${n} one is ${what}`; if (this.marks[i]) this.marks[i].state = 'bad';
    if (this.i) { this.i = 1; if (++this.fails >= 3) { this.fails = 0; this.i = 0; this.again = true; this.step.go = 'Once more slowly'; } } this.pause = 1.7; /* time to read it and to stand up straight */ return this.tell('miss', why);
  }
}
