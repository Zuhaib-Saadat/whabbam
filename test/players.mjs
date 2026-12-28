// Simulated players for the tests: how fast they react, how often they punch, whether they know the timed moves.
import { Sim, STEP, PUNCH, JUGGLE, SPECIAL, rng } from '../public/src/sim.js';
export function play(s, { react = .38, moves = 0, sloppy = 0, wrong = 0, gap = .3, secs = 300, each = () => {} }) {
  const r = rng(s.opts.seed || 1), off = () => sloppy * (r() + r() + r() - 1.5) * 2; let lean = null, next = 0, todo = [], spec = 0; const n = { call: 0, read: 0, broke: 0, stuck: 0, longest: 0, fight: 0, helpless: 0 };
  while (!s.p.dead && !s.won && !s.timeUp && s.t < secs) { const f = s.foe, inp = {}; if (lean && s.t > lean.at && s.t < lean.at + .45) inp.lean = lean.dir;
    if (todo.length) { if (s.t >= todo[0].at) { inp.punch = todo.shift().p; next = s.t + .25; } }
    else if (s.p.charge || s.p.meter >= 1 && !f.combo && !s.helpless) { if (s.p.charge?.full) inp.release = Object.keys(SPECIAL)[spec++ % 3]; else inp.hold = true; }
    else if (s.t > next && !['enter', 'ko', 'air', 'down'].includes(f.state)) { next = s.t + gap * (.8 + .4 * r()); const high = f.guard === 'high';
      if (moves && f.state === 'idle' && !f.tough && r() < .3) (high ? ['body', 'body', 'body'] : ['jab', 'jab', 'upper']).forEach((kind, i) => todo.push({ at: s.t + i * .52 + off() * .5, p: { kind, hand: i % 2 ? 'left' : 'right' } }));
      else inp.punch = { kind: f.state === 'idle' && high ? 'body' : ['jab', 'hook', 'upper'][Math.floor(r() * 3)], hand: r() < .5 ? 'left' : 'right' }; }
    s.step(STEP, inp); each(s); if (!['enter', 'ko'].includes(s.foe.state)) { n.fight += STEP; if (s.helpless) { n.helpless += STEP; n.stuck += STEP; n.longest = Math.max(n.longest, n.stuck); } else n.stuck = 0; } else n.stuck = 0;
    for (const e of s.events) { if (e.type in n) n[e.type]++; if (e.broke) n.broke++; if (e.type === 'cue' && r() >= wrong) lean = { at: s.t + react + off(), dir: e.atk.beats[0] }; if (e.type === 'hurt') todo = [];
      if (moves && e.type === 'dodge' && s.p.opening) todo = [{ at: s.t + .2 + off(), p: s.p.opening.id === 'spin' ? { kind: 'hook', hand: e.dir === 'left' ? 'right' : 'left' } : { kind: 'upper', hand: 'right' } }];
      if (moves && (e.id === 'launch' || e.type === 'juggle' && !e.last) && s.foe.state === 'air') todo = [{ at: s.t + s.foe.air.T * (JUGGLE.zone[0] + JUGGLE.zone[1]) / 2 - PUNCH.jab.hit + off(), p: { kind: 'jab', hand: 'left' } }]; } s.events = []; }
  return n;
}
export const WHO = {
  good: { sloppy: .05, moves: 1 }, average: { sloppy: .16, moves: 1, react: .5, wrong: .15, gap: .5 }, beginner: { sloppy: .2, react: .6, wrong: .3, gap: .45 },
  eager: { sloppy: .16, moves: 1, react: .5, wrong: .15, gap: .25 }, hammer: { sloppy: .05, gap: .14 }, // both punch too much; the second dodges like a master
};
