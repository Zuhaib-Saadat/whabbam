// Every lesson of the gym, played by a pupil who does as told (with human delay) and by a clumsy one who makes each mistake, reads the right hint and still gets there.
import assert from 'node:assert/strict';
import { Sim, STEP, HP, rng } from '../public/src/sim.js';
import { FOES } from '../public/src/foes.js';
import { Move, MOVES, SKILLS, Spar, NEED, Tutorial, tuneOf } from '../public/src/tutorial.js';

// pupil: { beep(n in this bar), event(e), step() }, called with a hand that can do things later: punch(kind, hand, secs), lean(dir, secs, for how long)
function play(lesson, opts, brain, secs = 400) {
  const sim = new Sim(7, { safe: true, ...opts }), r = rng(3), out = { hints: [], sim, secs: 0 }; let todo = [], leans = [], beeps = 0, rev = 0, bar = 0, heard = -9;
  const h = { sim, lesson, jitter: v => (r() * 2 - 1) * v, punch(kind, hand, wait = 0) { todo.push({ at: sim.t + wait, punch: { kind, hand } }); }, lean(dir, wait = 0, len = .4) { leans.push({ dir, at: sim.t + wait, end: sim.t + wait + len }); }, stand(wait) { for (const l of leans) if (l.at <= sim.t) l.end = Math.min(l.end, sim.t + wait); }, get busy() { return todo.length > 0 || leans.length > 0; } }, pupil = brain(h);
  while (!lesson.done && sim.t < secs) {
    lesson.hold(sim, STEP); if (lesson.beeps > beeps) { bar = sim.t - heard > .8 ? 0 : bar + 1; heard = sim.t; beeps = lesson.beeps; pupil.beep?.(bar); } pupil.step?.();
    const i = todo.findIndex(q => sim.t >= q.at), inp = { punch: i < 0 ? undefined : todo.splice(i, 1)[0].punch, lean: leans.find(l => sim.t >= l.at && sim.t < l.end)?.dir || null }; leans = leans.filter(l => sim.t < l.end); sim.step(STEP, inp);
    const ev = sim.events; sim.events = []; for (const e of ev) { const was = lesson.i, say = lesson.on(e); assert.ok(['', 'hit', 'miss', 'next'].includes(say), say); if (say === 'miss') { assert.equal(lesson.mood, 'miss'); assert.ok(lesson.rev > rev); out.hints.push(lesson.step.sub); pupil.told?.(lesson.step.sub); } rev = lesson.rev; pupil.event?.(e); if (say === 'next') { assert.equal(lesson.i, was + 1); pupil.next?.(); } }
    assert.equal(sim.p.dead, false); assert.ok(sim.p.hp === HP, 'nobody gets hurt here'); assert.ok(!['ko', 'dizzy'].includes(sim.foe.state)); for (const m of lesson.marks) assert.ok(['', 'on', 'ok', 'bad'].includes(m.state));
  }
  assert.ok(lesson.done, `stuck at ${lesson.i} ${lesson.step?.say} / ${lesson.step?.sub}`); out.secs = sim.t; for (let i = 0; i < 360; i++) { lesson.hold(sim, STEP); sim.step(STEP); } /* and nothing goes wrong while the lesson says goodbye */ return out;
}
const SEQ = { gut: [['body', 'left'], ['body', 'left'], ['body', 'right']], onetwo: [['jab', 'left'], ['jab', 'right'], ['upper', 'right']] };
const good = { // what the good pupil does in each lesson
  row: (h, id) => { let next = 2.5; return { beep(n) { if (n < 3 && SEQ[id][n]) h.punch(...SEQ[id][n], .1 + h.jitter(.07)); }, step() { if (!h.lesson.step.beep && h.sim.t > next && h.sim.foe.state === 'idle' && h.lesson.pause === 0) { next = h.sim.t + 4; SEQ[id].forEach((q, i) => h.punch(...q, .2 + i * .5 + h.jitter(.07))); } } }; },
  turn: h => ({ event(e) { if (e.type === 'cue') h.lean(e.atk.beats[Math.floor(h.sim.t) % e.atk.beats.length], .5 + h.jitter(.15)); if (e.type === 'dodge') h.punch('hook', e.dir === 'left' ? 'right' : 'left', .25 + h.jitter(.1)); } }),
  air: (h, slow = .2) => ({ beep(n) { if (h.sim.foe.state === 'air') h.punch('jab', 'left', Math.max(0, slow + h.jitter(.03))); else if (n === 2) h.lean('duck', slow ? .07 + h.jitter(.07) : 0); }, event(e) { const own = h.lesson.step?.want === 'all' && h.lesson.got; /* now without beeps */ if (e.type === 'cue' && own) h.lean('duck', e.atk.lead - .08); if (e.type === 'dodge' && h.lesson.step?.want !== 'duck') h.punch('upper', 'right', .25); if ((e.type === 'combo' || e.type === 'juggle') && own) h.punch('jab', 'left', h.sim.foe.air ? h.sim.foe.air.T * .7 : 9); } }),
  read: h => ({ event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], .33 + h.jitter(.04), .8); if (e.type === 'dodge') h.stand(.05); } }),
};
const way = id => MOVES[id].guard === 'high' || id === 'onetwo' ? h => good.row(h, id) : id === 'spin' ? good.turn : good.air;

