// Every lesson of the gym, played by a pupil who does as told (with human delay) and by a clumsy one who makes each mistake, reads the right hint and still gets there.
import assert from 'node:assert/strict';
import { Sim, STEP, HP, BREATH, rng } from '../public/src/sim.js';
import { FOES } from '../public/src/foes.js';
import { Move, MOVES, SKILLS, Spar, NEED, Tutorial, tuneOf } from '../public/src/tutorial.js';
import * as gym from '../public/src/gym.js';

// pupil: { beep(n in this bar), event(e), step() }, called with a hand that can do things later: punch(kind, hand, secs), lean(dir, secs, for how long)
function play(lesson, opts, brain, secs = 400, stuck = false) {
  const sim = new Sim(7, { safe: true, ...opts }), r = rng(3), out = { hints: [], said: [], sim, lesson, secs: 0 }; let todo = [], leans = [], beeps = 0, rev = 0, shown = 0, bar = 0, heard = -9;
  const h = { sim, lesson, jitter: v => (r() * 2 - 1) * v, punch(kind, hand, wait = 0) { todo.push({ at: sim.t + wait, punch: { kind, hand } }); }, lean(dir, wait = 0, len = .4) { leans.push({ dir, at: sim.t + wait, end: sim.t + wait + len }); }, stand(wait) { for (const l of leans) if (l.at <= sim.t) l.end = Math.min(l.end, sim.t + wait); }, get busy() { return todo.length > 0 || leans.length > 0; } }, pupil = brain(h);
  while (!lesson.done && sim.t < secs) {
    lesson.hold(sim, STEP); if (lesson.beeps > beeps) { bar = sim.t - heard > .8 ? 0 : bar + 1; heard = sim.t; beeps = lesson.beeps; pupil.beep?.(bar); } pupil.step?.();
    const i = todo.findIndex(q => sim.t >= q.at), inp = { punch: i < 0 ? undefined : todo.splice(i, 1)[0].punch, lean: leans.find(l => sim.t >= l.at && sim.t < l.end)?.dir || null }; leans = leans.filter(l => sim.t < l.end); sim.step(STEP, inp);
    const ev = sim.events; sim.events = []; for (const e of ev) { const was = lesson.i, say = lesson.on(e); assert.ok(['', 'hit', 'miss', 'hint', 'next'].includes(say), say); if (say === 'miss') { assert.equal(lesson.mood, 'miss'); assert.ok(lesson.rev > rev); out.hints.push(lesson.step.sub); pupil.told?.(lesson.step.sub); } rev = lesson.rev; pupil.event?.(e); if (say === 'next') { assert.equal(lesson.i, was + 1); pupil.next?.(); } }
    if (lesson.rev !== shown) { shown = lesson.rev; if (lesson.step) out.said.push(lesson.step.sub); }
    assert.equal(sim.p.dead, false); assert.ok(sim.p.hp === HP, 'nobody gets hurt here'); assert.ok(!['ko', 'dizzy'].includes(sim.foe.state) || lesson.asks?.pump); for (const m of lesson.marks) assert.ok(['', 'on', 'ok', 'bad'].includes(m.state));
  }
  if (stuck === 'either') return out; if (stuck) { assert.ok(!lesson.done); return out; } assert.ok(lesson.done, `stuck at ${lesson.i} ${lesson.step?.say} / ${lesson.step?.sub}`); out.secs = sim.t; for (let i = 0; i < 360; i++) { lesson.hold(sim, STEP); sim.step(STEP); } /* and nothing goes wrong while the lesson says goodbye */ return out;
}
const SEQ = { gut: [['body', 'left'], ['body', 'right'], ['jab', 'left'], ['body', 'right']], onetwo: [['jab', 'left'], ['jab', 'right'], ['upper', 'right']] };
const each = (secs, f) => h => { let next = 2; return { step() { if (h.sim.t > next && !h.busy) { next = h.sim.t + secs; f(h); } } }; };
const good = { // what the good pupil does in each lesson. wild: seconds they are off by at most
  row: (h, id, wild = .07) => { let next = 0; return { beep(n) { if (SEQ[id][n] && (n < 2 || !h.lesson.step.two)) h.punch(...SEQ[id][n], .1 + h.jitter(wild)); }, step() { if (!h.lesson.step.beep && !h.lesson.aid && !h.lesson.resting && h.sim.t > next) { next = h.sim.t + 3; SEQ[id].forEach((q, i) => h.punch(...q, .2 + i * .5 + h.jitter(wild))); } } }; },
  // dodges late (on the beep, or by the arrow), punches after it, and watches the bar
  duel: (h, wild = .06, punch = .22) => { let was = null; const lean = wait => { const b = h.sim.foe.atk?.beats; if (b) h.lean(b[Math.floor(h.sim.t * 7) % b.length], Math.max(0, wait + h.jitter(wild))); }; return {
    beep(n) { if (n === 2) lean(.07); }, event(e) { if (e.type === 'cue' && !h.lesson.step.beep && !h.lesson.aid) lean(e.atk.lead - .1); if (e.type === 'dodge' && e.perfect && !['duck', 'slip'].includes(h.lesson.step?.want)) h.lesson.id === 'spin' ? h.punch('hook', e.dir === 'left' ? 'right' : 'left', punch + h.jitter(.06)) : h.punch('upper', 'right', punch + h.jitter(.06)); },
    step() { const a = h.sim.foe.air; if (h.sim.foe.state === 'air' && a !== was) { was = a; h.punch('jab', 'left', (a.zone[0] + a.zone[1]) / 2 * a.T + h.jitter(wild)); } } }; },
  read: h => ({ event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], .33 + h.jitter(.04), .8); if (e.type === 'dodge') h.stand(.05); } }),
};
const way = (id, wild) => SEQ[id] ? h => good.row(h, id, wild) : h => good.duel(h, wild), REAL = { gut: 3, onetwo: 3, spin: 4, launch: 5 }; // REAL: so many big moves at least before a lesson is over

