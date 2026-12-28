// A pupil who does what the lesson says must get through it unhurt, and one who gets hit loses nothing.
import assert from 'node:assert/strict';
import { Sim, STEP } from '../public/src/sim.js';
import { Tutorial } from '../public/src/tutorial.js';
for (const clumsy of [false, true]) {
  const t = new Tutorial(true, true), s = new Sim(4, { safe: true, foe: 'chef' }); let next = 0, plan = null, missed = 0;
  while (!t.done && s.t < 90) {
    t.hold(s, STEP); const q = t.step, inp = {}; if (q.kind && s.t > next && s.foe.state === 'idle') { inp.punch = { kind: q.kind, hand: 'left' }; next = s.t + .5; } if (q.special && s.foe.state === 'idle') { inp.hold = true; if (s.p.charge?.full) inp.release = 'rocket'; } if (plan && s.t > plan.at && s.t < plan.at + .4) inp.lean = plan.dir;
    s.step(STEP, inp); for (const e of s.events) { t.on(e); if (e.type === 'cue') { if (clumsy && missed++ < 6) continue; plan = { at: s.t + .5, dir: e.atk.beats[0] }; } } s.events = [];
  }
  assert.ok(t.done, 'stuck at ' + t.step?.say); assert.equal(s.p.hp, 5); assert.equal(s.p.dead, false);
  assert.ok(s.t < (clumsy ? 55 : 35), 'the first lesson stays short: ' + s.t); assert.equal(s.p.breath, 1); assert.ok(!t.steps.some(q => /breath|gotcha|stars|pump/i.test(q.say + q.sub)), 'that is what the gym is for');
}
console.log('tutorial ok');
