// Simulated players for the tests: how fast they react, how often they punch, whether they know the timed moves.
import { STEP, PUNCH, JUGGLE, SPECIAL, BREATH, rng } from '../public/src/sim.js';
export function play(s, { react = .38, moves = 0, sloppy = 0, wrong = 0, gap = .3, secs = 300, think, prefer, each = () => {} }) {
  const r = rng(s.opts.seed || 1), off = () => sloppy * (r() + r() + r() - 1.5) * 2; let lean = null, next = 0, todo = [], spec = 0; const n = { call: 0, read: 0, broke: 0, stuck: 0, longest: 0, fight: 0, helpless: 0 };
  while (!s.p.dead && !s.won && !s.timeUp && s.t < secs) { const f = s.foe, inp = {}; if (lean && s.t > lean.at && s.t < lean.at + .45) inp.lean = lean.dir;
    if (todo.length) { if (s.t >= todo[0].at) { inp.punch = todo.shift().p; next = s.t + .25; } }
    else if (s.p.charge || s.p.meter >= 1 && !f.combo && !s.helpless) { if (s.p.charge?.full) inp.release = Object.keys(SPECIAL)[spec++ % 3]; else inp.hold = true; }
    else if (think) { if (s.t > next && (inp.punch = think(s, n.trick ||= { i: 0 }, r))) next = s.t + (inp.punch.gap ?? gap) - STEP / 2; }
    else if (s.t > next && !['enter', 'ko', 'air', 'down'].includes(f.state)) { next = s.t + gap * (.8 + .4 * r()); const high = f.guard === 'high';
      if (moves && f.state === 'idle' && !f.tough && r() < .3) (high ? ['body', 'body', 'body'] : ['jab', 'jab', 'upper']).forEach((kind, i) => todo.push({ at: s.t + i * .52 + off() * .5, p: { kind, hand: i % 2 ? 'left' : 'right' } }));
      else inp.punch = { kind: f.state === 'idle' && high ? 'body' : ['jab', 'hook', 'upper'][Math.floor(r() * 3)], hand: r() < .5 ? 'left' : 'right' }; }
    s.step(STEP, inp); each(s); if (!['enter', 'ko'].includes(s.foe.state)) { n.fight += STEP; if (s.helpless) { n.helpless += STEP; n.stuck += STEP; n.longest = Math.max(n.longest, n.stuck); } else n.stuck = 0; } else n.stuck = 0;
    for (const e of s.events) { if (e.type in n) n[e.type]++; if (e.broke) n.broke++; if (e.type === 'cue' && r() >= wrong) lean = { at: s.t + react + off(), dir: e.atk.beats.includes(prefer) ? prefer : e.atk.beats[0] }; if (e.type === 'hurt') todo = [];
      if (moves && e.type === 'dodge' && s.p.opening) todo = [{ at: s.t + .2 + off(), p: s.p.opening.id === 'spin' ? { kind: 'hook', hand: e.dir === 'left' ? 'right' : 'left' } : { kind: 'upper', hand: 'right' } }];
      if (moves && (e.id === 'launch' || e.type === 'juggle' && !e.last) && s.foe.state === 'air') todo = [{ at: s.t + s.foe.air.T * (JUGGLE.zone[0] + JUGGLE.zone[1]) / 2 - PUNCH.jab.hit + off(), p: { kind: 'jab', hand: 'left' } }]; } s.events = []; }
  return n;
}
export const WHO = {
  good: { sloppy: .05, moves: 1 }, average: { sloppy: .16, moves: 1, react: .5, wrong: .15, gap: .5 }, beginner: { sloppy: .2, react: .6, wrong: .3, gap: .45 },
  eager: { sloppy: .16, moves: 1, react: .5, wrong: .15, gap: .25 }, hammer: { sloppy: .05, gap: .14 }, // both punch too much; the second dodges like a master
};
// Players who look for a way around the rules: getting tired, being caught, needing better gloves. They dodge like masters and juggle when they can. think: what to throw now, if anything (gap: until the next one)
const busy = s => !['enter', 'ko', 'air', 'down'].includes(s.foe.state), any = (kind, hand = 'left', gap) => ({ kind, hand, gap }), beat = (list, gap) => (s, m) => { if (!busy(s)) return null; if (!s.p.flow) m.i = 0; const k = list[m.i++ % list.length]; return any(k, m.i % 2 ? 'left' : 'right', gap); };
const cheat = (think, more) => ({ sloppy: .05, moves: 1, think, ...more });
export const CHEATS = {
  gutfast: cheat(beat(['body', 'body', 'body'], .39)), gutslow: cheat(beat(['body', 'body', 'body'], .62)), // nothing but rows, which never tire
  boomfast: cheat(beat(['jab', 'jab', 'upper'], .39)), boomslow: cheat(beat(['jab', 'jab', 'upper'], .62)), ones: cheat(beat(['jab', 'jab'], .39)),
  rows: cheat((s, m) => { if (!busy(s)) return null; const n = s.p.flow?.seq.length || 0, id = n ? s.p.flow.id : s.foe.guard === 'high' ? 'gut' : 'onetwo'; m.i++; return any((id === 'gut' ? ['body', 'body', 'body'] : ['jab', 'jab', 'upper'])[n % 3], m.i % 2 ? 'left' : 'right', .4); }), // the right one for his guard, always
  sameone: cheat(s => busy(s) ? any('jab', 'left', .4) : null),
  farmer: cheat((s, m) => { const f = s.foe; return f.state !== 'idle' ? busy(s) && s.p.breath > .5 ? any('upper') : null : any(f.guard === 'high' ? 'jab' : 'body', 'left', .17); }), // provokes counters by hitting his guard
  ducker: cheat((s, m) => CHEATS.farmer.think(s, m), { prefer: 'duck' }), goodduck: { sloppy: .05, moves: 1, prefer: 'duck' },
  waiter: cheat((s, m, r) => busy(s) && s.foe.state !== 'idle' ? any(['jab', 'hook', 'upper'][Math.floor(r() * 3)], r() < .5 ? 'left' : 'right', .3) : null), // never touches a boxer who could catch it
  saver: cheat((s, m, r) => { if (!busy(s)) return null; if (s.p.breath < BREATH.LOW + .1) m.rest = true; if (s.p.breath > .7) m.rest = false; return m.rest ? null : any(s.foe.state === 'idle' && s.foe.guard === 'high' ? 'body' : ['jab', 'hook', 'upper'][Math.floor(r() * 3)], r() < .5 ? 'left' : 'right', .14); }), // hammers, but always stops just in time
  jabber: cheat((s, m) => busy(s) ? any(s.foe.state === 'idle' && s.foe.guard === 'high' ? 'body' : 'jab', m.i++ % 2 ? 'left' : 'right', .14) : null), // the cheapest punch as fast as it goes
  jabber0: cheat((s, m) => busy(s) ? any(s.foe.state === 'idle' && s.foe.guard === 'high' ? 'body' : 'jab', m.i++ % 2 ? 'left' : 'right', .14) : null, { moves: 0 }), plain: { sloppy: .05, gap: .3 }, uppers: cheat((s, m) => busy(s) ? any(s.foe.state === 'idle' && s.foe.guard === 'high' ? 'body' : 'upper', 'left', .14) : null, { moves: 0 }),
  vulture: cheat((s, m, r) => s.helpless && busy(s) ? any('upper', r() < .5 ? 'left' : 'right', .14) : s.foe.state === 'idle' ? beat(s.foe.guard === 'high' ? ['body', 'body', 'body'] : ['jab', 'jab', 'upper'], .42)(s, m) : null), // rows, and uppercuts for half the breath while he is helpless
};
