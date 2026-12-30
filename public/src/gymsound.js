// The sounds of the gym's exercises, made of the same few parts as all the others (audio.js hands them over). wait: so many seconds from now, for whatever has to come on the beat.
const KEY = 392, note = n => KEY * 2 ** (n / 12);
export const gymSounds = ({ tone, noise, thump, bell }) => ({
  // the rope: it slaps the floor, and halfway round it whistles past his ears. The hops play the tune, clean ones like a musical box, the others only just
  ropeTack: (t, { wait = 0, half, big }) => { const a = t + wait; noise(a, .035, .55, 3400, 1200, 1.4); tone(a, 150, 62, .1, .5, 'sine'); if (big) { noise(a + .3, .035, .6, 3600, 1300, 1.4); tone(a + .3, 170, 70, .1, .5, 'sine'); } else noise(a + half * .8, half * .5, .05, 900, 2200, 2); },
  ropeHop: (t, { note: n, sharp, big, v }) => { const f = note(n); if (big) { tone(t, 190, 900, .16, .3, 'triangle'); return noise(t, .3, .3, 500, 5200, 1.1); } noise(t, .07, .12, 700, 2200, 1.2); if (!sharp) return tone(t, f / 2, f / 2 * .985, .14, .16, 'triangle'); tone(t, f, f, .2, .15); tone(t, f * 2, f * 2, .3, .13, 'triangle'); if (v) tone(t, f * 1.5, f * 1.5, .12, .06); },
  ropePop: (t, { rest, step }) => { noise(t, .05, 1, 3200, 1300, .5); tone(t, 1000, 240, .08, .4); thump(t, 110, 1, .8); [1, 1.5, 2].forEach(k => tone(t, note(9) * k, note(9) * k, .34, .1)); rest.forEach((n, i) => { const a = t + step * (i + 1.4); tone(a, note(n), note(n), .2, .14); tone(a, note(n) * 2, note(n) * 2, .26, .1, 'triangle'); }); }, // ... goes the weasel
  ropeTrip: t => { noise(t, .12, .6, 2600, 400, 1.2); [0, .07, .15, .24].forEach((d, i) => tone(t + d, 330 - i * 40, 300 - i * 60, .1, .2, 'triangle')); thump(t + .3, 90, .7, .5); },
  ropeTease: t => tone(t, 700, 1050, .3, .13, 'sine'),
  // the bag: leather, sand and a rusty chain
  bagLit: (t, { i, upto }) => { const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12][i % 6] / 12); tone(t, f, f, .07, .16, 'triangle'); if (upto) tone(t, f * 2, f * 2, .05, .05); },
  bagHit: (t, { kind, quick, i = 0 }) => { const f = { jab: 165, body: 120, hook: 140, upper: 105 }[kind]; thump(t, f, 1, .55); noise(t + .015, .16, .28, 900, 260, .8); noise(t + .05, .1, .07, 5200, 3600, 5); if (quick) { const n = 523 * 2 ** ([0, 2, 4, 7, 9, 12][i % 6] / 12); tone(t, n, n, .14, .13); tone(t, n * 1.5, n * 1.5, .12, .06, 'triangle'); } },
  bagWrong: t => { tone(t, 190, 150, .12, .3, 'triangle'); noise(t, .08, .3, 600, 300, 2); tone(t + .1, 150, 118, .2, .22, 'triangle'); },
  bagRow: (t, { clean }) => { thump(t, 85, .9, .7); noise(t + .06, .5, .1, 4200, 2600, 7); if (clean) [784, 988, 1175].forEach((f, i) => tone(t + .06 + i * .05, f, f, .2, .11, 'triangle')); },
  bagWind: (t, secs) => { tone(t, 70, 300, secs, .16, 'sawtooth'); for (let i = 0; i < 7; i++) noise(t + i * secs / 9, .06, .2, 4200 - i * 200, 2600, 8); },
  bagBoom: t => { thump(t, 70, 1, 1); thump(t + .05, 200, .8, .8); noise(t, .6, .7, 3400, 160, .5); [196, 294, 392, 588].forEach(f => tone(t, f, f * 1.01, .5, .12, 'sawtooth')); tone(t + .1, 260, 2100, .8, .18, 'sine'); noise(t + .3, 1.2, .1, 5200, 2400, 1); }, // and it rains sand
  bagBonk: t => { thump(t, 95, 1, .8); tone(t + .04, 420, 120, .4, .25, 'triangle'); [0, .12, .24].forEach((d, i) => tone(t + .45 + d, 900 + i % 2 * 260, 1100, .09, .08, 'sine')); },
  // the clocks: ticking, ringing, a hand on the button
  clockTick: (t, tock) => { noise(t, .018, .6, tock ? 2400 : 3300, 2000, 6); tone(t, tock ? 1050 : 1400, 900, .03, .16, 'triangle'); },
  clockRing: (t, { both }) => { for (let i = 0; i < 4; i++) { const a = t + i * .058; tone(a, i % 2 ? 2093 : 2349, i % 2 ? 2093 : 2349, .05, .2); tone(a, i % 2 ? 3136 : 2794, 3000, .04, .1, 'triangle'); if (both) tone(a, i % 2 ? 1568 : 1760, 1700, .05, .12); } }, // only for as long as RING: a hand on the button has to silence it
  clockOff: (t, { fast, more }) => { noise(t, .05, .8, 2600, 900, .8); thump(t, 190, .9, .7); if (more) return; tone(t + .05, 880, 440, .12, .12, 'triangle'); if (fast) [1046, 1318, 1568].forEach((f, i) => tone(t + .07 + i * .045, f, f, .16, .1, 'triangle')); },
  clockCactus: t => { tone(t, 330, 294, .13, .2, 'sawtooth'); tone(t, 415, 370, .13, .12); noise(t, .09, .22, 1800, 2600, 1.4); },
  clockOuch: t => { [0, .05, .1].forEach((d, i) => noise(t + d, .03, .7, 4600 - i * 500, 3000, 5)); tone(t + .1, 420, 980, .13, .24, 'sawtooth'); tone(t + .24, 980, 300, .4, .2, 'sawtooth'); },
  clockBrave: t => [659, 880].forEach((f, i) => tone(t + i * .07, f, f, .16, .12, 'triangle')), clockSlept: t => tone(t, 300, 120, .4, .16, 'triangle'),
  clockPeace: t => { [784, 659, 587, 523].forEach((f, i) => { tone(t + i * .24, f, f, .5, .09, 'sine'); tone(t + i * .24, f * 2, f * 2, .3, .04, 'sine'); }); noise(t + 1, .7, .13, 180, 420, 3); },
  // the speed bag: a drum roll against the board, and the Can-Can with it
  speedTap: (t, { note: n, sharp, v }) => { const f = 349 * 2 ** (n / 12); [0, .045, .09].forEach((d, i) => { thump(t + d, 230 - i * 20, .7 - i * .18, .28); noise(t + d, .02, .3 - i * .08, 1500, 700, 1.5); }); if (!sharp) return tone(t, f / 2, f / 2 * .985, .12, .15, 'triangle'); tone(t, f, f, .16, .16); tone(t, f * 2, f * 2, .14, .09, 'triangle'); if (v) tone(t, f * 1.5, f * 1.5, .1, .06); },
  speedGone: t => { thump(t, 150, 1, .6); noise(t, .08, .4, 1800, 500, 1.2); tone(t + .03, 280, 150, .2, .2, 'triangle'); },
  speedLoose: t => { tone(t, 180, 1500, .14, .24, 'sawtooth'); noise(t, .05, .6, 4200, 2000, 3); for (let i = 0; i < 6; i++) tone(t + .15 + i * .18, 900 - i * 90, 1100 - i * 90, .16, .1, 'sine'); },
  speedBonk: t => { thump(t, 120, 1, .8); tone(t + .02, 1250, 700, .16, .16, 'sine'); [523, 659, 784].forEach((f, i) => tone(t + .25 + i * .07, f, f, .2, .1, 'triangle')); },
  // the weights: he groans with every tap, higher and higher, iron clanks
  liftRack: t => { noise(t, .06, .3, 2400, 900, 1.4); tone(t, 330, 330, .1, .14, 'triangle'); tone(t + .09, 440, 440, .16, .14, 'triangle'); },
  liftPull: (t, p) => { const f = 92 + p * 150; tone(t, f, f * 1.04, .1, .09 + p * .07, 'sawtooth'); tone(t, f * 1.5, f * 1.5, .07, .04, 'triangle'); },
  liftUp: (t, { sharp, n }) => { noise(t, .12, .3, 500, 3200, 1); tone(t, 220, 660, .14, .2, 'triangle'); [1, 1.5, 2].slice(0, sharp ? 3 : 1).forEach((k, i) => { const f = 392 * 2 ** ((n % 6) * 2 / 12) * k; tone(t + .1 + i * .04, f, f, .26, .12); }); },
  liftDown: t => { thump(t, 62, 1, .9); noise(t, .1, .4, 2600, 700, 1.6); tone(t, 610, 590, .16, .07); tone(t, 1370, 1340, .12, .04); },
  liftDrop: (t, why) => { thump(t + .1, 58, 1, 1); noise(t + .1, .18, .6, 2200, 300, .9); if (why === 'heavy') return tone(t, 420, 90, .5, .24, 'sawtooth'); tone(t + .14, 520, 900, .1, .22, 'sawtooth'); tone(t + .24, 900, 420, .3, .18, 'sawtooth'); },
  // the treadmill: feet, and whatever he runs into
  runStep: (t, k) => { thump(t, k ? 105 : 92, .28, .22); noise(t, .03, .06, 900, 400, 1.5); },
  runMove: (t, way) => way === 'jump' ? tone(t, 260, 720, .18, .2, 'triangle') : way === 'duck' ? tone(t, 520, 190, .18, .2, 'triangle') : noise(t, .16, .22, 700, 2400, 1.4),
  runPast: (t, { sharp, n }) => { const f = 523 * 2 ** ([0, 2, 4, 7, 9, 12][n % 6] / 12); tone(t, f, f, .1, sharp ? .13 : .07, 'triangle'); if (sharp) tone(t + .05, f * 1.5, f * 1.5, .12, .09, 'triangle'); },
  runCrash: (t, way) => { thump(t, 110, 1, .7); if (way === 'jump') return [0, .11, .2].forEach((d, i) => { tone(t + d, 900 + i * 120, 1500 + i * 100, .06, .22, 'square'); tone(t + d + .06, 1500 + i * 100, 800, .07, .16, 'square'); }); if (way === 'duck') { noise(t, .3, .4, 1400, 300, .8); return tone(t + .05, 1400, 500, .2, .1, 'sine'); } tone(t, 210, 130, .3, .34, 'sine'); tone(t + .12, 330, 180, .3, .2, 'sine'); }, // ducks squeak
  gymOut: t => { [[0, 311], [.2, 293], [.4, 277]].forEach(([d, f]) => { tone(t + d, f, f * .98, .16, .2, 'sawtooth'); tone(t + d, f / 2, f / 2, .16, .14, 'triangle'); }); tone(t + .6, 262, 185, .75, .22, 'sawtooth'); tone(t + .6, 131, 92, .75, .16, 'triangle'); }, // a sad trombone
  gymCount: (t, n) => { tone(t, n ? 660 : 1320, n ? 660 : 1320, n ? .12 : .4, .18); if (!n) bell(t, .1); }, gymDone: (t, marks) => { [523, 659, 784, 1046, 1318].slice(0, marks + 2).forEach((f, i) => { tone(t + i * .08, f, f, .3, .12); tone(t + i * .08, f * 2, f * 2, .34, .08, 'triangle'); }); },
});
export const RING = .232; // seconds
