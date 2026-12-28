// Simulated players for the tests: how fast they react, how often they punch, whether they know the timed moves.
import { STEP, REST, COMBOS, JUGGLE, SPECIAL, BREATH, rng } from '../public/src/sim.js';
export function play(s, { react = .38, moves = 0, sloppy = 0, wrong = 0, gap = .3, secs = 300, eyes = 0, think, prefer, each = () => {} }) {
  const r = rng(s.opts.seed || 1), off = () => sloppy * (r() + r() + r() - 1.5) * 2; let seen = [], lean = null, next = 0, todo = [], spec = 0; const n = { call: 0, read: 0, broke: 0, stuck: 0, longest: 0, fight: 0, helpless: 0 };
  while (!s.p.dead && !s.won && !s.timeUp && s.t < secs) { const f = s.foe, inp = {}; if (eyes && f.guard !== seen.at(-1)?.g) seen = [...seen.slice(-4), { at: s.t, g: f.guard }]; if (lean && s.t > lean.at && s.t < lean.at + .45) inp.lean = lean.dir;
    if (todo.length) { if (s.t >= todo[0].at) { inp.punch = todo.shift().p; next = s.t + .25; } }
    else if (s.p.charge || s.p.meter >= 1 && !f.combo && !s.helpless) { if (s.p.charge?.full) inp.release = Object.keys(SPECIAL)[spec++ % 3]; else inp.hold = true; }
    else if (think) { if (s.t > next && (inp.punch = think(s, n.trick ||= { i: 0 }, r))) next = s.t + (inp.punch.gap ?? gap) - STEP / 2; }
    else if (s.t > next && !['enter', 'ko', 'air', 'down'].includes(f.state)) { next = s.t + gap * (.8 + .4 * r()); const high = (seen.findLast(x => x.at <= s.t - eyes)?.g ?? f.guard) === 'high'; // eyes: seconds until he notices that the guard has moved
      if (moves && f.state === 'idle' && !f.tough && r() < .3) (high ? COMBOS.gut.seq : COMBOS.onetwo.seq).forEach((kind, i) => todo.push({ at: Math.max(s.t, s.p.thrown + REST + .1) /* a short pause first */ + i * .52 + off() * .5, p: { kind, hand: i % 2 ? 'left' : 'right' } }));
      else inp.punch = { kind: f.state === 'idle' && high ? 'body' : ['jab', 'hook', 'upper'][Math.floor(r() * 3)], hand: r() < .5 ? 'left' : 'right' }; }
    s.step(STEP, inp); each(s); if (!['enter', 'ko'].includes(s.foe.state)) { n.fight += STEP; if (s.helpless) { n.helpless += STEP; n.stuck += STEP; n.longest = Math.max(n.longest, n.stuck); } else n.stuck = 0; } else n.stuck = 0;
    for (const e of s.events) { if (e.type in n) n[e.type]++; if (e.broke) n.broke++; if (e.type === 'cue' && r() >= wrong) lean = { at: s.t + react + off(), dir: e.atk.beats.includes(prefer) ? prefer : e.atk.beats[0] }; if (e.type === 'hurt') todo = [];
      if (moves && e.type === 'dodge' && s.p.opening) todo = [{ at: s.t + .2 + off(), p: s.p.opening.id === 'spin' ? { kind: 'hook', hand: e.dir === 'left' ? 'right' : 'left' } : { kind: 'upper', hand: 'right' } }];
      if (moves && (e.id === 'launch' || e.type === 'juggle' && !e.last) && s.foe.state === 'air') todo = [{ at: s.t + s.foe.air.T * (s.foe.air.zone[0] + s.foe.air.zone[1]) / 2 + off(), p: { kind: 'jab', hand: 'left' } }]; } s.events = []; }
  return n;
}
export const WHO = {
  good: { sloppy: .05, moves: 1 }, average: { sloppy: .16, moves: 1, react: .5, wrong: .15, gap: .5 }, beginner: { sloppy: .2, react: .6, wrong: .3, gap: .45 },
  eager: { sloppy: .16, moves: 1, react: .5, wrong: .15, gap: .25 }, hammer: { sloppy: .05, gap: .14 }, // both punch too much; the second dodges like a master
};
// Players who look for a way around the rules: getting tired, being caught, needing good gloves. They dodge and juggle like masters. think: what to throw now, if anything (gap: until the next one)
const busy = s => !['enter', 'ko', 'air', 'down'].includes(s.foe.state), side = r => r() < .5 ? 'left' : 'right', one = COMBOS.onetwo.seq, gut = COMBOS.gut.seq, fits = s => s.foe.state === 'idle' && s.foe.guard === 'high';
const pause = REST + .02, beat = (list, gap) => (s, m) => { if (!busy(s)) return null; if (!s.p.flow) m.i = 0; if (!m.i && s.t - s.p.thrown < pause) return null; const kind = list[m.i++ % list.length]; return { kind, hand: m.i % 2 ? 'left' : 'right', gap: m.i % list.length ? gap : pause }; }, provoke = s => s.foe.state !== 'idle' ? busy(s) && s.p.breath > .5 ? { kind: 'upper', hand: 'left' } : null : { kind: fits(s) ? 'jab' : 'body', hand: 'left', gap: .17 };
const cheat = (think, more) => ({ sloppy: .05, moves: 1, think, ...more });
export const CHEATS = {
  'only body rows': cheat(beat(gut, .41)), 'only one-twos': cheat(beat(one, .41)), 'jabs on the beat': cheat(beat(['jab', 'jab'], .41)), 'one hand on the beat': cheat(s => busy(s) ? { kind: 'jab', hand: 'left', gap: .4 } : null),
  'the right row': cheat((s, m) => { if (!busy(s)) return null; const n = s.p.flow?.seq.length || 0, id = n ? s.p.flow.id : s.foe.guard === 'high' ? 'gut' : 'onetwo'; if (!n && s.t - s.p.thrown < pause) return null; return { kind: (id === 'gut' ? gut : one)[n % (id === 'gut' ? gut : one).length], hand: m.i++ % 2 ? 'left' : 'right', gap: .41 }; }),
  'provokes counters': cheat(provoke), 'and ducks them all': cheat(provoke, { prefer: 'duck' }), // hits his guard on purpose
  'never near a guard': cheat((s, m, r) => busy(s) && s.foe.state !== 'idle' ? { kind: ['jab', 'hook', 'upper'][Math.floor(r() * 3)], hand: side(r) } : null), // who is not standing there cannot catch anything
  'stops just in time': cheat((s, m, r) => { if (!busy(s)) return null; if (s.p.breath < BREATH.LOW + .1) m.rest = true; if (s.p.breath > .7) m.rest = false; return m.rest ? null : { kind: fits(s) ? 'body' : ['jab', 'hook', 'upper'][Math.floor(r() * 3)], hand: side(r), gap: .14 }; }),
  'a storm of jabs': cheat((s, m) => busy(s) ? { kind: fits(s) ? 'body' : 'jab', hand: m.i++ % 2 ? 'left' : 'right', gap: .14 } : null), // the cheapest punch as fast as it goes
  'free uppercuts': cheat((s, m, r) => s.helpless && busy(s) ? { kind: 'upper', hand: side(r), gap: .14 } : s.foe.state === 'idle' ? beat(fits(s) ? gut : one, .42)(s, m) : null), // rows, and then all he can while it costs nothing
};
// Players who (almost) only tap. They dodge like an average player, or like a master (…, well), and use the special when it is full. look: they wait while his guard is in the way
const GONE = ['stun', 'dizzy', 'nap'], tap = (perSec, { both, look, body, only, well } = {}) => ({ ...(well ? { sloppy: .05 } : { sloppy: .16, react: .5, wrong: .15 }), think: (s, m) => { if (!busy(s) || only && !GONE.includes(s.foe.state) || look && fits(s)) return null; const n = m.i++; return { kind: body && n % body === body - 1 ? 'body' : 'jab', hand: both && n % 2 ? 'left' : 'right', gap: 1 / perSec }; } });
export const TAPS = {
  'one hand 3/s': tap(3), 'one hand 5/s': tap(5), 'one hand 7/s': tap(7), 'both hands 3/s': tap(3, { both: 1 }), 'both hands 5/s': tap(5, { both: 1 }), 'both hands 7/s': tap(7, { both: 1 }), 'taps where it is open 3/s': tap(3, { both: 1, look: 1 }), 'taps where it is open 5/s': tap(5, { both: 1, look: 1 }),
  'a body blow now and then 3/s': tap(3, { both: 1, body: 6 }), 'a body blow now and then 5/s': tap(5, { both: 1, body: 6 }), 'only when he is helpless 7/s': tap(7, { both: 1, only: 1 }), 'taps and dodges well 3/s': tap(3, { both: 1, look: 1, well: 1 }), 'taps and dodges well 5/s': tap(5, { both: 1, look: 1, well: 1 }),
};