for (const id of Object.keys(MOVES)) for (const [touch, tilt] of [[true, true], [true, false], [false, false]]) {
  const l = new Move(id, touch, tilt); assert.ok(l.marks.length); for (const s of l.steps) { assert.ok(s.say.length <= 26, s.say); assert.ok(s.sub.length <= 44, s.sub); }
  const { secs, hints } = play(l, { foe: 'chef' }, way(id)); assert.ok(secs < 75, `${id} takes ${secs}`); assert.ok(hints.length <= 3, id + ' ' + hints); if (touch && tilt) console.log(`  ${id}: ${secs.toFixed(0)} s, slips: ${hints.length}`);
}

for (const slow of [0, .27]) for (const [touch, tilt] of [[true, true], [true, false], [false, false]]) { const { hints } = play(new Move('launch', touch, tilt), { foe: 'chef' }, h => good.air(h, slow)); assert.deepEqual(hints.filter(t => /early|late/.test(t)), [], `exactly on the beep and ${slow} s after it both have to work`); }

{ // a punch thrown a touch before the dodge counts still turns into the big one: no telling off for that
  const l = new Move('spin', true, true), { hints } = play(l, { foe: 'chef' }, h => ({ event(e) { if (e.type === 'cue') { const d = e.atk.beats[0], hit = e.atk.lead; h.lean(d, .4, .8); h.punch('hook', d === 'left' ? 'right' : 'left', hit - .12); } } })); assert.deepEqual(hints, []); assert.equal(l.steps.length, 3);
}
// ---- each mistake gets its own hint; afterwards the clumsy one does it right and still finishes
const wrong = (id, list, touch = true) => { for (const [name, hint, act] of list) {
  const l = new Move(id, touch, true); let left = 2; const { hints } = play(l, { foe: 'chef' }, h => { const ok = way(id)(h), bad = act(h); return { beep: n => left ? bad.beep?.(n) : ok.beep?.(n), step: () => left ? bad.step?.() : ok.step?.(), event: e => left ? bad.event?.(e) : ok.event?.(e), told: t => { if (left && hint.test(t)) left--; } }; });
  assert.equal(left, 0, `${id}, ${name}: ${[...new Set(hints)]}`);
} };
const each = (secs, f) => h => { let next = 2; return { step() { if (h.sim.t > next && !h.busy) { next = h.sim.t + secs; f(h); } } }; };
wrong('gut', [
  ['mashing', /Too fast/, h => { let n = 0; return { step() { if (h.sim.t > 2 && ++n % 12 === 0) h.punch('body', 'left'); } }; }], ['dawdling', /Too slow/, each(.85, h => h.punch('body', 'left'))], ['jabbing', /Belly only/, each(.5, h => h.punch('jab', 'left'))], ['stopping after one', /Do not stop/, each(3, h => h.punch('body', 'left'))],
]);
wrong('onetwo', [
  ['mashing', /Too fast/, h => { let n = 0; return { step() { if (h.sim.t > 2 && ++n % 20 === 0) h.punch('jab', n % 40 ? 'left' : 'right'); } }; }], ['one hand', /other hand/, each(.5, h => h.punch('jab', 'left'))], ['starting with an uppercut', /Start with a tap/, each(1.5, h => h.punch('upper', 'left'))], ['dawdling', /Too slow/, each(.8, h => h.punch('jab', 'left'))], ['one tap', /other hand/, each(3, h => h.punch('jab', 'left'))],
]);
wrong('spin', [
  ['standing still', /Dodge first/, () => ({})], ['ducking', /Dodge first: go left/, h => ({ event(e) { if (e.type === 'cue') h.lean('duck', .4); } })], ['hooking too soon', /Too early! Dodge/, h => ({ event(e) { if (e.type === 'wind') h.punch('hook', 'right', .2); } })],
  ['the wrong way', /Wrong way/, h => ({ event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], .5); if (e.type === 'dodge') h.punch('hook', e.dir, .2); } })], ['the wrong punch', /swipe left/, h => ({ event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], .5); if (e.type === 'dodge') h.punch('jab', 'left', .2); } })], ['too late', /Too slow/, h => ({ event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], .5); if (e.type === 'dodge') h.punch('hook', 'right', .7); } })],
]);
const duck = (secs, dir = 'duck') => h => ({ event(e) { if (e.type === 'cue') h.lean(dir, e.atk.lead - secs); } }), after = (up, air) => h => { const ok = good.air(h); let was = null; return { beep(n) { if (h.sim.foe.state !== 'air') ok.beep(n); }, event(e) { if (e.type === 'dodge' && h.lesson.step.want !== 'duck') up?.(h); }, step() { const a = h.sim.foe.air; if (h.sim.foe.state === 'air' && a !== was) { was = a; air?.(h); } } }; }, rise = h => h.punch('upper', 'right', .2);
wrong('launch', [
  ['ducking early', /A bit too early/, duck(.35)], ['ducking very early', /Much too early/, duck(.7)], ['not ducking', /Too late/, () => ({})], ['going sideways', /Not sideways/, duck(.1, 'left')], ['ducking for ever', /Much too early/, h => ({ event(e) { if (e.type === 'wind') h.lean('duck', .1, 1.8); } })],
  ['no uppercut', /Too slow! Duck and swipe up/, after()], ['the wrong punch', /Not that one: swipe up/, after(h => h.punch('jab', 'left', .2))],
  ['hitting him on the way up', /Too early! Wait until he falls/, after(rise, h => h.punch('jab', 'left', .4))], ['never hitting him', /Too late! Hit him/, after(rise)],
]);