for (const id of Object.keys(MOVES)) for (const [touch, tilt] of [[true, true], [true, false], [false, false]]) {
  const l = new Move(id, touch, tilt); assert.ok(l.marks.length); for (const s of l.steps) { assert.ok(s.say.length <= 26, s.say); assert.ok(s.sub.length <= 44, s.sub); }
  const { secs, hints, sim } = play(l, { foe: 'chef' }, way(id, .03)); assert.ok(secs < 75, `${id} takes ${secs}`); assert.ok(hints.length <= 2, id + ' ' + hints); assert.ok(sim.combos >= REAL[id]); if (touch && tilt) console.log(`  ${id}: ${secs.toFixed(0)} s, slips: ${hints.length}`);
}

{ // the last step of Breathe can be done with the breath there is: whoever keeps going without a rest runs dry before the end, and one rest is enough
  const n = SKILLS.breathe.make(true, true).steps.at(-1).n; assert.ok(n * BREATH.cost.jab > 1 - BREATH.LOW, 'it takes a rest'); for (const kind of ['jab', 'body', 'hook', 'upper']) { const most = BREATH.cost[kind]; assert.ok(n * most < 2 * (1 - BREATH.LOW), kind); }
}
for (const slow of [0, .13]) for (const id of ['spin', 'launch']) for (const [touch, tilt] of [[true, true], [true, false], [false, false]]) { const { hints } = play(new Move(id, touch, tilt), { foe: 'chef' }, h => { const ok = good.duel(h, 0); return { ...ok, beep(n) { if (n === 2 && h.sim.foe.atk) h.lean(h.sim.foe.atk.beats[0], slow); } }; }); assert.deepEqual(hints, [], `on the beep and ${slow} s after it both have to work`); }

