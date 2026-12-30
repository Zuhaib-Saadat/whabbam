// Everything is synthesised: no sound files to download.
import { FOES } from './foes.js';
import { gymSounds } from './gymsound.js';
const { sin, min } = Math;
let ac, master, music, fx, vol = { music: .7, sfx: .8 }, noiseBuf, haze = null, dizzy = 0, wob = 0, timer = 0, next = 0, beat = 0, song = null; // song: a boxer's combo is being sung, so everything else keeps its voice down
// One rule for the music: it begins with the first touch or key anywhere, is silent on the pause page (held) and while the app is hidden (away), and comes back by itself.
let held = false, away = false; const quiet = p => p?.catch?.(() => {}), sleep = () => quiet(ac?.suspend()), wake = () => { if (ac && !held && !away && ac.state !== 'running') quiet(ac.resume()); }; // a phone call may refuse either: the next touch asks again
export const audio = {
  boss: false, menu: false, heat: 0, // the music speeds up with the streak
  band: 1, // the gym turns the band down under its beeps; the player's own choice stays what it is
  listen(doc) { // phones allow sound when a finger is lifted, not when it lands
    for (const n of ['touchend', 'mousedown', 'keydown', 'click']) doc.addEventListener(n, () => ac ? wake() : audio.start(), true); doc.addEventListener('visibilitychange', () => { away = doc.hidden; away ? sleep() : wake(); });
  },
  start() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); ac.onstatechange = wake; master = ac.createGain(); master.gain.value = .55;
      const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination); music = ac.createGain(); haze = ac.createBiquadFilter(); haze.type = 'lowpass'; haze.Q.value = .5; haze.frequency.value = CLEAR; music.connect(haze); haze.connect(master); fx = ac.createGain(); fx.connect(master); this.volume(vol);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    held = false; wake();
  },
  volume(v) { vol = v; if (fx) { music.gain.cancelScheduledValues(0); music.gain.value = full(); fx.gain.value = 1.3 * v.sfx; } },
  suspend() { held = true; sleep(); }, resume() { held = false; wake(); },
  play(on) { clearInterval(timer); timer = on ? setInterval(sched, 60) : 0; beat = 0; dizzy = wob = 0; if (ac) { hush(0); clear(ac.currentTime); } }, // next stays: a new tune starts where the old one would have gone on, never on top of it
  get playing() { return !!timer; },
  dizzy(on) { dizzy = on ? 1 : 0; }, // the band as somebody hears it whose head is spinning: out of tune, up and down, and through cotton wool. The beat stays what it is, and so does every sound of the fight
  sfx(n, v) { if (ac && ac.state !== 'interrupted' && SFX[n]) SFX[n](ac.currentTime, v); },
};
function tone(t, f0, f1, len, v, type = 'square', out = fx) {
  const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + len);
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .02);
}
function noise(t, len, v, f0, f1, q = 1, type = 'bandpass', out = fx) {
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + len + .02);
}
const CLEAR = 18000, DULL = 1500, clear = t => haze.frequency.setTargetAtTime(CLEAR * (DULL / CLEAR) ** wob, t, .1), bend = t => wob ? 2 ** (wob * (sin(t * 4.4) * .6 + sin(t * 1.9) * .4) / 12) : 1; // at most one half tone up or down
const full = () => .6 * vol.music * audio.band;
// the band steps back for this many seconds, or comes back in at once
function hush(secs) { const t = ac.currentTime, f = full(); if (!secs) song = null; music.gain.cancelScheduledValues(t); music.gain.setTargetAtTime(secs ? f * .42 : f, t, .07); if (secs) music.gain.setTargetAtTime(f, t + secs, .3); }
const thump = (t, f, v, n) => { tone(t, f, f * .32, .16, v, 'sine'); noise(t, .07, n, 2200, 300, .7); };
const bell = (t, v) => { for (const [f, l] of [[880, 1.1], [1320, .8], [2217, .5], [2960, .35]]) tone(t, f, f * .995, l, v, 'sine'); noise(t, .03, v, 5000, 3000); };
// Every boxer sings his combos on an instrument of his own: one note for each punch, .13 s before it lands. Dodge on the note and it is perfect.
const VOICE = {
  chef: (t, f, v) => { tone(t, f * 2, f * 1.99, .4, v * .85, 'sine'); tone(t, f * 5.4, f * 5.3, .16, v * .45, 'sine'); tone(t, f, f, .12, v * .5); noise(t, .03, v, 4200, 3000, 2); }, // pots and pans
  snooze: (t, f, v) => { tone(t, f * 2, f * 2, .55, v * .65, 'sine'); tone(t, f, f, .4, v * .5, 'triangle'); tone(t, f * 8, f * 8, .07, v * .4, 'sine'); }, // a musical box
  disco: (t, f, v) => { tone(t, f, f, .22, v); tone(t, f * 2, f * 2, .16, v * .9, 'sawtooth'); noise(t, .06, v, 7000, 6000, 1, 'highpass'); }, // clavinet and hi-hat
  lumber: (t, f, v) => { tone(t, f * 2.2, f * 2, .17, v * 1.9, 'triangle'); tone(t, f * 5.2, f * 5, .06, v * 1.1, 'sine'); noise(t, .06, v * 2.6, 1500, 700, 3); }, // a wood block
  nana: (t, f, v) => { tone(t, f * 2.03, f * 1.98, .26, v * 1.1, 'sine'); tone(t, f * 4, f * 3.95, .12, v * .25, 'sine'); noise(t, .2, v * .35, f * 2, f * 2, 9); }, // the cuckoo clock
  orbit: (t, f, v) => { tone(t, f * 1.6, f * 2, .45, v * .65, 'sine'); tone(t + .02, f * 2.01, f * 2, .45, v * .4, 'sine'); tone(t, f, f, .3, v * .4, 'triangle'); }, // a singing saw from space
  magic: (t, f, v) => { for (const [d, k] of [[0, 1], [.06, .5], [.12, .28]]) { tone(t + d, f * 2, f * 2, .22, v * k, 'triangle'); tone(t + d, f * 3, f * 3, .12, v * k * .5, 'sine'); } }, // a harp in a dark hall
  roo: (t, f, v) => { tone(t, f * .55, f * 1.5, .11, v * 1.1, 'triangle'); tone(t + .1, f * 1.5, f, .18, v * 1.05, 'triangle'); tone(t + .1, f * 3, f * 2, .14, v * .4, 'sine'); tone(t, f * 1.1, f * 3, .1, v * .3); }, // boing
  fizz: (t, f, v) => { tone(t, f, f * 2.4, .09, v * 1.2, 'sine'); tone(t + .07, f * 1.5, f * 3.4, .08, v * .8, 'sine'); tone(t, f, f, .16, v * .5, 'triangle'); noise(t + .02, .2, v * .4, 5000, 8000, 1, 'highpass'); }, // bubbles
  maestro: (t, f, v) => { for (const k of [1, 1.006, 2]) tone(t, f * k, f * k, .32, v * .62, 'sawtooth'); tone(t, f / 2, f / 2, .3, v * .8, 'triangle'); }, // all the strings together
  bins: (t, f, v) => { tone(t, f * 2, f * 1.98, .3, v * .7, 'triangle'); tone(t, f * 5.52, f * 5.5, .22, v * .5, 'sine'); tone(t, f * .5, f * .5, .1, v * .7); noise(t, .09, v * 1.6, 3200, 900, 1.5); noise(t + .07, .06, v * .7, 4200, 2600, 3); }, // bottles in a bin
  tide: (t, f, v) => { tone(t, f * 2.02, f * 2, .32, v * .9, 'sine'); tone(t, f * 4.02, f * 4, .16, v * .55, 'sine'); tone(t, f, f, .2, v * .6, 'triangle'); noise(t, .3, v * .45, 900, 3600, .6); }, // a steel drum on the beach
  express: (t, f, v) => { for (const [k, a] of [[1, .7], [1.26, .5], [1.5, .5]]) tone(t, f * k * .95, f * k, .34, v * a, 'triangle'); tone(t, f * 3, f * 3, .3, v * .2, 'square'); noise(t, .3, v * .6, 5200, 3600, .8); }, // a steam whistle
  champ: (t, f, v) => { tone(t, f * .97, f, .32, v * .9, 'sawtooth'); tone(t, f * 1.5, f * 1.5, .3, v * .6, 'sawtooth'); tone(t, f * 2, f * 2, .26, v * .45); }, // two trumpets
};
const sing = (t, foe, note, v) => { const f = 392 * 2 ** ((note + (audio.boss ? -3 : 0)) / 12); VOICE[foe]?.(t, f, v); return f; };
const SFX = {
  // his combo in miniature, a third of its length or less, so that you have heard the rhythm before the first punch
  call: (t, { foe, k }) => { const b = FOES[foe].combos[k].beats, len = b.reduce((a, x) => a + x.gap, 0), pace = Math.min(.36, .95 / len); song = { foe, f: 784 }; let at = t + .04; for (const x of b) { at += x.gap * pace; sing(at, foe, x.note, x.fake ? .06 : .16); } },
  beat: (t, { foe, note, fake, wait = 0 }) => { song = { foe, f: sing(t + wait, foe, note, fake ? .1 : .3) }; if (!fake) tone(t + wait, 190, 70, .12, .4, 'sine'); }, hush: (t, secs) => hush(secs),
  scratch: t => { noise(t, .07, .5, 700, 3400, 5); noise(t + .08, .1, .5, 3600, 600, 5); tone(t + .02, 620, 90, .22, .16, 'sawtooth'); }, // the needle is torn off his record
  read: t => { [0, .1, .2].forEach(d => { tone(t + d, 523, 523, .08, .1); tone(t + d, 659, 659, .08, .1, 'triangle'); }); for (const f of [523, 659, 784, 1046]) { tone(t + .32, f, f, .5, .055, f === 1046 ? 'triangle' : 'square'); } noise(t + .32, .5, .16, 7000, 2500, .8); tone(t + .75, 420, 150, .5, .12, 'triangle'); noise(t + .75, .45, .12, 1100, 350, 1.5); },
  flow: (t, n) => { const f = 587 * 2 ** ((n - 1) / 3); tone(t, f * 1.5, f, .06, .26, 'triangle'); tone(t + .05, f * 1.5, f * 1.5, .16, .16); noise(t, .03, .3, 2600, 1800, 3); },
  combo: (t, id) => ({
    gut: () => { thump(t, 150, 1, .8); tone(t, 330, 70, .34, .3, 'sawtooth'); noise(t + .03, .3, .5, 900, 220, 2); [196, 294, 392].forEach(f => tone(t + .04, f, f, .4, .12)); }, // the air goes out of him
    onetwo: () => { thump(t, 230, 1, .9); [523, 659, 784].forEach((f, i) => tone(t + i * .05, f, f, .12, .14)); for (const f of [784, 1046, 1568]) tone(t + .15, f, f, .4, .1, 'triangle'); noise(t, .12, .5, 4000, 900, .7); }, // one, two, boom
    spin: () => { noise(t, .06, .9, 3800, 1500, .6); thump(t, 180, 1, .6); for (let i = 0; i < 5; i++) tone(t + .06 + i * .07, 1175 - i * 120, 880 - i * 110, .09, .13, 'triangle'); tone(t, 700, 180, .25, .16); }, // slap, and round he goes
    launch: () => { thump(t, 95, 1, 1); thump(t + .05, 210, .8, .8); noise(t, .55, .7, 3400, 160, .5); for (const f of [196, 294, 392, 588]) tone(t, f, f * 1.01, .5, .13, 'sawtooth'); noise(t + .1, .85, .35, 350, 6500, 1.4); tone(t + .1, 260, 2100, .8, .2, 'sine'); tone(t + .1, 262, 2130, .8, .08, 'triangle'); }, // WHAM, and off he flies
  })[id]?.(),
  // a chord built one note at a time: every hit lays the next one on top and winds the string a little tighter, the fourth slams it all down
  juggle: (t, n) => { const F = [523, 659, 784, 1046], f = F[n - 1] || 1046, last = n > 3; thump(t, last ? 85 : 170 + n * 30, last ? 1 : .9, last ? 1 : .6); tone(t, f * .75, f, .06, .2); F.slice(0, n).forEach((k, i) => tone(t + .05, k, k * (last ? 1 : 1.03), last ? .7 : .28, i === n - 1 ? .16 : .07, i === n - 1 ? 'square' : 'triangle')); if (!last) { noise(t + .04, .35, .18 + n * .04, 500, 3000 + n * 900, 1.4); return tone(t + .12, f / 2, f * .75, .55, .05 + n * .03, 'triangle'); } noise(t, .7, .7, 3400, 110, .6); thump(t + .07, 60, 1, .5); for (const k of [130, 196, 262]) tone(t + .02, k, k, .6, .13, 'sawtooth'); tone(t + .08, 2100, 130, .3, .16, 'sine'); },
  drop: (t, v) => { if (v?.early) { tone(t, 466, 440, .16, .13, 'triangle'); tone(t + .17, 415, 392, .16, .13, 'triangle'); tone(t + .34, 370, 130, .5, .16, 'triangle'); tone(t + .34, 372, 131, .5, .04, 'sawtooth'); } else { tone(t, 600, 170, .3, .24, 'triangle'); noise(t + .22, .14, .5, 700, 200, 1); } },
  punch: (t, v) => v === 'spin' ? [0, .13].forEach((d, i) => noise(t + d, .16, .22 + i * .1, 700, 3000 + i * 1500, 1.6)) : v === 'launch' ? (noise(t, .2, .4, 400, 5200, 1.2), tone(t, 180, 900, .16, .16, 'triangle')) : noise(t, v === 'jab' ? .07 : .13, .16, 900, v === 'upper' ? 4200 : 2400, 1.3),
  // the hit note climbs a scale as the streak grows
  hit: (t, v) => { if (v.armor) { tone(t, 270, 150, .1, .45, 'triangle'); return noise(t, .06, .4, 700, 300, 1.2); } /* he hardly feels it while he is busy with a combo */ const k = { jab: 0, body: 1, hook: 2, upper: 3 }[v.kind]; thump(t, [210, 130, 175, 150][k], [.5, .7, .75, .95][k], [.45, .3, .6, .7][k]); if (k === 1) tone(t, 95, 45, .2, .4, 'sine'); const f = 392 * 2 ** ([0, 2, 4, 7, 9][v.chain % 5] / 12 + Math.min(2, Math.floor(v.chain / 5) * .5)); tone(t + .02, f, f, .1, .07, 'triangle'); },
  evade: (t, v) => { if (v === 'open') { hush(0); noise(t, .2, .35, 500, 6000, .9); tone(t, 466, 494, .07, .2); return [932, 1397].forEach(f => tone(t + .08, f, f, .3, .13, 'triangle')); } if (v === 'back') { tone(t + .02, 466, 494, .07, .2); noise(t + .1, .05, .3, 5000, 7000, 1, 'highpass'); return [932, 1175, 1397, 1865].forEach(f => tone(t + .14, f, f, .5, .09, f > 1800 ? 'triangle' : 'square')); } if (v === 'shut') return tone(t, 330, 130, .14, .2, 'triangle'); if (v?.rise) { const o = ac.createStereoPanner(), n = 8, end = v.rise, from = Math.min(.3, end * .4); o.pan.value = v.way === 'left' ? -.8 : v.way === 'right' ? .8 : 0; o.connect(fx); for (let i = 0; i < n; i++) { const u = i / (n - 1), at = t + from + (end - from) * (1 - (1 - u) ** 1.5), f = v.way === 'duck' ? 1175 * 2 ** (-u * 1.6) : v.way === 'side' ? (i % 2 ? 988 : 587) : 440 * 2 ** (u * 1.5); tone(at, f, f * 1.03, .09, .2 + .3 * u, 'triangle', o); tone(at, f, f, .05, .06 + .1 * u, 'square', o); } return; } hush(1.3); noise(t, .34, .85, v?.kind === 'upper' ? 600 : 3600, v?.kind === 'upper' ? 4200 : 380, 1.1); noise(t + .04, .22, .3, 6500, 1500, 1.4); sing(t + .1, v?.foe, 0, .16); for (let i = 0; i < 6; i++) tone(t + .3 + i * .085, 520 - i * 34, i % 2 ? 640 - i * 34 : 400 - i * 34, .08, .17 - i * .018, 'triangle'); }, // WHOOSH through thin air, his own voice, and a wobble while you row with your arms. The band holds its breath meanwhile, for a crank that runs faster and faster until it is time to dodge: falling means duck, to and fro means sideways. open: he missed; back: he pays for it; shut: too late
  wobble: t => { tone(t, 300, 215, .09, .2, 'triangle'); tone(t + .09, 250, 165, .13, .17, 'triangle'); noise(t, .12, .16, 900, 400, 1.2); }, // nothing comes of that punch
  block: t => { noise(t, .05, .35, 700, 350, 1.5); tone(t, 170, 130, .07, .22, 'triangle'); }, lean: t => noise(t, .16, .22, 500, 1700, .9),
  wind: (t, v) => { if (v === 'kick') { tone(t, 150, 460, .16, .16, 'triangle'); tone(t + .15, 460, 240, .16, .12, 'triangle'); return; } const f = { straight: 300, hook: 240, upper: 180, overhead: 380 }[v] || 300; tone(t, f, f * 1.7, .3, song ? .03 : .07, 'sawtooth'); },
  cue: (t, v) => { const f = v === 'hook' ? [780, 520] : v === 'upper' ? [620, 620] : v === 'kick' ? [494, 740] : [660, 880], k = song ? .08 : .2; tone(t, f[0], f[0], .07, k); tone(t + .08, f[1], f[1], .1, k); },
  strike: t => noise(t, .15, song ? .2 : .4, 500, 2600, .8),
  dodge: t => { tone(t, 520, 1040, .13, song ? .08 : .15, 'triangle'); }, perfect: t => { if (song) { tone(t, song.f * 2, song.f * 2, .2, .13, 'triangle'); tone(t + .05, song.f * 4, song.f * 4, .22, .08, 'triangle'); return noise(t, .2, .08, 7000, 3000, .8); } /* the tune answers an octave higher */ [784, 1046, 1318, 1568].forEach((f, i) => tone(t + i * .04, f, f, .22, .14, 'triangle')); noise(t, .4, .14, 6000, 900, .8); },
  hurt: t => { thump(t, 120, 1, .8); tone(t + .02, 330, 80, .3, .22, 'sawtooth'); }, dizzy: t => { for (let i = 0; i < 6; i++) tone(t + i * .09, 900 + (i % 2) * 260, 1100 + (i % 2) * 260, .09, .1, 'sine'); },
  ko: t => { thump(t, 90, 1, 1); noise(t, .7, .5, 2600, 120, .6); tone(t + .1, 300, 1900, .75, .13, 'sine'); }, twinkle: t => [1568, 2093, 2637, 3136].forEach((f, i) => tone(t + i * .05, f, f, .35, .09, 'sine')),
  miss: t => { const k = .92 + Math.random() * .16; noise(t, .22, .34, 3400, 420, 1.4); tone(t + .05, 880 * k, 250 * k, .3, .1, 'sine'); }, puff: (t, { spent, vol }) => { const v = vol * (song ? .35 : 1), k = .94 + Math.random() * .12; if (spent) { noise(t, .15, .6 * v, 1500 * k, 520, 1); noise(t + .24, .13, .3 * v, 700, 1500 * k, 1); } else { noise(t, .32, .46 * v, 1200 * k, 420, 1); noise(t + .52, .24, .2 * v, 600, 1300 * k, 1); } }, winded: t => { tone(t, 330, 196, .26, .14, 'triangle'); noise(t, .24, .22, 500, 1600, 1); noise(t + .28, .4, .22, 1500, 380, 1); }, heh: t => [0, .13, .26].forEach((d, i) => { tone(t + .3 + d, 262 - i * 22, 208 - i * 22, .09, .09, 'triangle'); noise(t + .3 + d, .07, .12, 900, 600, 2); }), fresh: t => { noise(t, .36, .4, 480, 1700, 1); tone(t + .16, 587, 587, .08, .06, 'triangle'); tone(t + .25, 880, 880, .18, .06, 'triangle'); },
  crack: (t, n = 1) => { for (let i = 0; i < min(5, n); i++) { noise(t + .1 + i * .09, .03, .6, 4200, 3000, 4); noise(t + .15 + i * .09, .05, .5, 2600, 1500, 4); tone(t + .12 + i * .09, 880 - i * 110, 330, .16, .12, 'triangle'); } }, // a heart breaks
  pumped: t => { for (let i = 0; i < 3; i++) { noise(t + i * .2, .13, .42, 500 + i * 250, 1700 + i * 600, 1.6); tone(t + i * .2, 150 + i * 50, 250 + i * 90, .14, .24, 'triangle'); } [392, 523, 659, 784].forEach((f, i) => { tone(t + .56 + i * .055, f, f, .2, .13); tone(t + .56 + i * .055, f * 2, f * 2, .24, .08, 'triangle'); }); thump(t + .56, 150, .8, .5); }, squeak: (t, i = 0) => { tone(t, 760 + i * 200, 1250 + i * 260, .1, .17, 'sine'); tone(t + .06, 1300 + i * 200, 1000 + i * 200, .06, .08, 'triangle'); }, // a bicycle pump, then a balloon tied up
  pop: t => { noise(t, .05, 1, 3200, 1300, .5); tone(t, 1000, 240, .07, .4); tone(t + .07, 1500, 700, .2, .1, 'sine'); thump(t, 200, .5, .3); }, letgo: t => { for (let i = 0; i < 12; i++) { const f = 210 + sin(i * 1.1) * 60 + i * 9; tone(t + .12 + i * .085, f, f * 1.25, .08, .13, 'sawtooth'); noise(t + .12 + i * .085, .07, .13, 900 + i * 90, 1500 + i * 90, 2); } tone(t + 1.15, 700, 1500, .14, .1, 'sine'); }, // the air goes out of it with a raspberry
  whirl: t => { for (const [d, a, b] of [[0, 420, 1050], [.17, 1050, 520], [.34, 560, 900], [.5, 900, 300]]) tone(t + d, a, b, .18, .16, 'triangle'); noise(t, .5, .3, 500, 2600, .9); noise(t + .55, .2, .2, 1400, 420, 1); }, // once round and no hold anywhere
  giddy: t => { for (let i = 0; i < 4; i++) { const a = t + .12 + i * .2; tone(a, 1900 - i * 130, 2300 - i * 130, .08, .07, 'sine'); tone(a + .09, 2300 - i * 130, 1800 - i * 130, .09, .06, 'sine'); } },
  stars: t => { tone(t + .05, 1500, 420, .42, .17, 'sine'); for (let i = 0; i < 5; i++) { const a = t + .5 + i * .17; tone(a, 2300 + i % 2 * 300, 3000, .06, .08, 'sine'); tone(a + .07, 3000, 2400, .06, .07, 'sine'); } }, lubdub: t => { tone(t, 135, 55, .13, .85, 'sine'); tone(t, 210, 90, .06, .3, 'triangle'); tone(t + .17, 110, 48, .14, .6, 'sine'); tone(t + .17, 180, 80, .06, .2, 'triangle'); }, // tweet, tweet, and your own heart
  steady: t => { noise(t, .42, .3, 1500, 350, .9); [523, 659, 784].forEach((f, i) => tone(t + .1 + i * .07, f, f, .2, .12, 'triangle')); }, lightsout: t => { tone(t, 1300, 90, .95, .2, 'triangle'); for (let i = 0; i < 4; i++) tone(t + i * .16, 2600 - i * 380, 2100 - i * 380, .09, .08, 'sine'); thump(t + .95, 75, 1, .7); },
  bell: t => { bell(t, .16); }, over: t => { [0, .32, .64].forEach(d => bell(t + d, .16)); }, land: t => { thump(t, 80, .9, .4); }, cheer: (t, v = 1) => { noise(t, 1.3 * v, .17 * v, 900, 1500, .5); noise(t + .1, 1.1 * v, .1 * v, 1900, 1200, .6); },
  tick: t => tone(t, 1300, 1300, .05, .16), ready: t => [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .06, f, f, .25, .13, 'triangle')), charge: t => { tone(t, 90, 520, .62, .22, 'sawtooth'); noise(t, .6, .12, 400, 3800, 2); }, charged: t => { tone(t, 1046, 1046, .3, .16); tone(t + .05, 1568, 1568, .3, .12, 'triangle'); },
  special: (t, v) => { noise(t, .3, .5, 400, 5200, .8); tone(t, 160, v === 'rocket' ? 1400 : 600, .35, .25, 'sawtooth'); if (v === 'hurricane') for (let i = 0; i < 8; i++) noise(t + i * .13, .11, .25, 700, 2600, 1.2); }, smash: t => { thump(t, 75, 1, 1); noise(t, .45, .5, 3000, 150, .6); tone(t, 1200, 200, .2, .12, 'square'); },
  item: t => [880, 1175].forEach((f, i) => tone(t + i * .07, f, f, .14, .12, 'triangle')), heart: t => [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .06, f, f, .18, .14, 'triangle')), buff: t => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(t + i * .045, f, f * 1.02, .26, .12, i % 2 ? 'square' : 'triangle')); noise(t, .4, .12, 900, 7000, .8); }, buffEnd: t => tone(t, 780, 240, .3, .1, 'triangle'),
  poof: t => { noise(t, .22, .4, 2400, 500, .7); tone(t, 700, 1300, .12, .1, 'triangle'); }, snore: t => { noise(t, .7, .16, 180, 420, 3); noise(t + .9, .5, .1, 900, 500, 3); }, wake: t => { [988, 784, 988, 1175].forEach((f, i) => tone(t + i * .05, f, f, .07, .13)); }, boss: t => { for (const f of [98, 147, 196]) tone(t, f, f * .98, 1.1, .16, 'sawtooth'); thump(t, 60, 1, .5); },
  multUp: (t, v = 2) => [0, 4, 7, 12, 16].forEach((n, i) => { const f = 392 * 2 ** ((n + v) / 12); tone(t + i * .05, f, f, .22, .11); tone(t + i * .05, f * 2, f * 2, .26, .09, 'triangle'); }), streakLost: t => [392, 330, 262].forEach((f, i) => tone(t + .12 + i * .09, f, f * .94, .15, .12, 'triangle')), coin: (t, v = 0) => { const f = 988 * 2 ** (v / 12); tone(t, f, f, .06, .1); tone(t + .05, f * 1.335, f * 1.335, .22, .1); }, ui: t => tone(t, 660, 880, .07, .12, 'triangle'),
};
Object.assign(SFX, gymSounds({ tone, noise, thump, bell }));
// A bouncy gym-funk loop: bass and drums, with a brass answer every other bar.
const BASS = [98, 0, 98, 116.5, 0, 98, 130.8, 0, 87.3, 0, 87.3, 98, 0, 116.5, 130.8, 146.8], LEAD = [0, 0, 392, 0, 466, 0, 392, 349, 0, 0, 294, 349, 392, 0, 0, 0, 0, 0, 392, 0, 466, 0, 523, 587, 0, 523, 466, 0, 392, 349, 392, 0];
function sched() {
  if (ac?.state !== 'running' || !vol.music) return; if (next < ac.currentTime) next = ac.currentTime + .05; // what was missed stays missed: no burst
  const st = 60 / ((audio.menu ? 92 : 104) + audio.heat * 7 + (audio.boss ? 8 : 0)) / 4, key = audio.boss ? 2 ** (-3 / 12) : 1; // a boss drops the tune by three notes
  while (next < ac.currentTime + .18) {
    const b = beat % 16, t = next, bar = beat >> 4, sing = (f, len, v, type) => tone(t, f * bend(t), f * bend(t + len), len, v, type, music); if (wob !== dizzy) { wob += (dizzy - wob) * .4; if (Math.abs(dizzy - wob) < .02) wob = dizzy; clear(t); } if (b % 8 === 0 || b === 10) tone(t, 130, 42, .2, .55, 'sine', music); if (b % 8 === 4) { noise(t, .12, .3, 1900, 900, .7, 'bandpass', music); tone(t, 210, 120, .08, .14, 'triangle', music); }
    noise(t, .03, b % 4 === 2 ? .12 : .05, 8000, 7000, 1, 'highpass', music); const n = BASS[b] * key; if (n) { sing(n, st * 1.5, .2, 'sawtooth'); sing(n / 2, st * 1.7, .24, 'sine'); }
    const l = LEAD[beat % 32] * key; if (l && bar % 4 >= 2) { sing(l, .13, .055, 'square'); sing(l * 1.5, .1, .03, 'square'); } if (audio.heat >= 2 && b % 2) noise(t, .04, .07, 5000, 5000, 3, 'bandpass', music);
    beat++; next += st;
  }
}
