// Two things that belong together: tapping is worth little after the second tap, and the boxers cover the spot that a player keeps hitting. node test/defence.mjs rules | points | ladder
import assert from 'node:assert/strict';
import { Sim, STEP, PUNCH, COMBOS, METER, SPECIAL } from '../public/src/sim.js';
import { TAPS as TAP, GUARD, ease } from '../public/src/guard.js';
import { FOES } from '../public/src/foes.js';
import { MODES } from '../public/src/modes.js';
import { play, WHO, TAPS } from './players.mjs';
import { fights, wins } from './balance.mjs';
const part = process.argv[2] || '', does = p => !part || part === p, all = Object.entries(TAPS), pc = v => Math.round(v * 100) + '%';
const run = (s, secs, inp) => { for (let t = 0; t < secs - 1e-9; t += STEP) s.step(STEP, inp); }, got = (s, type) => s.events.filter(e => e.type === type);
// a boxer who just stands there. round 12: nobody is shy any more
const ready = ({ round = 12, foe = 'chef', guard = 'low', ...opts } = {}) => { const s = new Sim(3, { foe, ...opts }); run(s, 1.35); s.round = round; s.calm = 1e9; s.foe.hp = s.foe.max = 900; s.foe.wait = 1e9; s.foe.guard = guard; s.events = []; return s; };
const hit = (s, kind, hand = 'left', gap = .8) => { s.p.breath = 1; s.foe.daze = 0; const n = s.events.length; s.step(STEP, { punch: { kind, hand } }); run(s, gap - STEP); return s.events.slice(n).find(e => ['hit', 'block', 'combo', 'juggle'].includes(e.type)); };
const off = f => { const was = [TAP.full, GUARD.wits, GUARD.late, TAP.soft]; TAP.full = GUARD.wits = Infinity; GUARD.late = -9; try { return f(); } finally { [TAP.full, GUARD.wits, GUARD.late, TAP.soft] = was; } };
if (does('rules')) {
  { // the third tap in a row is worth less, and says so; it still hurts, and costs nobody their streak
    const s = ready(); const tap = () => { s.foe.guard = 'low'; s.foe.guardHits = 0; s.foe.tight = 0; s.foe.mind = null; return hit(s, 'jab'); }, full = PUNCH.jab.pts, less = full * TAP.worth;
    s.chain = 0; let e = tap(); assert.deepEqual([e.pts, e.stale, s.chain], [full, false, 1]); e = tap(); assert.deepEqual([e.pts, e.stale, s.chain], [full, false, 2]);
    const hp = s.foe.hp, m = s.p.meter; for (let i = 0; i < 4; i++) { e = tap(); assert.deepEqual([e.pts, e.stale, s.chain], [less, true, 2]); } assert.ok(Math.abs(hp - s.foe.hp - 4 * PUNCH.jab.dmg) < 1e-9, 'the harm stays'); s.p.meter = 0; tap(); assert.ok(s.p.meter < METER.jab * .3 + .02, 'the meter gets less as well');
    // anything else makes taps worth full points again: another punch, caught or not, a dodge, a timed move, juggling, a special
    const again = { 'a hook': () => hit(s, 'hook'), 'a punch into his guard': () => { s.foe.guard = 'high'; assert.equal(hit(s, 'upper').type, 'block'); }, 'a body blow': () => { s.foe.guard = 'high'; hit(s, 'body'); }, 'a dodge': () => { s.wind({ kind: 'straight', hand: 'left', wind: .7 }); const n = got(s, 'dodge').length; while (got(s, 'dodge').length === n) s.step(STEP, { lean: s.foe.state === 'strike' ? 'left' : null }); run(s, .5); }, 'a Turnaround': () => s.combo('spin', { kind: 'spin', hand: 'left' }),
      'juggling': () => { s.fly(0, 0); run(s, s.foe.air.T * s.foe.air.zone[0] + STEP); s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(s, .3); assert.ok(got(s, 'juggle').length); }, 'a special': () => s.smash({ kind: 'haymaker', n: 1 }, SPECIAL.haymaker) };
    for (const [what, act] of Object.entries(again)) { for (let i = 0; i < 3; i++) e = tap(); assert.ok(e.stale); act(); s.go('idle', { wait: 1e9, atk: null }); s.p.counter = 0; run(s, .7); const m = s.mult; e = tap(); assert.equal(e.stale, false, what); assert.equal(e.pts, full * m, what); }
  }
  { // the timed rows never lose anything, whatever was tapped before them
    const row = (id, before) => { const s = ready({ guard: id === 'gut' ? 'high' : 'low' }), n = before; for (let i = 0; i < n; i++) { s.go('nap', { len: 99, most: 99, woken: 0 }); hit(s, 'jab'); } s.foe.mind = null; s.go('idle', { wait: 1e9, guard: id === 'gut' ? 'high' : 'low', guardHits: 0 }); const at = [s.score, s.chain]; s.chain = 0; COMBOS[id].seq.forEach((kind, i) => { s.p.breath = 1; s.step(STEP, { punch: { kind, hand: i % 2 ? 'left' : 'right' } }); run(s, .5 - STEP); }); assert.equal(got(s, 'combo').length, 1, id); return [s.score - at[0], s.chain, s.foe.state]; };
    for (const id of ['gut', 'onetwo']) for (const before of [1, 2, 5]) assert.deepEqual(row(id, before), row(id, 0), `${id} after ${before} taps`);
  }
  { // the first boxers are kind to those who only tap: not in points, but in harm and in the special
    const s = ready({ round: 1 }); assert.equal(ease(s), 1); s.go('nap', { len: 99, most: 99, woken: 0 }); for (let i = 0; i < 2; i++) hit(s, 'jab'); const hp = s.foe.hp; s.p.meter = 0; const e = hit(s, 'jab'); assert.equal(e.pts, PUNCH.jab.pts * TAP.worth); assert.ok(hp - s.foe.hp > PUNCH.jab.dmg * 1.5); assert.ok(s.p.meter >= METER.jab); assert.equal(ease(ready({ round: 9 })), 0);
  }
  { // he covers what is hit again and again, says so, keeps it up through his own attacks, drops it in the end, and then takes a while to do it again
    const s = ready(), f = s.foe; let e; for (let i = 0; i < 9 && !(e = got(s, 'guard').find(x => x.read)); i++) hit(s, 'hook', 'left', .5); assert.ok(e, 'he reads it'); assert.deepEqual([e.guard, e.kind, f.guard], ['high', 'hook', 'high']); assert.ok(f.tight > 0); assert.equal(hit(s, 'hook').type, 'block');
    s.rand = () => .9; s.wind({ kind: 'straight', hand: 'left', wind: .7 }); assert.notEqual(f.state, 'idle'); assert.equal(hit(s, 'hook', 'left', .4).type, 'hit', 'whoever attacks is open'); s.rest(); f.wait = 1e9; assert.equal(f.guard, 'high', 'and back up it goes');
    s.events = []; run(s, GUARD.hold); assert.deepEqual([f.tight, f.guard, got(s, 'guard')[0].drop], [0, 'low', true]); s.foe.mind.high = 99; hit(s, 'hook', 'left', .5); assert.ok(!f.tight, 'not again at once'); run(s, GUARD.rest); f.mind.high = 99; f.guard = 'low'; hit(s, 'hook', 'left', .5); assert.ok(f.tight);
    // the way out: hit him where he is open. Two blows to the belly and his face is free
    hit(s, 'body'); hit(s, 'body'); assert.deepEqual([f.guard, f.tight], ['low', 0]);
    f.mind.high = 99; s.rest(); assert.ok(f.tight); s.go('stun', { len: 1 }); s.rand = () => .9; s.rest(); assert.deepEqual([f.tight, f.guard], [0, 'low'], 'a good knock makes him forget');
  }
  { // variety is not read: the same number of punches, up and down in turns
    const s = ready(); for (let i = 0; i < 30; i++) hit(s, s.foe.guard === 'high' ? 'body' : ['hook', 'jab', 'upper'][i % 3], 'left', .4 + .1 * (i % 3)); assert.equal(got(s, 'guard').filter(e => e.read).length, 0); assert.equal(got(s, 'block').length, 0);
  }
  { // fair: a punch that was on its way before his gloves moved still finds the gap; one thrown after that does not
    for (const [wait, type] of [[0, 'hit'], [GUARD.late + .03, 'block']]) { const s = ready(), throwIt = () => s.step(STEP, { punch: { kind: 'upper', hand: 'left' } }); if (!wait) throwIt(); s.foe.tight = STEP / 2; s.foe.guard = 'low'; s.foe.mind = null; s.foe.guard = 'low'; run(s, STEP); assert.equal(s.foe.guard, 'high'); if (wait) { run(s, wait); throwIt(); } run(s, .3); assert.equal(got(s, type).length, 1, type); }
  }
  { // lessons and sparring are left alone, and nobody is read by the first boxer as fast as by the last
    for (const opts of [{ safe: true }, { drill: { k: 0 } }]) { const s = ready(opts); for (let i = 0; i < 12; i++) { s.foe.guard = 'low'; hit(s, 'hook', 'left', .5); } assert.equal(got(s, 'guard').filter(e => e.read).length, 0); }
    const after = round => { const s = ready({ round }); let n = 0; while (!s.foe.tight && n < 60) { s.foe.guard = 'low'; s.foe.guardHits = 0; hit(s, 'hook', 'left', .5); n++; } return n; }; assert.ok(after(1) > after(12) * 2, `${after(1)} ${after(12)}`);
  }
  { // a style of his own, all of it optional
    const was = FOES.chef.guard; FOES.chef.guard = { wits: 2, hold: 9, eye: { body: 3 }, moves: { low: 9 }, face: 1 }; try { const s = ready(); assert.equal(s.foe.guard, 'low'); hit(s, 'body'); s.foe.guard = 'high'; hit(s, 'body'); assert.deepEqual([s.foe.guard, s.foe.tight > 8], ['low', true]); for (let i = 0; i < 20; i++) { s.foe.tight = 0; s.foe.mind = null; s.rest(); assert.equal(s.foe.guard, 'high'); } } finally { if (was) FOES.chef.guard = was; else delete FOES.chef.guard; }
  }
  { // never a wall: whoever looks where he is open, .3 s late like a person, is never stopped three times without a clean hit for long, and gets most of his punches in
    let hits = 0, blocks = 0, most = 0; for (let seed = 1; seed <= 24; seed++) { let gone = 0; const s = new Sim(seed * 7, { mode: MODES.ladder, rung: seed % 11, seed }); play(s, { ...WHO.average, eyes: .3, secs: 90, each: x => { for (const e of x.events) if (e.type === 'block') { blocks++; most = Math.max(most, ++gone); } else if (e.type === 'hit' || e.type === 'combo') { hits++; gone = 0; } } }); } console.log(`somebody who looks: ${pc(blocks / (hits + blocks))} caught, at most ${most} in a row`); assert.ok(blocks / (hits + blocks) < .1); assert.ok(most <= 6, 'in a row: ' + most);
  }
}
if (does('points')) { // together, against the same players without either of them
  const rate = how => fights(how, 14).rate, avg = rate(WHO.average); console.log(`average: ${Math.round(avg)} points a second`);
  const lazy = all.filter(([n]) => !/well|body/.test(n)).map(([n, how]) => [n, rate(how) / avg]).sort((a, b) => b[1] - a[1]); console.log(`tapping earns at most ${pc(lazy[0][1])} of that (${lazy[0][0]})`); assert.ok(lazy[0][1] < .5, 'tapping pays: ' + lazy[0]);
  for (const who of ['good', 'average', 'beginner']) { const k = rate(WHO[who]) / off(() => rate(WHO[who])); console.log(`${who}: ${pc(k)} of what he had without it`); assert.ok(k > .9 && k < 1.12, who + ' ' + k); } // 5% and room for chance
}
if (does('ladder')) {
  for (const [who, rung] of [['average', 8], ['average', 9], ['average', 10], ['beginner', 4], ['beginner', 7]]) { const w = wins(WHO[who], rung, 120), was = off(() => wins(WHO[who], rung, 120)); console.log(`${who} against boxer ${rung + 1}: ${pc(w)}, without it ${pc(was)}`); assert.ok(Math.abs(w - was) < .13, `${who} ${rung}: ${w} ${was}`); }
  const { react, wrong, sloppy } = WHO.beginner, w = [0, 1].map(rung => wins({ ...TAPS['taps where it is open 3/s'], react, wrong, sloppy }, rung, 80)); console.log(`a beginner who only taps wins the first two fights ${w.map(pc).join(' and ')}`); for (const x of w) assert.ok(x > .65);
}
console.log('defence ok');