{ // a hook thrown a touch before the dodge counts still turns into the big one: no telling off for that
  const l = new Move('spin', true, true), { hints } = play(l, { foe: 'chef' }, h => ({ event(e) { if (e.type === 'cue') { const d = e.atk.beats[0], hit = e.atk.lead; h.lean(d, hit - .13); if (l.step.want === 'spin') h.punch('hook', d === 'left' ? 'right' : 'left', hit - .12); } } })); assert.deepEqual(hints, []);
}
// ---- a move happens only when the pupil does it. Whoever does something else is never praised, sees no big move and never gets on.
const never = (name, id, brain, most = 0, secs = 45) => { const l = new Move(id, true, true), moves = []; const { said } = play(l, { foe: 'chef' }, h => { const b = brain(h); return { ...b, event(e) { if (e.type === 'combo' || e.type === 'flow') moves.push(e.type + e.id); assert.notEqual(h.sim.foe.state === 'air' && !h.sim.launches, true, 'he does not fly by himself'); b.event?.(e); } }; }, secs, true); assert.ok(l.i <= most, `${id}, ${name}: got to step ${l.i}`); assert.deepEqual(moves.filter(m => m.startsWith('combo')), [], `${id}, ${name}`); assert.ok(l.got === 0 || most, name); assert.ok(!said.some(t => /^(Yes|Perfect|Got him|WHABBAM)/.test(t)), `${id}, ${name}: ${said}`); return said; };
const accidents = {}, drum = (kinds, gap, one) => h => { let n = 0, next = 0; return { step() { if (h.sim.t > next) { next = h.sim.t + gap; h.punch(kinds[n % kinds.length], one || n % 2 ? 'left' : 'right'); n++; } } }; }, late = r => (h, o = good.duel(h, 0)) => ({ ...o, beep() {}, event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], e.atk.lead - r); if (e.type === 'dodge') h.punch(h.lesson.id === 'spin' ? 'hook' : 'upper', e.dir === 'left' ? 'right' : 'left', .2); } });
for (const id of Object.keys(MOVES)) { assert.ok(never('doing nothing', id, () => ({})).length || SEQ[id]); for (const k of ['jab', 'body', 'hook', 'upper']) for (const gap of [.1, .2, .3]) never(`hammering ${k} every ${gap}`, id, drum([k], gap), 0, 20); never('everything at random', id, h => drum([...'0123'].map(() => ['jab', 'body', 'hook', 'upper'][Math.floor((h.jitter(1) + 1) * 2)]), .23)(h)); }
for (const id of ['spin', 'launch']) for (const r of [.24, .3, .45, .7]) never(`leaning ${r} s before`, id, late(r)); // a dodge, but not a perfect one
for (const id of ['spin', 'launch']) never('punching all the way through a perfect dodge', id, h => { const o = late(.1)(h), d = drum([id === 'spin' ? 'hook' : 'upper'], .3)(h); return { event: e => e.type !== 'dodge' && o.event(e), step: d.step }; });
never('One-Two-Boom instead', 'gut', h => each(4, h => [['jab', 'left'], ['jab', 'right'], ['upper', 'left']].forEach((p, i) => h.punch(...p, i * .5)))(h)); never('Gut Buster instead', 'onetwo', h => each(4, h => SEQ.gut.forEach((p, i) => h.punch(...p, i * .5)))(h)); for (const id of ['spin', 'launch']) for (const k in SEQ) never(k + ' instead', id, h => each(4, h => SEQ[k].forEach((p, i) => h.punch(...p, i * .5)))(h));
{ // punching at random, a minute at a time: many accidents look like a row to the rules, but the lesson only starts and praises the one it is asking for, from its first punch on
  for (const id of Object.keys(MOVES)) for (let i = 0; i < 4; i++) { const l = new Move(id, true, true); l.i = SEQ[id] ? 1 : 0; l.lay(); let begun = 0, big = 0, from = 0; play(l, { foe: 'chef' }, h => { let next = 0; return { step() { if (h.sim.t > next) { next = h.sim.t + .45 + h.jitter(.35) + i * .1; h.punch(['jab', 'body', 'hook', 'upper'][Math.floor((h.jitter(1) + 1) * 2)], h.jitter(1) < 0 ? 'left' : 'right'); } if (l.starts !== begun) { begun = l.starts; from = l.hand; } }, event(e) { if (e.type === 'combo') { big++; assert.equal(e.id, id); assert.ok(from < h.sim.t); } } }; }, 60, 'either'); accidents[id] = (accidents[id] || 0) + big; } console.log('  moves by accident in 4 minutes of random punches:', accidents);
}
{ // the rest of one try is never the start of the next: swiping down without a stop, a row that begins in the middle, and the whole row while only its beginning is asked for
  for (const gap of [.4, .5, .6]) { const l = new Move('gut', true, true); l.i = 1; l.lay(); const r = play(l, { foe: 'chef' }, drum(['body'], gap), 30, true); assert.equal(r.lesson.i, 1); assert.equal(r.sim.combos, 0); }
  const l = new Move('gut', true, true); let shots = 0; const r = play(l, { foe: 'chef' }, h => ({ step() { if (!l.resting && !shots) { shots = 1; SEQ.gut.forEach((p, i) => h.punch(...p, i * .5)); } } }), 8, true); assert.equal(l.i, 1); assert.equal(r.sim.combos, 0); assert.deepEqual(r.hints, []);
  const m = new Move('gut', true, true); m.i = 1; m.lay(); shots = 0; const q = play(m, { foe: 'chef' }, h => ({ step() { if (!m.resting && !shots) { shots = 1; ['body', 'body', 'body', 'body', 'jab', 'body'].forEach((k, i) => h.punch(k, 'left', [0, .3, .75, 1.25, 1.75, 2.25][i])); } } }), 6, true); assert.equal(q.sim.combos, 0); assert.deepEqual(q.hints, ['Too fast! Leave a little gap'], 'one mistake, one word'); assert.ok(m.starts >= 2, 'and a new beginning');
}
{ // sloppy but willing: help comes, and everybody gets there, by doing the move
  for (const id of Object.keys(MOVES)) { let slow = 0; const r = play(new Move(id, true, true), { foe: 'chef' }, h => { const ok = way(id, SEQ[id] ? .14 : .2)(h); return { ...ok, step() { ok.step?.(); if (h.lesson.aid) slow++; assert.ok(h.lesson.speed === 1 || h.lesson.aid && !h.lesson.seq); } }; }, 900); assert.ok(r.sim.combos >= REAL[id]); console.log(`  ${id}, sloppy: ${r.secs.toFixed(0)} s, slips: ${r.hints.length}, with help: ${(slow * STEP).toFixed(0)} s`); }
}
// ---- each mistake gets its own hint; afterwards the clumsy one does it right and still finishes
const wrong = (id, list, touch = true) => { for (const [name, hint, act] of list) {
  const l = new Move(id, touch, true); let left = 2; const { hints } = play(l, { foe: 'chef' }, h => { const ok = way(id)(h), bad = act(h); return { beep: n => left ? bad.beep?.(n) : ok.beep?.(n), step: () => left ? bad.step?.() : ok.step?.(), event: e => left ? bad.event?.(e) : ok.event?.(e), told: t => { if (left && hint.test(t)) left--; } }; });
  assert.equal(left, 0, `${id}, ${name}: ${[...new Set(hints)]}`);
} };
const row = l => each(4, h => l.forEach(([kind, at]) => h.punch(kind, 'left', at)));
wrong('gut', [
  ['mashing', /Too fast/, row([['body', 0], ['body', .28], ['body', .56], ['body', .84]])], ['dawdling', /Too slow/, row([['body', 0], ['body', .85]])], ['jabbing', /Start low/, each(3, h => h.punch('jab', 'left'))], ['stopping after one', /Do not stop! Down/, each(4, h => h.punch('body', 'left'))],
  ['a tap too soon', /Not yet! Down/, row([['body', 0], ['jab', .5]])], ['a third body blow', /Now a tap! It lifts/, row([['body', 0], ['body', .5], ['body', 1]])], ['stopping before the tap', /Now the tap/, row([['body', 0], ['body', .5]])], ['thinking before the tap', /Do not wait with the tap/, row([['body', 0], ['body', .5], ['jab', 1.35]])],
  ['thinking for long before the tap', /Do not stop! Now the tap/, row([['body', 0], ['body', .5], ['jab', 1.9]])], ['two taps', /belly is free: swipe down/, row([['body', 0], ['body', .5], ['jab', 1], ['jab', 1.5]])], ['forgetting the last', /Do not stop! Down once more/, row([['body', 0], ['body', .5], ['jab', 1]])],
]);
wrong('onetwo', [
  ['mashing', /Too fast/, row([['jab', 0], ['jab', .2], ['jab', .4], ['jab', .6]])], ['one hand', /other hand/, row([['jab', 0], ['jab', .5]])], ['starting with an uppercut', /Start with a tap/, each(1.5, h => h.punch('upper', 'left'))], ['dawdling', /Too slow/, row([['jab', 0], ['jab', .8]])], ['one tap', /other hand/, each(4, h => h.punch('jab', 'left'))],
]);
const dodge = (secs, then) => h => ({ event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], e.atk.lead - secs); if (e.type === 'dodge' && !['slip', 'duck'].includes(h.lesson.step.want)) then?.(h, e); } }), on = (want, f) => h => { const ok = good.duel(h, 0), bad = f(h), who = () => want.includes(h.lesson.step?.want) ? bad : ok; return { beep: n => who().beep?.(n), event: e => who().event?.(e), step: () => who().step?.() }; }, first = ['spin'], launch = ['launch'];
wrong('spin', [
  ['standing still', /Too late! Dodge/, () => ({})], ['ducking', /Wrong way! Go left/, h => ({ event(e) { if (e.type === 'cue') h.lean('duck', .4); } })], ['a bit too soon', /A bit too early! Wait for the third beep/, dodge(.35)], ['much too soon', /Much too early!/, dodge(.7)], ['hooking too soon', /Too early! Dodge/, on(first, h => ({ event(e) { if (e.type === 'wind') h.punch('hook', 'right', .2); } }))], ['jabbing while he winds up', /Too early! Dodge first/, on(first, h => ({ event(e) { if (e.type === 'wind') h.punch('jab', 'right', .2); } }))],
  ['the wrong way', /Wrong way! Dodged/, on(first, dodge(.1, (h, e) => h.punch('hook', e.dir, .2)))], ['the wrong punch', /swipe left/, on(first, dodge(.1, h => h.punch('jab', 'left', .2)))], ['too late', /Too slow/, on(first, dodge(.1, h => h.punch('hook', 'right', .7)))],
]);
const up = h => h.punch('upper', 'right', .2), fly = f => h => { const ok = dodge(.1, up)(h); let was = null; return { ...ok, step() { const a = h.sim.foe.air; if (h.sim.foe.state === 'air' && a !== was) { was = a; f(h, a); } } }; };
wrong('launch', [
  ['ducking early', /A bit too early/, dodge(.35)], ['ducking very early', /Much too early/, dodge(.7)], ['not ducking', /Too late/, () => ({})], ['going sideways', /Not sideways/, h => ({ event(e) { if (e.type === 'cue') h.lean('left', e.atk.lead - .1); } })], ['ducking for ever', /Much too early/, h => ({ event(e) { if (e.type === 'wind') h.lean('duck', .1, 1.8); } })],
  ['no uppercut', /Too slow! Duck and swipe up/, on(launch, dodge(.1))], ['the wrong punch', /Not that one: swipe up/, on(launch, dodge(.1, h => h.punch('jab', 'left', .2)))],
  ['hitting him on the way up', /Too early! Hit inside/, on(['juggle'], fly(h => h.punch('jab', 'left', .4)))], ['never hitting him', /Too late! Hit inside/, on(['juggle'], fly(() => {}))], ['once is not twice', /second one is shorter/, on(['slam'], fly((h, a) => a.n || h.punch('jab', 'left', (a.zone[0] + a.zone[1]) / 2 * a.T)))],
]);

