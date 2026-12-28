// A player with human reactions: sees the arrow, needs 0.35 s to act and 0.08 s for the tilt to register.
// It must be able to avoid every attack of every boxer at every heat level.
import assert from 'node:assert/strict';
import { Sim, STEP, HEATS, STREAK_STEP } from '../public/src/sim.js';
import { FOES } from '../public/src/foes.js';
const REACT = .43; let total = 0;
for (const foe of Object.keys(FOES)) for (let heat = 0; heat < HEATS.length; heat++) for (const round of [1, 25]) for (let seed = 1; seed <= 4; seed++) {
  const s = new Sim(seed, { foe }); s.round = round; const chain = heat * 2 * STREAK_STEP; let plan = null;
  for (let t = 0; t < 90; t += STEP) {
    s.chain = Math.max(chain, Math.min(s.chain, chain + STREAK_STEP * 2 - 1)); s.round = round; s.foe.hp = s.foe.max; // hold the heat steady
    const f = s.foe, lean = plan && t >= plan.at && t < plan.at + .5 ? plan.dir : null;
    s.step(STEP, { lean }); for (const e of s.events) { if (e.type === 'cue') plan = { at: t + REACT, dir: e.atk.beats[seed % e.atk.beats.length] }; if (e.type === 'dodge') total++; assert.notEqual(e.type, 'hurt', `${foe} heat ${heat} round ${round}: ${JSON.stringify(e.atk)}`); } s.events = [];
  }
}
// and careless play is punished: mashing without dodging loses
const s = new Sim(2); let i = 0; while (!s.p.dead && s.t < 200) s.step(STEP, { punch: ++i % 20 ? null : { kind: 'jab', hand: 'left' } }); assert.ok(s.p.dead); console.log(`bot ok: ${total} attacks avoided; a masher lasts ${Math.round(s.t)} s and scores ${s.score}`);
