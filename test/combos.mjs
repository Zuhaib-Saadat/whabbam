// The opponents' rhythm combos, for somebody who knows them by heart (test/bot.mjs plays the one who only watches the arrows): every beat falls where the ear expects it,
// no two combos are alike, and every boxer announces his own with a pose and a sound of its own.
import assert from 'node:assert/strict';
import { Sim, STEP, STREAK_STEP, CALL, STRIKE, DODGE, MIN_GAP } from '../public/src/sim.js';
import { FOES } from '../public/src/foes.js';
import { LADDER } from '../public/src/modes.js';
import { FOE, groove, show } from '../public/src/calls.js';
const sum = a => a.reduce((x, y) => x + y, 0), gaps = c => c.beats.slice(1).map(b => b.gap), names = Object.keys(FOES);
const PACES = [{ heat: 0, round: 1 }, { heat: 5, round: 1 }, { heat: 0, round: 25 }, { heat: 5, round: 25 }, { heat: 5, round: 25, angry: true }]; // the slowest and the fastest, and what is between
// Plays one combo to its end. brain(sim, events) says which way to lean right now, or what to do altogether.
function play(foe, k, pace, seed, brain) {
  const s = new Sim(seed, { foe, drill: { k } }), log = []; const hold = () => { s.round = pace.round; s.chain = pace.heat * 2 * STREAK_STEP + 1; s.foe.hp = s.foe.max * (pace.angry ? .4 : 1); }; hold();
  while (!log.some(e => e.type === 'read' || e.type === 'hurt') && s.t < 30) { hold(); const ev = s.events; s.events = []; log.push(...ev); const say = brain(s, ev); s.step(STEP, typeof say === 'object' && say ? say : { lean: say }); }
  return { s, log, got: t => log.filter(e => e.type === t) };
}
// From the shout on he counts for himself, with a tempo he got from the tune, and leans a touch before each beat, up to `off` seconds early or late. He never sees an arrow. He may punch in between.
const byHeart = (foe, k, wobble, off, busy) => { let plan = [], next = 0; const { beats } = FOES[foe].combos[k]; return (s, ev) => {
  for (const e of ev) if (e.type === 'call') { let at = s.t - STEP + CALL + Math.max(s.lead, .75); const speed = Math.min(s.tempo, Math.min(...gaps({ beats })) / MIN_GAP); plan = beats.map(b => { at += b.gap / speed; const early = at - .095 + (wobble() * 2 - 1) * off; return { from: early, to: at + .03, dir: b.fake ? null : { straight: 'left', hook: 'duck', upper: 'right', kick: 'left', overhead: b.hand }[b.kind] }; }); }
  const lean = plan.find(p => s.t >= p.from && s.t < p.to)?.dir || null, hit = busy && s.foe.combo && !lean && s.t > next; if (hit) next = s.t + .3; return { lean, punch: hit ? { kind: 'jab', hand: 'left' } : null }; }; };