// ---- his counters, and breathing
const skill = (id, brain, touch = true, tilt = true) => { const l = SKILLS[id].make(touch, tilt); for (const s of l.steps) { assert.ok(s.say.length <= 26, s.say); assert.ok(s.sub.length <= 44, s.sub); } return { l, ...play(l, { foe: 'chef', breath: !!l.breath }, brain, 90) }; };
const every = (h, gap, kind = 'jab') => { let next = 1.8; return () => { if (h.sim.t > next && h.sim.foe.state === 'idle' && !h.lesson.pause) { next = h.sim.t + gap; h.punch(kind, 'left'); } }; };
const back = (h, how = {}) => ({ step: every(h, .45), event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], .33 + h.jitter(.05)); if (e.type === 'dodge' && h.lesson.step?.want === 'payback') h.punch(how.kind || 'jab', 'right', how.wait ?? .25); } });
for (const kind of ['jab', 'body', 'hook', 'upper']) { const { hints, secs, sim } = skill('payback', h => back(h, { kind }), kind !== 'jab', kind === 'hook'); assert.deepEqual(hints.filter(t => !/Hit him right/.test(t)), []); assert.ok(hints.length <= 1 && secs < 60, kind + ' ' + secs + hints); assert.ok(sim.paybacks >= 4); console.log(`  payback with ${kind}: ${secs.toFixed(0)} s`); }
for (const [name, hint, act] of [['standing still', /GOTCHA! means/, h => ({ step: every(h, .45) })], ['the wrong way', /Wrong way/, h => ({ step: every(h, .45), event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0] === 'duck' ? 'left' : 'duck', .3); } })], ['too early', /Too early/, h => ({ step: every(h, .45), event(e) { if (e.type === 'parry') h.lean('duck', .1, .3); } })], ['too late', /Too slow/, h => back(h, { wait: 1 })]]) {
  let left = 2; const { hints } = skill('payback', h => { const ok = back(h), bad = act(h); return { step: () => (left ? bad : ok).step?.(), event: e => (left ? bad : ok).event?.(e), told: t => { if (left && hint.test(t)) left--; } }; }); assert.equal(left, 0, name + ': ' + [...new Set(hints)]);
}
const pace = h => { let next = 1.8, n = 0; return { step() { const w = h.lesson.step?.want, t = h.sim.t; if (w === 'rest' || t < next || h.lesson.pause || h.sim.foe.state !== 'idle') return; h.punch(['jab', 'hook'][n % 2], n % 2 ? 'left' : 'right'); next = t + (w === 'tired' ? .25 : ++n % 3 ? .35 : 1.5); } }; };
{ const { hints, secs, l } = skill('breathe', pace); assert.deepEqual(hints, []); assert.ok(secs < 60, secs); assert.equal(l.breath, true); console.log(`  breathe: ${secs.toFixed(0)} s`); }
{ let told = 0; const { hints } = skill('breathe', h => { const ok = pace(h), mad = every(h, .25); return { step: () => (told < 4 ? mad : ok.step)(), told: () => told++ }; }); assert.match(hints[0], /Not yet/); }
{ let told = 0; const { hints } = skill('breathe', h => { const ok = pace(h), mad = every(h, .25); return { step: () => (h.lesson.step?.want === 'last' && !told ? mad : ok.step)(), told: () => told++ }; }); assert.match(hints[0], /^Tired!/); }

