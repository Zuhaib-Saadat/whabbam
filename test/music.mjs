// When the music plays: from the first touch or key, never on the pause page or in the background, always back, one tune at a time, nothing late, nothing at all when it is Off.
// A make-believe loudspeaker with a clock of its own, and a make-believe page that can be touched and hidden.
import assert from 'node:assert/strict';
let ticks = new Map(), id = 0, now = 0; globalThis.setInterval = f => (ticks.set(++id, f), id); globalThis.clearInterval = i => ticks.delete(i);
let ac = null, made = 0, notes = [], pitches = [], refuse = false; // refuse: a phone call has the loudspeaker
const param = hat => ({ value: 0, setValueAtTime(v, t) { if (hat && v === 8000) notes.push({ t, now: ac.currentTime }); }, setTargetAtTime() {}, cancelScheduledValues() {}, exponentialRampToValueAtTime() {} }); // the hi-hat is on every step of the tune and in nothing else
const node = hat => ({ frequency: param(hat), gain: param(), Q: param(), connect: x => x, start() { made++; }, stop() {} });
class Speaker {
  currentTime = 0; sampleRate = 100; state = 'suspended'; destination = {}; constructor() { ac = this; }
  createGain() { return node(); } createOscillator() { const n = node(); n.frequency.setValueAtTime = v => { pitches.push(v); }; return n; } createBiquadFilter() { return node(true); } createBufferSource() { return node(); } createDynamicsCompressor() { return node(); } createBuffer() { return { getChannelData: () => new Float32Array(100) }; }
  turn(s) { if (this.state !== s) { this.state = s; this.onstatechange?.(); } }
  async resume() { if (refuse) throw new Error('InvalidStateError'); await null; this.turn('running'); } async suspend() { if (refuse) throw new Error('InvalidStateError'); await null; this.turn('suspended'); }
}
globalThis.window = { AudioContext: Speaker }; const doc = Object.assign(new EventTarget(), { hidden: false });
const { audio } = await import('../public/src/audio.js'), breathe = () => new Promise(r => setImmediate(r));
async function run(secs) { notes = []; for (let t = 0; t < secs - .001; t += .06) { for (const f of [...ticks.values()]) f(); now += .06; if (ac?.state === 'running') ac.currentTime += .06; await breathe(); } return notes; }
const touch = async (n = 'touchend') => { doc.dispatchEvent(new Event(n)); await breathe(); }, hide = async v => { doc.hidden = v; doc.dispatchEvent(new Event('visibilitychange')); await breathe(); };
const gap = l => { const d = l.slice(1).map((n, i) => n.t - l[i].t).sort((a, b) => a - b); return d[d.length >> 1]; }, MENU = 60 / 92 / 4, FIGHT = 60 / 104 / 4, near = (a, b) => Math.abs(a - b) < .002;
const plays = async (what, step, secs = 1.5) => { const l = await run(secs); assert.ok(l.length > 5, what + ': no music'); assert.ok(near(gap(l), step), `${what}: the wrong tune, a step of ${gap(l).toFixed(3)}`); for (const n of l) assert.ok(n.t >= n.now - 1e-9, what + ': a late note'); l.slice(1).forEach((n, i) => assert.ok(n.t - l[i].t > .1, what + ': two notes on top of each other')); return l; };
const silent = async (what, secs = 1) => { assert.equal((await run(secs)).length, 0, what + ': there is music'); };
process.on('unhandledRejection', e => { console.error('a refused loudspeaker was not expected:', e.message); process.exit(1); });

