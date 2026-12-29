// The places a fight can be in: each one builds without a browser, keeps to its limits and leaves the boxers room; every boxer has a home; the choice survives a broken memory.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({ resolve: (name, ctx, next) => next(name === 'three' ? new URL('../public/vendor/three.module.js', import.meta.url).href : name, ctx) });
const pen = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? t => ({ width: t.length * 20 }) : /^create/.test(k) ? () => ({ addColorStop(at, c) { assert(at >= 0 && at <= 1 && /^(#|rgba)/.test(c), `colour stop ${at} ${c}`); } }) : () => {}, set(o, k, v) { assert(typeof v !== 'number' || Number.isFinite(v), `${String(k)} is ${v}`); o[k] = v; return true; } });
globalThis.document = { createElement: () => ({ getContext: () => pen }), body: { classList: { contains: () => false } } };
const { PLACES, place, homeOf, where, chosen } = await import('../public/src/places.js'), { build, Arena } = await import('../public/src/arena.js'), { LADDER } = await import('../public/src/modes.js'), { FOES } = await import('../public/src/foes.js'), THREE = await import('../public/vendor/three.module.js');

const calls = g => { let n = 1; g.traverse(o => { if (o.isMesh) n++; }); return n; }, tris = g => { let n = 0; g.traverse(o => { if (o.isMesh) n += (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); }); return Math.round(n); }; // 1: the sky
const ring = calls(build(place('ring')).group), told = [];
for (const p of PLACES) {
  assert.match(p.id, /^[a-z]+$/); assert(p.name.length <= 14, p.name + ' is too long for the curtain'); assert.equal(PLACES.filter(q => q.id === p.id).length, 1, 'two places called ' + p.id);
  const b = build(p), n = calls(b.group), t = tris(b.group); assert(n <= ring + 4, `${p.id}: ${n} draw calls, the ring has ${ring}`); assert(t < 75000, `${p.id}: ${t} triangles`);
  for (let i = 0; i < 200; i++) b.step?.(i * .13, .13, i % 7 / 6); b.group.updateMatrixWorld(true);
  const V = new THREE.Vector3(), M = new THREE.Matrix4(); let wide = 0; b.group.traverse(o => {
    assert([...o.matrixWorld.elements].every(Number.isFinite), p.id + ': broken position'); if (!o.isMesh) return; for (const k in o.geometry.attributes) assert(o.geometry.attributes[k].array.every(Number.isFinite), `${p.id}: broken numbers in ${k}`);
    const at = o.geometry.attributes.position; for (let j = 0; j < (o.isInstancedMesh ? o.count : 1); j++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { const Q = new THREE.Matrix4(); o.getMatrixAt(j, Q); M.multiply(Q); } for (let i = 0; i < at.count; i++) { V.fromBufferAttribute(at, i).applyMatrix4(M); wide = Math.max(wide, Math.abs(V.x)); if (p.id !== 'ring' && V.y > .1) assert(Math.abs(V.x) > 4 || V.z < -2.6, `${p.id}: something stands between the camera and the fight at ${V.toArray().map(v => v.toFixed(1))}`); } }
  });
  if (p.id !== 'ring') { assert(wide >= 28, p.id + ' ends before a wide screen does'); assert(!b.kit.sheetFull || b.kit.sheetFull <= 1024, `${p.id}: the signs do not fit, ${b.kit.sheetFull}`); } const l = p.light; assert(l.power >= 1.6 && l.power + l.sunPower >= 3.5, p.id + ' is too dark for the boxers');
  let gone = 0; for (const x of b.kit.trash) x.addEventListener?.('dispose', () => gone++); const all = b.kit.trash.length; b.kit.dispose(); assert.equal(gone, all, p.id + ' leaves something behind'); told.push(`${p.id} ${n}/${Math.round(t / 1000)}k`);
}
// homes, chance and choice
for (const n of Object.keys(FOES)) assert.equal(PLACES.filter(p => p.boxers?.includes(n)).length, 1, n + ' needs exactly one home'); for (const p of PLACES) for (const n of p.boxers || []) assert(FOES[n], `${p.id}: nobody is called ${n}`);
assert.equal(homeOf('champ'), 'ring'); assert.equal(homeOf('somebody new'), 'ring'); for (const n of LADDER) assert(place(where({ mode: 'ladder', foe: n })));
for (let i = 0; i < LADDER.length - 1; i++) assert.notEqual(homeOf(LADDER[i]), homeOf(LADDER[i + 1]), 'two fights in a row in one place');
const seen = new Set(); let last; for (let i = 0; i < 400; i++) { const id = where({ mode: i % 2 ? 'rush' : 'gauntlet' }, 'any', last); assert.notEqual(id, last); assert(!place(id).gym); seen.add(last = id); } assert.equal(seen.size, PLACES.filter(p => !p.gym).length); assert(where({ mode: 'rush' }, 'any', undefined, () => .999999));
assert.equal(where({ gym: true, mode: 'ladder', foe: 'chef' }, 'roof'), 'hall'); assert.equal(where({ mode: 'ladder', foe: 'champ' }, 'roof'), 'roof');
for (const v of [null, 5, {}, [], '', 'atlantis', 'hall', 'constructor']) assert.equal(chosen({ get: () => v }), 'any'); assert.equal(chosen({ get() { throw new Error('no storage'); } }), 'any'); assert.equal(chosen({ get: () => 'roof' }), 'roof');
// never more than the ring and one other place in memory
const scene = new THREE.Scene(), a = new Arena(scene); for (let i = 0; i < 40; i++) { a.go(PLACES[i * 5 % PLACES.length].id); a.step(i, .016, .5); a.dizzy(i % 2 ? V0() : null, i); assert(a.built.size <= 2 && a.built.has('ring')); assert.equal(scene.children.filter(o => o.name.startsWith('place') && o.visible).length, 1); } function V0() { return new THREE.Vector3(0, 1, 0); }
a.go('nowhere'); assert.equal(a.id, 'ring');
console.log(`arenas ok: ${told.join(', ')} (draw calls/triangles)`);
