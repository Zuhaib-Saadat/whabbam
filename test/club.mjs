import assert from 'node:assert/strict';
import { SLOTS, DEFAULT, COLOURS, clean, item } from '../public/src/look.js';
import { Club, TROPHIES, GOALS, GIFT, newTally, count, coinsFor } from '../public/src/club.js';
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
  const coins = c.coins; now = new Date(2027, 0, 9, 9); assert.ok(c.today().every(g => !g.done && g.at === 0)); assert.equal(c.coins, coins); const seen = new Set(); for (let d = 1; d < 60; d++) { now = new Date(2027, 1, d); c.today().forEach(g => seen.add(g.i)); } assert.equal(seen.size, GOALS.length); for (const [key] of GOALS) assert.ok(key in newTally(), key);
}
{ // a save from before the combos existed: today's goals stay as they were, a finished one is not lost and not paid again, and the new totals start at nothing
  const day = new Date(2027, 0, 5, 9), old = () => ({ coins: 500, owned: ['hat:cap'], fresh: [], stats: { hits: 900, ko: 40, dodge: 200 }, paid: ['first'], day: { date: '2027-01-05', did: { hits: 90, ko: 6, upper: 30 }, paid: [] }, known: [], look: { hat: 'cap' } });
  const picks = date => { let h = 7; for (const c of date) h = (h * 31 + c.charCodeAt(0)) >>> 0; const left = [...Array(12).keys()], out = []; while (out.length < 3) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; out.push(left.splice((h >>> 8) % left.length, 1)[0]); } return out; }; // how the first version chose them
  for (let d = 5; d < 25; d++) { const date = `2027-01-${String(d).padStart(2, '0')}`, was = picks(date), save = old(), b = box(); save.day = { date, did: { hits: 90 }, paid: [was[0]] }; b.d.club = save; let now = new Date(2027, 0, d, 9);
    const c = new Club(b, () => ({}), () => now); assert.deepEqual(c.today().map(g => g.i), was); assert.deepEqual(c.today().map(g => g.done), [true, false, false]); const big = Object.fromEntries(Object.keys(newTally()).map(k => [k, 50000])); assert.deepEqual(c.finish(big).goals.map(g => g.i), was.slice(1));
    const again = new Club(b, () => ({}), () => now); assert.deepEqual(again.today().map(g => g.i), was); assert.equal(again.finish(big).goals.length, 0); now = new Date(2027, 0, d + 1, 9); assert.equal(again.today().filter(g => g.done).length, 0); const next = again.today().map(g => g.i); again.save(); assert.deepEqual(new Club(b, () => ({}), () => now).today().map(g => g.i), next); }
  const c = new Club(box({ club: old() }), () => ({}), () => day); assert.equal(c.coins, 500); assert.equal(c.look.hat, 'cap'); assert.equal(c.stats.ko, 40); for (const k of ['combo', 'launch', 'juggle', 'read']) { assert.equal(c.total(k), 0); assert.equal(c.day.did[k], 0); } assert.ok(!c.has('sparks', 'pow') && !c.has('back', 'bam')); assert.ok(Number.isInteger(c.finish({ ...newTally(), read: 1 }).total)); assert.equal(c.stats.read, 1);
  for (const goals of [null, 'x', [1, 1, 2], [0, 1], [0, 1, 99], [0, 1, 'length']]) { const s = old(); s.day.goals = goals; assert.deepEqual(new Club(box({ club: s }), () => ({}), () => day).today().map(g => g.i), picks('2027-01-05')); } // broken lists fall back too
}
{ // trophies pay once
  const c = new Club(box(), () => ({})), t = { ...newTally(), ko: 10 }; const r = c.finish(t); assert.deepEqual(r.trophies.map(x => x.id), ['first']); assert.equal(c.finish(t).trophies.length, 0); c.finish({ ...t, ko: 100 }); assert.ok(c.has('gloves', 'gold')); assert.ok(c.fresh.has('gloves:gold'));
}
{ // counted from a real fight
  const s = new Sim(4, { foe: 'chef' }), t = newTally(); let n = 0; while (s.t < 40 && !s.p.dead) { s.step(STEP, ++n % 40 === 0 ? { punch: { kind: ['upper', 'body', 'hook', 'jab'][n / 40 % 4], hand: 'left' } } : {}); for (const e of s.events) count(t, e, s.foe.d); s.events = []; }
  assert.equal(t.ko, s.kos); assert.equal(t.dodge, s.dodges); assert.ok(t.hits > 3 && t.upper > 0); assert.ok(coinsFor(t) >= 0 && Number.isInteger(coinsFor(t)));
}
{ // the new moves, from real fights: a perfect duck, the launcher, the hits in the air, a row on the beat and a whole combo dodged
  const s = new Sim(9, { foe: 'roo', hp: 50 }), t = newTally(), go = (secs, inp = () => ({})) => { for (let i = 0; i < secs / STEP; i++) { s.step(STEP, inp() || {}); for (const e of s.events) count(t, e, s.foe.d); s.events = []; } }, till = (f, inp) => { for (let i = 0; i < 1200 && !f(); i++) go(STEP, inp); assert.ok(f()); }, hit = (kind, hand = 'left') => go(STEP, () => ({ punch: { kind, hand } }));
  s.foe.hp = s.foe.max = 5000; till(() => s.foe.state === 'idle'); s.foe.wait = 99; s.wind({ kind: 'hook', hand: 'left', wind: 1 }); till(() => s.foe.state === 'strike'); till(() => s.p.opening, () => ({ lean: 'duck' })); hit('upper'); till(() => s.foe.state === 'air');
  for (const kind of ['jab', 'hook', 'upper', 'jab']) { till(() => s.prompt?.id === 'juggle' && s.prompt.open); hit(kind); go(.3); } assert.deepEqual([t.combo, t.launch, t.juggle, t.perfect], [1, 1, 4, 1]); assert.equal(t.upper, 2); assert.equal(t.hook, 1); assert.equal(t.hits, s.hits);
  till(() => s.foe.state === 'idle'); s.foe.wait = 99; s.foe.guard = 'high'; for (const kind of ['body', 'body', 'jab', 'body']) { hit(kind); go(.42); } assert.equal(t.combo, 2); assert.equal(t.launch, 1); assert.equal(t.hits, s.hits); till(() => s.foe.state === 'idle');
  s.call(0); till(() => t.read === 1 || t.combo > 2 || s.taken, () => { const a = s.foe.atk; return { lean: a && !a.fake && (s.foe.state === 'strike' || s.foe.t > a.T - .1) ? a.beats[0] : null }; }); assert.equal(t.read, 1); assert.equal(s.reads, 1); assert.equal(s.launches, 1);
  assert.equal(coinsFor({ ...newTally(), launch: 1, read: 1 }) - coinsFor(newTally()), 8);
  const c = new Club(box(), () => ({})); c.finish({ ...newTally(), launch: 25, read: 15 }); assert.ok(c.has('sparks', 'pow') && c.has('back', 'bam')); assert.ok(c.wear({ sparks: 'pow', back: 'bam' })); assert.equal(c.wear({ back: 'joey' }), false); assert.ok(new Club(box(), () => ({ roo: { stars: 1 } })).wear({ back: 'joey' }));
}
const price = all.reduce((a, i) => a + (i.cost || 0), 0); console.log(`club ok: ${all.length} items, ${price} coins for everything on sale`);
