import assert from 'node:assert/strict';
import { SLOTS, DEFAULT, COLOURS, clean, item } from '../public/src/look.js';
import { Club, TROPHIES, GOALS, GIFT, newTally, count, coinsFor } from '../public/src/club.js';
import { LADDER } from '../public/src/modes.js';
import { Sim, STEP } from '../public/src/sim.js';
import { Present, mix, title, wish, EVERY, FIRST } from '../public/src/present.js';
import { rng } from '../public/src/sim.js';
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
  const r = c.finish(big); assert.equal(r.goals.length, 3); const r2 = c.finish(big); assert.equal(r2.goals.length, 0); assert.ok(c.today().every(g => g.done)); assert.equal(c.coins, GIFT + r.total + r2.total); assert.equal(r2.total, coinsFor({ ...big }) + r2.up.coins); /* new levels pay as well */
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
{ // the dice only play with looks: they never touch the corner kit or the gloves, apart from their colour
  const c = new Club(box({ club: { owned: ['kit:banana', 'gloves:stars', 'gloves:pans', 'hat:cap'] } }), () => ({})); c.wear({ kit: 'banana', gloves: 'pans' }); const seen = new Set(), hats = new Set(); for (let i = 0; i < 100; i++) { const o = c.random(); assert.ok(c.wear(o)); assert.equal(c.look.kit, 'banana'); assert.equal(c.look.gloves, 'pans'); seen.add(o.gloveCol); hats.add(o.hat); } assert.ok(seen.size > 5); assert.ok(hats.size > 3);
}
{ // ladder fights won in a row: three of them pump him up for one fight, then it starts again; losing, leaving and closing the page end it; old and broken saves start at nothing
  const b = box({ club: { coins: 5 } }); let c = new Club(b, () => ({})); const fight = won => { const n = c.enter(); if (won) c.won(n); return n; }; assert.deepEqual([1, 1, 1, 1, 1, 1, 1, 1, 1].map(fight), [0, 1, 2, 3, 0, 1, 2, 3, 0]); assert.equal(c.row, 1); fight(1); c = new Club(b, () => ({})); assert.equal(c.row, 2); assert.equal(fight(0), 2); assert.equal(c.row, 0);
  fight(1); fight(1); c.enter(); c = new Club(b, () => ({})); /* closed in the middle of the third */ assert.equal(c.row, 0); for (const row of [-1, 'x', null, 1.5, 99]) assert.ok([0, 1, 3].includes(new Club(box({ club: { row } }), () => ({})).row));
}
// ---- the mystery outfit
const real = (c, p, n = 1) => { let l = null; for (let i = 0; i < n; i++) { l = p.fought(); c.finish(newTally()); } return l; }; // what the result page does after a real fight
{ // what is in it: at least two and at most three things that are not yours, one of them for the ring, never weaker gloves, and a boxer who is still himself
  const mine = { skin: '#7fc4ff', height: 1, build: 0, hairCol: '#5ad86a' }, r = rng(7);
  for (const owned of [[], ['gloves:pans', 'kit:tape', 'hat:cap', 'top:tux'], all.filter(i => i.cost && i.s !== 'gloves').map(i => i.s + ':' + i.id)]) for (const gloves of ['classic', 'pans']) {
    const c = new Club(box({ club: { owned: [...owned, 'gloves:' + gloves], look: { ...mine, gloves, kit: owned.includes('kit:tape') ? 'tape' : 'none' } } }), () => ({ chef: { stars: 1 } })), own = item('gloves', gloves);
    for (let i = 0; i < 400; i++) { const { look, news } = mix(c, [], r), g = item('gloves', look.gloves); assert.deepEqual(look, clean(look)); assert.ok(news.length >= 2 && news.length <= 3, news.join()); assert.equal(new Set(news.map(k => k.split(':')[0])).size, news.length); assert.deepEqual(news.slice().sort(), Object.keys(SLOTS).filter(s => !c.has(s, look[s])).map(s => s + ':' + look[s]).sort());
      assert.ok(news.some(k => /^(gloves|kit)/.test(k)), news.join()); assert.ok(news.some(k => /^(top|hat)/.test(k)) || owned.length > 9); assert.ok(news.some(k => item(...k.split(':')).cost) || owned.length > 9, news.join()); assert.ok(g.acc + g.speed >= own.acc + own.speed); if (c.look.kit !== 'none') assert.notEqual(look.kit, 'none'); for (const k in mine) assert.equal(look[k], mine[k]); if (news.some(k => k.startsWith('hair:'))) assert.ok(['band', 'none', 'bunny', 'halo', 'bow', 'cat', 'flowers', 'tiara'].includes(look.hat)); assert.match(title(look), /^The \w+ [\w ]+$/); }
  }
}
{ // nearly everything is yours already: whatever is left, and otherwise a mix from your own wardrobe. Never an error
  const w = Object.fromEntries(LADDER.map(k => [k, { stars: 3 }])), owned = all.filter(i => i.cost).map(i => i.s + ':' + i.id), paid = TROPHIES.map(t => t.id);
  for (const [left, n] of [[[], 0], [['hat:shark'], 1], [['hat:shark', 'kit:tape'], 2]]) { const c = new Club(box({ club: { owned: owned.filter(k => !left.includes(k)), paid } }), () => w), p = new Present(box({ present: { n: 9, had: 1 } }), c); for (let i = 0; i < 20; i++) { p.n = 9; assert.ok(p.wear()); assert.equal(p.news().length, n); assert.equal(p.open().look, p.box.look); assert.equal(p.fought().length, n); p.off(); } }
}
{ // when it comes: after three fights the first time, then every fifth fight; players from before it existed find one waiting; broken saves do no harm
  const b = box(), c = new Club(b, () => ({})), p = new Present(b, c); assert.ok(!p.ready); assert.equal(p.open(), null); assert.equal(p.wear(), null); assert.equal(p.look, c.look); real(c, p, FIRST - 1); assert.ok(!p.ready); real(c, p); assert.ok(p.ready); assert.ok(new Present(b, c).ready);
  let at = []; for (let i = 0; i < 26; i++) { if (p.ready) { p.wear(); at.push(i); } real(c, p); p.off(); } assert.deepEqual(at, [0, 5, 10, 15, 20, 25]); assert.equal(EVERY, 5);
  const old = box({ club: { coins: 500, stats: { fights: 40, ko: 90 }, owned: ['hat:cap'], look: { hat: 'cap' } } }), oc = new Club(old, () => ({})), op = new Present(old, oc); assert.ok(op.ready); assert.equal(op.look.hat, 'cap'); assert.ok(op.open());
  for (const junk of [5, 'x', [], { n: 'many', box: 7, seen: 3, had: -2 }, { n: 1, box: { look: null } }, { n: -3, box: { look: 'red' } }, { box: { look: { hat: '__proto__', top: 'crown' } } }]) { const q = new Present(box({ present: junk }), new Club(box(), () => ({}))); assert.ok(q.n >= 0); q.n = 9; assert.ok(q.wear()); assert.ok(q.news().length >= 2); assert.ok(item('hat', q.look.hat)); }
}
{ // it is worn for exactly one fight, and the player's own look is never saved over, whatever happens on the way
  const b = box({ club: { coins: 900, owned: ['hat:cap', 'kit:towel'], stats: { fights: 9 }, look: { hat: 'cap', kit: 'towel', hatCol: '#3d6bff' } } }), start = () => { const c = new Club(b, () => ({})); return [c, new Present(b, c)]; }; let [c, p] = start(); const own = JSON.stringify(c.look), same = () => { assert.equal(JSON.stringify(c.look), own); c.save(); assert.equal(JSON.stringify(clean(b.d.club.look)), own); };
  const o = JSON.stringify(p.wear().look); assert.notEqual(o, own); assert.equal(JSON.stringify(p.look), o); same();
  p.off(); assert.equal(JSON.stringify(p.look), own); assert.ok(p.ready); assert.equal(JSON.stringify(p.wear().look), o); // no thanks, not now: it stays, with the same things in it
  [c, p] = start(); assert.equal(p.on, null); assert.equal(JSON.stringify(p.look), own); assert.ok(p.ready); same(); assert.equal(JSON.stringify(p.wear().look), o); // the page was closed or updated itself in the middle of the fight: your own clothes, and the present is still there
  const n = p.n; p.off(); assert.equal(p.n, n); p.wear(); const lent = real(c, p); assert.ok(lent.length >= 2 && lent.every(k => !c.has(...k.split(':')))); assert.ok(p.spent && !p.ready); assert.equal(JSON.stringify(p.look), o); /* still on while the result is shown */ same(); assert.ok(p.off()); assert.equal(JSON.stringify(p.look), own); assert.equal(p.wear(), null); [c, p] = start(); assert.ok(!p.ready); same();
  c.wear({ skin: '#7fc4ff', height: 1 }); p.n = 9; p.open(); c.wear({ height: 0, skin: '#ffd9c0' }); p.wear(); assert.equal(p.look.height, 0); assert.equal(p.look.skin, '#ffd9c0'); p.off(); // a boxer who was changed in between is still himself
}
{ // the locker room opens with the best he can pay for, else the nearest, else something to win
  const c = new Club(box({ club: { coins: 400 } }), () => ({})), w = (...l) => wish({ club: c }, l); assert.equal(w('gloves:paws', 'hair:flat', 'hat:halo'), 'gloves:paws'); assert.equal(w('gloves:gold', 'top:dino', 'top:tux'), 'top:tux'); assert.equal(w('gloves:gold', 'hat:halo'), 'gloves:gold'); assert.equal(w(), undefined);
}
{ // slots and colours that are invented later (eyes, say) stay the player's own, on and off, and are never lent
  SLOTS.later = { title: 'Later', items: [{ id: 'none', name: 'Nothing' }, { id: 'long', name: 'Long' }, { id: 'dear', name: 'Dear', cost: 500 }] }; COLOURS.laterCol = ['#111111', '#222222']; Object.assign(DEFAULT, { later: 'none', laterCol: '#111111' });
  const b = box({ club: { stats: { fights: 9 }, look: { later: 'long', laterCol: '#222222' } } }), c = new Club(b, () => ({})), p = new Present(b, c); for (let i = 0; i < 30; i++) { p.n = 9; const { look } = p.wear(); assert.equal(look.later, 'long'); assert.equal(look.laterCol, '#222222'); assert.ok(!p.news().some(k => k.startsWith('later'))); if (i % 2) p.fought(); p.off(); assert.equal(c.look.later, 'long'); }
  const again = new Present(b, c); again.n = 9; c.wear({ later: 'none' }); assert.equal(again.wear().look.later, 'none'); delete SLOTS.later; delete COLOURS.laterCol; delete DEFAULT.later; delete DEFAULT.laterCol;
}
{ // not today: after five more fights in your own clothes there is something else in it. Bought most of it in the meantime: a new outfit too, bought one thing: the same
  const b = box({ club: { coins: 90000, stats: { fights: 9 } } }), c = new Club(b, () => ({})), p = new Present(b, c), one = JSON.stringify(p.open().look); real(c, p, EVERY - 1); assert.equal(JSON.stringify(p.open().look), one); real(c, p); assert.ok(p.ready && !p.box); assert.notEqual(JSON.stringify(p.open().look), one); assert.ok(p.box); real(c, p, 2); assert.ok(p.box);
  for (let k = 0; k < 30; k++) { p.box = null; p.open(); const l = p.news().filter(x => item(...x.split(':')).cost), was = JSON.stringify(p.box.look); if (l.length < 3) continue; c.buy(...l[0].split(':')); assert.equal(JSON.stringify(p.open().look), was); assert.equal(p.news().length, 2); c.buy(...l[1].split(':')); assert.notEqual(JSON.stringify(p.open().look), was); assert.ok(p.news().length >= 2); break; }
}
{ // things that have not been shown come first: nothing for the ring comes back before all of it has been out, and the hats and outfits take turns
  const b = box({ club: { stats: { fights: 9 } } }), c = new Club(b, () => ({})), p = new Present(b, c, rng(3)), ring = [], top = []; for (let i = 0; i < 60; i++) { p.n = 9; p.wear(); const l = p.fought(); ring.push(...l.filter(k => /^(gloves|kit)/.test(k))); if (i < 8) top.push(...l.filter(k => /^(top|hat)/.test(k))); p.off(); }
  assert.equal(new Set(ring.slice(0, 12)).size, 12); assert.equal(new Set(top).size, top.length); for (let i = 1; i < ring.length; i++) assert.notEqual(ring[i], ring[i - 1]); assert.equal(new Set(p.seen).size, p.seen.length); /* it never grows past the catalogue */
}
{ // everything that can be lent has a name of its own; beards and marks belong to his face, so they are never lent; every price is one the shop already knows
  for (const [s, k] of [['top', 'HOW'], ['hair', 'WHAT'], ['hat', 'WHAT']]) { const plain = { top: 'plain', hat: 'none', face: 'none', back: 'none', hair: 'bald', gloves: 'classic', kit: 'none' }, none = title({ ...DEFAULT, ...plain }); for (const i of all.filter(i => i.s === s && (i.cost || i.foe || i.trophy))) assert.notEqual(title({ ...DEFAULT, ...plain, [s]: i.id }), none, k + ' ' + i.id); }
  const c = new Club(box({ club: { look: { beard: 'full', marks: 'scar' } } }), () => ({})), r = rng(5); assert.equal(c.look.beard, 'full'); for (let i = 0; i < 200; i++) { const { look, news } = mix(c, [], r); assert.equal(look.beard, 'full'); assert.equal(look.marks, 'scar'); assert.ok(!news.some(k => /^(beard|marks)/.test(k))); }
  let both = 0, beards = 0; for (let i = 0; i < 400; i++) { const o = c.random(r); assert.ok(c.wear(o)); beards += o.beard !== 'none'; both += o.beard !== 'none' && (o.lashes !== 'none' || o.makeup !== 'none'); } assert.equal(both, 0); assert.ok(beards > 60 && beards < 200, beards); // the dice
}
{ // moustaches used to be sorted under beards and faces: whoever wears or has bought one keeps it, and it goes with every beard now
  const at = (look, more = {}) => new Club(box({ club: { owned: ['beard:curl', 'face:stache'], fresh: ['face:stache'], look, ...more } }), () => ({})).look, get = l => [l.face, l.beard, l.tash];
  assert.deepEqual(get(at({ face: 'stache', beard: 'full' })), ['none', 'full', 'stache']); assert.deepEqual(get(at({ beard: 'broom', face: 'shades' }, { owned: ['face:shades'] })), ['shades', 'none', 'broom']); assert.deepEqual(get(at({ beard: 'curl' })), ['none', 'none', 'curl']); assert.deepEqual(get(at({ beard: 'broom', face: 'stache' })), ['none', 'none', 'stache']); assert.deepEqual(get(at({ beard: 'curl' }, { owned: [] })), ['none', 'none', 'none']);
  const b = box({ club: { coins: 500, owned: ['beard:curl', 'face:stache'], fresh: ['face:stache'] } }), c = new Club(b, () => ({})); assert.ok(c.has('tash', 'curl') && c.has('tash', 'stache') && c.fresh.has('tash:stache')); assert.equal(c.count, 2); assert.equal(c.buy('tash', 'curl'), false); assert.equal(c.coins, 500); assert.ok(c.wear({ beard: 'goatee', tash: 'curl' })); assert.deepEqual(get(new Club(b, () => ({})).look), ['none', 'goatee', 'curl']); assert.ok(!SLOTS.face.items.some(i => i.id === 'stache'));
}
const price = all.reduce((a, i) => a + (i.cost || 0), 0); console.log(`club ok: ${all.length} items, ${price} coins for everything on sale`);
