// Is it still the same game for everybody? Stamina has to punish hammering and not boxing, counters must be neither rare nor a plague, and the ladder keeps its odds.
import assert from 'node:assert/strict';
import { Sim, STEP, BREATH } from '../public/src/sim.js';
import { MODES } from '../public/src/modes.js';
import { play, WHO } from './players.mjs';
const near = (v, a, b, what) => assert.ok(v >= a && v <= b, `${what}: ${v.toFixed(3)}, not between ${a} and ${b}`), pc = v => Math.round(v * 100) + '%';
export function fights(how, n = 14, opts = {}) { const c = { t: 0, tired: 0, parry: 0, pay: 0, miss: 0, punch: 0, score: 0 }; for (const mode of ['gauntlet', 'rush']) for (let seed = 1; seed <= n; seed++) { const s = new Sim(seed * 7, { mode: MODES[mode], seed, ...opts }); play(s, { ...how, secs: 150, each: x => { c.t += STEP; if (x.p.breath < BREATH.LOW) c.tired += STEP; for (const e of x.events) if (e.type in c) c[e.type]++; } }); c.pay += s.paybacks; c.score += s.score; } return { tired: c.tired / c.t, every: c.t / c.parry, paid: c.pay / c.parry, miss: c.miss / c.punch, rate: c.score / c.t }; }
export function wins(how, rung, n = 160, opts = {}) { let w = 0; for (let seed = 1; seed <= n; seed++) { const s = new Sim(seed * 13, { mode: MODES.ladder, rung, seed, ...opts }); play(s, { ...how, secs: 240 }); if (s.won) w++; } return w / n; }
if (process.argv[1].endsWith('balance.mjs')) {
  const f = Object.fromEntries(Object.entries(WHO).map(([n, how]) => [n, fights(how)])); for (const [n, x] of Object.entries(f)) console.log(n.padEnd(9), `tired ${pc(x.tired)}, misses ${pc(x.miss)}, a counter every ${x.every.toFixed(0)} s, paid back ${pc(x.paid)}, ${Math.round(x.rate)} points a second`);
  near(f.good.tired, 0, .16, 'a good player is seldom tired'); near(f.average.tired, .02, .12, 'an average player is tired now and then'); near(f.hammer.tired, .28, .5, 'hammering tires'); assert.ok(f.good.rate > f.hammer.rate * 1.15, 'boxing beats hammering'); assert.ok(f.hammer.miss > f.good.miss * 2);
  near(f.good.every, 12, 28, 'counters against a good player'); near(f.average.every, 15, 45, 'and an average one'); assert.ok(f.good.paid > .8); near(f.average.paid, .45, .85, 'he can pay them back');
  // what these players won before there were counters and stamina, measured with 240 fights each; the limits leave room for chance on top of the 8 points allowed
  for (const [who, rung, was] of [['average', 8, .92], ['average', 9, .84], ['average', 10, .21], ['beginner', 4, .82], ['beginner', 7, .48]]) { const w = wins(WHO[who], rung); console.log(`${who} against boxer ${rung + 1}: wins ${pc(w)}, before ${pc(was)}`); near(w, was - .13, was + .13, who + ' ' + rung); }
  console.log('balance ok');
}
