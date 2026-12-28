// Turns a phone in space, the way a hand does, and converts that to the sensor's beta and gamma.
import assert from 'node:assert/strict';
import { Tilt, quat, turned } from '../public/src/tilt.js';
const R = Math.PI / 180, X = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
const rot = (axis, deg) => { const c = Math.cos(deg * R), s = Math.sin(deg * R); return { x: [[1, 0, 0], [0, c, -s], [0, s, c]], y: [[c, 0, s], [0, 1, 0], [-s, 0, c]], z: [[c, -s, 0], [s, c, 0], [0, 0, 1]] }[axis]; };
// grip: 0 flat, 90 upright. heading: which way the player faces. gamma stays within -90..90, as in the standard.
const HEADING = 130, sensor = (grip, turns) => { let m = X(rot('z', HEADING), rot('x', grip)); for (const [axis, deg] of turns) m = X(m, rot(axis, deg));
  const b = Math.asin(Math.max(-1, Math.min(1, m[2][1]))), up = m[2][2] >= 0, k = up ? 1 : -1;
  return [Math.atan2(-m[0][1] * k, m[1][1] * k) / R, (up ? b : (b >= 0 ? Math.PI : -Math.PI) - b) / R, Math.atan2(-m[2][0] * k, m[2][2] * k) / R]; };
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - .5;
const play = (grip, frames, { need = 12, shake = 0 } = {}) => { const T = new Tilt(need), out = []; let t = 0; for (const turns of frames) { t += 1 / 60; const sh = shake ? [['x', rnd() * shake], ['y', rnd() * shake]] : []; out.push(T.feed(...sensor(grip, [...turns, ...sh]), t)); } return { out, T }; };
const still = n => Array(n).fill([]), to = (axis, deg, n = 9, hold = 20) => [...Array(n)].map((_, i) => [[axis, deg * (i + 1) / n]]).concat(Array(hold).fill([[axis, deg]])), back = (axis, deg, n = 9) => [...Array(n)].map((_, i) => [[axis, deg * (1 - (i + 1) / n)]]);
{ const a = turned(quat(...sensor(80, [])), quat(...sensor(80, [['y', 20]]))); assert.ok(Math.abs(a.side - 20) < .01 && Math.abs(a.pitch) < .01); }
for (const grip of [2, 25, 45, 70, 88, 100]) {
  // y: one side down or away. z: like a steering wheel. x: top edge away and down.
  const moves = [['y', 20, 'right'], ['y', -20, 'left'], ['x', -20, 'duck'], ['z', -20, 'right'], ['z', 20, 'left']];
  for (const [axis, deg, want] of moves) {
    const { out } = play(grip, [...still(40), ...to(axis, deg), ...back(axis, deg), ...still(30)]), seen = [...new Set(out.filter(Boolean))];
    assert.deepEqual(seen, [want], `grip ${grip}, ${axis} ${deg}: ${seen}`); assert.equal(out.at(-1), null);
    const at = out.indexOf(want) - 40; assert.ok(at <= 8, `grip ${grip} ${want} took ${at} frames of a 9 frame tilt`);
  }
}
for (const grip of [20, 45, 75]) { // tapping and swiping shake the phone by a few degrees: no dodge
  assert.deepEqual([...new Set(play(grip, still(1200), { shake: 5 }).out)], [null]);
  const nudge = [...Array(30)].flatMap((_, i) => [...to('x', i % 2 ? 5 : -5, 4, 2), ...back('x', i % 2 ? 5 : -5, 4)]); assert.deepEqual([...new Set(play(grip, [...still(30), ...nudge]).out)], [null], 'swipe nudges at ' + grip);
}
{ // leaning back towards the player is not a dodge, and slowly changing the grip is not one either
  assert.ok(play(45, [...still(30), ...to('x', 25)]).out.every(d => !d));
  assert.ok(play(60, [...still(30), ...to('x', -30, 1500, 60)]).out.every(d => !d), 'slow drift');
  const { out } = play(45, [...still(30), ...to('y', 25, 9, 300)]); assert.equal(out[60], 'right'); assert.equal(out.at(-1), null, 'a held lean becomes the new grip');
}
{ // straight from one side to the other
  const { out } = play(45, [...still(30), ...to('y', 20, 9, 12), ...[...Array(14)].map((_, i) => [['y', 20 - 40 * (i + 1) / 14]]), ...Array(10).fill([['y', -20]])]); assert.deepEqual([...new Set(out)], [null, 'right', 'left']);
}
{ // a phone held still sends hardly any samples: the grip is still learned, and the first real tilt counts
  const T = new Tilt(12); T.feed(...sensor(45, []), 1); T.feed(...sensor(45, []), 1.5); let d = null; for (let i = 1; i <= 9; i++) d = T.feed(...sensor(45, [['y', 20 * i / 9]]), 3 + i / 60); assert.equal(d, 'right');
}
console.log('tilt ok');
