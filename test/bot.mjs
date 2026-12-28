// Simulated players: is it fair, does skill pay, and does nothing break whatever anybody does?
import assert from 'node:assert/strict';
import { Sim, STEP, HEATS, STREAK_STEP, PUNCH, JUGGLE, BUFFS, SPECIAL, rng } from '../public/src/sim.js';
import { FOES } from '../public/src/foes.js';
import { MODES, LADDER } from '../public/src/modes.js';
import { plausible } from '../scores.mjs';

// A player with human reactions: sees the arrow, needs 0.35 s to act and 0.08 s for the tilt to register, and knows no rhythm by heart.
// It must be able to avoid every attack of every boxer at every heat level, and every punch of every combo.
const REACT = .43, KINDS = ['jab', 'body', 'hook', 'upper']; let total = 0, reads = 0;
const obey = (s, secs, pick, hold) => { let plan = null; const seen = new Set(); for (const end = s.t + secs; s.t < end;) { hold(s); s.step(STEP, { lean: plan && s.t >= plan.at && s.t < plan.at + .5 ? plan.dir : null });
  for (const e of s.events) { if (e.type === 'cue') plan = { at: s.t + REACT, dir: e.atk.beats[pick % e.atk.beats.length] }; if (e.type === 'dodge') total++; if (e.type === 'read') { reads++; seen.add(e.k); } assert.notEqual(e.type, 'hurt', `${s.foe.name} heat ${s.heat} round ${s.round}: ${JSON.stringify(e.atk)}`); } s.events = []; } return seen; };
for (const foe of Object.keys(FOES)) for (let heat = 0; heat < HEATS.length; heat++) for (const round of [1, 25]) { const seen = new Set(), chain = heat * 2 * STREAK_STEP, hold = angry => s => { s.chain = Math.max(chain, Math.min(s.chain, chain + STREAK_STEP * 2 - 1)); s.round = round; s.foe.hp = s.foe.max * (angry ? .4 : 1); }; // hold the heat steady
  for (let seed = 1; seed <= 4; seed++) for (const k of obey(new Sim(seed, { foe }), 75, seed, hold(seed === 4))) seen.add(k);
  assert.ok(seen.size, `${foe} never got a combo out at heat ${heat}`); for (const k of FOES[foe].combos.keys()) for (const pick of [0, 1]) { const s = new Sim(5, { foe, drill: { k } }); if (pick) s.p.buff = { kind: 'eyes', t: 9 }; assert.ok(obey(s, 14, pick, hold(true)).has(k), `${foe} ${k}`); } }

