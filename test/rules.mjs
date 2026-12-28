import assert from 'node:assert/strict';
import { Sim, STEP, PTS, PUNCH, HP, beats } from '../public/src/sim.js';
const run = (s, secs, inp = {}) => { for (let i = 0; i < Math.round(secs / STEP); i++) s.step(STEP, typeof inp === 'function' ? inp(s) : inp); };
const ready = () => { const s = new Sim(3); run(s, 1.35); assert.equal(s.foe.state, 'idle'); s.foe.wait = 99; s.events = []; return s; };
const hit = (s, kind, hand = 'left') => { s.step(STEP, { punch: { kind, hand } }); run(s, .45); };
const got = (s, type) => s.events.filter(e => e.type === type);
const attack = (s, a) => { s.wind({ hand: 'left', wind: .9, ...a }); };

{ // guards: high is opened by body blows, low by everything else
  for (const [guard, ok] of [['high', ['body']], ['low', ['jab', 'hook', 'upper']]]) for (const kind of Object.keys(PUNCH)) {
    const s = ready(); s.foe.guard = guard; hit(s, kind);
    assert.equal(got(s, 'hit').length, ok.includes(kind) ? 1 : 0, guard + ' ' + kind); assert.equal(s.score, ok.includes(kind) ? PUNCH[kind].pts : 0); assert.equal(s.chain, ok.includes(kind) ? 1 : 0);
  }
}
{ // three blocked punches in a row bring a counter, which leaves time to react
  const s = ready(); s.foe.guard = 'high'; for (let i = 0; i < 2; i++) hit(s, 'jab'); assert.equal(s.foe.state, 'idle'); s.step(STEP, { punch: { kind: 'jab', hand: 'left' } }); run(s, .1); assert.equal(s.foe.state, 'wind'); assert.ok(s.foe.atk.counter);
}
{ // the multiplier rises every 4, points use it, and a hit resets the streak and costs a heart but no points
  const s = ready(); s.chain = 3; s.foe.guard = 'low'; hit(s, 'jab'); assert.equal(s.score, 50); assert.equal(s.mult, 2); assert.equal(got(s, 'multUp').length, 1);
  hit(s, 'jab'); assert.equal(s.score, 150); attack(s, { kind: 'straight' }); run(s, 1.3); assert.equal(s.chain, 0); assert.equal(s.p.hp, HP - 1); assert.equal(s.score, 150); assert.equal(s.mult, 1);
  s.chain = 500; assert.equal(s.mult, 10); assert.equal(s.heat, 5);
}
// what beats what
for (const kind of ['straight', 'hook', 'upper', 'overhead']) for (const hand of ['left', 'right']) for (const lean of ['left', 'right', 'duck']) {
  const s = ready(); attack(s, { kind, hand }); const a = s.foe.atk; run(s, a.T); run(s, .3, { lean });
  const want = kind === 'hook' ? lean === 'duck' : kind === 'upper' ? lean !== 'duck' : kind === 'overhead' ? lean === hand : true;
  assert.equal(got(s, 'dodge').length, want ? 1 : 0, [kind, hand, lean].join(' ')); assert.equal(s.p.hp, want ? HP : HP - 1); assert.equal(beats(a).includes(lean), want);
}
{ // late leans are perfect and make the counter worth double; early ones are plain; a lean held too long does not protect
  const at = before => { const s = ready(); attack(s, { kind: 'straight', wind: 1.2 }); const T = s.foe.atk.T + .13; run(s, T - before); run(s, before + .12, { lean: 'left' }); return s; };
  let s = at(.1); assert.equal(got(s, 'dodge')[0].perfect, true); assert.equal(s.score, PTS.perfect); s.foe.wait = 99; hit(s, 'upper'); assert.equal(got(s, 'hit')[0].pts, 300);
  s = at(-.03); assert.equal(got(s, 'dodge')[0]?.perfect, true, 'a lean just after the glove lands is forgiven');
  s = at(.4); assert.equal(got(s, 'dodge')[0].perfect, false); assert.equal(s.score, PTS.dodge);
  s = at(.95); assert.equal(s.p.hp, HP - 1);
}
{ // dizzy after enough clean hits, then a knockout, then the next opponent; the streak carries over
  const s = ready(); let dizzy = 0; for (let i = 0; i < 80 && s.foe.state !== 'ko'; i++) { s.foe.guard = 'low'; if (s.foe.state === 'idle') s.foe.wait = 1e9; hit(s, 'hook'); dizzy ||= s.foe.state === 'dizzy'; }
  assert.ok(dizzy); assert.equal(s.kos, 1); const chain = s.chain; assert.ok(got(s, 'ko')[0].pts >= PTS.ko); run(s, 3); assert.equal(s.round, 2); assert.equal(s.foe.state, 'enter'); assert.equal(s.chain, chain); assert.ok(s.foe.max > 34);
}
{ // out of hearts
  const s = new Sim(5); run(s, 60); assert.ok(s.p.dead); assert.equal(got(s, 'hurt').length, HP); assert.equal(got(s, 'dead').length, 1);
}
{ // quick taps are remembered: ten taps, one every 0.17 s, are ten punches
  const s = ready(); s.foe.guard = 'low'; let n = 0; for (let i = 0; i < 10; i++) { s.foe.state = 'dizzy'; s.foe.t = 0; s.foe.hp = 30; s.step(STEP, { punch: { kind: 'jab', hand: i % 2 ? 'left' : 'right' } }); run(s, .17 - STEP); } run(s, .3); n = got(s, 'hit').length; assert.equal(n, 10);
}
console.log('rules ok');