let n = 0, all = 0, sharp = 0, seed = 7; const wobble = () => (seed = seed * 16807 % 2147483647) / 2147483647;
for (const foe of names) FOES[foe].combos.forEach((c, k) => { for (const pace of foe === 'champ' ? PACES : PACES.slice(0, 4)) for (const [off, busy] of [[0, false], [.05, false], [.09, false], [.05, true]]) {
  const what = `${c.name}, heat ${pace.heat}, round ${pace.round}, ${off}`, hits = c.beats.filter(b => !b.fake).length, a = play(foe, k, pace, 3, byHeart(foe, k, wobble, off, busy)), good = a.got('dodge').filter(e => e.perfect).length; n++;
  assert.equal(a.got('hurt').length, 0, what); assert.equal(a.got('dodge').length, hits, what); assert.equal(a.got('read').length, 1, what); assert.equal(a.got('cue').length, hits, 'a feint has no arrow'); assert.ok(a.got('dodge').every((e, i) => e.more === i < hits - 1)); assert.equal(a.got('hit').every(e => e.armor), true); if (busy) assert.ok(a.got('hit').length, 'there is room to punch in ' + what);
  if (off <= .05) { all += hits; sharp += good; assert.equal(good, hits, 'all perfect: ' + what); }
} });
{ // a rhythm stays itself at any speed, and the .13 s warning note is inside the time for a perfect dodge
  assert.ok(STRIKE < DODGE.PERFECT); const s = new Sim(1, { foe: 'champ' }); s.round = 25; s.chain = 99; s.foe.hp = 1; for (const c of Object.values(FOES).flatMap(d => d.combos)) { s.foe.d = { ...s.foe.d, combos: [c] }; s.call(0); const b = s.foe.combo.beats, real = b.slice(1).map((x, i) => x.at - b[i].at), k = sum(real) / sum(gaps(c)); real.forEach((r, i) => assert.ok(Math.abs(r / k / c.beats[i + 1].gap - 1) < .03, c.name)); }
}
{ // no two boxers share a rhythm, not even nearly; a boxer's own three can be told apart from the first punch and by the second or third beat
  const list = names.flatMap(w => FOES[w].combos.map((c, k) => ({ w, k, c }))), near = (a, b) => a.length === b.length ? Math.max(...a.map((x, i) => Math.max(x / b[i], b[i] / x))) : 9;
  list.forEach((a, i) => list.slice(0, i).forEach(b => { const same = a.c.beats.map(x => !!x.fake).join() === b.c.beats.map(x => !!x.fake).join(); if (same) assert.ok(near(gaps(a.c), gaps(b.c)) > 1.3, a.c.name + ' sounds like ' + b.c.name); if (a.w !== b.w) return;
    const x = a.c.beats[0], y = b.c.beats[0]; assert.notEqual(x.kind + x.hand, y.kind + y.hand, a.c.name + ' starts like ' + b.c.name); assert.ok(near(gaps(a.c).slice(0, 2), gaps(b.c).slice(0, 2)) > 1.2 || !same, a.c.name + ' and ' + b.c.name); assert.notEqual(a.c.beats.map(b => b.note).join(), b.c.beats.map(b => b.note).join()); }));
  for (const { c } of list) assert.ok(c.beats.every(b => Number.isFinite(b.note) && b.note > -13 && b.note < 25), c.name + ' has a note for every punch');
  const size = w => sum(FOES[w].combos.map(c => c.beats.length)); assert.ok(size('chef') < size('nana') && size('nana') < size('champ') + 1 && Math.max(...LADDER.map(size)) <= size('maestro'), 'they grow along the ladder');
}
// ---- the poses: a boxer without a body, which only remembers where everything was put
const doll = () => { const part = () => ({ to: [0, 0, 0, 0, 0, 0, 1, 1, 1], kick() {}, now: [0, 1.7, 0] }), F = { S: { head: [0, 1.76], stance: 1.2 }, gloves: { left: part(), right: part() }, feet: { left: part(), right: part() }, head: part(), torso: part(), o: {}, t: 0, world: (p, v) => v,
  body: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0 }, scale: { x: 1, y: 1, z: 1, set(x, y, z) { Object.assign(this, { x, y, z }); }, setScalar(v) { this.set(v, v, v); } } }, stand(t, o = {}) { F.o = o; return { x: o.x || 0, y: o.y || 0 }; }, glove(h, p) { F.gloves[h].to.splice(0, 3, ...p); } }; return F; };
