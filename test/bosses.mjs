// The bosses who are only met on the way: when they come, that they stay off the ladder, and that each of them keeps to his or her one rule.
import assert from 'node:assert/strict';
import { Sim, STEP } from '../public/src/sim.js';
import { FOES } from '../public/src/foes.js';
import { MODES, LADDER, BOSSES, GUESTS, nextBoss } from '../public/src/modes.js';
import { ACT, EVADE, show } from '../public/src/bosses.js';
const same = (a, b, what) => assert.equal(JSON.stringify(a), JSON.stringify(b), what), rows = n => FOES[n].moves, real = r => r.filter(m => m.kind !== 'nap');

{ // they take turns: the two easiest first, the champ only when all the others have been here, nobody twice in a row, and whoever asks beforehand gets the right answer
  for (const mode of [MODES.gauntlet, MODES.rush]) for (let seed = 1; seed < 40; seed++) { const s = new Sim(seed, { mode }), met = []; while (s.round < 60) { if (s.foe.d.boss) { met.push(s.foe.name); assert.equal(s.round % 5, 0); } const due = seed % 2 && nextBoss(s); s.newFoe(); if (due && s.foe.d.boss) assert.equal(s.foe.name, due); }
    assert.ok(BOSSES.slice(0, 2).includes(met[0])); met.forEach((n, i) => { assert.equal(n === 'champ', i % 4 === 3, met.join()); assert.notEqual(n, met[i - 1]); }); for (let i = 0; i + 4 <= met.length; i += 4) assert.equal(new Set(met.slice(i, i + 4)).size, 4); }
  same([...BOSSES].sort(), Object.keys(FOES).filter(n => FOES[n].boss).sort()); same(GUESTS, BOSSES.filter(n => n !== 'champ')); assert.equal(LADDER.length, 11); assert.equal(LADDER.at(-1), 'champ'); assert.ok(!LADDER.some(n => GUESTS.includes(n)));
  for (let rung = 0; rung < LADDER.length; rung++) assert.equal(new Sim(1, { mode: MODES.ladder, rung }).foe.name, LADDER[rung]);
}
{ // Lady Landfill: everything comes back in the opposite order, and her tunes do too
  for (const r of rows('bins')) same(r.map(m => m.kind + m.hand), r.map(m => m.kind + m.hand).reverse()); for (const { name, beats } of FOES.bins.combos) { same(beats.map(b => b.kind + b.hand + b.note), beats.map(b => b.kind + b.hand + b.note).reverse(), name); const g = beats.slice(1).map(b => b.gap); same(g, [...g].reverse(), name); }
}
{ // Tidal Dave: two waves, a nap, and then always a hook
  for (const r of rows('tide')) { same(r.map(m => m.kind === 'nap'), [false, false, true, false]); assert.equal(r[0].kind, r[1].kind); assert.notEqual(r[0].hand, r[1].hand); assert.equal(r[3].kind, 'hook'); }
}
{ // Miss Connection: the last car is late, by far, in every row and in every combo
  for (const r of rows('express')) assert.ok(r.at(-1).wind > 1.7 * Math.max(...r.slice(0, -1).map(m => m.wind))); for (const { name, beats } of FOES.express.combos) { const g = beats.slice(1).map(b => b.gap); assert.ok(g.at(-1) > 1.5 * Math.max(...g.slice(0, -1)), name); }
}
{ // the poses of their own give proper numbers, whatever punch it is and whenever
  const flat = v => Array.isArray(v) ? v.flatMap(flat) : v && typeof v === 'object' ? Object.values(v).flatMap(flat) : [v];
  for (const n of GUESTS) for (const k of ['jab', 'body', 'hook', 'upper']) for (let u = 0; u <= 1; u += .1) { const p = EVADE[n](k, u * .5, u, 1.8); assert.ok(p.near.length === 3 && p.far.length === 3 && ['shock', 'calm', 'glee', 'nap', 'angry'].includes(p.mood)); assert.ok(flat({ ...p, mood: 0 }).every(Number.isFinite), n + k); } for (const n of Object.keys(ACT)) assert.ok(GUESTS.includes(n));
}
{ // each says his or her rule at the bell, and something else once, at half health; nothing in a lesson
  for (const n of BOSSES) for (const lesson of [null, {}]) { const said = [], s = new Sim(3, { foe: n }), g = { sim: s, lesson, state: 'play', V: { x: 0, y: 0, z: 0 }, at: () => [100, 100], him: { world() {}, head: { kick() {} } }, bubble: (x, y, t) => said.push(t), fx: { wave() {} }, sfx() {}, buzz() {} }; globalThis.innerWidth = 390;
    const run = secs => { for (let t = 0; t < secs; t += STEP) { s.step(STEP); for (const e of s.events) show(e, g); s.events = []; s.p.hp = 5; s.p.dead = false; } }; run(1.5); s.foe.hp = s.foe.max * .4; run(12); same(said, lesson ? [] : [FOES[n].line, FOES[n].rage].filter(Boolean), n); }
}
console.log('bosses ok');
