// "Enemy Combo!" stands there exactly as long as a combo of his goes on, whatever ends it, and the switch for the hints takes away words only, never a sign that is needed to play.
import assert from 'node:assert/strict'; import { existsSync, readFileSync } from 'node:fs';
import { Sim, STEP } from '../public/src/sim.js'; import { FOES } from '../public/src/foes.js'; import { MODES } from '../public/src/modes.js'; import { running, step, apply } from '../public/src/hints.js';
const REACT = .43, names = Object.keys(FOES), read = f => readFileSync(new URL('../public/' + f, import.meta.url), 'utf8'), body = new Set();
globalThis.document = { createElement: () => ({ className: '' }), body: { classList: { toggle: (k, v) => v ? body.add(k) : body.delete(k) } } };
let sign = null; const show = sim => { step({ sim, $: () => ({ append: e => { sign = e; } }) }); return sign.className === 'on'; };
// He calls combo k. dodge: whether the player gets out of the way. What the sign does, step by step, until it is gone
function watch(foe, k, { dodge = true, opts = {}, set = () => {}, inp = () => ({}) } = {}) {
  const s = new Sim(3, { foe, ...opts }), log = []; while (s.foe.state === 'enter') { s.step(STEP); assert.equal(show(s), false); } s.events = []; s.foe.hp = s.foe.max = 9999; s.calm = 9; set(s); assert.equal(show(s), false); s.call(k); assert.ok(show(s), 'from the moment he shouts'); let plan = null, secs = 0;
  while (show(s)) { assert.ok(s.foe.combo && (secs += STEP) < 25); s.step(STEP, { lean: plan && s.t >= plan.at && s.t < plan.at + .5 ? plan.dir : null, ...inp(s) }); for (const e of s.events.splice(0)) { log.push(e.type); if (e.type === 'cue' && dodge) plan = { at: s.t + REACT, dir: e.atk.beats[0] }; } } return { s, log, secs };
}
let n = 0; for (const foe of names) FOES[foe].combos.forEach((c, k) => { n++; const real = c.beats.filter(b => !b.fake).length;
  const a = watch(foe, k); assert.equal(a.log.filter(t => t === 'dodge').length, real, c.name + ': on until the last punch'); assert.ok(a.log.includes('read')); assert.equal(a.s.foe.combo, null);
  const b = watch(foe, k, { dodge: false }); assert.equal(b.log.filter(t => t === 'hurt').length, real, c.name + ': also when they all hit'); assert.equal(b.s.foe.combo, null); });
{ // what ends it early: a WHABBAM!, a knockout, the clock
  const foe = names.find(f => FOES[f].combos.some(c => c.beats[0].kind === 'hook' && !c.beats[0].fake && c.beats.length > 2)), k = FOES[foe].combos.findIndex(c => c.beats[0].kind === 'hook' && !c.beats[0].fake && c.beats.length > 2), due = s => s.foe.state === 'strike' || s.foe.state === 'wind' && s.foe.atk.T - s.foe.t < .04;
  const up = watch(foe, k, { dodge: false, inp: s => ({ lean: due(s) ? 'duck' : null, punch: s.p.opening && !s.p.punch ? { kind: 'upper', hand: 'right' } : null }) }); assert.equal(up.log.filter(t => t === 'dodge').length, 1); for (let i = 0; i < 40; i++) { up.s.step(STEP); assert.equal(show(up.s), false); } assert.ok(up.s.events.some(e => e.type === 'combo' && e.id === 'launch') && !up.log.includes('read'), 'broken by a WHABBAM!');
  const out = watch(foe, k, { dodge: false, set: s => { s.p.hp = 1; } }); assert.ok(out.s.p.dead && out.log.filter(t => t === 'hurt').length === 1); const time = watch(foe, k, { opts: { mode: MODES.rush }, set: s => { s.clock = 1.4; } }); assert.ok(time.s.timeUp && time.secs < 1.5);
}
{ // the switch: on unless somebody has switched it off, also for those who saved their settings before there was one
  apply({ hints: true }); assert.ok(!body.has('nohints')); apply({ hints: false }); assert.ok(body.has('nohints')); const main = read('src/main.js'); assert.ok(main.indexOf('hints: true') > 0 && main.indexOf('hints: true') < main.indexOf("...store.get('set', {})"));
  if (existsSync(new URL('../public/hints.css', import.meta.url))) { /* npm run report tries the tests on a copy without the style files */ const css = read('hints.css').split('\n').filter(l => l.startsWith('.nohints')); assert.equal(css.length, 1); assert.ok(css[0].includes(':not(.lesson)'), 'lessons keep their words'); for (const id of ['#enemyCombo', '#cueWord', '.t-up', '.t-spin', '.t-beat', '.say']) assert.ok(css[0].includes(id), id); for (const id of ['cue-', '#tune', 't-air', '.aim', '#meter', '#hearts', '#word']) assert.ok(!css[0].includes(id), id + ' has to stay'); }
}
console.log(`hints ok: the sign is right for ${n} combos`);