assert.ok(audio.listen, 'audio.listen(document): nothing listens for the first touch'); audio.listen(doc);
// the menu is built before anybody has touched anything
audio.menu = true; audio.play(true); await silent('before the first touch'); assert.equal(ac, null, 'no loudspeaker is asked for before the first touch');
await touch('keydown'); await plays('the first key', MENU);
// into a fight: the new tune starts after the last note of the old one
let last = notes.at(-1).t; audio.menu = false; audio.play(true); assert.equal(ticks.size, 1, 'one tune at a time'); let l = await plays('a fight', FIGHT); assert.ok(l[0].t > last + .1, 'the fight tune starts on top of the menu tune');
// the pause page: silent, also after a touch beside the buttons, also after the app was away
audio.suspend(); await breathe(); await silent('pause'); await touch(); await touch('click'); await silent('a touch on the pause page'); await hide(true); await hide(false); await silent('pause, away and back'); assert.equal(ac.state, 'suspended');
// Settings opened there starts the sound so that you hear what you choose. It must not go on in the background.
audio.start(); await breathe(); await plays('Settings on the pause page', FIGHT); await hide(true); assert.equal(ac.state, 'suspended', 'music in the background'); await touch(); await silent('hidden'); await hide(false); await plays('visible again', FIGHT);
audio.suspend(); await breathe(); audio.resume(); await breathe(); await plays('fight goes on', FIGHT);
// away and back so quickly that the loudspeaker has not even stopped yet
doc.hidden = true; doc.dispatchEvent(new Event('visibilitychange')); doc.hidden = false; doc.dispatchEvent(new Event('visibilitychange')); await breathe(); await plays('a blink', FIGHT);
// a phone call on an iPhone: the loudspeaker is taken away without a word to the page, and refuses to come back until the call is over
refuse = true; ac.turn('interrupted'); await touch(); await silent('a phone call'); made = 0; audio.sfx('block'); assert.equal(made, 0, 'sounds pile up during a call and all come at once afterwards'); await hide(true); await hide(false); await silent('still on the phone');
refuse = false; await touch(); await plays('the first touch after the call', FIGHT); ac.turn('interrupted'); await breathe(); ac.turn('suspended'); await breathe(); await plays('the call ends by itself', FIGHT);
// the page was busy for two seconds: what was missed is not made up for
ac.currentTime += 2; await plays('after a long stall', FIGHT);
// the end of a fight, the result page, the menu again
audio.play(false); await silent('result page'); await touch(); await hide(true); await hide(false); await silent('result page after a touch and a while away'); audio.menu = true; audio.play(true); await plays('back on the menu', MENU);
// Off is off: not one note is even prepared, whatever happens, and On goes on at once without a burst
audio.volume({ music: 0, sfx: .8 }); made = 0; await silent('Off'); audio.menu = false; audio.play(true); await touch(); await hide(true); await hide(false); await silent('Off, a new fight'); assert.equal(made, 0, 'Off, and yet something was started');
audio.volume({ music: .7, sfx: .8 }); await plays('On again', FIGHT);
{ // dizzy: out of tune by a half tone at most, on the very same beat, and clean again about a second later, or at once with the next tune
  const heard = async (what, secs) => { pitches = []; await plays(what, FIGHT, secs); return [...new Set(pitches)]; }; audio.play(true); const clean = await heard('before', 9.4), off = l => l.filter(f => !clean.some(c => Math.abs(c - f) < 1e-6)); assert.ok(clean.length > 8);
  audio.dizzy(true); const odd = off(await heard('dizzy', 9.4)); assert.ok(odd.length > 20, 'it wobbles'); for (const f of odd) assert.ok(clean.some(c => Math.abs(Math.log2(f / c)) <= 1.001 / 12), 'no more than a half tone: ' + f);
  audio.dizzy(false); await heard('sobering up', 2.4); assert.deepEqual(off(await heard('after', 4)), [], 'clean again'); audio.dizzy(true); await heard('again', 2); audio.play(true); assert.deepEqual(off(await heard('a new tune', 4)), [], 'a new tune starts clean'); }
for (const n of ['whirl', 'giddy']) { const was = made; audio.sfx(n); assert.ok(made > was, 'no sound for ' + n); }
console.log('music: ok');
