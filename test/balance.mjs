// Is it a fair game for everybody? Stamina has to be felt and hammering has to hurt, counters must be neither rare nor a plague, no trick may beat good boxing, gear may help but not win, and the ladder keeps its odds.
import assert from 'node:assert/strict';
import { Sim, STEP, BREATH } from '../public/src/sim.js';
import { MODES } from '../public/src/modes.js';
import { play, WHO, CHEATS } from './players.mjs';
const near = (v, a, b, what) => assert.ok(v >= a && v <= b, `${what}: ${v.toFixed(3)}, not between ${a} and ${b}`), pc = v => Math.round(v * 100) + '%', BEST = ['bottle', 'tape'].map(kit => ({ acc: 4, speed: 4, kit }));
// tired: share of the fighting, without the breaks between opponents. every: seconds between two counters
export function fights(how, n = 14, opts = {}) { const c = { t: 0, fight: 0, tired: 0, evade: 0, pay: 0, miss: 0, punch: 0, score: 0 }; for (const mode of ['gauntlet', 'rush']) for (let seed = 1; seed <= n; seed++) { const s = new Sim(seed * 7, { mode: MODES[mode], seed, ...opts }); play(s, { ...how, secs: 150, each: x => { c.t += STEP; if (!['enter', 'ko'].includes(x.foe.state)) { c.fight += STEP; if (x.p.breath < BREATH.LOW) c.tired += STEP; } for (const e of x.events) if (e.type in c) c[e.type]++; } }); c.pay += s.paybacks; c.score += s.score; } return { tired: c.tired / c.fight, every: c.t / c.evade, paid: c.pay / c.evade, miss: c.miss / c.punch, rate: c.score / c.t }; }
export function wins(how, rung, n = 160, opts = {}) { let w = 0; for (let seed = 1; seed <= n; seed++) { const s = new Sim(seed * 13, { mode: MODES.ladder, rung, seed, ...opts }); play(s, { ...how, secs: 240 }); if (s.won) w++; } return w / n; }
// whole runs of the gauntlet: how far, how often the stars were the end of it, how many counters the first three boxers threw
export function runs(how, n = 60) { const c = { rounds: 0, dead: 0, stars: 0, woozy: 0, early: 0 }; for (let seed = 1; seed <= n; seed++) { const s = new Sim(seed * 17, { seed }); play(s, { ...how, secs: 900, each: x => { for (const e of x.events) { if (e.type === 'woozy') c.woozy++; if (e.type === 'dead') { c.dead++; if (e.woozy) c.stars++; } if (e.type === 'evade' && s.round <= 3) c.early++; } } }); c.rounds += s.round; } return { rounds: c.rounds / n, stars: c.stars / Math.max(1, c.dead), up: 1 - c.stars / Math.max(1, c.woozy), early: c.early / n }; }
if (process.argv[1].endsWith('balance.mjs')) { const part = process.argv[2] || '', does = p => !part || part === p; // node test/balance.mjs players | gear | ladder
  if (does('players')) {
    const f = Object.fromEntries(Object.entries(WHO).map(([n, how]) => [n, fights(how)])); for (const [n, x] of Object.entries(f)) console.log(n.padEnd(9), `tired ${pc(x.tired)}, misses ${pc(x.miss)}, a counter every ${x.every.toFixed(0)} s, paid back ${pc(x.paid)}, ${Math.round(x.rate)} points a second`);
    near(f.good.tired, .09, .22, 'a good player has to watch his breath'); near(f.average.tired, .13, .34, 'an average player feels it'); near(f.beginner.tired, .2, .5, 'a beginner more, as few of his dodges are perfect'); near(f.hammer.tired, .48, .8, 'hammering tires'); assert.ok(f.good.rate > f.hammer.rate * 1.15, 'boxing beats hammering'); assert.ok(f.hammer.miss > f.good.miss * 2.5);
    near(f.good.every, 13, 28, 'counters against a good player'); near(f.average.every, 18, 50, 'and an average one'); near(f.beginner.every, 25, 80, 'beginners are spared'); assert.ok(f.good.paid > .8); near(f.average.paid, .45, .85, 'he can pay them back');
    const tricks = Object.entries(CHEATS).map(([n, how]) => [n, fights(how, 6).rate / f.good.rate]).sort((a, b) => b[1] - a[1]); console.log(`tricks earn at most ${pc(tricks[0][1])} of what good boxing does (${tricks[0][0]}), at least ${pc(tricks.at(-1)[1])} (${tricks.at(-1)[0]})`); for (const [n, k] of tricks) assert.ok(k < 1.08, `${n} beats good boxing: ${k}`); // 5% and some room for chance
  }
  if (does('gear')) { // points differ a lot from fight to fight: with fewer than about 70 fights each, chance is bigger than the gear
    const base = {}; for (const [who, most, n] of [['good', 1.1, 14], ['average', 1.2, 36]]) { base[who] = fights(WHO[who], n).rate; const best = BEST.map(gear => fights(WHO[who], n, { gear }).rate / base[who]); console.log(`best gear, ${who}: ${best.map(k => (k > 1 ? '+' : '') + ((k - 1) * 100).toFixed(1) + '%').join(', ')} points`); for (const k of best) near(k, .97, most, 'what the best gear is worth to a player who is ' + who); }
    assert.ok(fights(WHO.hammer, 8, { gear: BEST[0] }).rate < base.good, 'no glove makes up for hammering');
  }
  if (does('ladder')) {
    // what these players won before the third round (a Turnaround needs a perfect slip, rows need a pause, big moves are locked while seeing stars), measured with 240 fights each; the limits leave room for chance on top of the 8 points allowed.
    // Since a combo goes on after a hit (STAGGER) it is harder for whoever gets hit a lot, on the owner's wish. Measured again with 320 fights each, before and after: 82 and 78%, 74 and 68%, 12 and 4%, 73 and 57%, 44 and 28%. The limits are as narrow as they were
    for (const [who, rung, was] of [['average', 8, .78], ['average', 9, .68], ['average', 10, .04], ['beginner', 4, .57], ['beginner', 7, .28]]) { const w = wins(WHO[who], rung); console.log(`${who} against boxer ${rung + 1}: wins ${pc(w)}, before ${pc(was)}`); near(w, Math.max(.01, was - .13), was + .13, who + ' ' + rung); }
    // before the third round a beginner came to round 6.2 of the gauntlet and an average player to 11.3
    for (const [who, a, b] of [['beginner', 5.6, 8.5], ['average', 8.7, 14]]) { const x = runs(WHO[who]); console.log(`${who} in the gauntlet: round ${x.rounds.toFixed(1)}, ${pc(x.stars)} of the runs end seeing stars, ${pc(x.up)} of the stars are survived`); near(x.rounds, a, b, who + ' in the gauntlet'); near(x.stars, 0, .5, 'the stars are not what ends most runs'); near(x.early, 0, .45, 'the first three boxers seldom counter'); }
  }
  console.log('balance ok');
}