const nums = F => [...F.gloves.left.to, ...F.gloves.right.to, ...Object.values(F.o), F.body.position.x, F.body.position.y, F.body.rotation.x, F.body.rotation.y, F.body.rotation.z, F.body.scale.x, F.body.scale.y];
const sign = (foe, k, t) => { const F = doll(), mood = FOE.call(F, { foe: { name: foe, t, combo: { k } } }, STEP); assert.ok(nums(F).every(Number.isFinite), foe + k); assert.ok(['calm', 'angry', 'ouch', 'shock', 'dizzy', 'glee', 'nap'].includes(mood)); assert.ok(Math.abs(F.gloves.left.to[0]) < 1.1 && Math.abs(F.gloves.right.to[0]) < 1.1, foe + k + ' reaches out of the picture'); return F; };
for (const foe of names) for (const k of [0, 1, 2]) { for (let t = 0; t <= CALL; t += .05) sign(foe, k, t); const end = sign(foe, k, CALL).body; assert.ok(Math.abs(end.position.y) < .03 && Math.abs(end.position.x) < .03 && Math.abs(Math.sin(end.rotation.y)) < .06 && Math.abs(end.rotation.z) < .03, foe + k + ' does not jump when the call is over');
  for (let j = 0; j < k; j++) { let far = 0; for (const t of [.4, .5, .6]) { const a = sign(foe, k, t), b = sign(foe, j, t), d = h => Math.hypot(...[0, 1, 2].map(i => a.gloves[h].to[i] - b.gloves[h].to[i])); far += (d('left') + d('right')) / 3; } assert.ok(far > .55, `${foe}: calls ${j} and ${k} look alike (${far.toFixed(2)})`); } }
{ // his body comes down on the beat, never sinks into the floor, and never leaves the ground for good
  for (const foe of names) for (const k of [0, 1, 2]) { const s = new Sim(1, { foe, drill: { k } }), F = doll(); let top = 0, low = 1; play(foe, k, PACES[0], 1, (s, ev) => { F.body.position.y = 0; F.body.rotation.z = 0; F.body.scale.setScalar(1); if (s.foe.combo) assert.ok(['nap', 'glee', null, undefined].includes(groove(F, s))); assert.ok(nums(F).every(Number.isFinite)); assert.ok(F.body.position.y > -.001 && F.body.position.y < .5); top = Math.max(top, F.body.position.y); low = Math.min(low, F.body.scale.y); if (ev.some(e => e.type === 'dodge') && s.foe.combo) assert.ok(F.body.position.y < .07, foe + ' is in the air on the beat'); return arrows0(s); }); assert.ok(top > .03 || low < .85, foe + ' stands still'); }
  function arrows0(s) { const a = s.foe.atk; return a && !a.fake && (s.foe.state === 'strike' || s.foe.state === 'wind' && a.T - s.foe.t < .08) ? a.beats[0] : null; }
}
// ---- the sounds: a make-believe loudspeaker which insists on proper numbers and counts what it is given
{
  let made = 0; const ok = (...v) => v.forEach(x => assert.ok(Number.isFinite(x) && x >= 0, 'a sound got a bad number: ' + x)), param = () => ({ value: 0, setValueAtTime: ok, setTargetAtTime: ok, cancelScheduledValues: ok, exponentialRampToValueAtTime(v, t) { ok(v, t); assert.ok(v > 0); } });
  const node = () => ({ frequency: param(), gain: param(), Q: param(), connect: x => x, start(t) { ok(t); made++; }, stop: ok }); globalThis.window = { AudioContext: class { constructor() { Object.assign(this, { currentTime: 1, sampleRate: 100, state: 'running', destination: {}, createGain: node, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createDynamicsCompressor: node, createBuffer: () => ({ getChannelData: () => new Float32Array(100) }) }); } } };
  const { audio } = await import('../public/src/audio.js'), loud = (n, v) => { made = 0; audio.sfx(n, v); assert.ok(made, `no sound for ${n} ${JSON.stringify(v)}`); return made; }; audio.start();
  for (const kind of ['straight', 'hook', 'upper', 'overhead', 'kick']) { loud('wind', kind); loud('cue', kind); } for (const kind of ['jab', 'body', 'hook', 'upper', 'spin', 'launch']) loud('punch', kind);
  for (const id of ['gut', 'onetwo', 'spin', 'launch']) loud('combo', id); for (const v of [1, 2, 3]) { loud('juggle', v); loud('flow', v); } for (const early of [true, false]) loud('drop', { early }); for (const armor of [false, true]) for (const kind of ['jab', 'body', 'hook', 'upper']) loud('hit', { kind, armor, chain: 3 });
  for (const boss of [false, true]) for (const foe of names) { audio.boss = boss; for (const k of [0, 1, 2]) assert.ok(loud('call', { foe, k }) >= FOES[foe].combos[k].beats.length); }
  // what the game itself reports during a combo reaches the ear: one note for every punch and feint, and the band comes back at the end
  const heard = [], g = { sfx: (n, v) => { heard.push([n, v]); if (n !== 'hush') loud(n, v); else audio.sfx(n, v); }, him: doll(), V: { x: 0, y: 0, z: 0 }, at: () => [100, 100], bubble: (x, y, t, s) => heard.push(['bubble', t, s]), buzz() {}, joy() {}, fx: { wave() {}, spray() {} }, hud: { word: s => heard.push(['word', s]) } }; globalThis.innerWidth = 390;
  for (const foe of ['magic', 'maestro']) FOES[foe].combos.forEach((c, k) => { heard.length = 0; const r = play(foe, k, PACES[0], 1, (s, ev) => { g.sim = s; for (const e of ev) show(e, g); const a = s.foe.atk; return a && !a.fake && s.foe.state === 'strike' ? a.beats[0] : null; }); g.sim = r.s; for (const e of r.log.slice(-3)) if (e.type === 'read') show(e, g);
    const notes = heard.filter(h => h[0] === 'beat').map(h => h[1]); assert.deepEqual(notes.map(x => x.note), c.beats.map(b => b.note), c.name); assert.deepEqual(notes.map(x => !!x.fake), c.beats.map(b => !!b.fake)); assert.ok(heard.some(h => h[0] === 'bubble' && h[1] === c.name + '!' && h[2] === 'shout'), 'he says it'); assert.ok(heard.some(h => h[0] === 'word')); assert.deepEqual(heard.filter(h => h[0] === 'hush').at(-1), ['hush', 0]); });
  heard.length = 0; const sim = { foe: { name: 'chef', combo: { k: 0, total: 3, beats: FOES.chef.combos[0].beats } } }; g.sim = sim; show({ type: 'call', name: 'TWO SCOOPS' }, g); sim.foe.combo = null; show({ type: 'punch', kind: 'launch' }, g); assert.deepEqual(heard.slice(-2).map(h => h[0]), ['hush', 'scratch'], 'a WHABBAM! stops the music');
}
console.log(`combos ok: ${n} danced through by heart, ${sharp} of ${all} dodges on the beat perfect`);
