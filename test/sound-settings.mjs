// The music and sounds the player chose are what they hear: after a reload, in a fight, in a lesson, with broken saves and with two tabs open.
import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
const src = f => readFileSync(new URL(`../public/src/${f}.js`, import.meta.url), 'utf8'), made = [], ctx = { currentTime: 1, state: 'running' };
const param = v => { const p = { events: [], now: v, get value() { return p.now; }, set value(x) { if (!Number.isFinite(x)) throw new TypeError('the browser refuses ' + x); p.now = x; }, setValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues(t) { p.events = p.events.filter(e => e.t < t); }, setTargetAtTime(x, t) { assert.ok(Number.isFinite(x)); p.events.push({ x, t }); },
  at(t) { return p.events.filter(e => e.t <= t).sort((a, b) => a.t - b.t).at(-1)?.x ?? p.now; } }; return p; }; // at: where the level has settled by then
const node = () => ({ gain: param(1), frequency: param(0), Q: param(0), pan: param(0), connect: x => x, start() {}, stop() {} });
globalThis.window = { AudioContext: class { constructor() { Object.assign(this, { sampleRate: 100, destination: {}, createGain() { const g = node(); made.push(g); return g; }, createOscillator: node, createBiquadFilter: node, createBufferSource: node, createStereoPanner: node, createDynamicsCompressor: node, createBuffer: () => ({ getChannelData: () => new Float32Array(100) }), resume() {}, suspend() {} }); } get currentTime() { return ctx.currentTime; } get state() { return ctx.state; } } };
globalThis.location = { pathname: '/' }; const { SAVES } = await import('../public/src/trial.js'); const saved = new Map(); let heard = []; globalThis.localStorage = { getItem: k => saved.get(k) ?? null, setItem: (k, v) => saved.set(k, String(v)) }; globalThis.addEventListener = (n, f) => { if (n === 'storage') heard.push(f); };
// The lines of main.js that read the saved settings, as they stand there, so that forgetting to pass them on is noticed too.
const lines = src('main').split('\n').filter(l => /^(const (store|set) = |sound\()/.test(l)).join('\n'), sound = await import('../public/src/sound.js').then(m => m.sound, () => null); let n = 0;
async function open(value) { // a page that has just been opened, with this in the store
  if (value !== undefined) saved.set('slipslam.set', value); made.length = 0; heard = []; const { audio } = await import('../public/src/audio.js?' + n++);
  const set = new Function('SAVES', 'audio', 'sound', 'matchMedia', 'qs', 'document', lines + '\nreturn { set, store };')(SAVES, audio, sound, () => ({ matches: false }), new URLSearchParams(), {}); audio.start(); audio.play(true); const [, music, fx] = made;
  return { audio, ...set, level: (t = ctx.currentTime + 60) => [music.gain.at(t), fx.gain.at(t)], close: () => audio.play(false), tap(k, v) { set.set[k] = v; set.store.set('set', set.set); audio.volume(set.set); } };
}
const near = (got, music, sfx, why) => { assert.ok(Math.abs(got[0] - .6 * music) < 1e-9, `${why}: music ${got[0]} instead of ${.6 * music}`); assert.ok(Math.abs(got[1] - 1.3 * sfx) < 1e-9, `${why}: sounds ${got[1]} instead of ${1.3 * sfx}`); };
for (const music of [0, .35, .7]) for (const sfx of [0, .4, .8]) { const why = `music ${music}, sounds ${sfx}`;
  let p = await open('{}'); p.tap('music', music); p.tap('sfx', sfx); near(p.level(), music, sfx, why + ', chosen'); p.close();
  p = await open(); near(p.level(), music, sfx, why + ', opened again'); const t = ctx.currentTime;
  p.audio.sfx('hush', 3); near(p.level(t + 1), music * .42, sfx, why + ', his combo'); near(p.level(t + 9), music, sfx, why + ', after his combo'); p.audio.sfx('hush', 3); p.audio.play(true); near(p.level(t + 1), music, sfx, why + ', the fight left in the middle of his combo');
  p.audio.band = .4; p.audio.volume(p.set); near(p.level(), music * .4, sfx, why + ', a lesson'); p.audio.sfx('hush', 0); p.tap('music', .7); near(p.level(), .28, sfx, why + ', music tapped during a lesson'); p.audio.band = 1; p.audio.volume(p.set); near(p.level(), .7, sfx, why + ', after the lesson'); p.close(); }
for (const bad of ['', 'nonsense', 'null', '5', '"loud"', '[]', '{"music":"loud","sfx":null}', '{"music":-1,"sfx":7}', '{"dodge":"touch"}']) { const p = await open(bad); near(p.level(), .7, .8, 'saved ' + bad); assert.deepEqual([p.set.music, p.set.sfx], [.7, .8], 'the settings page shows what is heard'); p.close(); }
{ const p = await open('{"dodge":"touch","need":8,"music":0,"sfx":0.4}'); near(p.level(), 0, .4, 'an old save'); assert.deepEqual([p.set.dodge, p.set.need], ['touch', 8]);
  saved.set('slipslam.set', '{"music":0.35,"sfx":0}'); heard.forEach(f => f({ key: 'slipslam.set' })); near(p.level(), .35, 0, 'chosen in another tab'); p.tap('need', 17); const s = JSON.parse(saved.get('slipslam.set')); assert.deepEqual([s.music, s.sfx], [.35, 0], 'another setting must not bring the old sound back'); p.close(); }
assert.ok(!/audio\.volume\(\{/.test(src('gym')), 'the gym turns down audio.band, so that a tap in the settings does not undo it');
console.log('sound settings: 9 choices heard after opening again, broken saves and two tabs fine');