{ // his hands are part of the lesson: down after two blows, up after the tap
  const l = new Move('gut', true, true), seen = []; play(l, { foe: 'chef' }, h => { const ok = good.row(h, 'gut'); return { ...ok, step() { ok.step(); const n = h.sim.p.flow?.seq.length || 0; if (l.i === 1 && h.sim.foe.state === 'idle' && !seen[n]) seen[n] = h.sim.foe.guard; } }; }); assert.deepEqual(seen.slice(1), ['high', 'low', 'high']);
}
{ // in the air: two in a row are enough, all four are praised, and whoever only ever gets one is told so for as long as it takes
  const fly = (most, stuck) => { const l = new Move('launch', true, true), best = []; const r = play(l, { foe: 'chef' }, h => { const ok = good.duel(h, 0); return { ...ok, step() { if (l.step.want === 'slam' && h.sim.foe.state === 'air' && h.sim.foe.air.n >= most) return; ok.step(); }, event(e) { ok.event(e); if (l.step?.want === 'slam' && e.type === 'juggle') best.push(e.n); } }; }, stuck ? 80 : 400, stuck); return { ...r, best: Math.max(...best), tries: best.filter(n => n === 2).length }; };
  let r = fly(4); assert.equal(r.best, 4); assert.ok(r.said.some(t => /ALL FOUR/.test(t)), r.said); r = fly(2); assert.equal(r.best, 2); assert.equal(r.tries, 1); assert.ok(r.said.includes('2 hits in the air! Well done')); r = fly(1, true); assert.equal(r.lesson.i, 3); assert.ok(!r.said.some(t => /Well done|That will do/.test(t)));
}
// ---- his counters, and breathing. Each of them is taken by every kind of pupil there is.
const WAYS = [[true, true], [true, false], [false, false]], skill = (id, brain, [touch, tilt] = WAYS[0], secs = 90, stuck = false) => {
  const l = SKILLS[id].make(touch, tilt); for (const s of l.steps) { assert.ok(s.say.length <= 26, s.say); assert.ok(s.sub.length <= 44, s.sub); } const r = play(l, { foe: 'chef', ...l.asks }, brain, secs, stuck); for (const t of r.said) assert.ok(t.length <= 44, t); return r;
};
// read: seconds before a pupil has read a new line and does something, react: from seeing an arrow or an opening to moving, gap: between two punches
const pupil = (h, { read = 1.3, react = .35, gap = .45, kinds = ['jab'], dodge = true, answer = true, rest = true, late = .1 } = {}) => {
  let from = read + 1.3, next = 0, n = 0, i = 0, weary; const L = h.lesson, hand = () => n % 2 ? 'left' : 'right', hit = wait => h.punch(kinds[n++ % kinds.length], hand(), wait), wait = () => react + h.jitter(.08);
  return {
    step() {
      const s = L.step, t = h.sim.t; if (!s) return; if (L.i !== i) { i = L.i; from = Math.max(next, t + read); } if (t < from || t < next || h.sim.foe.state !== 'idle' && !(s.want === 'tired' || s.want === 'last') || ['rest', 'late', 'safe'].includes(s.want)) return;
      if (L.weary !== weary) { weary = L.weary; next = t + react; return; } if (s.want === 'last' && rest && weary) return; /* the panel says so */ hit(0); next = t + (s.want === 'tired' ? .2 : gap);
    },
    beep(k) { if (L.step.want === 'late' && k === 2 && dodge) h.lean('left', late + h.jitter(.05)); },
    event(e) { if (e.type === 'cue' && L.step?.want !== 'late' && dodge) h.lean(e.atk.beats[0], wait()); if (e.type === 'dodge' && h.sim.p.opening?.any && answer && L.step?.want === 'payback') hit(wait()); },
  };
};
for (const id of Object.keys(SKILLS)) for (const how of WAYS) for (const kinds of [['jab'], ['body'], ['hook'], ['upper'], ['jab', 'hook', 'body', 'upper']]) { // whatever somebody likes to throw, it works, without one word of blame
  const { hints, secs, sim, lesson } = skill(id, h => pupil(h, { kinds }), how); assert.ok(id === 'breathe' && kinds[0] === 'upper' ? hints.length < 3 && hints.every(t => /^Tired! Big punches/.test(t)) : !hints.length, `${id} with ${kinds}: ${hints}`); assert.ok(secs <= 27, `${id} with ${kinds} takes ${secs}`); assert.ok({ payback: () => sim.paybacks >= 4, breathe: () => sim.misses >= 1 && lesson.gifts === 1, stars: () => sim.dodges >= 2 && !sim.p.woozy, pumped: () => sim.kos === 4 && !sim.p.extra && !sim.streak }[id](), id); if (how === WAYS[0]) console.log(`  ${id} with ${kinds}: ${secs.toFixed(0)} s`);
}
for (const id of Object.keys(SKILLS)) { const { hints, secs } = skill(id, h => pupil(h, { read: .15, react: .2, gap: .3, kinds: ['jab', 'jab', 'hook'] })); assert.deepEqual(hints, []); assert.ok(secs < 21, `${id} keeps somebody who knows it for ${secs}`); console.log(`  ${id}, knows it already: ${secs.toFixed(0)} s`); }
for (const id of Object.keys(SKILLS)) for (const how of WAYS) { // does nothing: is told again and again what to do, and never told off for something else
  const { said, hints, lesson } = skill(id, () => ({}), how, 40, true); assert.equal(lesson.i, 0); assert.ok(said.length > 4 && said.every(t => (how[0] ? /^Tap/ : /A/).test(t)), said.join()); assert.deepEqual(hints, []);
}
const stops = (h, at) => { const ok = pupil(h), on = () => h.lesson.i !== at; return { step() { if (on()) ok.step(); }, beep(k) { if (on()) ok.beep(k); }, event(e) { if (on()) ok.event(e); } }; }; // follows, but then puts the phone down
for (const [id, at, want] of [['payback', 1, /^Tap/], ['payback', 2, /^Tap/], ['breathe', 1], ['breathe', 2, /^Third beep: tilt left/], ['breathe', 3, /^Go on/], ['stars', 1, /^That is a K\.O\.! Follow the arrow/], ['stars', 2, /^Tap/], ['pumped', 1], ['pumped', 2, /^Tap/]]) {
  const { said, lesson } = skill(id, h => stops(h, at), WAYS[0], 45, !!want); if (want) { assert.equal(lesson.i, at); assert.match(said.at(-1), want); } else assert.ok(lesson.done, 'doing nothing is just right here');
}

