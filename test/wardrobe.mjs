// Everything the player can wear, really built (without a browser): nothing broken, nobody bare, one frame for everybody, gloves that stay within reach, trousers only where they fit, and saves from before still load.
import assert from 'node:assert/strict'; import { registerHooks } from 'node:module';
registerHooks({ resolve: (name, ctx, next) => next(name === 'three' ? new URL('../public/vendor/three.module.js', import.meta.url).href : name, ctx) });
const { SLOTS, DEFAULT, SKINS, clean, item, whole, gear } = await import('../public/src/look.js'), { parts, heroCast } = await import('../public/src/wardrobe.js'), { Club } = await import('../public/src/club.js'), { Designs, READY } = await import('../public/src/designs.js'), { BELTS } = await import('../public/src/belts.js'), THREE = await import('../public/vendor/three.module.js');
const ids = s => SLOTS[s].items.map(i => i.id), look = o => clean({ ...DEFAULT, ...o }), box = (d = {}) => ({ get: (k, v) => d[k] === undefined ? v : JSON.parse(JSON.stringify(d[k])), set: (k, v) => { d[k] = JSON.parse(JSON.stringify(v)); }, d });
const meshes = o => { const l = []; o.traverse(m => m.isMesh && l.push(m)); return l; }, sound = (o, what) => { for (const m of meshes(o)) { const { position: p, color: c, normal: n } = m.geometry.attributes; assert(p?.count && n, what + ' is empty'); for (const a of [p, c]) if (a) for (const v of a.array) assert(Number.isFinite(v), what + ' has a broken shape'); } return o; };
const size = o => new THREE.Box3().setFromObject(o), skinned = (o, col) => { const c = new THREE.Color(col); let n = 0; for (const m of meshes(o)) { const a = m.geometry.attributes.color; if (a) for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - c.r) + Math.abs(a.getY(i) - c.g) + Math.abs(a.getZ(i) - c.b) < 1e-4) n++; } return n; };
let built = 0; const ODD = '#8fdc7a'; // a skin no cloth has
{ // every outfit with every pair of trousers, on the smallest and the widest boxer
  for (const top of ids('top')) { const seen = new Set(); for (const pants of ids('pants')) for (const [height, build] of [[.5, .4], [0, 0], [1, 1]]) {
    const l = look({ top, pants, height, build, skin: ODD, topCol: '#ff4b4b', shorts: '#ffd23f' }), o = sound(parts.torso(l), top + ' with ' + pants); built++;
    if (build === .4) seen.add(meshes(o)[0].geometry.attributes.position.count + ':' + skinned(o, '#ffd23f')); assert(size(o).min.y > -.66, top + ' drags on the floor');
  } assert.equal(seen.size > 1, !whole(look({ top })), `${top}: ${seen.size} different trousers`); if (whole(look({ top }))) assert.equal(seen.size, 1); }
}
{ // nobody is bare: the skin that shows is shoulders and neck, never the front or the back of the body
  for (const top of ids('top')) { const o = parts.torso(look({ top, skin: ODD })), c = new THREE.Color(ODD); let bare = 0; for (const m of meshes(o)) { const p = m.geometry.attributes.position, a = m.geometry.attributes.color; if (a) for (let i = 0; i < a.count; i++) if (Math.abs(a.getX(i) - c.r) + Math.abs(a.getY(i) - c.g) + Math.abs(a.getZ(i) - c.b) < 1e-4 && p.getY(i) < .06) bare++; } assert.equal(bare, 0, top + ' leaves the belly bare'); }
  assert(!SLOTS.top.items.some(i => /bare/i.test(i.name)));
}
{ // one frame: in a plain vest the shoulders are as wide as the hips, whatever size he is
  for (const build of [0, .4, 1]) { const g = meshes(parts.torso(look({ top: 'plain', build })))[0].geometry.attributes.position, at = (a, b) => { let w = 0; for (let i = 0; i < g.count; i++) if (g.getY(i) > a && g.getY(i) < b) w = Math.max(w, Math.abs(g.getX(i))); return w; }, up = at(.17, .22), low = at(-.16, -.1); assert(Math.abs(up / low - 1) < .1, `shoulders ${up.toFixed(3)}, hips ${low.toFixed(3)}`); }
}
{ // gloves: none reaches further than those that have always been there, and with tape neither; the numbers stay in the old range and gold stays the best
  const OLD = ['classic', 'stars', 'paws', 'donuts', 'cactus', 'pans', 'claws', 'robot', 'gold'], reach = (gloves, kit) => { let w = 0, h = 0, z = 0; for (const s of [-1, 1]) { const b = size(sound(parts.glove(look({ gloves, kit }))(s), gloves)); w = Math.max(w, -b.min.x, b.max.x); h = Math.max(h, -b.min.y, b.max.y); z = Math.max(z, b.max.z); } return [w, h, z]; }, most = [0, 1, 2].map(i => Math.max(...OLD.map(g => reach(g, 'none')[i])));
  for (const g of ids('gloves')) for (const kit of ['none', 'tape']) { reach(g, kit).forEach((v, i) => assert(v <= most[i] + .01, `${g} reaches ${v.toFixed(3)}, ${'xyz'[i]} may be ${most[i].toFixed(3)}`)); built++; }
  for (const g of SLOTS.gloves.items) { const { acc, speed } = gear({ gloves: g.id }); assert(acc >= 1 && acc <= 4 && speed >= 1 && speed <= 4); if (g.id !== 'gold') assert(acc + speed < 8, g.id); }
  for (const g of ['bells', 'globes']) for (const skin of SKINS) assert(skinned(parts.glove(look({ gloves: g, skin }))(1), skin) > 100, 'no hand holds the ' + g);
}
{ // everything else once, on a whole boxer
  for (const s of ['hair', 'hat', 'face', 'back', 'kit', 'beard', 'tash', 'eyes', 'lashes', 'brows', 'makeup', 'marks']) for (const id of ids(s)) { const c = heroCast(look({ [s]: id })); for (const o of [c.head, c.torso, c.tail, ...Object.values(c.faces)]) if (o) sound(o, s + ' ' + id); built++; }
}
{ // saves from before: whoever wore or kept the bare chest has the ring shirt with the same trunks and colours, everything else is as it was, and trousers are as the outfit comes
  const was = { skin: '#a9714b', top: 'trunks', topCol: '#3ddbb4', shorts: '#8a4bff', hair: 'fade', gloves: 'classic', height: .7 }, d = box({ club: { coins: 5, look: was }, designs: [{ name: 'Old Joe', look: was }, { name: 'Suit', look: { top: 'star', shorts: '#ff4b4b' } }] }), c = new Club(d, () => ({})), D = new Designs(c);
  for (const [k, v] of Object.entries(was)) assert.equal(c.look[k], v); assert.equal(c.look.pants, 'own'); assert.equal(item('top', c.look.top).name, 'Ring shirt'); assert.deepEqual(D.list.map(x => [x.name, x.look.top, x.look.pants]), [['Old Joe', 'trunks', 'own'], ['Suit', 'star', 'own']]);
  c.wear({ pants: 'jeans' }); assert.equal(new Club(d, () => ({})).look.pants, 'jeans'); c.wear({ top: 'gown' }); c.wear({ top: 'plain' }); assert.equal(c.look.pants, 'jeans'); // a dress in between does not take them away
  for (const r of READY) for (const s in SLOTS) if (r.look[s]) assert(c.has(s, r.look[s]), `${r.name} wears ${r.look[s]}, which is not free`); assert(BELTS.every(b => item('top', b.wear)));
}
console.log(`wardrobe ok: ${built} looks built, ${ids('top').length} outfits, ${ids('pants').length} trousers, ${ids('gloves').length} gloves`);
