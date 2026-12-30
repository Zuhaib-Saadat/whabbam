// Small tips on the main menu. The name of the game steps aside, as it does for the launch show, and the player's own boxer says one in a speech bubble.
// Tapping the bubble brings the next one; SHOW ME opens the gym lesson about it. Every number comes out of the rules, so that a tip cannot become a lie.
import { Sim, COMBOS, JUGGLE, WOOZY, PUMP, STREAK_STEP, REWARD, SPECIAL } from './sim.js';
import { MODES, starsFor } from './modes.js';
import { FOES } from './foes.js';
import { coinsFor, newTally } from './club.js';
import { DEFAULT } from './look.js';
import { MOVES, SKILLS } from './tutorial.js';

// ---------------------------------------------------------------- what they say. *word* is printed in red
const word = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n] ?? String(n), times = n => ({ 2: 'double', 3: 'triple' })[n] || word(n) + ' times the', pay = t => coinsFor({ ...newTally(), ...t }), top = s => s[0].toUpperCase() + s.slice(1);
const MOST = Object.getOwnPropertyDescriptor(Sim.prototype, 'mult').get.call({ chain: 1e6 }), BOSS = [2, 3, 4, 5, 6, 7, 8, 9, 10].find(round => FOES[MODES.gauntlet.next({ round, rand: () => .5 })].boss), nth = n => word(n).replace(/ve$/, 'f').replace(/t$/, '') + 'th', { gauntlet, rush } = MODES;
const TOUCH = { go: 'swipe ', body: 'down', jab: 'tap', tap2: 'tap left, tap right', up: 'swipe up', down: 'swipe down', left: 'swipe left', side: 'sideways', hold: 'Hold' }, KEYS = { go: 'press ', body: 'S', jab: 'A', tap2: 'press A, press D', up: 'press W', down: 'press S', left: 'press E', side: 'Q', hold: 'Hold space' };
const on = learn => ({ learn }), did = (id, key, n) => f => f.learned.has(id) || f.s[key] >= n, beaten = id => f => !!f.wins[id];
// lv: 0 for everybody, 1 and 2 for whoever has fought a little and a lot. to: where SHOW ME goes, in the words of openGym(g, to). known: has it been learned or used already? Then it comes less often. Everybody gets those of level 0 first, in this order.
export const TIPS = [
  { id: 'arrow', lv: 0, say: 'See an *arrow*? Go that way! Arrows never lie.', known: f => f.s.dodge >= 60 },
  { id: 'guard', lv: 0, say: 'Face covered? *Hit low.* Belly covered? *Hit high.* Easy!', known: f => f.s.body >= 40 },
  { id: 'breath', lv: 0, say: 'Is the bar *red*? Tired punches are slow, and many of them miss!', to: on('breathe'), known: did('breathe', 'fit', 15) },
  { id: 'perfect', lv: 0, say: 'Dodge at the *last moment*: time slows and your hits score double.', known: f => f.s.perfect >= 15 },
  { id: 'special', lv: 0, say: w => `*SPECIAL* full? ${w.hold} until your glove glows, then let go!`, known: f => f.s.special >= 5 },
  { id: 'mult', lv: 0, say: `*${top(word(STREAK_STEP))} hits or dodges in a row* raise your multiplier, up to X${MOST}!`, known: f => f.s.streak >= 40 },
  { id: 'rest', lv: 0, say: 'Out of breath? *Stop punching* for a moment. Dodging helps too.', to: on('breathe'), known: did('breathe', 'fit', 15) },
  { id: 'empty', lv: 0, say: 'Never punch with an *empty* bar: miss, and he hits you back!', to: on('breathe'), known: f => f.s.fit >= 30 },
  { id: 'gym', lv: 0, say: '*Tutorials* teach every big move, and getting hit there is free.', to: {}, known: f => f.learned.size >= 3 },
  { id: 'payback', lv: 1, say: '*He evades?* Do not punch! Dodge first, then *any punch* is a WHABBAM!', to: on('payback'), known: did('payback', 'payback', 3) },
  { id: 'stars', lv: 1, say: `*Seeing stars?* For ${word(WOOZY.secs)} seconds, the next hit can be your last!`, to: on('stars'), known: f => f.learned.has('stars') },
  { id: 'dazed', lv: 1, say: `Seeing stars? *No big moves*, and punches cost ${times(WOOZY.cost)} breath. Dodge!`, to: on('stars'), known: f => f.learned.has('stars') },
  { id: 'pumped', lv: 1, say: `Beat *${word(PUMP.after)} in a row* to get PUMPED: ${word(PUMP.hearts)} extra hearts for the next one!`, to: on('pumped'), known: f => f.learned.has('pumped') },
  { id: 'gut', lv: 1, say: w => `*GUT BUSTER:* ${w.go}${COMBOS.gut.seq.map(k => w[k]).join(', ')}. On the beat!`, to: on('gut'), known: f => f.learned.has('gut') },
  { id: 'onetwo', lv: 1, say: w => `*ONE-TWO-BOOM:* ${w.tap2}, ${w.up}. On the beat!`, to: on('onetwo'), known: f => f.learned.has('onetwo') },
  { id: 'spin', lv: 1, say: w => `*TURNAROUND:* slip left at the *last moment*, then ${w.left}!`, to: on('spin'), known: f => f.learned.has('spin') },
  { id: 'launch', lv: 1, say: w => `*WHABBAM!* Duck at the last moment, then ${w.up}. Bye bye!`, to: on('launch'), known: did('launch', 'launch', 8) },
  { id: 'gift', lv: 1, say: `*${top(word(REWARD))} in a row?* Your corner may throw you powers, even a heart!`, known: f => f.s.catches >= 8 },
  { id: 'tune', lv: 1, say: `Every boxer has *${word(FOES.chef.combos.length)} combos*. Learn them like songs!`, to: { foe: 'chef', k: 0 }, known: f => f.got >= 3 },
  { id: 'coins', lv: 1, say: `A knockout pays *${pay({ ko: 1 })} coins*, and the *goals* of the day pay even more!`, known: f => f.goals > 0 },
  { id: 'juggle', lv: 2, say: `Flying? *Watch the bar*: it moves. Up to ${word(JUGGLE.flights.length)} hits, each one *harder*!`, to: on('launch'), known: f => f.s.juggle >= 10 },
  { id: 'stagger', lv: 1, say: 'Hit in the middle of a combo? *Dodge* the next punch, then hit back!', known: f => f.s.read >= 5 },
  { id: 'read', lv: 2, say: 'Dodge a *whole combo* and the other one is worn out. Your turn!', to: { foe: 'chef', k: 0 }, known: f => f.s.read >= 5 },
  { id: 'break', lv: 2, say: 'Only a *WHABBAM!* breaks a combo. Tickling does nothing.', to: on('launch'), known: f => f.s.launch >= 20 },
  { id: 'mix', lv: 2, say: 'Always the same punch? He *evades* that more often. Mix it up!', to: on('payback'), known: f => f.s.payback >= 10 },
  { id: 'rocket', lv: 2, say: w => `Glove glowing? ${top(w.up)} for a *ROCKET*, ${w.side} for a *HURRICANE*.`, known: f => f.s.special >= 25 },
  { id: 'price', lv: 1, say: `A *special* costs up to ${Math.round(Math.max(...Object.values(SPECIAL).map(d => d.breath)) * 100)}% of your breath. Is there enough left?`, known: f => f.s.special >= 25 },
  { id: 'gloves', lv: 2, say: 'Better *gloves* miss less and stay faster when you are tired.', known: f => f.gloves },
  { id: 'kit', lv: 2, say: 'A banana in your *corner kit*? Every dodge gives more breath!', known: f => f.kit },
  { id: 'look', lv: 1, say: 'Big hair? New eyes? Look in the *locker room*, much of it is *free*!', known: f => f.dressed },
  { id: 'designs', lv: 2, say: '*MY DESIGNS* keeps your favourite looks. *RESET* brings the old you back.', known: f => f.designs > 1 },
  { id: 'outfit', lv: 2, say: 'Now and then a *mystery outfit* waits for you. Wear it for one fight!', known: f => f.outfits > 0 },
  { id: 'gauntlet', lv: 1, say: `*Gauntlet:* ${word(gauntlet.hearts)} hearts for the whole run, a boss every ${nth(BOSS)} round.`, known: f => f.best > 0 && f.s.ko >= 15 },
  { id: 'ladder', lv: 1, say: `*Title Ladder:* win without a scratch and get *${word(starsFor(0))} stars*.`, known: f => Object.keys(f.wins).length >= 3 },
  { id: 'rush', lv: 2, say: `*Rush:* a hit costs ${word(rush.HIT)} seconds, a knockout wins you ${word(rush.KO)}.`, known: f => f.rush > 0 },
  { id: 'snooze', lv: 1, say: '*Captain Snooze* is asleep? Punch away. That is no time to be nice.', known: beaten('snooze') },
  { id: 'magic', lv: 2, say: '*Marvo* starts a punch, then swaps it. Trust the arrow, not the glove!', known: beaten('magic') },
  { id: 'roo', lv: 2, say: '*Jabaroo Jack* kicks. Ducking does not help, so lean *sideways*!', known: beaten('roo') },
];
export const text = (t, touch = true) => typeof t.say === 'function' ? t.say(touch ? TOUCH : KEYS) : t.say, plain = s => s.replaceAll('*', '');
export const taught = to => !!to && (!to.learn || to.learn in MOVES || to.learn in SKILLS); // no button for a lesson that does not exist

