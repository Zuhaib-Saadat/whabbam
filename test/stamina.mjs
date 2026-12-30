// Stamina: what the special costs, how punches get worse when the bar is red, and what happens to whoever misses with nothing left.
import assert from 'node:assert/strict';
import { Sim, STEP, BREATH, EMPTY, SPECIAL, METER, DODGE, HP, PUMP } from '../public/src/sim.js';
import { MODES } from '../public/src/modes.js';
import { play, WHO } from './players.mjs';
const run = (s, secs, inp = {}) => { for (let t = 0; t < secs - 1e-9; t += STEP) { s.step(STEP, inp); inp = { ...inp, punch: null, release: null }; } }, got = (s, t) => s.events.filter(e => e.type === t), near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what}: ${a}, not ${b}`);
const ready = (opts = {}, round = BREATH.upto) => { const s = new Sim(3, opts); run(s, 1.35); s.round = round; s.foe.hp = s.foe.max = 500; s.foe.wait = 99; s.foe.guard = 'low'; s.calm = 1e9; s.events = []; return s; };
// a punch that misses for certain, with nothing left
const flop = (s, kind = 'jab', hand = 'left') => { const rand = s.rand; s.p.breath = 0; s.p.rested = -9; s.p.punch = null; s.rand = () => 0; s.step(STEP, { punch: { kind, hand } }); s.rand = rand; while (s.p.punch && !s.p.punch.done) s.step(STEP); return got(s, 'miss').at(-1); };

{ // the special: 30 to 40% at once, the harder the dearer, and never refused
  for (const [kind, d] of Object.entries(SPECIAL)) for (const breath of [1, .2]) {
    assert.ok(d.breath >= .3 && d.breath <= .4, kind); const s = ready(); s.p.breath = breath; s.p.rested = -9; s.p.meter = 1; run(s, METER.WIND + .05, { hold: true }); near(s.p.breath, breath, 'winding up is free'); s.step(STEP, { release: kind }); assert.equal(s.p.special.kind, kind); near(s.p.breath, Math.max(0, breath - d.breath), kind);
    const hp = s.foe.hp; run(s, d.len); assert.ok(Math.abs(hp - s.foe.hp - d.dmg * d.hits.length) < 1e-6, 'and just as hard when tired'); assert.equal(got(s, 'miss').length, 0);
  }
}
{ // red means something: nothing above the line, a step at the line, more and more below it. The first boxer shows less of it than the later ones
  const s = ready(); let was = 0; for (const b of [1, .6, BREATH.LOW]) { s.p.breath = b; assert.equal(s.heavy, 0); } for (const b of [.34, .3, .2, .1, 0]) { s.p.breath = b; assert.ok(s.heavy > was); assert.equal(s.wild, s.heavy); was = s.heavy; } s.p.breath = .34; assert.ok(s.heavy >= BREATH.step); s.p.breath = 0; near(s.heavy, 1, 'empty');
  const at = n => { s.round = n; return s.heavy; }; near(at(1), BREATH.shy, 'the first boxer'); for (let n = 1; n < 12; n++) assert.ok(at(n + 1) >= at(n)); near(at(BREATH.upto), 1, 'full'); near(at(40), 1, 'and never more'); const l = new Sim(3, { mode: MODES.ladder, rung: 2 }); assert.equal(l.nth, 3); assert.equal(new Sim(3, { mode: MODES.ladder }).nth, 1);
}
{ // dodging is as quick with nothing left as with a full bar
  const dodge = breath => { const s = ready(); s.p.breath = breath; s.p.rested = -9; s.wind({ kind: 'straight', hand: 'left', wind: 1.2 }); while (s.foe.atk && !s.foe.atk.cued) s.step(STEP); let t = 0; while (!got(s, 'dodge').length && !got(s, 'hurt').length) { s.step(STEP, { lean: s.foe.atk?.beats[0] }); t += STEP; } assert.equal(got(s, 'dodge').length, 1); return t; }; near(dodge(0), dodge(1), 'the same moment');
}
{ // a miss with something left is only a miss: the next punch may follow at once and nobody hits back
  const s = ready(), rand = s.rand; s.p.breath = .3; s.p.rested = -9; s.rand = () => 0; s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); s.rand = rand; run(s, .1); const e = got(s, 'miss')[0]; assert.deepEqual([e.empty, e.sure], [false, false]); assert.equal(s.p.reel, 0); run(s, .1); s.step(STEP, { punch: { kind: 'jab', hand: 'right' } }); assert.ok(s.p.punch); run(s, 1); assert.equal(got(s, 'hurt').length, 0);
}
{ // with nothing left: he hits back within half a second, whatever you do, for one heart; you cannot punch for a while, get some breath back and are giddy
  for (const dir of [null, 'left', 'right', 'duck']) { const s = ready(), e = flop(s); assert.deepEqual([e.empty, e.sure], [true, true]); const t = s.t; while (!got(s, 'hurt').length && s.t < t + 1) s.step(STEP, { lean: dir, punch: { kind: 'jab', hand: 'left' } }); assert.ok(s.t - t < .5, 'quick'); assert.equal(s.p.hp, HP - 1); assert.equal(got(s, 'cue').length, 0, 'no arrow that would be a lie'); assert.ok(s.p.breath >= EMPTY.back && s.p.breath < EMPTY.back + .02); assert.equal(s.p.giddy, EMPTY.giddy); assert.equal(s.p.woozy, 0, 'no stars'); assert.equal(got(s, 'giddy').length, 1);
    s.events = []; while (s.p.reel > STEP * 1.5) s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); assert.equal(got(s, 'punch').length, 0); assert.ok(got(s, 'wobble').length); near(Math.round((s.t - t) * 10) / 10, EMPTY.REEL, 'so long without a punch'); run(s, .1, { punch: { kind: 'jab', hand: 'left' } }); assert.equal(got(s, 'punch').length, 1); run(s, EMPTY.giddy); assert.equal(got(s, 'clear').length, 1); assert.equal(s.p.giddy, 0); }
  { const s = ready(); flop(s); run(s, 1.6); assert.equal(s.p.hp, HP - 1); const e = flop(s); assert.deepEqual([e.empty, e.sure], [true, false], 'not again while giddy'); run(s, 1); assert.equal(s.p.hp, HP - 1); }
}
{ // the last heart: with an arrow, and it can be dodged. Extra hearts and the clock pay for themselves
  const s = ready(); s.p.hp = 1; const e = flop(s); assert.deepEqual([e.empty, e.sure], [true, false]); while (!got(s, 'cue').length) s.step(STEP); const a = got(s, 'cue')[0].atk; while (!got(s, 'dodge').length && !s.p.dead) s.step(STEP, { lean: a.beats[0] }); assert.equal(s.p.hp, 1); assert.equal(s.p.dead, false); run(s, .8); assert.equal(got(s, 'hurt').length, 0);
  const x = ready({ streak: PUMP.after }); x.p.hp = 1; x.p.extra = 2; assert.equal(flop(x).sure, true); run(x, .6); assert.deepEqual([x.p.hp, x.p.extra], [1, 1]);
  const r = ready({ mode: MODES.rush }); r.p.hp = 1; r.clock = 30; const c = r.clock; assert.equal(flop(r).sure, true); run(r, .6); assert.ok(Math.abs(c - r.clock - MODES.rush.HIT - .67) < .1, 'three seconds: ' + (c - r.clock)); assert.equal(r.p.dead, false);
}
{ // where it does not happen
  const s = ready({}, EMPTY.from - 1); let e = flop(s); assert.deepEqual([e.empty, e.sure], [true, false], 'the first boxers only let you stumble'); assert.ok(s.p.reel > 1); run(s, 1.2); assert.equal(got(s, 'hurt').length, 0);
  const l = ready({ safe: true, breath: true }); e = flop(l); assert.equal(e.empty, false, 'lessons'); assert.equal(l.p.reel, 0); const w = ready(); w.stars(); assert.equal(flop(w)?.empty ?? false, false, 'seeing stars');
  const c = ready({ foe: 'chef' }); c.call(0); e = flop(c); assert.equal(e?.empty ?? false, false, 'his combos'); assert.ok(c.foe.combo); const b = ready(); b.wind({ kind: 'straight', hand: 'left', wind: 1.2 }); e = flop(b); assert.deepEqual([e.empty, e.sure], [true, false], 'his punch is on its way already'); while (!got(b, 'cue').length) b.step(STEP); while (!got(b, 'dodge').length && b.t < 9) b.step(STEP, { lean: got(b, 'cue')[0].atk.beats[0] }); assert.equal(b.p.hp, HP, 'and can be dodged');
}
{ // whole fights: it happens to those who hammer, hardly ever to those who box, and it is never what ends a fight
  const often = how => { let n = 0, secs = 0; for (let i = 1; i <= 10; i++) { const s = new Sim(i * 7, { seed: i }); let sure = 0; play(s, { ...how, secs: 150, each: s => { for (const e of s.events) { if (e.type === 'giddy') n++; if (e.type === 'hurt' && e.atk.sure) sure = s.t; if (e.type === 'dead') assert.notEqual(sure, s.t); } } }); secs += s.t; } return n / secs * 60; }, a = often(WHO.average), g = often(WHO.good), h = often(WHO.hammer); console.log(`hit with nothing left, a minute: good ${g.toFixed(2)}, average ${a.toFixed(2)}, hammering ${h.toFixed(2)}`); assert.ok(g < .3 && a > .05 && a < .8 && h > g * 2);
}
console.log('stamina ok');
