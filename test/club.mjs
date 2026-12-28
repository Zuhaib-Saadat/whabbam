import assert from 'node:assert/strict';
import { SLOTS, DEFAULT, COLOURS, clean, item } from '../public/src/look.js';
import { Club, TROPHIES, GIFT, newTally, count, coinsFor } from '../public/src/club.js';
import { LADDER } from '../public/src/modes.js';
import { Sim, STEP } from '../public/src/sim.js';
const box = (start = {}) => { const d = { ...start }; return { d, get: (k, v) => d[k] === undefined ? v : JSON.parse(JSON.stringify(d[k])), set: (k, v) => { d[k] = JSON.parse(JSON.stringify(v)); } }; };
const all = Object.entries(SLOTS).flatMap(([s, v]) => v.items.map(i => ({ s, ...i })));
{ // the catalogue: no repeats, every ladder boxer gives exactly one thing, every trophy item exists and points back
  assert.equal(new Set(all.map(i => i.s + i.id)).size, all.length); assert.deepEqual(all.filter(i => i.foe).map(i => i.foe).sort(), [...LADDER].sort());
  for (const t of TROPHIES) { assert.ok(t.item || t.coins, t.id); if (t.item) assert.equal(item(t.slot, t.item)?.trophy, t.id); } for (const i of all) if (i.trophy) assert.ok(TROPHIES.find(t => t.id === i.trophy && t.item === i.id && t.slot === i.s), i.id);
  for (const s in SLOTS) { const d = item(s, DEFAULT[s]); assert.ok(d && !d.cost && !d.foe && !d.trophy, s); } for (const c in COLOURS) assert.ok(COLOURS[c].includes(DEFAULT[c]), c);
}
{ // broken saves never break the game
  assert.deepEqual(clean(null), DEFAULT); assert.deepEqual(clean({ hat: '__proto__', skin: 'red', height: 'x', top: 5 }), DEFAULT); assert.equal(clean({ height: 9 }).height, 1);
  for (const junk of [5, 'x', [], { coins: -4, owned: 7, stats: null, look: { hat: 'crown' }, day: 3 }, { coins: 'lots' }]) { const c = new Club(box({ club: junk }), () => ({})); assert.ok(c.coins >= 0 && Number.isFinite(c.coins)); assert.equal(c.look.hat, 'band'); assert.equal(c.today().length, 3); }
}
{ // buying and wearing
  const b = box(), c = new Club(b, () => ({})); assert.equal(c.coins, GIFT); assert.equal(c.buy('hat', 'shark'), false); assert.equal(c.wear({ hat: 'shark' }), false); assert.equal(c.wear({ hat: 'crown' }), false); assert.equal(c.look.hat, 'band');
  assert.ok(c.buy('hat', 'cap')); assert.equal(c.coins, GIFT - 100); assert.equal(c.buy('hat', 'cap'), false); assert.ok(c.wear({ hat: 'cap', hatCol: '#3d6bff', height: 1 })); assert.equal(c.wear({ hatCol: 'url(x)' }), false);
  const again = new Club(b, () => ({})); assert.equal(again.look.hat, 'cap'); assert.equal(again.look.height, 1); assert.equal(again.coins, GIFT - 100);
  for (let i = 0; i < 50; i++) assert.ok(c.wear(c.random()));
}
{ // a ladder win hands over that boxer's item, once, also for wins from before the shop existed
  const w = { chef: { stars: 3 } }, c = new Club(box(), () => w); assert.ok(c.has('hat', 'chef')); assert.ok(!c.has('hat', 'crown')); assert.deepEqual(c.prizes().map(p => p.id), ['chef']); assert.equal(c.prizes().length, 0); assert.ok(c.fresh.has('hat:chef')); c.wear({ hat: 'chef' }); assert.ok(!c.fresh.has('hat:chef'));
}
{ // goals: three a day, the same all day, paid once, new ones tomorrow with nothing carried over or taken away
  let now = new Date(2027, 0, 5, 9); const c = new Club(box(), () => ({}), () => now), first = c.today().map(g => g.i); assert.equal(new Set(first).size, 3); const big = Object.fromEntries(Object.keys(newTally()).map(k => [k, 50000]));
  const r = c.finish(big); assert.equal(r.goals.length, 3); assert.equal(c.finish(big).goals.length, 0); assert.ok(c.today().every(g => g.done)); assert.equal(c.coins, GIFT + r.total + coinsFor({ ...big }));
  const coins = c.coins; now = new Date(2027, 0, 9, 9); assert.ok(c.today().every(g => !g.done && g.at === 0)); assert.equal(c.coins, coins); const seen = new Set(); for (let d = 1; d < 60; d++) { now = new Date(2027, 1, d); c.today().forEach(g => seen.add(g.i)); } assert.equal(seen.size, 12);
}
{ // trophies pay once
  const c = new Club(box(), () => ({})), t = { ...newTally(), ko: 10 }; const r = c.finish(t); assert.deepEqual(r.trophies.map(x => x.id), ['first']); assert.equal(c.finish(t).trophies.length, 0); c.finish({ ...t, ko: 100 }); assert.ok(c.has('gloves', 'gold')); assert.ok(c.fresh.has('gloves:gold'));
}
{ // counted from a real fight
  const s = new Sim(4, { foe: 'chef' }), t = newTally(); let n = 0; while (s.t < 40 && !s.p.dead) { s.step(STEP, ++n % 40 === 0 ? { punch: { kind: ['upper', 'body', 'hook', 'jab'][n / 40 % 4], hand: 'left' } } : {}); for (const e of s.events) count(t, e, s.foe.d); s.events = []; }
  assert.equal(t.ko, s.kos); assert.equal(t.dodge, s.dodges); assert.ok(t.hits > 3 && t.upper > 0); assert.ok(coinsFor(t) >= 0 && Number.isInteger(coinsFor(t)));
}
const price = all.reduce((a, i) => a + (i.cost || 0), 0); console.log(`club ok: ${all.length} items, ${price} coins for everything on sale`);