// ---------------------------------------------------------------- which one next
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, count = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
// What the player has done so far. Anything missing or broken counts as nothing.
export function facts(store, club) {
  const get = (k, d) => { try { return store.get(k, d) ?? d; } catch { return d; } }, gym = obj(get('gym', {})), l = v => Array.isArray(v) ? v : [], s = {}; for (const k in newTally()) s[k] = count(club?.stats?.[k]);
  return { s, learned: new Set(l(gym.learned)), got: l(gym.got).length, wins: obj(get('ladder', {})), best: count(get('best', 0)), rush: count(get('best.rush', 0)), goals: l(club?.day?.paid).length, gloves: !!club && (club.look?.gloves || 'classic') !== 'classic', kit: !!club && (club.look?.kit || 'none') !== 'none', outfits: count(obj(get('present', {})).had), dressed: Object.keys(DEFAULT).some(k => club?.look && k in club.look && club.look[k] !== DEFAULT[k]), designs: l(get('designs', [])).length };
}
const RECENT = 10; // so many others come before one is said again
export class Tips {
  // seen: every tip that has been read, the latest at the end. last: the last one shown, read or not
  constructor(store, rand = Math.random) { this.store = store; this.rand = rand; let s = {}; try { s = obj(store.get('tips', {})); } catch {} this.seen = [...new Set(Array.isArray(s.seen) ? s.seen : [])].filter(id => TIPS.some(t => t.id === id)); this.last = typeof s.last === 'string' ? s.last : ''; }
  save() { try { this.store.set('tips', { seen: this.seen, last: this.last }); } catch {} }
  // First what is new to them and fits how far they are, the basics in order. After that chance decides, with three times the odds for what they have not learned or used yet. Never the same one twice in a row.
  next(f) {
    const lv = f.s.ko < 3 ? 0 : f.s.ko < 15 ? 1 : 2, all = TIPS.filter(t => t.id !== this.last), odds = t => t.known(f) || t.lv > lv ? 1 : 3, fresh = all.filter(t => !this.seen.includes(t.id) && odds(t) > 1), from = fresh.length ? fresh : all.filter(t => !this.seen.slice(-RECENT).includes(t.id));
    let r = this.rand() * from.reduce((n, t) => n + odds(t), 0); const t = fresh.length && !fresh[0].lv ? fresh[0] : from.find(t => (r -= odds(t)) < 0) || from.at(-1); this.last = t.id; this.save(); return t;
  }
  read(t) { this.seen = [...this.seen.filter(id => id !== t.id), t.id]; this.save(); }
}

