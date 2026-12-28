// Everything is synthesised: no sound files to download.
let ac, master, music, fx, vol = { music: .7, sfx: .8 }, noiseBuf, timer = 0, next = 0, beat = 0;
export const audio = {
  boss: false, menu: false, heat: 0, // the music speeds up with the streak
  start() {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = .55;
      const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination); music = ac.createGain(); music.connect(master); fx = ac.createGain(); fx.connect(master); this.volume(vol);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume();
  },
  volume(v) { vol = v; if (fx) { music.gain.value = .6 * v.music; fx.gain.value = 1.3 * v.sfx; } },
  suspend() { ac?.suspend(); }, resume() { ac?.resume(); },
  play(on) { clearInterval(timer); timer = 0; if (on && ac) { next = ac.currentTime + .05; beat = 0; timer = setInterval(sched, 60); } },
  get playing() { return !!timer; },
  sfx(n, v) { if (ac && SFX[n]) SFX[n](ac.currentTime, v); },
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
const thump = (t, f, v, n) => { tone(t, f, f * .32, .16, v, 'sine'); noise(t, .07, n, 2200, 300, .7); };
const bell = (t, v) => { for (const [f, l] of [[880, 1.1], [1320, .8], [2217, .5], [2960, .35]]) tone(t, f, f * .995, l, v, 'sine'); noise(t, .03, v, 5000, 3000); };
const SFX = {
  punch: (t, v) => noise(t, v === 'jab' ? .07 : .13, .16, 900, v === 'upper' ? 4200 : 2400, 1.3),
  // the hit note climbs a scale as the streak grows
  hit: (t, v) => { const k = { jab: 0, body: 1, hook: 2, upper: 3 }[v.kind]; thump(t, [210, 130, 175, 150][k], [.5, .7, .75, .95][k], [.45, .3, .6, .7][k]); if (k === 1) tone(t, 95, 45, .2, .4, 'sine'); const f = 392 * 2 ** ([0, 2, 4, 7, 9][v.chain % 5] / 12 + Math.min(2, Math.floor(v.chain / 5) * .5)); tone(t + .02, f, f, .1, .07, 'triangle'); },
  block: t => { noise(t, .05, .35, 700, 350, 1.5); tone(t, 170, 130, .07, .22, 'triangle'); }, lean: t => noise(t, .16, .22, 500, 1700, .9),
  wind: (t, v) => { const f = { straight: 300, hook: 240, upper: 180, overhead: 380 }[v]; tone(t, f, f * 1.7, .3, .07, 'sawtooth'); }, cue: (t, v) => { const f = v === 'hook' ? [780, 520] : v === 'upper' ? [620, 620] : [660, 880]; tone(t, f[0], f[0], .07, .2); tone(t + .08, f[1], f[1], .1, .2); },
  strike: t => noise(t, .15, .4, 500, 2600, .8),
  dodge: t => { tone(t, 520, 1040, .13, .15, 'triangle'); }, perfect: t => { [784, 1046, 1318, 1568].forEach((f, i) => tone(t + i * .04, f, f, .22, .14, 'triangle')); noise(t, .4, .14, 6000, 900, .8); },
  hurt: t => { thump(t, 120, 1, .8); tone(t + .02, 330, 80, .3, .22, 'sawtooth'); }, dizzy: t => { for (let i = 0; i < 6; i++) tone(t + i * .09, 900 + (i % 2) * 260, 1100 + (i % 2) * 260, .09, .1, 'sine'); },
  ko: t => { thump(t, 90, 1, 1); noise(t, .7, .5, 2600, 120, .6); tone(t + .1, 300, 1900, .75, .13, 'sine'); }, twinkle: t => [1568, 2093, 2637, 3136].forEach((f, i) => tone(t + i * .05, f, f, .35, .09, 'sine')),
  bell: t => { bell(t, .16); }, over: t => { [0, .32, .64].forEach(d => bell(t + d, .16)); }, land: t => { thump(t, 80, .9, .4); }, cheer: (t, v = 1) => { noise(t, 1.3 * v, .17 * v, 900, 1500, .5); noise(t + .1, 1.1 * v, .1 * v, 1900, 1200, .6); },
  tick: t => tone(t, 1300, 1300, .05, .16), ready: t => [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .06, f, f, .25, .13, 'triangle')), charge: t => { tone(t, 90, 520, .62, .22, 'sawtooth'); noise(t, .6, .12, 400, 3800, 2); }, charged: t => { tone(t, 1046, 1046, .3, .16); tone(t + .05, 1568, 1568, .3, .12, 'triangle'); },
  special: (t, v) => { noise(t, .3, .5, 400, 5200, .8); tone(t, 160, v === 'rocket' ? 1400 : 600, .35, .25, 'sawtooth'); if (v === 'hurricane') for (let i = 0; i < 8; i++) noise(t + i * .13, .11, .25, 700, 2600, 1.2); }, smash: t => { thump(t, 75, 1, 1); noise(t, .45, .5, 3000, 150, .6); tone(t, 1200, 200, .2, .12, 'square'); },
  item: t => [880, 1175].forEach((f, i) => tone(t + i * .07, f, f, .14, .12, 'triangle')), heart: t => [523, 659, 784, 1046].forEach((f, i) => tone(t + i * .06, f, f, .18, .14, 'triangle')), buff: t => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(t + i * .045, f, f * 1.02, .26, .12, i % 2 ? 'square' : 'triangle')); noise(t, .4, .12, 900, 7000, .8); }, buffEnd: t => tone(t, 780, 240, .3, .1, 'triangle'),
  poof: t => { noise(t, .22, .4, 2400, 500, .7); tone(t, 700, 1300, .12, .1, 'triangle'); }, snore: t => { noise(t, .7, .16, 180, 420, 3); noise(t + .9, .5, .1, 900, 500, 3); }, wake: t => { [988, 784, 988, 1175].forEach((f, i) => tone(t + i * .05, f, f, .07, .13)); }, boss: t => { for (const f of [98, 147, 196]) tone(t, f, f * .98, 1.1, .16, 'sawtooth'); thump(t, 60, 1, .5); },
  multUp: (t, v = 2) => [0, 4, 7, 12, 16].forEach((n, i) => { const f = 392 * 2 ** ((n + v) / 12); tone(t + i * .05, f, f, .22, .11); tone(t + i * .05, f * 2, f * 2, .26, .09, 'triangle'); }), streakLost: t => [392, 330, 262].forEach((f, i) => tone(t + .12 + i * .09, f, f * .94, .15, .12, 'triangle')), coin: (t, v = 0) => { const f = 988 * 2 ** (v / 12); tone(t, f, f, .06, .1); tone(t + .05, f * 1.335, f * 1.335, .22, .1); }, ui: t => tone(t, 660, 880, .07, .12, 'triangle'),
};
// A bouncy gym-funk loop: bass and drums, with a brass answer every other bar.
const BASS = [98, 0, 98, 116.5, 0, 98, 130.8, 0, 87.3, 0, 87.3, 98, 0, 116.5, 130.8, 146.8], LEAD = [0, 0, 392, 0, 466, 0, 392, 349, 0, 0, 294, 349, 392, 0, 0, 0, 0, 0, 392, 0, 466, 0, 523, 587, 0, 523, 466, 0, 392, 349, 392, 0];
function sched() {
  const st = 60 / ((audio.menu ? 92 : 104) + audio.heat * 7 + (audio.boss ? 8 : 0)) / 4, key = audio.boss ? 2 ** (-3 / 12) : 1; // a boss drops the tune by three notes
  while (next < ac.currentTime + .18) {
    const b = beat % 16, t = next, bar = beat >> 4; if (b % 8 === 0 || b === 10) tone(t, 130, 42, .2, .55, 'sine', music); if (b % 8 === 4) { noise(t, .12, .3, 1900, 900, .7, 'bandpass', music); tone(t, 210, 120, .08, .14, 'triangle', music); }
    noise(t, .03, b % 4 === 2 ? .12 : .05, 8000, 7000, 1, 'highpass', music); const n = BASS[b] * key; if (n) { tone(t, n, n, st * 1.5, .2, 'sawtooth', music); tone(t, n / 2, n / 2, st * 1.7, .24, 'sine', music); }
    const l = LEAD[beat % 32] * key; if (l && bar % 4 >= 2) { tone(t, l, l, .13, .055, 'square', music); tone(t, l * 1.5, l * 1.5, .1, .03, 'square', music); } if (audio.heat >= 2 && b % 2) noise(t, .04, .07, 5000, 5000, 3, 'bandpass', music);
    beat++; next += st;
  }
}
