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
// count = 'x of y'; beeps goes up by one for every beep; rev goes up when there is something new to read, and mood says how it went: good | miss.
class Lesson {
  constructor() { this.i = this.got = this.rev = this.beeps = 0; this.pause = .3; this.mood = ''; this.marks = []; this.now = null; this.quiet = true; }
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
  next() { this.i++; this.got = 0; this.pause = .8; this.mood = 'good'; this.rev++; this.lay?.(); return 'next'; }
}

// ---------------------------------------------------------------- the timed moves
const TICK = (BEAT[0] + BEAT[1]) / 2; // seconds between two beeps, so that a slip to either side still counts
const SOON = .25; // a punch this shortly before the dodge may still turn into the big one, so nobody is told off before that
export const MOVES = {
  gut: { name: 'Gut Buster', does: 'When he hides his face', use: 'Use it when he hides his face', icons: ['body', 'body', 'body'], guard: 'high', steps: (touch, tilt) => [
    { say: touch ? 'SWIPE DOWN TWICE' : 'PRESS S TWICE', sub: 'Once on each beep', beep: true, two: true, marks: ['body', 'body'] },
    { say: touch ? 'SWIPE DOWN 3 TIMES' : 'PRESS S 3 TIMES', sub: 'One on each beep', beep: true, marks: ['body', 'body', 'body'] },
    { say: 'NOW WITHOUT BEEPS', sub: 'Same beat: one, two, three', n: 2, marks: ['body', 'body', 'body'] },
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
  launch: { name: 'WHABBAM!', does: 'The only way to break a combo', use: 'Only this breaks his combos!', icons: ['duck', 'upper', 'fist'], guard: 'low', steps: (touch, tilt) => {
    const duck = !touch ? 'press the down arrow' : tilt ? 'tip the top forward' : 'swipe down on the strip', attack = { kind: 'hook' };
    return [
      { say: 'BEEP, BEEP, DUCK!', sub: 'Third beep: ' + duck, want: 'duck', n: 2, beep: true, attack, marks: ['beep', 'beep', 'duck'] },
      { say: touch ? 'DUCK, THEN SWIPE UP' : 'DOWN ARROW, THEN W', sub: 'Duck on the third beep, then punch', want: 'launch', beep: true, attack, marks: ['beep', 'beep', 'duck', 'upper'] },
      { say: 'HIT HIM AS HE FALLS', sub: 'Up he goes! Hit him on the beep', want: 'juggle', n: 2, beep: true, fly: true, marks: ['fist', 'fist'] },
      { say: '3 HITS IN THE AIR', sub: 'One each time he falls', want: 'slam', beep: true, fly: true, marks: ['fist', 'fist', 'fist'] },
      { say: 'ALL TOGETHER', sub: 'Duck late, uppercut, hit him as he falls', want: 'all', n: 2, beep: true, attack, marks: ['beep', 'beep', 'duck', 'upper', 'fist'] },
    ];
  } },
};
export class Move extends Lesson {
  constructor(id, touch, tilt) { super(); this.id = id; this.name = MOVES[id].name; this.use = MOVES[id].use; this.soon = null; this.seq = COMBOS[id].seq; this.row = 0; this.last = null; this.open = null; this.clock = -1; this.speak(touch, tilt); }
  speak(touch, tilt) { this.touch = touch; this.tilt = tilt; this.steps = MOVES[this.id].steps(touch, tilt); this.lag = !touch ? .1 : tilt ? .18 : .14; /* a tilt takes longer to register than a key */ this.lay(); }
  get count() { const n = this.step?.n || 1; return n > 1 ? `${this.got} of ${n}` : ''; }
  lay() { // the marks of this step on their line
    const s = this.step; this.now = null; this.row = 0; this.last = this.open = this.soon = null; if (!s) return;
    const T = this.seq ? s.marks.map((_, i) => i * TICK) : s.fly || !s.beep ? s.marks.map((_, i) => i) : [0, .5, 1, 1.45, 2.3]; this.marks = s.marks.map((icon, i) => ({ icon, at: T[i], state: '' }));
  }
  lit(n, state = 'ok') { this.marks.forEach((m, i) => { m.state = i < n ? state : ''; }); }
  beep(i) { this.beeps++; if (i !== undefined && this.marks[i] && !this.marks[i].state) this.marks[i].state = 'on'; }
  miss(why) { return this.tell('miss', why); }
  well(more) { if (++this.got >= (this.step.n || 1)) return this.next(); return this.tell('good', more || 'Yes! Once more'); }

  hold(sim, dt) {
    this.keep(sim); const f = sim.foe, s = this.step; if (!s || f.state === 'enter') return; this.pause = Math.max(0, this.pause - dt);
    if (f.state === 'idle') {
      f.guard = MOVES[this.id].guard;
      if (!this.pause && f.t > .55) { if (s.attack) { sim.wind({ hand: sim.rand() < .5 ? 'left' : 'right', wind: 1.5, ...s.attack }); this.told = 0; this.lit(0); this.open = null; } else if (s.fly) { sim.fly(0, 0); this.told = 0; if (s.want === 'slam' || !this.got) this.lit(0); } }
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
  // against a punch: two beeps to count in, the third is the moment. In the air: one beep when he can be hit, early enough for those who wait for it and late enough for those who know it.
  count3(sim, dt, s) {
    const f = sim.foe, help = s.beep && !(s.want === 'all' && this.got); if (!s.beep) return;
    if (f.state === 'air') { if (help && !this.told && !f.dropped && f.t >= JUGGLE.zone[0] * f.air.T - .05) { this.told = 1; this.beep(s.want === 'slam' ? f.air.n : s.want === 'all' ? 4 : this.got); } if (f.t < .1) this.told = 0; this.now = s.want === 'all' && !f.dropped ? 1.45 + f.t : null; return; }
    if (f.state !== 'wind' && f.state !== 'strike') { if (this.now !== null && (this.now += dt) > 1.7) this.now = null; return; }
    const left = f.state === 'wind' ? f.atk.T - f.t + STRIKE : STRIKE - f.t; this.now = Math.max(-.2, 1 + this.lag - left);
    if (help) while (this.told < 3 && this.now >= this.told * .5) this.beep(this.told++);
  }

  on(e) {
    const s = this.step; if (!s || !this.sim || this.sim.foe.state === 'enter') return '';
    return this.seq ? this.inRow(e, s) : this.id === 'spin' ? this.inTurn(e, s) : this.inAir(e, s);
  }
  inRow(e, s) {
    const { seq, touch } = this, gut = this.id === 'gut';
    if (e.type === 'stopped') return this.miss(e.left > 1 ? 'Keep going! Two more' : gut ? 'Do not stop! One more' : s.two ? 'Now the other hand' : touch ? 'Do not stop! Swipe up' : 'Do not stop! Press W');
    if (e.type === 'flow' && e.id === this.id && s.two) return this.well();
    if (e.type === 'combo' && e.id === this.id && !s.two) return this.well();
    if (e.type !== 'punch') return ''; const at = this.sim.p.punch?.at ?? this.sim.t, gap = this.last ? at - this.last.at : 9; let n = gap > 1.1 ? 0 : this.row, why = '';
    if (e.kind !== seq[n]) why = gut ? touch ? 'Belly only: swipe down' : 'Belly only: press S' : !n ? touch ? 'Start with a tap on the left' : 'Start with A' : n === 1 ? 'First one more jab' : touch ? 'Now swipe up!' : 'Now press W!';
    else if (n && gap < BEAT[0]) why = 'Too fast! Leave a little gap'; else if (n && gap > BEAT[1]) why = s.beep ? 'Too slow! One on every beep' : 'Too slow! A bit quicker';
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
    if (e.type === 'combo' && e.id === 'launch') { this.real = true; this.lit(4); return w === 'launch' ? this.well() : ''; }
    if (e.type === 'juggle') {
      if (w === 'slam') { this.lit(e.n); return e.last ? this.well() : this.tell('good', e.n === 1 ? 'One! Wait for it...' : 'Two! One more...'); }
      if (w === 'juggle') { this.lit(this.got + 1); return this.well('Got him! Again'); } if (w === 'all' && this.real) { this.real = false; this.lit(5); return this.well('WHABBAM! Now without beeps'); } return '';
    }
    if (e.type === 'drop' && air) { this.real = false; if (w === 'slam') this.lit(0); return this.miss(e.early ? 'Too early! Wait until he falls' : 'Too late! Hit him before he lands'); } return '';
  }
}

// ---------------------------------------------------------------- paying back his counters, and keeping enough breath
export const SKILLS = {
  payback: { name: 'Payback', does: 'He caught your punch? Dodge!', use: 'GOTCHA! Dodge, then hit back', icons: ['fist', 'duck', 'fist'], make: (touch, tilt) => new Payback(touch, tilt) },
  breathe: { name: 'Breathe', does: 'Tired punches miss', use: 'Late dodges give breath too', icons: ['jabL', 'jabR', 'rest'], make: (touch, tilt) => new Breathe(touch, tilt) },
};
export class Payback extends Lesson {
  constructor(touch, tilt) { super(); Object.assign(this, { id: 'payback', name: SKILLS.payback.name, use: SKILLS.payback.use }); this.open = false; this.free = 0; this.at = 0; /* when he last caught one */ this.speak(touch, tilt); }
  speak(touch, tilt) {
    this.steps = [
      { say: 'PUNCH HIM', sub: 'He catches it! Then dodge his answer', want: 'dodge', n: 2, wind: 1.35, kinds: ['hook'], marks: ['fist', 'duck'] },
      { say: 'DODGE, THEN HIT BACK', sub: 'Any punch will do, but be quick', want: 'payback', n: 2, wind: 1.1, kinds: ['hook'], marks: ['fist', 'duck', 'fist'] },
      { say: 'WATCH FOR GOTCHA!', sub: 'Keep punching. He picks the moment', want: 'payback', n: 2, wind: .8, free: 4, kinds: ['straight', 'overhead', 'hook'], marks: ['fist', 'any', 'fist'] },
    ]; this.lay();
  }
  get count() { return this.step ? `${this.got} of ${this.step.n}` : ''; }
  lay() { this.marks = (this.step?.marks || []).map((icon, i) => ({ icon, at: i, state: '' })); this.now = null; this.free = this.step?.free ? 2 : 0; }
  lit(n) { this.marks.forEach((m, i) => { m.state = i < n ? 'ok' : ''; }); }
  hold(sim, dt) {
    this.keep(sim); const f = sim.foe, s = this.step; if (!s || f.state === 'enter') { sim.trap = null; return; } this.pause = Math.max(0, this.pause - dt); if (f.state === 'stun') f.len = Math.min(f.len, 1.2);
    if (f.state === 'idle') { f.guard = 'low'; sim.trap = this.pause || this.free ? null : { kind: s.kinds[(this.got + this.i) % s.kinds.length], wind: s.wind }; }
    if (this.open && !sim.p.opening) { this.open = false; if (sim.p.punch?.kind !== 'launch') sim.emit('late'); }
  }
  well(more) { if (++this.got >= this.step.n) return this.next(); this.free = this.step.free ? 1 + this.got : 0; return this.tell('good', more); }
  on(e) {
    const s = this.step; if (!s || !this.sim) return ''; const pay = s.want === 'payback';
    if ((e.type === 'hit' || e.type === 'block') && this.free) this.free--;
    if (e.type === 'parry') { this.lit(1); this.at = this.sim.t; }
    if (e.type === 'dodge') { this.lit(2); if (!pay) return this.well('Yes! Punch him again'); this.open = true; }
    if (e.type === 'combo' && e.payback) { this.open = false; this.lit(3); return pay ? this.well('WHABBAM! Once more') : ''; }
    if (e.type === 'late') return this.tell('miss', 'Too slow! Hit him right after the dodge');
    if (e.type === 'hurt') { this.free = 0; const how = !this.lean || this.leanAt < this.at ? '' : e.atk.beats.includes(this.lean) ? 'early' : 'way'; return this.tell('miss', how === 'early' ? 'Too early! Go when the arrow shrinks' : how === 'way' ? 'Wrong way! Follow the arrow' : 'GOTCHA! means: stop and dodge'); }
    return '';
  }
}
export class Breathe extends Lesson {
  constructor(touch, tilt) { super(); Object.assign(this, { id: 'breathe', name: SKILLS.breathe.name, use: SKILLS.breathe.use, breath: true }); this.speak(touch, tilt); }
  speak() {
    this.steps = [
      { say: 'PUNCH LIKE CRAZY', sub: 'See the green bar? That is your breath', want: 'tired' },
      { say: 'NOW STOP!', sub: 'Do nothing until the bar is full', want: 'rest' },
      { say: 'STAY IN THE GREEN', sub: 'Hit, hit, short rest. 14 punches', want: 'last', n: 14 },
    ];
  }
  get count() { return this.step?.n ? `${this.got} of ${this.step.n}` : ''; }
  hold(sim, dt) {
    this.keep(sim); const s = this.step, f = sim.foe; if (!s || f.state === 'enter') { sim.p.breath = 1; return; } this.pause = Math.max(0, this.pause - dt); if (f.state === 'idle') f.guard = 'low'; if (f.state === 'stun') f.len = Math.min(f.len, .8); sim.p.flow = null; // one lesson at a time: no rows here
    if (s.want === 'rest' && sim.p.breath > .97) sim.emit('rested');
  }
  on(e) {
    const s = this.step; if (!s || !this.sim) return '';
    if (s.want === 'tired') return e.type === 'winded' ? this.next() : '';
    if (s.want === 'rest') return e.type === 'rested' ? this.next() : e.type === 'punch' && !this.pause ? this.tell('miss', 'Not yet! Breathe until the bar is full') : '';
    if (e.type === 'winded') { this.got = 0; return this.tell('miss', 'Tired! Let the bar fill, then start again'); }
    if (e.type !== 'hit' || this.sim.p.winded) return ''; if (++this.got >= s.n) return this.next(); return this.got % 5 ? 'hit' : this.tell('good', 'Good! Leave a little gap now and then');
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
    super(); const d = FOES[foe], c = d.combos[k], real = new Sim(1, { mode: MODES.ladder, rung: Math.max(0, LADDER.indexOf(foe)) }); this.foe = foe; this.k = k; this.combo = c; this.name = c.name;
    this.speed = real.tempo; this.lead = real.lead; /* as fast as in his fight on the ladder */ this.marks = tuneOf(c); this.fails = 0; this.heard = -.5;
    const n = c.beats.filter(b => !b.fake).length, trick = n < c.beats.length; this.steps = [{ say: c.name, sub: 'Listen to the rhythm...', go: trick ? 'Slowly first. ? is a trick: do nothing' : `Slowly first. Dodge all ${n}` }, ...Array.from({ length: NEED }, () => ({ say: c.name, sub: `Now at fight speed! ${NEED} in a row` }))];
  }
  speak() {}
  get count() { return this.i ? `${Math.min(NEED, this.i - 1)} of ${NEED}` : ''; }
  get slow() { return this.i === 0; }
  lit(n, state = 'ok') { this.marks.forEach((m, i) => { m.state = i < n ? state : ''; }); }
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