// ---------------------------------------------------------------- the bubble. Called with every frame of the menu; every other page throws it away together with the rest of #ui
export const secsFor = s => 2 + plain(s).length * .072; // slow enough for a ten year old: some 14 letters a second, after two seconds to notice it
const PADS = 34, REST = 4.5, SEEN = 2; // seconds between two tips; seconds until one counts as seen. PADS: the air beside the words
let tips = null, box = null, tip = null, up = false, left = 0, age = 0, wait = 0, nod = 0;
export function step(g, dt, stage, openGym) {
  const ui = g.$('ui'); if (!ui.classList.contains('live')) { box = null; up = false; return; } if (!box?.isConnected) build(g, ui, openGym);
  const busy = stage.act === 'launch'; if (!up) { wait = busy ? Math.max(wait, 1.6) : wait - dt; if (wait <= 0) say(g); return; } // the launch show needs the room, and the name comes back in between
  if (age < SEEN && age + dt >= SEEN) tips.read(tip); age += dt; if (busy) return hush(g); if (!stage.bag.length || stage.bag.at(-1) === 'launch') { if (stage.act === 'idle') stage.len = Math.max(stage.len, stage.t + .3); } // the big show waits until he has finished
  if (!g.set.calm && stage.act === 'idle' && age < 1.3 && (nod -= dt) <= 0) { nod = .17 + Math.random() * .12; g.me.head.kick([0, 1.1, 0], [Math.random() * 3 - 1, 0, Math.random() * 6 - 3], [.5, -.7, .5]); } // he talks with his whole head
  if ((left -= dt) <= 0) { if (box.querySelector(':focus-visible')) left = 1; else hush(g); }
}
function build(g, ui, openGym) {
  tips ||= new Tips(g.store); box = Object.assign(document.createElement('div'), { id: 'menuTip', className: 'off', innerHTML: '<div><button class="say"><span></span><svg viewBox="0 0 40 24" aria-hidden="true"><path d="M4 0 Q8 14 22 22 Q20 10 32 0"/></svg></button><button class="learn">SHOW ME</button></div>' }); const [b, how] = box.querySelectorAll('button'), h1 = ui.querySelector('h1'); b.disabled = how.disabled = true;
  b.onclick = () => { g.sfx('ui'); if (age < SEEN && age > .5) tips.read(tip); say(g, true); }; how.onclick = () => { if (!up) return; g.sfx('ui'); tips.read(tip); openGym(tip.to); }; ui.append(box); up = false; h1.classList.toggle('speaks', g.set.calm); /* less movement: the name keeps out of the way all the time */ wait = g.set.calm ? .2 : h1.classList.contains('quick') ? 1.1 : 2.5;
}
const esc = s => s.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
function say(g, tapped = false) {
  tip = tips.next(facts(g.store, g.club)); const s = text(tip, g.touch), [b, how] = box.querySelectorAll('button'); b.firstChild.innerHTML = esc(s).replace(/\*(.+?)\*/g, '<b>$1</b>'); b.style.width = ''; b.style.width = b.firstChild.offsetWidth + b.offsetWidth - b.clientWidth + PADS + 'px'; /* balanced lines are shorter than the bubble would be */ b.setAttribute('aria-label', `Tip: ${plain(s)} Tap for another.`); b.ariaLive = tapped ? 'polite' : 'off'; // read out only for whoever asks for it
  how.hidden = !taught(tip.to); b.disabled = how.disabled = false; up = true; age = nod = 0; left = secsFor(s) * (g.set.calm ? 1.5 : 1); box.className = 'on' + (tapped ? ' again' : '') + (how.hidden ? '' : ' more'); if (tapped) { const d = box.firstChild; d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; } box.parentNode.querySelector('h1').classList.add('speaks'); if (!g.set.calm) g.me.head.kick([0, 2, 0], [0, 0, 0], [1, -1.5, 1]);
}
function hush(g) { up = false; wait = g.set.calm ? 1.2 : REST; box.className = 'off'; for (const b of box.querySelectorAll('button')) b.disabled = true; if (!g.set.calm) box.parentNode.querySelector('h1').classList.remove('speaks'); }
