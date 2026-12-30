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
  gymOut: t => { [[0, 311], [.2, 293], [.4, 277]].forEach(([d, f]) => { tone(t + d, f, f * .98, .16, .2, 'sawtooth'); tone(t + d, f / 2, f / 2, .16, .14, 'triangle'); }); tone(t + .6, 262, 185, .75, .22, 'sawtooth'); tone(t + .6, 131, 92, .75, .16, 'triangle'); }, // a sad trombone
  gymCount: (t, n) => { tone(t, n ? 660 : 1320, n ? 660 : 1320, n ? .12 : .4, .18); if (!n) bell(t, .1); }, gymDone: (t, marks) => { [523, 659, 784, 1046, 1318].slice(0, marks + 2).forEach((f, i) => { tone(t + i * .08, f, f, .3, .12); tone(t + i * .08, f * 2, f * 2, .34, .08, 'triangle'); }); },
});
export const RING = .232; // seconds