// Players who also punch. moves: use the timed moves; sloppy: spread of the timing in seconds; wrong: how often an arrow is missed; gap: seconds between punches
function play(s, { react = .38, moves = 0, sloppy = 0, wrong = 0, gap = .3, secs = 300, each = () => {} }) {
  const r = rng(s.opts.seed || 1), off = () => sloppy * (r() + r() + r() - 1.5) * 2; let lean = null, next = 0, todo = [], spec = 0; const n = { call: 0, read: 0, broke: 0, stuck: 0, longest: 0, fight: 0, helpless: 0 };
  while (!s.p.dead && !s.won && !s.timeUp && s.t < secs) { const f = s.foe, inp = {}; if (lean && s.t > lean.at && s.t < lean.at + .45) inp.lean = lean.dir;
    if (todo.length) { if (s.t >= todo[0].at) { inp.punch = todo.shift().p; next = s.t + .25; } }
    else if (s.p.charge || s.p.meter >= 1 && !f.combo && !s.helpless) { if (s.p.charge?.full) inp.release = Object.keys(SPECIAL)[spec++ % 3]; else inp.hold = true; }
    else if (s.t > next && !['enter', 'ko', 'air', 'down'].includes(f.state)) { next = s.t + gap * (.8 + .4 * r()); const high = f.guard === 'high';
      if (moves && f.state === 'idle' && !f.tough && r() < .3) (high ? ['body', 'body', 'body'] : ['jab', 'jab', 'upper']).forEach((kind, i) => todo.push({ at: s.t + i * .52 + off() * .5, p: { kind, hand: i % 2 ? 'left' : 'right' } }));
      else inp.punch = { kind: f.state === 'idle' && high ? 'body' : ['jab', 'hook', 'upper'][Math.floor(r() * 3)], hand: r() < .5 ? 'left' : 'right' }; }
    s.step(STEP, inp); each(s); if (!['enter', 'ko'].includes(s.foe.state)) { n.fight += STEP; if (s.helpless) { n.helpless += STEP; n.stuck += STEP; n.longest = Math.max(n.longest, n.stuck); } else n.stuck = 0; } else n.stuck = 0;
    for (const e of s.events) { if (e.type in n) n[e.type]++; if (e.broke) n.broke++; if (e.type === 'cue' && r() >= wrong) lean = { at: s.t + react + off(), dir: e.atk.beats[0] }; if (e.type === 'hurt') todo = [];
      if (moves && e.type === 'dodge' && s.p.opening) todo = [{ at: s.t + .2 + off(), p: s.p.opening.id === 'spin' ? { kind: 'hook', hand: e.dir === 'left' ? 'right' : 'left' } : { kind: 'upper', hand: 'right' } }];
      if (moves && (e.id === 'launch' || e.type === 'juggle' && !e.last) && s.foe.state === 'air') todo = [{ at: s.t + s.foe.air.T * (JUGGLE.zone[0] + JUGGLE.zone[1]) / 2 - PUNCH.jab.hit + off(), p: { kind: 'jab', hand: 'left' } }]; } s.events = []; }
  return n;
}
const crowd = (opts, how, seeds = 16) => { const a = { score: 0, t: 0, taken: 0, call: 0, read: 0, broke: 0, longest: 0, fight: 0, helpless: 0, kos: 0 }; for (let seed = 1; seed <= seeds; seed++) { const s = new Sim(seed * 7, { ...opts, seed }), n = play(s, how); a.score += s.score; a.t += s.t; a.taken += s.taken; a.kos += s.kos; for (const k of ['call', 'read', 'broke', 'fight', 'helpless']) a[k] += n[k]; a.longest = Math.max(a.longest, n.longest); } a.rate = a.score / a.t; return a; };
{ // mashing without dodging loses, brings no moves, and earns far less than playing
  const mash = {}; for (const kinds of [['jab'], ['body'], ['upper'], ['hook'], KINDS]) for (const gap of [.15, .25, .33]) { let t = 0, score = 0, moves = 0; for (let seed = 1; seed <= 10; seed++) { const s = new Sim(seed); let next = 0, i = 0; while (!s.p.dead && s.t < 300) { const go = s.t >= next; if (go) next = s.t + gap; s.step(STEP, { punch: go ? { kind: kinds[i++ % kinds.length], hand: i % 2 ? 'left' : 'right' } : null }); } assert.ok(s.p.dead); t += s.t; score += s.score; moves += s.combos; }
    mash[kinds.length > 1 ? 'all' : kinds[0]] = Math.round(score / t); assert.ok(t / 10 < 70, 'a masher does not last'); assert.equal(moves, 0, kinds + gap); }
  // skill pays: timed moves earn a good player clearly more, and he still gets to fight
  const plain = crowd({}, { sloppy: .05 }), timed = crowd({}, { sloppy: .05, moves: 1 }), rough = crowd({}, { sloppy: .16, moves: 1, react: .5, wrong: .15, gap: .5 }); assert.ok(timed.rate > plain.rate * 1.06, `${plain.rate} ${timed.rate}`); assert.ok(timed.rate > 2 * rough.rate); assert.ok(Object.values(mash).every(v => v < plain.rate / 3), JSON.stringify(mash));
  // getting through a combo, or breaking it with a WHABBAM!, is what usually happens to a good player; nobody can keep him helpless for ever
  for (const [who, a] of [['plain', plain], ['timed', timed]]) { assert.ok((a.read + a.broke) / a.call > .65, `${who}: ${a.read} read, ${a.broke} broken, ${a.call} called`); assert.ok(a.read / a.call > .2, who + ' ' + a.read / a.call); assert.ok(a.helpless / a.fight < .62, who + ' ' + a.helpless / a.fight); assert.ok(a.longest < 9, who + ' ' + a.longest); }
  console.log(`bot ok: ${total} attacks avoided, ${reads} combos; points a second: mashing ${Math.max(...Object.values(mash))}, dodging ${Math.round(plain.rate)}, with timed moves ${Math.round(timed.rate)}; combos read ${Math.round(100 * timed.read / timed.call)}% broken ${Math.round(100 * timed.broke / timed.call)}%; helpless ${Math.round(100 * timed.helpless / timed.fight)}%, at most ${timed.longest.toFixed(1)} s`);
}
{ // the score server must believe the best run there can be: a machine with golden gloves all the time
  let most = 0; for (const mode of Object.keys(MODES)) for (let seed = 1; seed <= 6; seed++) for (const secs of [40, 240]) { const s = new Sim(seed, { mode: MODES[mode], rung: seed * 2 - 2, seed }); play(s, { moves: 1, react: .34, gap: .15, secs, each: s => { s.p.buff = { kind: 'gold', t: 9 }; s.chain = Math.max(36, s.chain); } }); const r = { mode, score: s.score, kos: s.kos, streak: s.bestChain, secs: Math.ceil(s.t) }; assert.ok(plausible(r) && plausible({ ...r, score: r.score * 2, kos: Math.floor(r.kos * 1.5) }), JSON.stringify(r)); most = Math.max(most, s.score / s.t); } console.log('fastest scoring', Math.round(most));
}
{ // Anything goes: random fingers, tilts, powers, step lengths, boxers and modes, and the rules still hold.
  const LIMIT = { enter: 1.4, idle: 3, call: .9, wind: 4, strike: .3, recover: 1.65, stun: 2.7, dizzy: 2.5, air: 1.3, down: 1.6, gloat: .8, nap: 3.3, ko: 2.9 }, LEANS = [null, 'left', 'right', 'duck'], met = new Set(), names = Object.keys(FOES), t0 = Date.now(); let steps = 0;
  const num = (v, a, b, what) => assert.ok(Number.isFinite(v) && v >= a - 1e-9 && v <= b + 1e-9, what + ' ' + v);
  for (let seed = 1; seed <= +(process.env.SEEDS || 400); seed++) { const r = rng(seed * 31), mode = MODES[['gauntlet', 'rush', 'ladder'][seed % 3]], rung = Math.floor(r() * LADDER.length), foe = r() < .5 ? names[seed % names.length] : undefined, opts = { mode, rung, foe, safe: r() < .15, drill: r() < .2 ? { k: seed % 3 } : undefined }, s = new Sim(seed, opts);
    const style = r(), busy = .02 + r() * .2, dodgy = r(), len = seed % 5 ? () => STEP : () => r() < .5 ? .0004 : r() * .12, slack = seed % 5 ? .02 : .3; if (r() < .3) s.round = 1 + Math.floor(r() * 30); let lean = null, hold = 0, score = 0, taken = 0, since = 0, beat = 0, tick = 0, before = s.foe.state;
    for (let i = 0; i < 6000 && !s.p.dead && !s.won && !s.timeUp; i++) { const f = s.foe, dt = len(), inp = {}, o = s.p.opening; steps++;
      if (r() < .03) lean = LEANS[Math.floor(r() * 4)]; if (f.atk && !f.atk.fake && f.state === 'strike' && r() < dodgy * .2) lean = f.atk.beats[0]; inp.lean = lean;
      if (r() < busy) inp.punch = o && style < .6 ? (o.id === 'spin' ? { kind: 'hook', hand: o.dir === 'left' ? 'right' : 'left' } : { kind: 'upper', hand: 'left' }) : f.state === 'air' && style < .6 && !s.prompt?.open ? null : { kind: KINDS[Math.floor(r() * 4)], hand: r() < .5 ? 'left' : 'right' };
      if (style > .8 && f.state !== 'air') { inp.punch = null; if (s.t > beat) { beat = s.t + .5; const k = f.guard === 'high' ? 'body' : ['jab', 'jab', 'upper'][tick % 3]; inp.punch = { kind: k, hand: tick++ % 3 === 1 ? 'left' : 'right' }; } } // some keep the beat
      if (r() < .004) s.p.meter = 1; if (r() < .01) hold = r() * 1.2; if ((hold -= dt) > 0) inp.hold = true; else if (s.p.charge && r() < .5) inp.release = Object.keys(SPECIAL)[Math.floor(r() * 3)];
      if (r() < .001) s.p.buff = { kind: Object.keys(BUFFS)[Math.floor(r() * 4)], t: r() * 9 }; if (r() < .0005) s.chain = Math.floor(r() * 60); if (r() < .0005 && f.hp) f.hp = Math.max(.1, f.hp * r());
      s.step(dt, inp); const p = s.p, g = s.foe, at = `seed ${seed} step ${i} ${g.name} ${g.state}`; since = g.state === before && g.t >= since ? g.t : 0; before = g.state; met.add(g.state === 'stun' ? 'stun:' + (g.why || '') : g.state);
      num(p.hp, 0, s.maxHp, at + ' hearts'); num(p.meter, 0, 1, at + ' meter'); num(g.hp, 0, g.max, at + ' health'); num(s.height, 0, 1.151, at + ' height'); num(s.score, score, 1e9, at + ' score'); assert.ok(Number.isInteger(s.score)); num(s.chain, 0, 1e6, at + ' chain'); num(s.clock, 0, 1e4, at + ' clock'); num(g.t, 0, LIMIT[g.state] + slack, at + ' lasts too long'); score = s.score;
      assert.ok(!g.combo || ['call', 'wind', 'strike'].includes(g.state), at + ' combo'); assert.ok(g.state !== 'call' || g.combo); assert.ok(!['wind', 'strike'].includes(g.state) || g.atk && g.atk.beats.length && g.atk.T > 0, at + ' atk'); assert.equal(g.state === 'ko', g.hp === 0, at + ' ko'); if (g.combo) num(g.combo.i, 0, g.combo.beats.length - 1, at + ' beat');
      const q = s.prompt; if (q) { num(q.wait, 0, 1.2, at + ' prompt'); num(q.total, .1, 1.2, at + ' prompt'); assert.equal(typeof q.open, 'boolean'); assert.ok(['juggle', 'spin', 'launch', 'gut', 'onetwo'].includes(q.id)); }
      for (const e of s.events) { met.add(e.type); if ('pts' in e) assert.ok(Number.isInteger(e.pts) && e.pts > 0, at + JSON.stringify(e)); if (e.type === 'hurt') taken++; for (const v of Object.values(e)) assert.ok(typeof v !== 'number' || Number.isFinite(v), at + JSON.stringify(e)); if (e.type === 'read' || e.type === 'call') assert.ok(e.name && e.foe); if (e.type === 'juggle') num(e.n, 1, 3, at); } s.events = [];
    } assert.equal(s.taken, taken); }
  for (const k of ['air', 'down', 'dizzy', 'nap', 'call', 'gloat', 'stun:caught', 'stun:gut', 'stun:onetwo', 'stun:spin', 'stun:tired', 'stun:special', 'read', 'juggle', 'drop', 'ko', 'dead', 'won', 'timeUp', 'item', 'caught', 'fake', 'uncharged']) assert.ok(met.has(k), 'the random players never met ' + k);
  console.log(`anything goes: ${steps} steps, ${Date.now() - t0} ms`);
}
