// Saved designs, the reset, and what is new in the wardrobe: old saves, broken data, a full phone, names, things that are not theirs.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Club } from '../public/src/club.js'; import { Designs, plain, tidy, PLACES, LONG, READY } from '../public/src/designs.js'; import { SLOTS, COLOURS, DEFAULT, clean, gear, item } from '../public/src/look.js';
const box = (o = {}, room = Infinity) => { const m = new Map(Object.entries(o).map(([k, v]) => [k, typeof v === 'string' && v.startsWith('RAW') ? v.slice(3) : JSON.stringify(v)])); return { m, get(k, d) { try { return JSON.parse(m.get(k)) ?? d; } catch { return d; } }, set(k, v) { const s = JSON.stringify(v); if (s.length < room) m.set(k, s); } }; }; // like the one in main.js: no complaint when there is no room
const club = (o, room) => new Club(box(o, room), () => ({}));

{ // an old save keeps its look, and gets today's eyes; the first look is what it always was
  const c = club({ club: { coins: 5, owned: ['hat:cap'], look: { skin: '#7a4a30', height: .8, build: .2, hair: 'afro', hat: 'cap', top: 'plain' } } }); assert.equal(c.look.hair, 'afro'); assert.equal(c.look.hat, 'cap'); assert.equal(c.look.height, .8);
  for (const [k, v] of Object.entries({ eyes: 'round', lashes: 'none', brows: 'bold', makeup: 'none', beard: 'none', marks: 'none', eyeCol: '#1c0f2e', tieCol: '#ff4b4b' })) { assert.equal(c.look[k], v); assert.equal(DEFAULT[k], v); }
  const { hair, hat, top, skin, gloves } = DEFAULT; assert.deepEqual([hair, hat, top, skin, gloves], ['spikes', 'band', 'star', '#f2b188', 'classic']); assert.deepEqual(gear({ ...DEFAULT, eyes: 'cat', makeup: 'glam' }), gear(DEFAULT));
  for (const s of ['eyes', 'lashes', 'brows', 'makeup', 'beard', 'marks']) assert.ok(SLOTS[s].items.filter(i => i.id !== DEFAULT[s] && c.has(s, i.id)).length >= 2, s + ': something free'); for (const [s, l] of [['hair', ['long', 'bob', 'pixie', 'braids', 'buzz', 'sidepart', 'fade', 'shag']], ['top', ['sporty', 'tennis', 'dungarees', 'trunks', 'jersey', 'flannel']], ['hat', ['bow', 'hijab', 'bandana']], ['eyes', ['almond', 'sparkle', 'steely', 'heavy']], ['beard', ['stubble', 'goatee', 'full']], ['tash', ['broom']]]) for (const i of l) assert.ok(c.has(s, i), i);
  for (const s in SLOTS) { assert.equal(new Set(SLOTS[s].items.map(i => i.id)).size, SLOTS[s].items.length); assert.ok(item(s, DEFAULT[s])); for (const i of SLOTS[s].items) if (i.cost) assert.ok(i.cost >= 100 && i.cost <= 1000); } for (const k in COLOURS) assert.ok(COLOURS[k].includes(DEFAULT[k]), k);
}
{ // save, change, put it back on, and nothing that is only tried on or not theirs any more
  const c = club({ club: { coins: 900, owned: [] } }), d = new Designs(c); assert.equal(d.worn, undefined); assert.ok(c.buy('gloves', 'paws')); c.wear({ gloves: 'paws', hair: 'long', eyes: 'almond', makeup: 'blush', height: .9 }); const a = d.save('  Captain   Waffle '); assert.equal(a.name, 'Captain Waffle'); assert.equal(d.worn, a);
  c.wear({ hair: 'bald', gloves: 'classic', height: .1 }); assert.equal(d.worn, undefined); assert.ok(d.wear(a.id)); assert.deepEqual([c.look.hair, c.look.gloves, c.look.eyes, c.look.height], ['long', 'paws', 'almond', .9]);
  const again = new Designs(new Club(c.store, () => ({}))); assert.deepEqual(again.list.map(x => [x.name, x.look]), d.list.map(x => [x.name, x.look])); // still there after a reload
  const cheat = new Designs(club({ designs: [{ name: 'Rich', look: { ...DEFAULT, gloves: 'gold', top: 'dino', hair: 'bob' } }] })); assert.ok(cheat.wear(1)); assert.deepEqual([cheat.club.look.gloves, cheat.club.look.top, cheat.club.look.hair], ['classic', 'star', 'bob']);
}
{ // names
  assert.equal(tidy('x'.repeat(40)).length, LONG); assert.equal(tidy(null), ''); assert.equal(tidy({ a: 1 }), ''); assert.equal(tidy('a\u0000b\u202ec\n d'), 'a b c d'); assert.equal([...tidy('😀'.repeat(20))].length, LONG);
  const d = new Designs(club()), a = d.save('Bob'), b = d.save('bob'), c = d.save('<img src=x>'); assert.equal(b.name, 'bob 2'); assert.equal(c.name, '<img src=x>'); assert.ok(d.save('').name.length > 2); assert.ok(d.rename(a.id, 'Bob')); assert.equal(a.name, 'Bob'); assert.ok(!d.rename(a.id, '   ')); assert.equal(a.name, 'Bob'); assert.ok(d.rename(a.id, 'BOB 2')); assert.equal(a.name, 'BOB 2 2');
  for (let i = 0; i < 400; i++) { const n = d.suggest(); assert.ok(n.length <= LONG && tidy(n) === n, n); } const src = readFileSync(new URL('../public/src/designs.js', import.meta.url), 'utf8'); assert.ok(!/\$\{(d|n|x)?\.?name\}[^`]*<\//.test(src));
}
{ // twelve places, replacing, deleting, and the way back
  const c = club(), d = new Designs(c); for (let i = 0; i < PLACES; i++) assert.ok(d.save('No ' + i)); assert.ok(d.full); assert.equal(d.save('One more'), null); assert.equal(d.list.length, PLACES);
  const x = d.list[4], old = x.look; c.wear({ hair: 'bob' }); const back = d.overwrite(x.id); assert.equal(x.look.hair, 'bob'); back(); assert.equal(x.look, old); const undo = d.remove(x.id); assert.equal(d.list.length, PLACES - 1); undo(); assert.equal(d.list[4], x); assert.equal(new Designs(c).list[4].name, x.name); assert.equal(d.remove(999), null); assert.equal(d.overwrite(999), null); assert.equal(d.wear(999), false);
}
{ // broken or old data, and a phone without room
  for (const junk of ['RAW{{{', 'RAW', 5, 'x', null, {}, [null, 5, 'a', [], {}, { name: 'no look' }, { look: 7 }], Array(99).fill({ name: {}, look: { hair: 'nonsense', skin: 4, height: 'tall' } })]) { const d = new Designs(club({ designs: junk })); assert.ok(d.list.length <= PLACES); for (const x of d.list) { assert.deepEqual(x.look, clean({})); assert.equal(typeof x.name, 'string'); assert.ok(x.name); } assert.ok(d.save('Fine') || d.full); }
  const d = new Designs(club({}, 30)); assert.ok(d.save('Too big')); assert.equal(d.kept, false); assert.equal(d.list.length, 1); assert.equal(new Designs(club()).save('Fits') && true, true);
}
{ // back to the first look, but never without what helps in a fight
  const c = club({ club: { coins: 2000 } }); c.buy('gloves', 'pans'); c.buy('kit', 'towel'); c.wear({ gloves: 'pans', kit: 'towel', hair: 'long', eyes: 'sparkle', gloveCol: '#4fb6ff', height: 1 }); const old = c.look; assert.ok(c.wear(plain())); assert.deepEqual(c.look, { ...DEFAULT, gloves: 'pans', kit: 'towel' }); assert.ok(c.wear(old)); assert.deepEqual(c.look, old);
  for (let i = 0; i < 200; i++) { const l = c.random(); assert.deepEqual(Object.keys(l).sort(), Object.keys(DEFAULT).sort()); assert.ok(c.wear(l)); assert.deepEqual(clean(c.look), c.look); } // the dice know all the slots
}
{ // the ready-made looks: whole, free from the first day, with a name that fits, and gloves and corner kit stay on
  const c = club({ club: { coins: 900, owned: ['kit:towel', 'gloves:pans'], look: { kit: 'towel', gloves: 'pans' } } }), d = new Designs(c); for (const [i, r] of READY.entries()) { assert.ok(r.name.length <= LONG); assert.deepEqual(clean({ ...DEFAULT, ...r.look }), { ...DEFAULT, ...r.look }, r.name); assert.ok(d.wear(-i - 1), r.name); assert.equal(c.look.hair, r.look.hair); assert.deepEqual([c.look.kit, c.look.gloves], ['towel', 'pans']); }
  assert.equal(d.list.length, 0); for (const i of [-1, -99]) { assert.equal(d.rename(-i, 'x'), false); assert.equal(d.remove(i), null); } assert.equal(d.wear(-99), false); assert.ok(READY.filter(r => (r.look.beard || 'none') !== 'none' || (r.look.tash || 'none') !== 'none' /* a moustache counts */).length === READY.length / 2);
}
{ // both kinds of taste find about as much, in every group; the shop says nothing about it, only this list does
  const KIND = { hair: ['buzz sidepart fade slick quiff mullet topbun flat mohawk spikes', 'pony pigtails long bob pixie braids buns waves ribbon plait'], eyes: ['steely heavy glare beady squint bolt', 'almond sparkle cat stars hearts'], top: ['trunks jersey flannel varsity biker champ tux', 'sporty tennis gym cheer tutu gown mermaid'], hat: ['bandana flatcap backcap cap cowboy', 'bow flowers cat tiara hijab'] };
  for (const [s, lists] of Object.entries(KIND)) { const [a, b] = lists.map(l => l.split(' ')), free = l => l.filter(i => { const { cost, foe, trophy } = item(s, i); return !cost && !foe && !trophy; }).length; assert.ok(Math.abs(a.length - b.length) <= 1, s); assert.ok(Math.abs(free(a) - free(b)) <= 1, s + ' free'); }
  assert.ok(Math.abs(SLOTS.beard.items.length - SLOTS.lashes.items.length) <= 2); const src = JSON.stringify(SLOTS) + readFileSync(new URL('../public/src/locker.js', import.meta.url), 'utf8'); assert.ok(!/\b(men|women|male|female|boys?|girls?|guys?)\b/i.test(src));
}
console.log('designs ok');
