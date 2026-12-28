// The first lesson: one move at a time against a chef who cannot hurt you. Pure, like the rules.
const T = (touch, tilt) => [
  { say: touch ? 'TAP' : 'PRESS A AND D', sub: 'Tap left and right to jab', guard: 'low', kind: 'jab', n: 3 },
  { say: touch ? 'SWIPE UP' : 'PRESS W', sub: 'Uppercut!', guard: 'low', kind: 'upper', n: 1 },
  { say: touch ? 'SWIPE SIDEWAYS' : 'PRESS Q OR E', sub: 'A big hook', guard: 'low', kind: 'hook', n: 1 },
  { say: touch ? 'SWIPE DOWN' : 'PRESS S', sub: 'He is hiding his face, so hit his belly', guard: 'high', kind: 'body', n: 2 },
  { say: !touch ? 'LEFT OR RIGHT ARROW' : tilt ? 'TILT LEFT OR RIGHT' : 'SWIPE THE BOTTOM STRIP', sub: 'Dodge when the arrows shrink', attack: 'upper', n: 2 },
  { say: !touch ? 'DOWN ARROW' : tilt ? 'TIP THE TOP FORWARD' : 'SWIPE DOWN ON THE STRIP', sub: 'Duck under a wide punch', attack: 'hook', n: 1 },
  { say: touch ? 'HOLD, THEN LET GO' : 'HOLD SPACE, THEN LET GO', sub: touch ? 'Special! Or swipe up or sideways while holding' : 'Special! Or press W or Q while holding', special: true, guard: 'low', n: 1 },
];
export class Tutorial {
  constructor(touch, tilt) { this.steps = T(touch, tilt); this.i = 0; this.got = 0; this.pause = 0; }
  get step() { return this.steps[this.i]; }
  get done() { return this.i >= this.steps.length; }
  // before every rules step: keep the chef healthy and in the right pose
  hold(sim, dt) {
    const f = sim.foe, s = this.step; if (!s || f.state === 'enter') return; this.pause = Math.max(0, this.pause - dt);
    f.hp = f.max; f.daze = f.blocked = 0; sim.chain = 0; f.queue = []; if (s.special && !sim.p.special) sim.p.meter = 1; else if (!s.special) sim.p.meter = Math.min(sim.p.meter, .5);
    if (f.state === 'idle') { f.wait = 1e9; if (s.guard) { f.guard = s.guard; f.guardHits = 0; } if (s.attack && !this.pause && f.t > .7) sim.wind({ kind: s.attack, hand: sim.rand() < .5 ? 'left' : 'right', wind: 1.5 }); }
  }
  // returns 'hit' for progress, 'next' when a step is finished
  on(e) {
    const s = this.step; if (!s) return ''; const ok = s.special ? e.type === 'hit' && e.special && e.last : s.attack ? e.type === 'dodge' : e.type === 'hit' && e.kind === s.kind && !e.special;
    if (!ok) return ''; if (++this.got < s.n) return 'hit'; this.i++; this.got = 0; this.pause = 1; return 'next';
  }
}