// hammers the screen: five punches a second, whatever is going on
const hammer = (h, more = {}, kinds = ['jab']) => { let next = 1.8, n = 0; return { step() { if (h.sim.t > next && !more.stop?.()) { next = h.sim.t + .2; h.punch(kinds[n % kinds.length], n++ % 2 ? 'left' : 'right'); } }, ...more }; };
{ // who never lets go is told so, and gets through as soon as they do what it says
  let told = 0; const { hints, secs } = skill('payback', h => { const ok = pupil(h, { read: .3 }), mad = hammer(h); return { step: () => (told < 3 ? mad : ok).step(), event: e => told < 3 || ok.event(e), told: () => told++ }; }); assert.deepEqual([...new Set(hints)].sort(), ['Off balance? Do not punch, dodge!', 'You are off balance! Dodge first']); assert.ok(secs < 45);
  const both = skill('payback', h => { const ok = pupil(h, { answer: false }); return hammer(h, { event: ok.event }); }); assert.ok(both.hints.every(t => /off balance/.test(t)) && both.secs < 40, 'hammering and dodging: ' + both.hints + both.secs);
  const never = skill('breathe', h => { const ok = pupil(h), mad = hammer(h); return { step: mad.step, beep: ok.beep }; }, WAYS[0], 40, true); assert.equal(never.lesson.i, 1); assert.deepEqual([...new Set(never.hints)], ['No punching! Thumbs off the screen']); assert.ok(never.hints.length < 32, 'said once in a while, not at every tap');
  let rest = false; const c = skill('breathe', h => { const ok = pupil(h), mad = hammer(h, { stop: () => rest &&= h.sim.p.breath < .7 }); return { step: mad.step, beep: ok.beep, told: () => { rest = true; } }; }, WAYS[0], 60); assert.ok(c.secs < 45, c.secs); assert.ok(c.hints.length <= 5, c.hints); assert.match(c.hints[0], /^No punching!/); assert.match(c.hints.at(-1), /^Tired/);
}
{ // hammering while seeing stars: told what it costs, then to begin again; and whoever only hammers wins three fights in no time
  const mad = skill('stars', h => { const ok = pupil(h), m = hammer(h); return { step: m.step, event: ok.event }; }, WAYS[0], 40, true); assert.equal(mad.lesson.i, 1); assert.deepEqual([...new Set(mad.hints)].sort(), ['No punching! It costs double breath now', 'Too many punches! Only dodge this time']);
  const hit = skill('stars', h => ({ step: hammer(h).step }), WAYS[0], 40, true); assert.ok(hit.hints.includes('K.O.! Stop punching, only dodge'), hit.hints); assert.equal(hit.sim.p.dead, false);
  let told = 0; const c = skill('stars', h => { const ok = pupil(h), m = hammer(h); return { step: () => (told < 2 ? m : ok).step(), event: ok.event, told: () => told++ }; }); assert.ok(c.secs < 30, c.secs); const p = skill('pumped', h => ({ step: hammer(h).step })); assert.deepEqual(p.hints, []); assert.ok(p.secs < 20, p.secs);
  const crew = [], l = SKILLS.pumped.make(true, true, ['chef', 'disco', 'roo']); play(l, { foe: 'chef', ...l.asks }, h => { const ok = pupil(h); return { ...ok, event(e) { if (e.type === 'enter') crew.push(e.name); if (e.type === 'spent') assert.equal(e.left, 1); } }; }); assert.deepEqual(crew, ['chef', 'disco', 'roo', 'chef']); // three boxers the pupil knows
}
{ // too slow to get tired at all: is told to hurry, and gets there without hurrying
  const { said, secs } = skill('breathe', h => { const ok = pupil(h); let next = 2; return { ...ok, step() { if (h.lesson.i) return ok.step(); if (h.sim.t > next) { next = h.sim.t + .8; h.punch('jab', 'left'); } } }; }); assert.match(said[0], /^Faster!/); assert.ok(secs < 40, secs);
}
// every mistake by name; done twice, then the pupil does it right
for (const [id, name, hint, act] of [
  ['payback', 'standing still', /^He evades\? /, h => ({ ...pupil(h, { dodge: false }) })],
  ['payback', 'the wrong way', /^Wrong way! The arrow said (duck|left|right)$/, h => ({ ...pupil(h), event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0] === 'duck' ? 'left' : 'duck', .3); } })],
  ['payback', 'dodging before the arrow', /^Too early! Wait for the arrow/, h => ({ ...pupil(h), event(e) { if (e.type === 'evade') h.lean(h.sim.foe.atk.beats[0], .05, .3); } })],
  ['payback', 'leaning all the time', /^Too early! Wait for the arrow/, h => ({ ...pupil(h), event(e) { if (e.type === 'punch' && !h.busy) h.lean('duck', 0, 1.7); } })],
  ['payback', 'dodging too late', /^Too late! Go as soon/, h => ({ ...pupil(h), event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], e.atk.lead + .15); } })],
  ['payback', 'hitting back too late', /^Too slow! Hit him/, h => { const ok = pupil(h, { answer: false }); return { ...ok, event(e) { ok.event(e); if (e.type === 'dodge') h.punch('jab', 'left', .8); } }; }],
  ['payback', 'not hitting back', /^Too slow! Hit him/, h => pupil(h, { answer: false, gap: 2 })],
  ['stars', 'going the wrong way', /^Wrong way! The arrow said/, h => ({ ...pupil(h), event(e) { if (e.type === 'cue') h.lean(e.atk.beats.length > 1 ? 'left' : e.atk.beats[0] === 'left' ? 'right' : 'left', .3); } })],
  ['stars', 'dodging before the arrow', /^Too early! Wait for the arrow/, h => ({ ...pupil(h), event(e) { if (e.type === 'wind' && h.lesson.i === 1) h.lean('left', 0, .1); } })],
  ['stars', 'dodging too late', /^Too late! Go as soon/, h => ({ ...pupil(h), event(e) { if (e.type === 'cue') h.lean(e.atk.beats[0], e.atk.lead + .15); } })],
  ['breathe', 'punching instead of resting', /^No punching! Thumbs off/, h => { const ok = pupil(h); let next = 0; return { ...ok, step() { ok.step(); if (h.lesson.step?.want === 'rest' && h.sim.t > next) { next = h.sim.t + .4; h.punch('jab', 'left'); } } }; }],
  ['breathe', 'dodging far too early', /^Much too early!/, h => ({ ...pupil(h), beep(k) { if (!k && h.lesson.step.want === 'late') h.lean('left', .2, .3); } })],
  ['breathe', 'dodging a bit too early', /a tiny bit later/, h => ({ ...pupil(h), beep(k) { if (k === 1 && h.lesson.step.want === 'late') h.lean('left', .3); } }), 1],
  ['breathe', 'dodging too late', /^Too late! Go right on/, h => ({ ...pupil(h), beep(k) { if (k === 2 && h.lesson.step.want === 'late') h.lean('left', .35); } })],
  ['breathe', 'punching instead of dodging', /^No punching now! Only dodge/, h => { const ok = pupil(h); let next = 0; return { ...ok, beep() {}, step() { ok.step(); if (h.lesson.step?.want === 'late' && h.sim.t > next) { next = h.sim.t + .3; h.punch('jab', 'left'); } } }; }],
  ['breathe', 'never resting', /^Tired/, h => { const ok = pupil(h, { rest: false, gap: .25 }); return ok; }],
]) for (const how of WAYS) {
  if (!how[0] && /Thumbs/.test(hint.source)) continue; let left = 2; const r = skill(id, h => { const ok = pupil(h), bad = act(h), who = () => left > 0 ? bad : ok; let seen = 0; return { step() { if (h.lesson.rev !== seen) { seen = h.lesson.rev; if (left && hint.test(h.lesson.step?.sub)) left--; } who().step?.(); }, beep: k => who().beep?.(k), event: e => who().event?.(e) }; }, how, 120); assert.equal(left, 0, `${id}, ${name}: ${[...new Set(r.said)]}`);
}
{ // only a late dodge earns the gift, however often it goes wrong; the slow motion helps, and then it has to work without
  const early = skill('breathe', h => ({ ...pupil(h), beep(k) { if (k === 1 && h.lesson.step.want === 'late') h.lean('left', .3); } }), WAYS[0], 60, true); assert.equal(early.lesson.i, 2); assert.equal(early.lesson.gifts, 0); assert.ok(early.lesson.aid);
  let n = 0; const c = skill('breathe', h => ({ ...pupil(h), beep(k) { if (k === 2 && h.lesson.step.want === 'late') n < 2 ? h.lean('left', 0, 0, n++) : h.lean('left', .1); } })); assert.equal(c.lesson.gifts, 2); assert.ok(c.said.includes('Yes! Now at full speed'));
}
{ // while seeing stars the rules lock the big moves: the lesson says so, praises none and asks for none
  const s = SKILLS.stars.make(true, true); assert.match(s.steps[1].sub, /no big moves/); if (/'locked'/.test(Sim.toString())) { const r = skill('stars', h => { const ok = pupil(h, { react: .3 }); let n = 0; return { ...ok, event(e) { if (e.type === 'cue' && h.lesson.i === 1 && n < 2) { n++; h.lean(e.atk.beats[0], e.atk.lead - .1); return; } if (e.type === 'dodge' && h.lesson.i === 1 && n < 3) { h.punch('hook', e.dir === 'left' ? 'right' : 'left', .2); return; } ok.event(e); } }; }); assert.equal(r.sim.combos, 0); assert.ok(r.hints.some(t => /No big moves/.test(t)), r.hints); }
}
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
  const wham = new Spar('chef', 2); let ups = 0; const w = play(wham, { foe: 'chef', drill: { k: 2 } }, h => { const ok = good.read(h); return { event(e) { if (e.type === 'cue' && e.atk.kind === 'hook') { ups++; h.lean('duck', e.atk.lead - .08); h.punch('upper', 'left', e.atk.lead - .05); return; } ok.event(e); } }; }); assert.ok(ups > 3); assert.equal(w.sim.combos, 0, 'here he always gets to finish'); assert.equal(w.sim.reads, NEED + 1, 'mastered means danced through, every time');
  for (const [name, brain] of [['nothing', () => ({})], ['leaning one way', h => ({ event(e) { if (e.type === 'wind') h.lean('left', 0, 3); } })], ['punching', drum(['jab', 'upper'], .2)], ['ducking all the time', h => ({ event(e) { if (e.type === 'cue') h.lean('duck', .2); } })]]) { const l = new Spar('chef', 0), r = play(l, { foe: 'chef', drill: { k: 0 } }, brain, 40, true); assert.equal(l.i, 0, name); assert.equal(r.sim.reads, 0); }
  { const l = new Spar('chef', 0), from = []; let hurt = 0, n = 0; play(l, { foe: 'chef', drill: { k: 0 } }, h => { const ok = good.read(h); return { event(e) { if (e.type === 'hurt') hurt = h.sim.t; if (e.type === 'call') { if (hurt) from.push(h.sim.t - hurt); hurt = 0; n++; } if (n > 3) ok.event(e); } }; }); assert.ok(from.length >= 3 && from.every(x => x > 1.6), `time to breathe after a hit: ${from}`); }
  const tune = new Spar('orbit', 2), gaps = []; play(tune, { foe: 'orbit', drill: { k: 2 } }, h => { const ok = good.read(h); return { event(e) { ok.event(e); if (e.type === 'wind' && h.sim.foe.combo?.i === 0) gaps.push(h.sim.foe.combo.beats.map(b => b.at)); } }; }); const shape = a => a.slice(1).map((x, i) => (x - a[i]) / (a.at(-1) - a[0])), want = shape(tune.marks.map(m => m.at)); assert.ok(gaps.length >= 4 && gaps[0].at(-1) > gaps[1].at(-1) * 1.1); for (const g of gaps) shape(g).forEach((x, i) => assert.ok(Math.abs(x - want[i]) < .001)); // slow or fast, the tune keeps its shape
  const feint = new Spar('magic', 1); assert.ok(feint.marks.filter(m => m.icon === 'trick').length === 2 && /trick/.test(feint.steps[0].go));
}
{ // the first lesson ends with a word about the gym, and its words follow when the phone turns out to have no tilt sensor
  const t = new Tutorial(true, true); assert.match(t.steps.at(-1).sub, /Tutorials/); t.i = 4; t.speak(true, false); assert.equal(t.step.say, 'SWIPE THE BOTTOM STRIP'); assert.equal(t.i, 4);
}
// ---- the right moment: what the result page offers after a lost fight, and where its button leads
{
  const kept = {}, store = { get: (k, d) => kept[k] === undefined ? d : JSON.parse(JSON.stringify(kept[k])), set(k, v) { kept[k] = v; } }; let started = null;
  const g = { store, lesson: null, state: 'play', touch: true, sim: { round: 1, t: 0 }, byTouch: () => false, fight: async o => { started = o; } }, learned = (...l) => { kept.gym = { ...kept.gym, learned: l }; };
  const fight = (...ev) => { g.sim = { round: 1, t: 0 }; gym.show({ type: 'enter', name: 'chef' }, g); for (const [t, e] of ev) { g.sim.t = t; gym.show(e, g); } return gym.tip(g); };
  const call = { type: 'call', foe: 'chef', k: 2, name: 'HOT POTATO' }, combo = { type: 'hurt', atk: { combo: true } }, plain = { type: 'hurt', atk: {} }, counter = { type: 'hurt', atk: { counter: true } }, miss = { type: 'miss' };
  assert.equal(fight([1, plain]), null); assert.match(gym.nudge(g), /big moves/); assert.deepEqual(fight([1, call], [2, combo]), { foe: 'chef', k: 2, name: 'HOT POTATO' });
  let t = fight([1, counter], [5, call], [6, combo]); assert.equal(t.learn, 'payback'); assert.equal('Practise ' + t.name, 'Practise hitting back'); assert.match(gym.nudge(g), /counter/); assert.equal(t.foe, undefined);
  gym.openGym(g, t); assert.equal(started.lesson.id, 'payback'); assert.ok(started.sim.safe && !started.sim.breath); // straight into the lesson, without a stop in the gym
  t = fight([1, counter], [4, { type: 'hurt', atk: {}, woozy: true }], [4, { type: 'dead', woozy: true }]); assert.equal(t.learn, 'stars', 'knocked out while seeing stars'); assert.equal('Practise ' + t.name, 'Practise seeing stars'); assert.match(gym.nudge(g), /stars/); gym.openGym(g, t); assert.equal(started.lesson.id, 'stars'); assert.ok(started.sim.stars); learned('stars'); assert.equal(gym.tip(g).learn, 'payback');
  for (const id of ['breathe', 'payback', 'stars', 'pumped', 'gut', 'onetwo', 'spin', 'launch']) { gym.openGym(g, { learn: id }); assert.equal(started.lesson.id, id); assert.equal(started.sim.foe, 'chef'); assert.ok(started.sim.safe); } assert.deepEqual(started.lesson.asks, undefined); gym.openGym(g, { learn: 'pumped' }); assert.equal(started.sim.pump, true); assert.deepEqual(started.lesson.crew, ['chef']); gym.openGym(g, { learn: 'first' }); assert.ok(started.lesson instanceof Tutorial); learned();
  assert.equal(fight([1, miss], [2, miss]), null, 'two misses are bad luck'); assert.equal(fight([1, miss], [70, miss], [140, miss]), null, 'and so is one a minute');
  t = fight([1, miss], [9, miss], [30, miss], [400, plain]); assert.equal(t.learn, 'breathe'); assert.equal('Practise ' + t.name, 'Practise your breathing'); assert.match(gym.nudge(g), /breath/); gym.openGym(g, t); assert.equal(started.lesson.id, 'breathe'); assert.equal(started.sim.breath, true);
  assert.equal(fight([1, miss], [2, miss], [3, miss], [9, counter]).learn, 'payback', 'losing a heart comes first'); learned('payback'); assert.equal(gym.tip(g).learn, 'breathe', 'then the other one');
  learned('payback', 'breathe'); assert.equal(fight([1, counter], [2, miss], [3, miss], [4, miss], [5, call], [6, combo]).name, 'HOT POTATO', 'nobody is sent to a lesson twice'); assert.equal(gym.nudge(g), ''); kept.gym.got = ['chef:2']; assert.equal(gym.tip(g), null);
  learned(); fight(); g.lesson = {}; gym.show(counter, g); assert.equal(gym.tip(g), null, 'what happens in a lesson does not count'); for (const s of Object.values(SKILLS)) assert.ok(('Practise ' + s.drill).length <= 26);
}
console.log('gym ok');
