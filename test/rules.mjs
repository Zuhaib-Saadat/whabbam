import assert from 'node:assert/strict';
import { MODES, LADDER, starsFor } from '../public/src/modes.js';
import { FOES } from '../public/src/foes.js';
import { Sim, STEP, WOOZY, PUMP, GEAR, gearOf, PTS, PUNCH, HP, SPECIAL, BUFFS, METER, COMBOS, BEAT, JUGGLE, READ, MIN_GAP, ARMOR, BREATH, COUNTER, DODGE, CALL, beats } from '../public/src/sim.js';
const run = (s, secs, inp = {}) => { for (let i = 0; i < Math.round(secs / STEP); i++) s.step(STEP, typeof inp === 'function' ? inp(s) : inp); };
const ready = () => { const s = new Sim(3); run(s, 1.35); assert.equal(s.foe.state, 'idle'); s.foe.wait = 99; s.calm = 1e9; /* no counters by chance */ s.events = []; return s; };
const hit = (s, kind, hand = 'left') => { s.step(STEP, { punch: { kind, hand } }); run(s, .45); };
const got = (s, type) => s.events.filter(e => e.type === type);
const attack = (s, a) => { s.wind({ hand: 'left', wind: .9, ...a }); };

{ // guards: high is opened by body blows, low by everything else
  for (const [guard, ok] of [['high', ['body']], ['low', ['jab', 'hook', 'upper']]]) for (const kind of ['jab', 'body', 'hook', 'upper']) {
    const s = ready(); s.foe.guard = guard; hit(s, kind);
    assert.equal(got(s, 'hit').length, ok.includes(kind) ? 1 : 0, guard + ' ' + kind); assert.equal(s.score, ok.includes(kind) ? PUNCH[kind].pts : 0); assert.equal(s.chain, ok.includes(kind) ? 1 : 0);
  }
}
for (const calm of [0, 5]) { // three blocked punches in a row always bring an answer, but only a real counter, which pays, when the last one is long enough ago
  const s = ready(); s.foe.guard = 'high'; for (let i = 0; i < 2; i++) hit(s, 'jab'); assert.equal(s.foe.state, 'idle'); s.calm = calm; s.foe.d = { ...s.foe.d, counter: { ...s.foe.d.counter, often: 0 } }; s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(s, .1); assert.equal(s.foe.state, 'wind'); assert.equal(!!s.foe.atk.counter, !calm); assert.equal(got(s, 'evade').length, calm ? 0 : 1); assert.equal(got(s, 'block').length, calm ? 3 : 2);
}
{ // the multiplier rises every 4, points use it, and a hit resets the streak and costs a heart but no points
  const s = ready(); s.chain = 3; s.foe.guard = 'low'; hit(s, 'jab'); assert.equal(s.score, 50); assert.equal(s.mult, 2); assert.equal(got(s, 'multUp').length, 1);
  hit(s, 'jab'); assert.equal(s.score, 150); attack(s, { kind: 'straight' }); run(s, 1.3); assert.equal(s.chain, 0); assert.equal(s.p.hp, HP - 1); assert.equal(s.score, 150); assert.equal(s.mult, 1);
  s.chain = 500; assert.equal(s.mult, 10); assert.equal(s.heat, 5);
}
// what beats what
for (const kind of ['straight', 'hook', 'upper', 'overhead', 'kick']) for (const hand of ['left', 'right']) for (const lean of ['left', 'right', 'duck']) {
  const s = ready(); attack(s, { kind, hand }); const a = s.foe.atk; run(s, a.T); run(s, .3, { lean });
  const want = kind === 'hook' ? lean === 'duck' : kind === 'upper' || kind === 'kick' ? lean !== 'duck' : kind === 'overhead' ? lean === hand : true;
  assert.equal(got(s, 'dodge').length, want ? 1 : 0, [kind, hand, lean].join(' ')); assert.equal(s.p.hp, want ? HP : HP - 1); assert.equal(beats(a).includes(lean), want);
}
{ // late leans are perfect and make the counter worth double; early ones are plain; a lean held too long does not protect
  const at = before => { const s = ready(); attack(s, { kind: 'straight', wind: 1.2 }); const T = s.foe.atk.T + .13; run(s, T - before); run(s, before + .12, { lean: 'left' }); return s; };
  let s = at(.1); assert.equal(got(s, 'dodge')[0].perfect, true); assert.equal(s.score, PTS.perfect); s.foe.wait = 99; hit(s, 'upper'); assert.equal(got(s, 'hit')[0].pts, 300);
  s = at(-.03); assert.equal(got(s, 'dodge')[0]?.perfect, true, 'a lean just after the glove lands is forgiven');
  s = at(.4); assert.equal(got(s, 'dodge')[0].perfect, false); assert.equal(s.score, PTS.dodge);
  s = at(.95); assert.equal(s.p.hp, HP - 1);
}
for (const setup of [() => {}, s => { s.p.buff = { kind: 'eyes', t: 99 }; }, s => { s.opts.safe = true; }]) for (const now of [0, .2]) { // obeying the arrow at once, or a little later, always works
  const s = ready(); setup(s); attack(s, { kind: 'hook', wind: 1.4 }); while (!got(s, 'cue').length) s.step(STEP); run(s, now); run(s, 1.2, { lean: 'duck' }); assert.equal(got(s, 'dodge').length, 1); assert.equal(s.p.hp, HP);
}
for (const flick of [.05, .2]) for (const eyes of [0, 1]) { // a quick flick is enough when it answers the arrow, but not before it, and not in the wrong direction
  const go = (wait, lean) => { const s = ready(); if (eyes) s.p.buff = { kind: 'eyes', t: 99 }; attack(s, { kind: 'overhead', hand: 'left', wind: 1.5 }); if (wait >= 0) { while (!got(s, 'cue').length) s.step(STEP); run(s, wait); } run(s, flick, { lean }); run(s, 2.6); return s.taken; };
  assert.deepEqual([go(.02, 'left'), go(.3, 'left'), go(.3, 'right'), go(-1, 'left')], [0, 0, 1, 1]);
}
{ // dizzy after enough clean hits, then a knockout, then the next opponent; the streak carries over
  const s = ready(); let dizzy = 0; for (let i = 0; i < 80 && s.foe.state !== 'ko'; i++) { s.foe.guard = 'low'; if (s.foe.state === 'idle') s.foe.wait = 1e9; hit(s, 'hook'); dizzy ||= s.foe.state === 'dizzy'; }
  assert.ok(dizzy); assert.equal(s.kos, 1); const chain = s.chain; assert.ok(got(s, 'ko')[0].pts >= PTS.ko); run(s, 3); assert.equal(s.round, 2); assert.equal(s.foe.state, 'enter'); assert.equal(s.chain, chain); assert.notEqual(s.foe.name, 'chef');
}
{ // out of hearts
  const s = new Sim(5); run(s, 60); assert.ok(s.p.dead); assert.equal(got(s, 'hurt').length, HP); assert.equal(got(s, 'dead').length, 1);
}
{ // quick taps are remembered: ten taps, one every 0.17 s, are ten punches
  const s = ready(); s.foe.guard = 'low'; let n = 0; for (let i = 0; i < 10; i++) { s.foe.state = 'dizzy'; s.foe.t = 0; s.foe.hp = 30; s.step(STEP, { punch: { kind: 'jab', hand: i % 2 ? 'left' : 'right' } }); run(s, .17 - STEP); } run(s, .3); n = got(s, 'hit').length; assert.equal(n, 10);
}
{ // specials need a full meter and a full wind-up
  const s = ready(); run(s, .7, { hold: true }); assert.equal(s.p.charge, null, 'nothing to wind up yet');
  s.p.meter = 1; run(s, .3, { hold: true }); assert.ok(s.p.charge); s.step(STEP, { release: 'haymaker' }); assert.equal(s.p.special, null, 'too early'); assert.equal(s.p.meter, 1, 'and costs nothing');
  for (const kind of Object.keys(SPECIAL)) {
    const s = ready(), d = SPECIAL[kind]; s.foe.hp = s.foe.max = 200; s.foe.guard = 'high'; s.p.meter = 1; run(s, METER.WIND + .05, { hold: true }); assert.equal(got(s, 'charged').length, 1); s.wind({ kind: 'straight', hand: 'left', wind: .3 }); s.step(STEP, { release: kind }); assert.equal(s.foe.state, 'stun', 'it stops his attack'); run(s, d.len);
    assert.equal(got(s, 'hit').length, d.hits.length); assert.ok(Math.abs(200 - s.foe.hp - d.dmg * d.hits.length) < 1e-6); assert.equal(s.chain, d.hits.length); assert.ok(s.p.meter < .02); assert.equal(s.p.hp, HP); assert.equal(s.foe.state === 'dizzy', !!d.dizzy);
  }
}
{ // being hit during the wind-up costs half the meter; the meter fills by itself and with hits
  const s = ready(); s.p.meter = 1; attack(s, { kind: 'straight', wind: .72 }); run(s, 1.1, { hold: true }); assert.equal(s.p.hp, HP - 1); assert.ok(s.p.meter >= .5 && s.p.meter < .52); assert.equal(s.p.charge, null);
  const q = ready(); q.p.meter = 0; run(q, 5); assert.ok(Math.abs(q.p.meter - 5 / METER.FILL) < .01); q.foe.guard = 'low'; const m = q.p.meter; hit(q, 'upper'); assert.ok(q.p.meter > m + METER.upper);
}
{ // every tenth in a row brings a heart when hurt, or else a power, never the same one twice running
  const s = ready(); s.chain = 9; s.p.hp = 3; s.foe.guard = 'low'; hit(s, 'jab'); assert.equal(got(s, 'item')[0].kind, 'heart'); run(s, 1); assert.equal(s.p.hp, 4);
  s.p.hp = HP; let last = ''; for (let i = 0; i < 12; i++) { s.chain = 9; s.p.buff = null; s.foe.guard = 'low'; s.foe.hp = s.foe.max; s.foe.state = 'idle'; s.foe.wait = 1e9; s.foe.daze = 0; s.events = []; hit(s, 'jab'); run(s, 1); assert.ok(s.p.buff.kind in BUFFS); assert.notEqual(s.p.buff.kind, last); last = s.p.buff.kind; }
  const buffed = (kind, f) => { const s = ready(); s.p.buff = { kind, t: 9 }; f(s); };
  buffed('iron', s => { s.foe.guard = 'low'; const h = s.foe.hp; hit(s, 'jab'); assert.equal(h - s.foe.hp, 2); }); buffed('gold', s => { s.foe.guard = 'low'; hit(s, 'jab'); assert.equal(s.score, 100); }); buffed('fire', s => { s.foe.guard = 'high'; hit(s, 'jab'); assert.equal(got(s, 'hit').length, 1); });
  buffed('eyes', s => { const slow = s.lead; s.p.buff = null; assert.ok(slow > s.lead * 1.3); }); buffed('iron', s => { run(s, 9.1); assert.equal(s.p.buff, null); assert.equal(got(s, 'buffEnd').length, 1); });
}
{ // tricks: a fake never shows an arrow, and a nap ends early when he is hit enough
  const s = ready(); s.foe.queue = [{ kind: 'straight', hand: 'left', wind: 1, fake: .5 }, { kind: 'hook', hand: 'right', wind: .8 }]; s.foe.wait = 0; run(s, .4); assert.equal(got(s, 'cue').length, 0); run(s, 1.2, { lean: 'duck' }); assert.equal(got(s, 'fake').length, 1); assert.deepEqual(got(s, 'cue').map(e => e.atk.kind), ['hook']);
  const n = ready(); n.foe.queue = [{ kind: 'nap', secs: 5, hits: 3 }, { kind: 'straight', hand: 'left', wind: .7 }]; n.foe.wait = 0; run(n, .1); assert.equal(n.foe.state, 'nap'); for (let i = 0; i < 3; i++) hit(n, 'jab'); assert.equal(got(n, 'wake').length, 1); assert.equal(got(n, 'hit').length, 3);
}
{ // the gauntlet: the boss every fifth round, never the same boxer twice in a row, everybody turns up, the boss gets angry
  const s = new Sim(11), seen = []; for (let i = 0; i < 40; i++) { seen.push(s.foe.name); if (s.foe.d.boss) { const c = s.pace; s.foe.hp = 1; assert.ok(s.pace > c); } s.go('ko'); run(s, 2.85); }
  seen.forEach((n, i) => { assert.equal(n === 'champ', i % 5 === 4, i + n); if (i) assert.notEqual(n, seen[i - 1]); }); assert.equal(new Set(seen).size, 11); assert.equal(seen[0], 'chef');
  const b = new Sim(1, { foe: 'champ' }); run(b, 1.4); b.foe.hp = .1; b.foe.guard = 'low'; b.foe.wait = 99; hit(b, 'jab'); assert.equal(b.bosses, 1); assert.ok(b.score >= PTS.boss);
}
{ // the ladder: every boxer once, the boss last, one fight each, stars for not being hit
  assert.deepEqual([...LADDER].sort(), Object.keys(FOES).sort()); assert.ok(FOES[LADDER.at(-1)].boss); assert.deepEqual([0, 1, 2, 3, 4].map(starsFor), [3, 2, 2, 1, 1]);
  const s = new Sim(2, { mode: MODES.ladder, rung: 6 }); assert.equal(s.foe.name, LADDER[6]); run(s, 1.4); s.foe.wait = 99; attack(s, { kind: 'hook' }); run(s, 1.3); assert.equal(s.taken, 1); s.foe.hp = .1; s.go('idle', { wait: 99, guard: 'low' }); hit(s, 'jab'); run(s, 3); assert.ok(s.won); assert.equal(got(s, 'won').length, 1); assert.equal(s.round, 1); const t = s.score; run(s, 1, { punch: { kind: 'jab', hand: 'left' } }); assert.equal(s.score, t);
  assert.ok(new Sim(1, { mode: MODES.ladder, rung: 9 }).pace > new Sim(1, { mode: MODES.ladder, rung: 0 }).pace);
}
{ // the rush: the clock only runs while fighting, a hit costs 3 seconds, a knockout adds 5, hearts do not matter
  const s = new Sim(2, { mode: MODES.rush }); run(s, 1.2); assert.equal(s.clock, 60); run(s, .2); const c = s.clock; assert.ok(c < 60 && c > 59.7); s.foe.wait = 99; attack(s, { kind: 'hook', wind: .8 }); const T = s.t; while (!s.taken) s.step(STEP); assert.ok(Math.abs(c - (s.t - T) - 3 - s.clock) < .02); assert.equal(s.p.hp, 5);
  s.go('idle', { wait: 99, guard: 'low' }); s.foe.hp = .1; const k = s.clock; run(s, .5); hit(s, 'jab'); assert.ok(s.clock > k + 4); run(s, 2); assert.equal(s.round, 2);
  const lazy = new Sim(3, { mode: MODES.rush }); run(lazy, 90); assert.ok(lazy.timeUp); assert.equal(lazy.clock, 0); assert.equal(got(lazy, 'timeUp').length, 1); assert.ok(lazy.t > 30); assert.equal(lazy.p.dead, false); assert.ok(got(lazy, 'tick').length > 0);
}
// ---- manoeuvres
const row = (s, list, gap) => { list.forEach(([kind, hand], i) => { s.step(STEP, { punch: { kind, hand } }); run(s, (i === list.length - 1 ? .3 : gap) - STEP); }); }, big = guard => { const s = ready(); s.foe.hp = s.foe.max = 500; s.foe.guard = guard; return s; };
const GUT = [['body', 'left'], ['body', 'left'], ['jab', 'right'], ['body', 'right']], ONE = [['jab', 'left'], ['jab', 'right'], ['upper', 'left']];
{ // the two rows work on the beat, and only there: mashing and dawdling both fail
  for (const [id, list, guard] of [['gut', GUT, 'high'], ['onetwo', ONE, 'low']]) {
    for (const gap of [.4, .5, .64]) { const s = big(guard); row(s, list, gap); assert.equal(got(s, 'combo')[0]?.id, id, id + gap); assert.equal(s.foe.state, 'stun'); assert.ok(s.foe.len >= 2 && s.foe.len <= 3); assert.equal(got(s, 'block').length, 0); run(s, s.foe.len - .5); assert.equal(s.foe.state, 'stun'); }
    for (const gap of [.1, .27, .34, .72]) { const s = big(guard); row(s, list, gap); assert.equal(got(s, 'combo').length, 0, id + gap); }
  }
  const same = big('low'); row(same, [['jab', 'left'], ['jab', 'left'], ['upper', 'left']], .5); assert.equal(got(same, 'combo').length, 0, 'one-two needs both hands');
  const again = big('high'); row(again, GUT, .5); row(again, GUT, .5); assert.deepEqual(got(again, 'combo').map(e => e.stun > 0), [true, false], 'no stunning him for ever'); assert.ok(got(again, 'combo')[1].pts < COMBOS.gut.pts * again.mult, 'and it pays less'); const left = again.foe.len - again.foe.t; assert.ok(left < 1.5);
}
{ // the Gut Buster needs the jab in third place; his hands follow the blows, so that his guard shows when it is due
  const s = big('high'); s.step(STEP, { punch: { kind: 'body', hand: 'left' } }); run(s, .5 - STEP); assert.equal(s.foe.guard, 'high'); s.step(STEP, { punch: { kind: 'body', hand: 'left' } }); run(s, .5 - STEP); assert.equal(s.foe.guard, 'low'); s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(s, .5 - STEP); assert.equal(s.foe.guard, 'high'); hit(s, 'body'); assert.equal(got(s, 'combo')[0].id, 'gut'); assert.equal(got(s, 'combo')[0].armor, false);
  const old = big('high'); row(old, [['body', 'left'], ['body', 'left'], ['body', 'left'], ['body', 'left']], .5); assert.equal(got(old, 'combo').length, 0, 'four body blows are not enough');
}
{ // whatever moment of whichever combo it lands in, it never stops him: only a WHABBAM! does
  let n = 0; for (const foe of Object.keys(FOES)) for (const k of (FOES[foe].combos || []).keys()) for (let from = 0; from < 3; from += .25) { const s = new Sim(7, { foe, drill: { k } }); let t0 = null, hits = 0, lean = null, till = 0, done = false; while (s.t < 30 && !done) { const a = s.foe.atk, was = s.foe.combo; if (a?.cued && !a.fake) { lean = a.beats[0]; till = s.t + .25; } const inp = { lean: s.t < till ? lean : null };
    if (t0 !== null && s.t >= t0 + from + hits * .5 && !s.p.punch) { inp.punch = { kind: COMBOS.gut.seq[hits++ % 4], hand: 'left' }; } s.step(STEP, inp); const now = s.events.splice(0); done = now.some(e => e.type === 'read' || e.type === 'hurt'); for (const e of now) { if (e.type === 'call') t0 ??= s.t; if (e.type === 'combo' && was) { n++; assert.equal(e.id, 'gut'); assert.equal(e.armor, true); assert.equal(e.stun, 0); assert.ok(s.foe.combo === was || done, foe + k + ': the combo goes on'); } } assert.ok(!was || s.foe.combo || done, foe + k); } }
  assert.ok(n > 60, 'only ' + n + ' landed in a combo');
}
const dodged = (kind, lean, before) => { const s = big('low'); attack(s, { kind, hand: 'left', wind: 1.2 }); const T = s.foe.atk.T + .13; run(s, T - before, {}); while (!got(s, 'dodge').length && s.t < 9) s.step(STEP, { lean }); return s; };
{ // slip at the last moment, then hook the way you are turning: the turnaround. After an ordinary slip, the other way, or too late, it is an ordinary hook
  for (const [dir, hand] of [['left', 'right'], ['right', 'left']]) { const s = dodged('upper', dir, .1); assert.equal(got(s, 'dodge')[0].perfect, true); run(s, .2); s.step(STEP, { punch: { kind: 'hook', hand } }); run(s, .3); assert.equal(got(s, 'combo')[0].id, 'spin'); assert.equal(s.foe.why, 'spin'); assert.ok(s.foe.len >= 2 && s.foe.len <= 3);
    const w = dodged('upper', dir, .1); run(w, .2); hit(w, 'hook', dir); assert.equal(got(w, 'combo').length, 0); const late = dodged('upper', dir, .1); run(late, .6); hit(late, 'hook', hand); assert.equal(got(late, 'combo').length, 0);
    for (const kind of ['upper', 'kick', 'straight', 'overhead']) for (const before of [.24, .3, .5]) for (const wait of [0, .1, .4]) { const s = big('low'); attack(s, { kind, hand: dir, wind: 1.2 }); run(s, s.foe.atk.T + .13 - before); while (!got(s, 'dodge').length && s.t < 9) s.step(STEP, { lean: dir }); assert.equal(got(s, 'dodge')[0].perfect, false); assert.equal(s.p.opening, null, 'a normal slip opens nothing'); run(s, wait); s.step(STEP, { punch: { kind: 'hook', hand } }); run(s, .5); assert.equal(got(s, 'combo').length, 0); } }
}
const launch = () => { const s = dodged('hook', 'duck', .1); run(s, .1); s.step(STEP, { punch: { kind: 'upper', hand: 'right' } }); while (s.foe.state !== 'air' && s.t < 9) s.step(STEP); return s; };
{ // the first and the last instant of NOW! count in every flight, for every punch
  for (const kind of ['jab', 'body', 'hook', 'upper']) for (const edge of ['first', 'last']) { const s = launch(); s.foe.hp = 5000; for (let n = 0; n < 4; n++) { while (!s.prompt.open) s.step(STEP); if (edge === 'last') while ((s.foe.t + 1.01 * STEP) / s.foe.air.T <= s.foe.air.zone[1]) s.step(STEP); s.step(STEP, { punch: { kind, hand: 'left' } }); run(s, .17); assert.equal(got(s, 'juggle').length, n + 1, kind + edge + n); } }
}
{ // Whabbam: only a perfect duck and a prompt uppercut send him up
  const s = launch(); assert.equal(got(s, 'combo')[0].id, 'launch'); assert.equal(s.launches, 1);
  const slow = dodged('hook', 'duck', .4); run(slow, .1); hit(slow, 'upper'); assert.equal(slow.launches, 0, 'the duck was not perfect'); const late = dodged('hook', 'duck', .1); run(late, .7); hit(late, 'upper'); assert.equal(late.launches, 0);
  // four well-timed punches keep him up, each with less time than the one before, the fourth slams him down, and there is no fifth
  const chain = s.chain, { wide } = JUGGLE; assert.equal(JUGGLE.flights.length, 4); assert.equal(wide.length, 4); wide.forEach((w, i) => assert.ok(w > .06 && (!i || w < wide[i - 1] * .85), 'range ' + i + ': ' + w)); for (let n = 0; n < 4; n++) { assert.equal(s.foe.state, 'air'); assert.equal(s.foe.air.n, n); const T = s.foe.air.T; assert.ok(s.prompt.id === 'juggle' && !s.prompt.open); while (s.prompt.wait) s.step(STEP); assert.ok(s.prompt.open && s.foe.t < T); s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(s, .1); }
  assert.deepEqual(got(s, 'juggle').map(e => e.last), [false, false, false, true]); assert.equal(s.foe.state, 'down'); assert.equal(s.chain, chain + 4); hit(s, 'jab'); assert.equal(got(s, 'juggle').length, 4); run(s, 1.6); assert.equal(s.foe.state, 'idle');
  // too early drops him, waiting too long lands him, and mashing never works
  const early = launch(); while (early.foe.t < .5) early.step(STEP); hit(early, 'jab'); assert.equal(got(early, 'drop')[0].early, true); run(early, .5, { }); assert.equal(got(early, 'juggle').length, 0);
  const never = launch(); run(never, 1.3); assert.equal(got(never, 'drop')[0].early, false); assert.equal(never.foe.state, 'down');
  const mash = launch(); for (let i = 0; i < 12; i++) { mash.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(mash, .15); } assert.equal(got(mash, 'juggle').length, 0);
  const last = launch(); last.foe.hp = 1; while (last.prompt.wait) last.step(STEP); hit(last, 'hook'); assert.equal(last.foe.state, 'ko');
}
{ // every boxer has a few combos of his own; no two share a name or a rhythm, and all can be followed
  const tunes = new Set(), names = new Set(); let n = 0;
  for (const [who, d] of Object.entries(FOES)) { assert.ok(d.combos.length >= 3, who); for (const c of d.combos) { n++; names.add(c.name); tunes.add(c.beats.map(b => b.gap + (b.fake ? '?' : '')).join()); assert.ok(c.beats.length >= 3 && c.beats.length <= 6 && c.name.length <= 17); c.beats.slice(1).forEach((b, i) => assert.ok(b.gap >= (b.kind === c.beats[i].kind && b.kind === 'hook' ? .65 : .55), c.name)); assert.ok(!c.beats.at(-1).fake); } }
  assert.equal(names.size, n); assert.equal(tunes.size, n, 'two combos have the same rhythm');
}
for (const foe of Object.keys(FOES)) FOES[foe].combos.forEach((c, k) => { // the punches land on their moments, and dodging them all wears him out
  const s = new Sim(3, { foe, drill: { k } }); let at = [], plan = null; while (!got(s, 'read').length && s.t < 14) { const f = s.foe, a = f.atk, due = f.state === 'strike' || f.state === 'wind' && !a.fake && a.T - f.t < .1; s.step(STEP, { lean: due ? a.beats[0] : null }); if (got(s, 'dodge').length > at.length) at.push(s.t); }
  assert.equal(got(s, 'hurt').length, 0, c.name); assert.equal(at.length, c.beats.filter(b => !b.fake).length); const gaps = []; let sum = 0; c.beats.forEach((b, i) => { sum += i ? b.gap / .8 : 0; if (!b.fake) { gaps.push(sum); } }); at.forEach((t, i) => assert.ok(Math.abs(t - at[0] - (gaps[i] - gaps[0])) < .04, c.name + ' beat ' + i)); assert.equal(s.foe.why, 'tired'); assert.equal(s.reads, 1);
});
{ // combos turn up now and then, not all the time; being hit ends one
  let calls = 0, winds = 0; for (let i = 1; i < 30; i++) { const s = new Sim(i); while (s.t < 40 && !s.p.dead) { s.p.hp = 5; s.foe.hp = s.foe.max; s.step(STEP); } calls += got(s, 'call').length; winds += got(s, 'wind').filter(e => !e.atk.combo).length; } assert.ok(calls / winds > .15 && calls / winds < .5, calls + '/' + winds);
  const s = new Sim(3, { foe: 'chef', drill: { k: 0 } }); while (!got(s, 'hurt').length) s.step(STEP); assert.equal(s.foe.combo, null); assert.equal(s.foe.state, 'gloat'); assert.equal(s.taken, 1);
}
{ // a row that lands while he is too tough to be stunned must not lose the rest of what he is doing
  const s = big('high'); s.foe.tough = 9; s.p.flow = { id: 'gut', seq: ['body', 'body', 'jab'], at: s.t - .4, hand: 'left' }; s.foe.queue = [{ kind: 'straight', hand: 'left', wind: 1, fake: .5 }, { kind: 'hook', hand: 'right', wind: .8 }]; s.foe.wait = 0; s.step(STEP); assert.ok(s.foe.atk.fake); s.step(STEP, { punch: { kind: 'body', hand: 'right' } }); run(s, .7); assert.equal(got(s, 'combo')[0].stun, 0); assert.equal(got(s, 'fake').length, 1); assert.equal(s.foe.atk.kind, 'hook');
}
const drill = (foe, k, more = {}) => new Sim(3, { foe, drill: { k }, ...more }), due = s => { const f = s.foe, a = f.atk; return a && !a.fake && (f.state === 'strike' || f.state === 'wind' && a.T - f.t < .04) ? a.beats[0] : null; }; // a perfect dodge
const until = (s, type, inp = () => ({}), max = 20) => { const n = got(s, type).length; while (got(s, type).length === n && s.t < max) s.step(STEP, inp(s)); return got(s, type).at(-1); };
const seek = want => { for (const foe of Object.keys(FOES)) for (const [k, c] of FOES[foe].combos.entries()) if (want(c.beats)) return [foe, k, c]; throw Error('no such combo'); }, side = b => b.kind === 'overhead' && !b.fake; // the boxers' tunes may change, these tests should not care
{ // while he is in his rhythm he shrugs punches off: half the harm, no knockout, no dizziness, no stun from a row, no turnaround before the last punch
  const [foe, k, c] = seek(b => side(b[0]) && b.length > 2 && b.every(x => !x.fake)), s = drill(foe, k); until(s, 'call'); s.foe.daze = s.foe.d.dizzyAt - .1; s.foe.hp = s.foe.max = 500; let n = 0, was = s.foe.hp; const e = until(s, 'hit', () => ({ punch: { kind: 'jab', hand: 'left' } })); assert.equal(e.armor, true); assert.ok(Math.abs(was - s.foe.hp - PUNCH.jab.dmg * ARMOR) < 1e-9); assert.equal(s.foe.state, 'call');
  s.p.flow = { id: 'gut', seq: ['body', 'body', 'jab'], at: s.t - .4, hand: 'left' }; s.p.punch = null; const g = until(s, 'combo', () => ({ punch: { kind: 'body', hand: 'left' } })); assert.equal(g.stun, 0); assert.ok(s.foe.combo);
  const one = until(s, 'dodge', s => ({ lean: due(s) })); assert.deepEqual([one.dir, one.combo, one.more], [c.beats[0].hand, true, true]); assert.equal(s.p.opening, null); s.step(STEP, { punch: { kind: 'hook', hand: one.dir === 'left' ? 'right' : 'left' } }); assert.equal(s.p.punch.kind, 'hook'); assert.ok(s.foe.combo);
  while (!got(s, 'read').length && s.t < 20) s.step(STEP, { lean: due(s), punch: n++ % 20 ? null : { kind: 'jab', hand: 'left' } }); const r = got(s, 'read')[0]; assert.ok(r, 'he got to the end of it'); assert.equal(r.pts, READ.pts * c.beats.length * Math.min(10, 1 + Math.floor((r.chain - 1) / 4))); assert.equal(got(s, 'dizzy').length, 0); assert.equal(s.foe.why, 'tired');
  s.events = []; s.p.punch = s.p.next = null; run(s, 1.6); hit(s, 'body'); assert.equal(got(s, 'hit')[0].counter, true, 'while he is tired every hit is a counter');
}
{ const s = drill('chef', 0); until(s, 'call'); s.foe.hp = 1.2; until(s, 'read', s => ({ lean: due(s), punch: { kind: 'jab', hand: 'left' } })); assert.equal(s.foe.why, 'tired'); assert.equal(s.kos, 0); s.p.punch = s.p.next = null; hit(s, 'jab'); assert.equal(s.kos, 1, 'the first punch after it does it'); }
{ // after the last punch the turnaround and the launcher are there again; a WHABBAM! breaks the combo at any point, and after a special he starts the same one over
  const slip = drill(...seek(b => side(b.at(-1))).slice(0, 2)); until(slip, 'read', s => ({ lean: due(s) })); assert.equal(slip.p.opening.id, 'spin'); const duck = drill(...seek(b => b.at(-1).kind === 'hook').slice(0, 2)); until(duck, 'read', s => ({ lean: due(s) })); assert.equal(duck.p.opening.id, 'launch');
  for (const mode of ['gauntlet', 'rush']) { const [foe, k, c] = seek(b => b.slice(0, -1).some(x => x.kind === 'hook' && !x.fake)), s = drill(foe, k, { mode: MODES[mode] }); let d; do d = until(s, 'dodge', s => ({ lean: due(s) })); while (d.dir !== 'duck'); assert.ok(d.more && d.perfect); const clock = s.clock, t = s.t; s.step(STEP, { punch: { kind: 'upper', hand: 'right' } }); assert.equal(s.foe.combo, null); run(s, .2); assert.equal(got(s, 'combo')[0].broke, c.name); assert.equal(s.foe.state, 'air'); if (mode === 'rush') assert.ok(Math.abs(s.clock - clock - MODES.rush.READ + s.t - t) < .02); }
  const s = drill('chef', 0); until(s, 'call'); s.p.meter = 1; run(s, .7, { hold: true }); s.step(STEP, { release: 'haymaker' }); assert.equal(s.foe.combo, null); assert.equal(s.foe.why, 'special');
  const again = new Sim(3, { foe: 'chef' }); again.foe.hp = 500; run(again, 1.4); again.call(1); again.p.meter = 1; run(again, .7, { hold: true }); again.step(STEP, { release: 'haymaker' }); again.events = []; assert.equal(until(again, 'call').k, 1); assert.equal(got(again, 'wind').length, 0); assert.equal(again.foe.again, null);
}
{ // the tune keeps its shape at any speed, gets faster with the level, and no gap is ever too short to follow
  for (const foe of Object.keys(FOES)) FOES[foe].combos.forEach((c, k) => { let slow = 9; for (const [round, chain] of [[1, 0], [6, 12], [25, 40]]) { const s = drill(foe, k); s.round = round; s.chain = chain; s.call(k); const at = s.foe.combo.beats.map(b => b.at), gaps = at.slice(1).map((t, i) => t - at[i]), k0 = gaps[0] / c.beats[1].gap; gaps.forEach((g, i) => { assert.ok(g >= MIN_GAP - 1e-9); assert.ok(Math.abs(g / c.beats[i + 1].gap - k0) < 1e-9, c.name); }); assert.ok(k0 < slow - .05, 'faster'); slow = k0; } });
}
{ // a punch that is already on its way when the dodge is confirmed still counts, but not one from long ago
  const early = (attackKind, lean, before, punch) => { const s = big('low'); attack(s, { kind: attackKind, hand: 'left', wind: 1.2 }); const T = s.t + s.foe.atk.T + .13; while (!got(s, 'dodge').length && s.t < 9) s.step(STEP, { lean: s.t > T - .1 ? lean : null, punch: Math.abs(s.t - T + before) < STEP * .51 ? punch : null }); run(s, .3); return got(s, 'combo')[0]?.id; };
  assert.equal(early('hook', 'duck', .12, { kind: 'upper', hand: 'left' }), 'launch'); assert.equal(early('upper', 'left', .15, { kind: 'hook', hand: 'right' }), 'spin'); assert.equal(early('upper', 'left', .15, { kind: 'hook', hand: 'left' }), undefined); assert.equal(early('upper', 'left', .29, { kind: 'hook', hand: 'right' }), undefined);
}
{ // the display counts down to the best moment, and a punch thrown the whole time it says 'now' works, whichever punch it is
  for (const kind of ['jab', 'body', 'hook', 'upper']) for (const at of ['first', 'last']) { const s = launch(), T = s.foe.air.T; if (at === 'first') while (!s.prompt.open) s.step(STEP); else while (s.foe.t < s.foe.air.zone[1] * T - STEP * 2) s.step(STEP); assert.ok(s.prompt.open); assert.equal(s.prompt.wait > 0, at === 'first'); s.step(STEP, { punch: { kind, hand: 'left' } }); run(s, .16); assert.equal(got(s, 'juggle').length, 1, kind + at); }
  const s = big('high'); hit(s, 'body'); assert.ok(s.prompt.id === 'gut' && s.prompt.n === 1 && s.prompt.open && s.prompt.wait > 0 && s.prompt.wait < .1);
}
{ // hits while he is stunned do not make him dizzy on top; he never flies higher than 1.15 and a knockout remembers the height
  const s = big('high'); row(s, GUT, .5); for (let i = 0; i < 6; i++) hit(s, 'hook'); assert.equal(got(s, 'dizzy').length, 0);
  for (const from of [0, .5, .9, 1.1]) { const s = launch(); s.fly(1, from); assert.ok(Math.abs(s.height - from) < 1e-9); let top = 0; while (s.foe.state === 'air') { top = Math.max(top, s.height); s.step(STEP); } assert.ok(Math.abs(top - 1.15) < .01, from + ' ' + top); }
  const k = launch(); k.foe.hp = 1; while (k.prompt.wait) k.step(STEP); hit(k, 'jab'); assert.ok(k.foe.state === 'ko' && k.foe.from > .5);
}
// ---------------------------------------------------------------- breath
{ // every punch costs some, less while he is helpless, nothing in the air; it comes back after a short rest and with good moves
  for (const kind of ['jab', 'body', 'hook', 'upper']) { const s = ready(); s.p.punch = null; s.step(STEP, { punch: { kind, hand: 'left' } }); assert.ok(Math.abs(1 - s.p.breath - BREATH.cost[kind]) < 1e-9, kind); s.p.breath = .9; s.p.punch = null; s.go('stun', { len: 2 }); s.step(STEP, { punch: { kind, hand: 'left' } }); assert.ok(Math.abs(.9 - s.p.breath - BREATH.cost[kind] * BREATH.helpless) < 1e-9); }
  const s = ready(); s.p.breath = .2; s.p.rested = 0; run(s, BREATH.REST - .02); assert.equal(s.p.breath, .2); run(s, 1.02); assert.ok(Math.abs(s.p.breath - .2 - BREATH.FILL) < .01); run(s, 9); assert.equal(s.p.breath, 1);
  const a = launch(); a.p.breath = .5; a.p.rested = -9; a.step(STEP, { punch: { kind: 'upper', hand: 'left' } }); assert.equal(a.p.breath, .5); const d = dodged('straight', 'left', .3); assert.equal(got(d, 'dodge').length, 1);
  for (const [before, more] of [[.4, BREATH.dodge], [.1, BREATH.perfect]]) { const s = big('low'); attack(s, { kind: 'hook', wind: 1.2 }); run(s, s.foe.atk.T + .13 - before); s.p.breath = .3; s.p.rested = -9; while (!got(s, 'dodge').length) s.step(STEP, { lean: 'duck' }); assert.ok(Math.abs(s.p.breath - .3 - more) < 1e-9, before + ' ' + s.p.breath); }
}
{ // tired punches are slower and can go wide, but only then; a miss keeps the streak and earns nothing
  const time = breath => { const s = big('low'); s.p.breath = breath; s.p.rested = -9; s.step(STEP, { punch: { kind: 'upper', hand: 'left' } }); const t = s.t; while (s.p.punch && s.t < 9) s.step(STEP); return s.t - t; }; assert.ok(Math.abs(time(1) - time(BREATH.LOW + BREATH.cost.upper + .01)) < .02); assert.ok(time(0) > time(1) * 1.3 && time(0) < time(1) * 1.4);
  const wide = breath => { const s = big('low'); s.chain = 9; let n = 0; for (let i = 0; i < 400; i++) { s.p.breath = breath; s.p.rested = -9; s.foe.guard = 'low'; s.foe.guardHits = s.foe.tough = 0; s.foe.tough = 9; s.p.punch = s.p.flow = null; const was = [s.score, s.chain]; s.events = []; hit(s, 'jab'); if (got(s, 'miss').length) { n++; assert.deepEqual([s.score, s.chain], was); } else assert.equal(got(s, 'hit').length, 1); if (s.foe.state !== 'idle') { s.go('idle', { wait: 99, guard: 'low' }); s.foe.daze = 0; } } return n / 400; };
  assert.equal(wide(1), 0); assert.equal(wide(BREATH.MISS + BREATH.cost.jab + .01), 0); const worst = wide(0); assert.ok(worst > .33 && worst < .47, 'misses ' + worst);
}
{ // the big moves never slow down and never miss, however tired
  for (let i = 0; i < 40; i++) { const s = big('high'); s.rand = Math.random; hit(s, 'body'); for (const kind of COMBOS.gut.seq.slice(1)) { s.p.breath = 0; s.p.rested = -9; s.step(STEP, { punch: { kind, hand: 'left' } }); assert.equal(s.p.punch.pace, 1); run(s, .45); } assert.equal(got(s, 'combo').length, 1); assert.equal(got(s, 'miss').length, 0); assert.ok(s.p.breath > BREATH.move * .9); }
  for (let i = 0; i < 20; i++) { const s = dodged('hook', 'duck', .1); s.rand = Math.random; s.p.breath = 0; s.p.rested = -9; run(s, .1); s.step(STEP, { punch: { kind: 'upper', hand: 'right' } }); while (s.foe.state !== 'air' && s.t < 9) s.step(STEP); s.p.breath = 0; for (let n = 0; n < 4; n++) { while (s.prompt.wait) s.step(STEP); s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(s, .1); } assert.equal(got(s, 'juggle').length, 4); }
}
{ // tired and rested are told once each, and in a lesson nobody gets tired
  const s = big('low'); s.p.breath = .31; s.p.rested = 0; s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(s, 4); assert.equal(got(s, 'winded').length, 1); assert.equal(got(s, 'fresh').length, 1);
  const safe = new Sim(3, { safe: true }); run(safe, 1.4); safe.foe.wait = 99; for (let i = 0; i < 40; i++) { safe.step(STEP, { punch: { kind: 'upper', hand: 'left' } }); run(safe, .3); } assert.equal(safe.p.breath, 1); assert.equal(got(safe, 'miss').length, 0);
}
{ // jabbing with one hand on the beat is no row: it gets as tired, as wide and as caught as anything else
  const s = big('low'); s.p.breath = .2; s.p.rested = -9; for (let i = 0; i < 6; i++) { s.p.breath = .2; s.p.rested = -9; s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); assert.ok(s.p.punch.pace < 1, 'jab ' + i); assert.equal(s.p.punch.row, false); run(s, .45); }
  const ok = big('low'); hit(ok, 'jab', 'left'); ok.p.breath = 0; ok.p.rested = -9; ok.step(STEP, { punch: { kind: 'jab', hand: 'right' } }); assert.equal(ok.p.punch.row, true); assert.equal(ok.p.punch.pace, 1);
}
{ // a round won without running empty says so, and the next one starts afresh
  for (const spent of [false, true]) { const s = big('low'); if (spent) { s.p.breath = .1; s.p.rested = 0; run(s, .1); } s.rand = () => .99; s.foe.hp = .1; hit(s, 'upper'); assert.equal(got(s, 'ko')[0].fit, !spent); run(s, 6); assert.equal(s.puffed, false); }
}
{ // it has to be felt: six mixed punches nearly empty the bar, one attack of his does not fill it again, a full rest takes about seven seconds
  const s = big('low'); s.p.breath = 1; for (const kind of ['jab', 'hook', 'upper', 'body', 'jab', 'upper']) { s.go('idle', { wait: 99, guard: 'low' }); s.step(STEP, { punch: { kind, hand: 'left' } }); run(s, PUNCH[kind].len + .02); } assert.ok(s.p.breath <= .25 && s.p.breath > .05, 'left after six: ' + s.p.breath);
  for (const [due, most] of [[.4, .15], [.1, .25]]) { const s = big('low'); s.p.breath = .2; s.p.rested = 0; attack(s, { kind: 'straight', wind: 1.15 }); const T = s.foe.atk.T + .13; s.p.breath = .2; run(s, T - due); run(s, due + .02, { lean: 'left' }); assert.equal(got(s, 'dodge').length, 1); assert.ok(s.p.breath - .2 <= most + .001 && s.p.breath - .2 > .08, 'back after one attack: ' + (s.p.breath - .2)); }
  const r = big('low'); r.p.breath = 0; r.p.rested = 0; let t = 0; while (r.p.breath < 1) { r.foe.wait = 1e9; r.step(STEP); t += STEP; } assert.ok(t > 6.5 && t < 7.5, 'full after ' + t);
}
// ---------------------------------------------------------------- gear
{ // the table: free gloves 40% wide and 35% slower with an empty bar, the best 20% and 15%, in between evenly; anything broken is the free pair
  const same = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, a + ' ' + b); GEAR.acc.forEach((v, i) => same(v, .4 - i * .2 / 3)); GEAR.speed.forEach((v, i) => same(v, .35 - i * .2 / 3)); const free = gearOf();
  for (const g of [null, 0, 'x', [], {}, { acc: 0, speed: 5 }, { acc: 2.5, speed: '4' }, { acc: NaN, speed: -1, kit: 'nope' }, { kit: '__proto__' }, { kit: 'constructor' }, { kit: {} }]) assert.deepEqual(gearOf(g), free); assert.deepEqual(gearOf({ acc: 1, speed: 1, kit: 'none' }), free); assert.deepEqual([free.tank, free.back, free.dodge], [1, 1, 1]);
}
const worn = (gear, breath, more = {}) => { const s = new Sim(3, { gear, ...more }); run(s, 1.35); s.foe.hp = s.foe.max = 500; s.foe.wait = 99; s.calm = 1e9; s.foe.guard = 'low'; s.p.breath = breath; s.p.rested = -99; s.events = []; return s; };
{ // gloves: slower and wide only without breath, by exactly these numbers
  for (let n = 1; n <= 4; n++) { const s = worn({ acc: n, speed: n }, 0); s.step(STEP, { punch: { kind: 'upper', hand: 'left' } }); assert.ok(Math.abs(1 / s.p.punch.pace - 1 - GEAR.speed[n - 1]) < 1e-9); const w = worn({ acc: n, speed: n }, 0); let wide = 0; for (let i = 0; i < 4000; i++) { w.p.breath = 0; w.p.flow = w.p.punch = null; w.start('jab', 'left'); if (w.p.punch.wide) wide++; } assert.ok(Math.abs(wide / 4000 - GEAR.acc[n - 1]) < .03, n + ' wide ' + wide / 4000); }
  // with breath left all gloves box the very same fight, blow for blow, and harm and points are the same whatever he wears
  const fight = gear => { const s = new Sim(9, { gear }), r = []; let next = 0, i = 0; while (s.t < 60) { s.p.hp = 5; const go = s.t > next && s.p.breath > .55; if (go) next = s.t + .4; s.step(STEP, { punch: go ? { kind: ['jab', 'body', 'hook', 'upper'][i++ % 4], hand: 'left' } : null, lean: due(s) }); } assert.ok(i > 40); for (const e of s.events) r.push(e.type + (e.pts || '')); return [r.join(), s.score, s.foe.hp, s.p.breath]; }, first = fight(null); for (const gear of [{ acc: 4, speed: 4, kit: 'none' }, { acc: 2, speed: 3 }, { acc: 1, speed: 1, kit: 'tape' }]) assert.deepEqual(fight(gear), first);
  for (const gear of [null, { acc: 4, speed: 4, kit: 'bottle' }]) { const s = worn(gear, .9); s.step(STEP, { punch: { kind: 'hook', hand: 'left' } }); run(s, .2); assert.deepEqual([got(s, 'hit')[0].pts, Math.round((500 - s.foe.hp) * 1e6) / 1e6], [PUNCH.hook.pts, PUNCH.hook.dmg]); }
}
{ // the corner: a tenth more breath, a tenth faster back, a third more from dodges, a quarter fewer misses
  const spend = kit => { const s = worn({ kit }, .9); s.step(STEP, { punch: { kind: 'upper', hand: 'left' } }); return .9 - s.p.breath; }; assert.ok(Math.abs(spend('bottle') * 1.1 - spend('none')) < 1e-9); assert.equal(spend('towel'), spend('none'));
  const rest = kit => { const s = worn({ kit }, 0); s.p.rested = 0; let t = 0; while (s.p.breath < 1) { s.foe.wait = 1e9; s.step(STEP); t += STEP; } return t; }; assert.ok(Math.abs(rest('none') / rest('towel') - 1.1) < .01); const dodge = kit => { const s = worn({ kit }, .3); attack(s, { kind: 'hook', wind: 1.2 }); while (!got(s, 'dodge').length) s.step(STEP, { lean: s.foe.state === 'strike' ? 'duck' : null }); return s.p.breath - .3; }; assert.ok(Math.abs(dodge('banana') / dodge('none') - 4 / 3) < 1e-6); assert.ok(Math.abs(gearOf({ kit: 'tape' }).wide - .3) < 1e-9);
  // and none of it touches the big moves: they never slow down and never go wide, in the worst gloves and in the best
  for (const gear of [null, { acc: 4, speed: 4, kit: 'tape' }, { acc: 1, speed: 3, kit: 'towel' }]) for (let i = 0; i < 10; i++) { const s = worn(gear, 0); s.rand = Math.random; s.foe.guard = 'high'; s.p.flow = { id: 'gut', seq: ['body', 'body', 'jab'], at: s.t - .45, hand: 'left' }; s.step(STEP, { punch: { kind: 'body', hand: 'right' } }); assert.deepEqual([s.p.punch.pace, s.p.punch.wide], [1, false]); for (const kind of ['spin', 'launch']) { s.p.breath = 0; s.start(kind, 'left'); assert.deepEqual([s.p.punch.pace, s.p.punch.wide], [1, false]); } s.fly(0, 0); s.start('jab', 'left'); assert.deepEqual([s.p.punch.pace, s.p.punch.wide], [1, false]); }
}
// ---------------------------------------------------------------- his counters
for (const foe of Object.keys(FOES)) { // each boxer has one; the evaded punch does nothing, dodging leads to a WHABBAM! with any punch
  const c = FOES[foe].counter; assert.ok(c && ['straight', 'hook', 'upper', 'overhead', 'kick'].includes(c.kind), foe);
  for (const kind of ['jab', 'body', 'hook', 'upper']) for (const early of [0, 1]) { const s = new Sim(5, { foe }); run(s, 1.4); s.foe.hp = s.foe.max = 500; s.foe.wait = 99; s.events = []; s.evade({ kind: 'jab', hand: 'left' }); assert.equal(got(s, 'evade').length, 1); assert.equal(s.score, 0); let cue = 0;
    while (!got(s, 'dodge').length && s.t < 9) { const a = s.foe.atk; if (!cue && got(s, 'cue').length) cue = s.t; const due = a && !a.fake && (early ? a.cued : s.foe.state === 'strike'); s.step(STEP, { lean: due ? a.beats[0] : null }); } assert.equal(s.taken, 0, foe); assert.ok(s.t - cue > .48, foe + ' warning ' + (s.t - cue));
    assert.equal(got(s, 'dodge')[0].counter, true); assert.ok(s.p.opening.any && s.prompt.any && s.prompt.id === 'launch'); run(s, .3); hit(s, kind); const won = got(s, 'combo')[0]; assert.equal(won?.id, 'launch', foe + ' ' + kind); assert.equal(won.payback, true); assert.equal(s.paybacks, 1); assert.equal(s.foe.state, 'air'); }
  const slow = new Sim(5, { foe }); run(slow, 1.4); slow.foe.hp = slow.foe.max = 500; slow.calm = 99; slow.evade({ kind: 'jab', hand: 'left' }); while (!got(slow, 'dodge').length) { const a = slow.foe.atk; slow.step(STEP, { lean: a && a.cued ? a.beats[0] : null }); } run(slow, COUNTER.within + .1); hit(slow, 'upper'); assert.equal(slow.launches, 0, 'too late');
  const hurt = new Sim(5, { foe }); run(hurt, 1.4); hurt.foe.wait = 99; hurt.evade({ kind: 'jab', hand: 'left' }); while (!got(hurt, 'hurt').length && hurt.t < 9) hurt.step(STEP); assert.equal(hurt.taken, 1); assert.equal(hurt.p.opening, null);
}
{ // who has just been hit by one is left alone for a while, longer every time; dodging one takes a step back. In the end that spares beginners
  const s = new Sim(3); run(s, 1.4); s.foe.hp = s.foe.max = 500; let was = 0; for (let i = 0; i < 4; i++) { s.p.hp = 5; s.p.woozy = 0; s.calm = 0; s.foe.wait = 99; s.evade({ kind: 'jab', hand: 'left' }); while (!s.p.woozy) s.step(STEP); assert.ok(s.calm > was + 10, i + ' ' + s.calm); was = s.calm; while (s.foe.state !== 'idle') s.step(STEP); }
  const sore = s.sore; s.p.woozy = 0; s.evade({ kind: 'jab', hand: 'left' }); while (!got(s, 'dodge').length) s.step(STEP, { lean: s.foe.atk?.cued ? s.foe.atk.beats[0] : null }); assert.equal(s.sore, sore - 1);
}
{ // counters come now and then, only from a boxer who is standing there, never two in a row, never into a row on the beat or through Fire Fists
  const often = round => { let n = 0, secs = 0; for (let i = 1; i <= 30; i++) { const s = new Sim(i); s.round = round; s.calm = 5; let last = -99, next = 0, was = 'enter'; while (s.t < 60) { s.p.hp = 5; s.foe.hp = s.foe.max; const go = s.t > next; if (go) next = s.t + .45; was = s.foe.state; const w = s.foe.guard === 'high' ? 'body' : ['jab', 'hook'][Math.floor(s.t) % 2]; s.step(STEP, { punch: go ? { kind: w, hand: 'left' } : null, lean: s.foe.atk?.cued ? s.foe.atk.beats[0] : null }); for (const e of s.events) if (e.type === 'evade') { assert.equal(was, 'idle'); assert.ok(s.t - last > COUNTER.GAP); last = s.t; n++; } s.events = []; } secs += s.t; } return secs / n; }, first = often(1), later = often(10);
  assert.ok(first > 28 && first < 90 && first > later * 1.5, 'the first boxer counters every ' + first); assert.ok(later > 10 && later < 25, 'a later one every ' + later); const always = (more = () => {}) => { const s = big('high'); s.foe.d = { ...s.foe.d, counter: { kind: 'hook', often: 1e9 } }; s.calm = 0; more(s); return s; };
  const f = always(s => { s.p.buff = { kind: 'fire', t: 9 }; }); hit(f, 'body'); assert.equal(got(f, 'evade').length, 0); const g = always(s => { s.p.flow = { id: 'gut', seq: ['body', 'body', 'jab'], at: s.t - .4, hand: 'left' }; }); hit(g, 'body'); assert.equal(got(g, 'combo').length, 1); const h = always(); hit(h, 'body'); assert.equal(got(h, 'evade').length, 1); assert.equal(got(h, 'hit').length, 0);
  const safe = new Sim(3, { safe: true }); run(safe, 1.4); safe.calm = 0; safe.foe.wait = 99; for (let i = 0; i < 60; i++) hit(safe, safe.foe.guard === 'high' ? 'body' : 'jab'); assert.equal(got(safe, 'evade').length, 0);
}
// ---------------------------------------------------------------- pumped, and seeing stars
const struck = (s, counter = false) => { const n = got(s, 'hurt').length; if (counter) s.evade({ kind: 'jab', hand: 'left' }); else attack(s, { kind: 'straight' }); while (got(s, 'hurt').length === n && s.t < 99) s.step(STEP); return got(s, 'hurt').at(-1); }, names = s => s.events.map(e => e.type), floor = s => { s.foe.hp = .1; s.go('idle', { wait: 99, guard: 'low' }); s.p.punch = s.p.next = null; run(s, .5); s.go('idle', { wait: 99, guard: 'low' }); hit(s, 'jab'); assert.equal(s.foe.state, 'ko'); };
const fresh = (opts, seed = 3) => { const s = new Sim(seed, opts); run(s, 1.35); s.foe.wait = 99; s.calm = 1e9; return s; };
{ // three in a row pump him up for the next one; what is left is gone with that one, who does not count
  for (const mode of ['gauntlet', 'rush']) { const s = fresh({ mode: MODES[mode] }); for (let n = 1; n <= 9; n++) { const pumped = n % 4 === 0; assert.equal(s.streak, (n - 1) % 4); assert.equal(s.p.extra, pumped ? 2 : 0, 'round ' + n); assert.equal(got(s, 'pumped').length, pumped ? 1 : 0); if (pumped) assert.ok(names(s).indexOf('pumped') > names(s).indexOf('enter')); s.events = []; floor(s); assert.equal(got(s, 'calmed').length, pumped ? 1 : 0); assert.equal(s.p.extra, 0); assert.equal(s.streak, n % 4); while (s.foe.state !== 'idle') s.step(STEP); s.foe.wait = 99; s.calm = 1e9; } }
  const s = fresh({ mode: MODES.ladder, rung: 4, streak: 3 }); assert.equal(s.p.extra, 2); assert.equal(s.p.hp, 5); assert.deepEqual(got(s, 'pumped')[0].hearts, PUMP.hearts); const one = struck(s); assert.deepEqual([one.extra, one.hp, s.p.extra, s.taken], [true, 5, 1, 1]); assert.deepEqual(got(s, 'spent').map(e => e.left), [1]); struck(s); assert.deepEqual([s.p.hp, s.p.extra], [5, 0]); assert.equal(struck(s).extra, false); assert.equal(s.p.hp, 4); floor(s); assert.equal(s.streak, 0); assert.equal(got(s, 'calmed').length, 1);
  for (const [streak, want] of [[0, 1], [2, 3], [undefined, 1], ['3', 1], [-4, 1], [NaN, 1]]) { const s = fresh({ mode: MODES.ladder, streak }); assert.equal(s.p.extra, 0); floor(s); assert.equal(s.streak, want, String(streak)); } const lost = fresh({ mode: MODES.ladder, streak: 2 }); while (!lost.p.dead) struck(lost); assert.equal(lost.streak, 0); assert.equal(fresh({ mode: MODES.ladder, streak: 99 }).p.extra, 2);
  for (const opts of [{ safe: true }, { foe: 'chef' }, { foe: 'chef', drill: { k: 0 } }]) { const s = fresh({ ...opts, streak: 3 }); assert.deepEqual([s.p.extra, s.streak], [0, 0]); if (!opts.drill) { floor(s); assert.equal(s.streak, 0); } } assert.equal(fresh({ safe: true, pump: true, streak: 3 }).p.extra, 2, 'unless a lesson asks for it');
  const heal = fresh({ mode: MODES.ladder, streak: 3 }); heal.chain = 9; heal.foe.guard = 'low'; hit(heal, 'jab'); assert.notEqual(got(heal, 'item')[0].kind, 'heart', 'full hearts are full hearts');
}
{ // his counter leaves him seeing stars for five seconds: twice the breath, none back by resting, and the next hit is the end
  const s = fresh({ foe: 'chef' }); assert.equal(s.p.woozy, 0); s.p.breath = .6; s.p.rested = -99; const h = struck(s, true); assert.equal(h.woozy, false); assert.equal(s.p.hp, 4); assert.equal(s.p.woozy, WOOZY.secs); assert.equal(got(s, 'woozy')[0].secs, WOOZY.secs); assert.ok(names(s).indexOf('woozy') > names(s).indexOf('hurt')); assert.ok(Math.abs(s.p.breath - .6) < 1e-9, 'and his glove gives no breath');
  const t = s.t; s.p.rested = 9; s.foe.wait = 99; run(s, 1); s.foe.wait = 99; s.p.breath = .6; s.go('idle', { wait: 99, guard: 'low' }); s.step(STEP, { punch: { kind: 'upper', hand: 'left' } }); assert.ok(Math.abs(s.p.breath - .6 + 2 * BREATH.cost.upper) < 1e-9); while (!got(s, 'steady').length) { s.foe.wait = 99; s.step(STEP); } assert.ok(Math.abs(s.t - t - WOOZY.secs) < .02); assert.ok(Math.abs(s.p.breath - .6 + 2 * BREATH.cost.upper) < .01); run(s, 2); assert.ok(s.p.breath > .3); assert.equal(got(s, 'steady').length, 1); assert.equal(struck(s).woozy, false); assert.equal(s.p.hp, 3, 'afterwards a hit is a hit again');
  const out = fresh({ foe: 'chef' }); struck(out, true); run(out, .8); assert.equal(struck(out).woozy, true); assert.ok(out.p.dead); assert.deepEqual([out.p.hp, out.taken], [0, 2]); assert.deepEqual(got(out, 'dead').map(e => e.woozy), [true]); const plain = fresh({ foe: 'chef' }); for (let i = 0; i < 5; i++) struck(plain); assert.deepEqual(got(plain, 'dead').map(e => e.woozy), [false]);
  const up = fresh({ mode: MODES.ladder, streak: 3 }); struck(up, true); assert.deepEqual([up.p.extra, up.p.hp, up.p.woozy], [1, 5, WOOZY.secs]); up.p.extra = 2; const left = up.p.woozy; run(up, .8); struck(up); assert.deepEqual([up.p.extra, up.p.hp, up.p.dead], [0, 5, false]); assert.equal(got(up, 'spent').at(-1).left, 0); assert.ok(up.p.woozy < left - .8, 'an ordinary punch does not start it afresh');
  const r = fresh({ mode: MODES.rush }); let c = r.clock, at = r.t; struck(r, true); assert.ok(Math.abs(c - (r.t - at) - MODES.rush.HIT - r.clock) < .02); run(r, .8); c = r.clock; at = r.t; struck(r); assert.ok(Math.abs(c - (r.t - at) - MODES.rush.STARS - r.clock) < .02); r.p.woozy = 0; r.p.extra = 2; for (const stars of [0, 9]) { run(r, .8); r.p.extra = 2; r.p.woozy = stars; c = r.clock; at = r.t; struck(r); assert.ok(Math.abs(c - (r.t - at) - r.clock) < .02, 'an extra heart saves the time'); assert.equal(r.p.extra, stars ? 0 : 1); }
  const safe = fresh({ safe: true }); struck(safe, true); assert.equal(safe.p.woozy, 0); const ask = fresh({ safe: true, stars: true }); struck(ask, true); assert.equal(ask.p.woozy, WOOZY.secs); run(ask, .8); assert.equal(struck(ask).woozy, true); assert.equal(ask.p.dead, false);
  for (let seed = 1; seed < 12; seed++) { const s = new Sim(seed, { foe: Object.keys(FOES)[seed % 11] }); s.round = 20; run(s, 1.4); s.foe.d = { ...s.foe.d, counter: { kind: 'hook', often: 1e9 } }; for (let i = 0; i < 3; i++) { s.p.woozy = 9; s.p.hp = 5; s.p.dead = false; s.calm = 0; s.foe.plain = 99; s.events = []; let n = 0; run(s, 5, s => { s.p.hp = 5; s.calm = 0; return { lean: due(s), punch: n++ % 40 ? null : { kind: 'jab', hand: 'left' } }; }); assert.equal(got(s, 'call').length, 0, 'no combo now'); assert.equal(got(s, 'evade').length, 0, 'and no evading'); } }
}
// ---------------------------------------------------------------- off balance
{ // from the moment he evades until his punch has come: no punch, no special, whatever he tries; the dodge gives both back at once, and so does being hit
  for (const foe of Object.keys(FOES)) for (const level of [1, 25]) for (const end of ['dodge', 'hurt']) for (const buff of [null, 'eyes']) { const s = fresh({ foe }); s.round = level; s.foe.hp = s.foe.max = 500; if (buff) s.p.buff = { kind: buff, t: 99 }; s.p.meter = 1; s.foe.guard = 'high'; s.foe.d = { ...s.foe.d, counter: { ...s.foe.d.counter, often: 1e9 } }; s.calm = 0; s.events = []; s.step(STEP, { punch: { kind: 'body', hand: 'left' } }); while (!s.p.off) s.step(STEP); const t = s.t, before = s.score; assert.deepEqual(got(s, 'evade').map(e => [e.kind, e.hand, e.foe]), [['body', 'left', foe]]); assert.equal(s.p.next, null); s.events = []; let i = 0, tries = 0;
    while (s.p.off) { const hold = Math.floor(i / 20) % 2 === 1, go = !hold && i % 7 === 0; if (go) tries++; s.step(STEP, { hold, punch: go ? { kind: ['jab', 'body', 'hook', 'upper'][i % 4], hand: 'left' } : null, lean: end === 'dodge' ? due(s) : null }); i++; assert.ok(i < 400, foe + ' never lets him go'); if (s.p.off) { assert.equal(s.p.charge, null); assert.equal(s.p.special, null); assert.ok(s.foe.atk.counter || s.foe.queue[0].counter); } }
    const secs = s.t - t, most = (FOES[foe].counter.fake ? 1.25 : .97) * (buff ? 1.35 : 1); assert.ok(secs > .6 && secs < most, `${foe} ${level} ${buff}: ${secs} s off balance`); assert.equal(got(s, 'punch').filter(e => e.kind !== 'launch').length, 0); assert.equal(got(s, 'charge').length, 0); assert.ok(Math.abs(got(s, 'wobble').length - tries) <= 1); assert.equal(got(s, end).length, 1);
    if (end === 'hurt') { assert.equal(s.score, before); assert.equal(s.p.opening, null); run(s, .4); s.p.punch = null; s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); assert.equal(got(s, 'punch').length, 1, 'back on his feet'); } }
  // a punch asked for just before the dodge is certain is the payback, whichever it is; one from long before is not
  for (const kind of ['jab', 'body', 'hook', 'upper']) for (const [before, want] of [[.2, 1], [.1, 1], [.02, 1], [.3, 0]]) { const s = big('low'); s.evade({ kind: 'jab', hand: 'left' }); let sent = false; while (!got(s, 'dodge').length) { const left = (s.foe.state === 'wind' ? s.foe.atk.T - s.foe.t : -s.foe.t) + .13, go = !sent && left <= before; sent ||= go; s.step(STEP, { lean: due(s), punch: go ? { kind, hand: 'left' } : null }); } run(s, .3); assert.equal(s.paybacks, want, kind + before); }
  // whoever ducks away as soon as he stumbles is safe until the counter has passed, but somebody who had been leaning all along is not
  for (const [from, want] of [[.02, 1], [-1.5, 0]]) for (const foe of Object.keys(FOES)) { const s = fresh({ foe }); s.rand = () => .1; /* his left hand */ const dir = beats({ kind: s.foe.d.counter.kind, safe: 'left' })[0]; if (from < 0) run(s, -from, { lean: dir }); else run(s, .01); s.foe.wait = 99; s.evade({ kind: 'jab', hand: 'left' }); while (s.p.off) s.step(STEP, { lean: dir }); assert.equal(got(s, 'dodge').length, want, foe + from); }
  // nothing leaves him off balance for good: the clock running out, the next opponent, a lesson that changes its mind
  const rush = fresh({ mode: MODES.rush }); rush.evade({ kind: 'jab', hand: 'left' }); rush.clock = .1; run(rush, .3); assert.ok(rush.timeUp && !rush.p.off); const next = fresh(); next.evade({ kind: 'jab', hand: 'left' }); next.newFoe(); assert.equal(next.p.off, false); const mind = fresh({ safe: true }); mind.evade({ kind: 'jab', hand: 'left' }); mind.go('idle', { wait: 99, atk: null, queue: [] }); mind.step(STEP); assert.equal(mind.p.off, false); hit(mind, 'jab'); assert.equal(got(mind, 'punch').length, 1);
  // hammering on his guard in a lesson or in sparring never leads to a counter; a lesson that sets a trap gets one
  for (const opts of [{ safe: true }, { foe: 'chef', drill: { k: 0 } }]) { const s = fresh(opts); s.calm = 0; for (let i = 0; i < 7; i++) { s.go('idle', { wait: 99, guard: 'high' }); s.calm = 0; hit(s, 'jab'); } assert.equal(got(s, 'evade').length, 0); } const trap = fresh({ safe: true }); trap.trap = { kind: 'upper', wind: .9 }; hit(trap, 'jab'); assert.equal(got(trap, 'evade').length, 1); assert.ok(trap.p.off && trap.foe.atk.counter && trap.foe.atk.kind === 'upper');
}
{ // seeing stars: no big move of any kind, whatever he does and however well; every attempt is told once, and nothing is carried over
  const dizzy = guard => { const s = big(guard); s.foe.d = { ...s.foe.d, dizzyAt: 1e9 }; s.stars(); s.p.woozy = 99; s.events = []; return s; }, tried = s => got(s, 'locked').map(e => e.id), clear = s => assert.deepEqual([s.p.flow, s.p.opening, s.p.charge, s.p.special, s.prompt, s.combos], [null, null, null, null, null, 0]);
  for (const [id, list, guard] of [['gut', GUT, 'high'], ['onetwo', ONE, 'low']]) { const s = dizzy(guard); row(s, list, .5); assert.deepEqual(tried(s), [id]); clear(s); assert.equal(got(s, 'flow').length, 0); assert.ok(got(s, 'hit').length, 'plain punches still count'); const few = dizzy(guard); row(few, list.slice(0, -1), .5); assert.deepEqual(tried(few), []); // the last one, thrown when his head is clear, completes nothing
    const late = dizzy(guard); row(late, list.slice(0, -1), .5); late.p.woozy = .1; run(late, .15); assert.equal(got(late, 'steady').length, 1); hit(late, ...list.at(-1)); assert.equal(got(late, 'combo').length, 0); const first = dizzy(guard); first.p.woozy = .03; row(first, list, .5); assert.equal(got(first, 'combo').length, 0, 'the first punch was thrown dizzy'); }
  const slip = (kind, dir) => { const s = dizzy('low'); attack(s, { kind, hand: 'left', wind: 1.2 }); run(s, s.foe.atk.T + .05); while (!got(s, 'dodge').length) s.step(STEP, { lean: dir }); assert.equal(got(s, 'dodge')[0].perfect, true); assert.equal(got(s, 'dodge')[0].pts, PTS.perfect); clear(s); return s; };
  for (const [kind, dir, punch, id] of [['hook', 'duck', { kind: 'upper', hand: 'left' }, 'launch'], ['upper', 'left', { kind: 'hook', hand: 'right' }, 'spin'], ['upper', 'right', { kind: 'hook', hand: 'left' }, 'spin']]) { const s = slip(kind, dir); run(s, .1); s.step(STEP, { punch }); run(s, .5); s.step(STEP, { punch }); run(s, .5); assert.deepEqual(tried(s), [id]); clear(s); const plain = slip(kind, dir); hit(plain, 'jab'); assert.deepEqual(tried(plain), []); const after = slip(kind, dir); after.p.woozy = .02; run(after, .1); assert.equal(after.p.woozy, 0); after.step(STEP, { punch }); run(after, .5); assert.equal(got(after, 'combo').length, 0, 'a perfect dodge while dizzy is worth nothing later'); }
  const h = dizzy('low'); h.p.meter = 1; run(h, 1, { hold: true }); h.step(STEP, { release: 'rocket' }); assert.deepEqual(tried(h), ['special']); clear(h); assert.equal(h.p.meter, 1, 'and it stays full'); run(h, .2, { hold: true }); assert.deepEqual(tried(h), ['special', 'special']); h.p.woozy = 0; run(h, .1); run(h, .7, { hold: true }); h.step(STEP, { release: 'rocket' }); assert.equal(h.p.special.kind, 'rocket', 'it is there when his head is clear'); const m = dizzy('low'); m.p.meter = 0; hit(m, 'upper'); assert.ok(m.p.meter > METER.upper);
  { // somebody who tries everything, against every boxer: rows on the beat, late dodges with the right punch after them, specials
    const seen = new Set(); for (const [n, foe] of Object.keys(FOES).entries()) { const s = fresh({ foe }, n + 1); s.stars(); s.events = []; let list = [], next = 0, i = 0, plan = null; while (s.t < 60) { s.p.woozy = 5; s.p.hp = 5; s.p.dead = false; s.foe.hp = s.foe.max = 500; s.p.meter = 1; if (!list.length) { list = i++ % 2 ? [...GUT] : [...ONE]; next = s.t + .7; } const inp = { lean: due(s) }; if (plan) { inp.punch = plan; plan = null; } else if (s.t > next && i % 5) { const [kind, hand] = list.shift(); inp.punch = { kind, hand }; next = s.t + .5; } else if (i % 5 === 0) { inp.hold = s.t < next; if (s.t > next) { inp.release = 'haymaker'; list = []; } }
      s.step(STEP, inp); clear(s); assert.notEqual(s.foe.state, 'air'); for (const e of s.events) { assert.ok(!['combo', 'flow', 'juggle', 'charge', 'special', 'evade', 'call'].includes(e.type), e.type); if (e.type === 'locked') seen.add(e.id); if (e.type === 'dodge') { list = []; plan = e.dir === 'duck' ? { kind: 'upper', hand: 'left' } : { kind: 'hook', hand: e.dir === 'left' ? 'right' : 'left' }; } } s.events = []; } } assert.equal(seen.size, 5, [...seen].join()); }
}
{ // where the range is: never before `from`, over before he lands (the slowest punch still reaches him), shorter every time, and visibly somewhere else from flight to flight
  const s = launch(), spots = []; let was = null; for (let i = 0; i < 4000; i++) { const n = i % 4; s.fly(n, 0); const { T, zone: [a, b] } = s.foe.air; assert.ok(a * T >= JUGGLE.from - 1e-9, 'opens at ' + a * T); assert.ok(b * T + PUNCH.upper.hit + STEP < T, n + ' closes at ' + b * T); assert.ok(Math.abs((b - a) * T - JUGGLE.wide[n]) < 1e-9); const m = (a + b) / 2; if (was !== null) assert.ok(Math.abs(m - was) >= JUGGLE.apart - 1e-9, m + ' after ' + was); was = m; (spots[n] ||= []).push(m); }
  spots.forEach((l, n) => { const lo = Math.min(...l), hi = Math.max(...l), bins = Array(5).fill(0); for (const m of l) bins[Math.min(4, Math.floor((m - lo) / (hi - lo) * 5))]++; assert.ok(hi - lo > .15 && hi - lo < .3, 'it moves by ' + (hi - lo)); assert.ok(Math.min(...bins) > 90, n + ': ' + bins); });
}
console.log('rules ok');