// ---- sparring
let longest = 0; for (const foe of Object.keys(FOES)) FOES[foe].combos.forEach((c, k) => {
  const l = new Spar(foe, k), { hints, secs } = play(l, { foe, drill: { k } }, good.read); assert.deepEqual(hints, [], foe + ' ' + c.name); longest = Math.max(longest, secs); assert.equal(l.marks.length, c.beats.length); assert.ok(c.name.length <= 18);
});
assert.ok(longest < 60, longest); assert.deepEqual(tuneOf(FOES.chef.combos[0]).map(m => m.icon), ['left', 'right', 'duck']);
{ // a miss says which punch it was and what to do, takes the row back to none, and three misses bring the slow version back
  const l = new Spar('chef', 0), log = []; let fail = 0; play(l, { foe: 'chef', drill: { k: 0 } }, h => { const ok = good.read(h); let n = 0; return { event(e) { if (e.type === 'call') { n = 0; log.push([l.i, l.count]); } if (e.type === 'cue' && ++n === 3 && l.i >= 1 && fail < 4) { fail++; return; } ok.event(e); if (e.type === 'hurt') { assert.equal(l.step.sub, 'The third one is a wide hook: duck'); assert.equal(l.marks[2].state, 'bad'); } } }; });
  assert.deepEqual(log.map(x => x[0]), [0, 1, 1, 1, 0, 1, 1, 2, 3]); assert.equal(log[1][1], `0 of ${NEED}`);
  const still = new Spar('disco', 0); let calls = 0; const { hints } = play(still, { foe: 'disco', drill: { k: 0 } }, h => { const ok = good.read(h); return { event(e) { if (e.type === 'call') calls++; if (calls > 2) ok.event(e); else if (e.type === 'cue') h.lean(calls > 1 ? 'left' : null, 0, 2); } }; }); assert.match(hints[0], /The first one is an overhead: go left/);
  const mash = new Spar('champ', 0); play(mash, { foe: 'champ', drill: { k: 0 } }, h => { const ok = good.read(h); let n = 0; return { event: ok.event, step() { if (++n % 40 === 0) h.punch(['jab', 'body', 'hook', 'upper'][n / 40 % 4], n % 80 ? 'left' : 'right'); } }; }); // hitting him meanwhile neither helps nor harms
  const wham = new Spar('chef', 2), said = []; play(wham, { foe: 'chef', drill: { k: 2 } }, h => { const ok = good.read(h); let used = 0; return { event(e) { if (e.type === 'cue' && e.atk.kind === 'hook' && !used) { used = 1; h.lean('duck', e.atk.lead - .08); h.punch('upper', 'left', e.atk.lead - .05); return; } if (h.sim.foe.state !== 'air') ok.event(e); if (e.type === 'combo') said.push(e.id, wham.step.sub); } }; }); assert.equal(said[0], 'launch'); assert.match(said[1], /WHABBAM/);
  const tune = new Spar('orbit', 2), gaps = []; play(tune, { foe: 'orbit', drill: { k: 2 } }, h => { const ok = good.read(h); return { event(e) { ok.event(e); if (e.type === 'wind' && h.sim.foe.combo?.i === 0) gaps.push(h.sim.foe.combo.beats.map(b => b.at)); } }; }); const shape = a => a.slice(1).map((x, i) => (x - a[i]) / (a.at(-1) - a[0])), want = shape(tune.marks.map(m => m.at)); assert.ok(gaps.length >= 4 && gaps[0].at(-1) > gaps[1].at(-1) * 1.1); for (const g of gaps) shape(g).forEach((x, i) => assert.ok(Math.abs(x - want[i]) < .001)); // slow or fast, the tune keeps its shape
  const feint = new Spar('magic', 1); assert.ok(feint.marks.filter(m => m.icon === 'trick').length === 2 && /trick/.test(feint.steps[0].go));
}
{ // the first lesson ends with a word about the gym, and its words follow when the phone turns out to have no tilt sensor
  const t = new Tutorial(true, true); assert.match(t.steps.at(-1).sub, /gym/); t.i = 4; t.speak(true, false); assert.equal(t.step.say, 'SWIPE THE BOTTOM STRIP'); assert.equal(t.i, 4);
}
console.log('gym ok');
