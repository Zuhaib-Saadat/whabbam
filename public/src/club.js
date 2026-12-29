// The player's club card: coins, what he owns, daily goals and trophies. No drawing here. Nothing can be bought with real money.
import { MOVED, SLOTS, item, clean, DEFAULT, COLOURS, SIZES } from './look.js';
import { holds } from './belts.js';
import { FOES } from './foes.js';
import { XP, COINS, TIER, GYM, WORK, REWARDS, levelOf, fightXp, headStart, starsOf, beltsOf, skillOf, skillXp } from './levels.js';

// what one fight adds up to; the names double as lifetime totals
export const newTally = () => ({ hits: 0, upper: 0, hook: 0, body: 0, dodge: 0, perfect: 0, ko: 0, boss: 0, special: 0, catches: 0, combo: 0, launch: 0, juggle: 0, read: 0, payback: 0, fit: 0, streak: 0, fights: 0, rush: 0, score: 0, rival: 0, modes: 0, skill: 0 });
export function count(t, e, foe) {
  t.skill += skillOf(e);
  if (e.type === 'hit') { t.hits++; if (['upper', 'hook', 'body'].includes(e.kind) && !e.special) t[e.kind]++; }
  else if (e.type === 'dodge') { t.dodge++; if (e.perfect) t.perfect++; }
  else if (e.type === 'ko') { t.ko++; if (foe?.boss) t.boss++; if (e.fit) t.fit++; }
  else if (e.type === 'special') t.special++; else if (e.type === 'caught') t.catches++;
  else if (e.type === 'combo') { t.combo++; if (e.payback) t.payback++; if (e.id === 'launch') { t.launch++; t.hits++; t.upper++; } else if (e.id === 'spin') { t.hits++; t.hook++; } } // the other two end with a punch that has been counted already
  else if (e.type === 'juggle') { t.juggle++; t.hits++; if (['upper', 'hook', 'body'].includes(e.kind)) t[e.kind]++; } else if (e.type === 'read') t.read++;
}
const MOST = ['streak', 'rush', 'score', 'modes']; // these keep the best, the others add up
export const coinsFor = t => t.ko * 10 + t.boss * 25 + t.dodge + t.perfect * 2 + t.launch * 3 + t.read * 5 + Math.floor(t.streak / 5) + (t.hits > 9 ? 5 : 0);

export const TROPHIES = [
  { id: 'first', name: 'First steps', text: 'Knock out 10 boxers', key: 'ko', need: 10, coins: 100 },
  { id: 'special', name: 'Something special', text: 'Land 40 special attacks', key: 'special', need: 40, slot: 'hair', item: 'flame' },
  { id: 'dodge', name: 'Slippery', text: 'Dodge 300 punches', key: 'dodge', need: 300, slot: 'face', item: 'ninja' },
  { id: 'perfect', name: 'By a whisker', text: 'Make 100 perfect dodges', key: 'perfect', need: 100, slot: 'back', item: 'wings' },
  { id: 'streak', name: 'Untouchable', text: 'Reach a streak of 100', key: 'streak', need: 100, slot: 'dance', item: 'moon' },
  { id: 'rush', name: 'Beat the clock', text: 'Score 150,000 in a Rush', key: 'rush', need: 150000, slot: 'sparks', item: 'bolts' },
  { id: 'boss', name: 'Giant slayer', text: 'Knock out 5 bosses', key: 'boss', need: 5, coins: 400 },
  { id: 'stars', name: 'Star pupil', text: 'Earn 20 ladder stars', key: 'stars', need: 20, slot: 'hat', item: 'halo' },
  { id: 'launch', name: 'Lift-off', text: 'Launch 25 boxers with a WHABBAM!', key: 'launch', need: 25, slot: 'sparks', item: 'pow' },
  { id: 'read', name: 'Mind reader', text: 'Dodge every punch of 15 combos', key: 'read', need: 15, slot: 'back', item: 'bam' },
  { id: 'payback', name: 'Payback time', text: 'Pay back 25 counters', key: 'payback', need: 25, coins: 400 },
  { id: 'juggle', name: 'Keep it up', text: 'Land 50 hits on boxers in the air', key: 'juggle', need: 50, coins: 300 },
  { id: 'combo', name: 'Combo artist', text: 'Land 100 combos', key: 'combo', need: 100, coins: 400 },
  { id: 'ko', name: 'Heavyweight', text: 'Knock out 100 boxers', key: 'ko', need: 100, slot: 'gloves', item: 'gold' },
  { id: 'dressed', name: 'Best dressed', text: 'Buy or win 25 items', key: 'owned', need: 25, coins: 500 },
];
// a day remembers which goals it was given by their place in this list: only ever add at the end
export const GOALS = [
  ['ko', 6, 'Knock out 6 boxers', 80], ['upper', 25, 'Land 25 uppercuts', 60], ['hook', 25, 'Land 25 hooks', 60], ['body', 25, 'Land 25 body blows', 60], ['dodge', 25, 'Dodge 25 punches', 70], ['perfect', 8, 'Make 8 perfect dodges', 80],
  ['special', 5, 'Use 5 special attacks', 70], ['catches', 5, 'Catch 5 gifts from the corner', 70], ['streak', 40, 'Reach a streak of 40', 80], ['fights', 4, 'Finish 4 fights', 60], ['rush', 30000, 'Score 30,000 in a Rush', 80], ['boss', 1, 'Knock out a boss', 90],
  ['launch', 3, 'Launch 3 opponents', 90], ['read', 1, 'Dodge every punch of a combo', 90], ['combo', 8, 'Land 8 combos', 80], ['juggle', 5, 'Land 5 hits in the air', 80],
  ['payback', 3, 'Pay back 3 counters', 90], ['fit', 4, 'Win 4 rounds with breath to spare', 80],
  ['hits', 80, 'Land 80 punches', 50], ['ko', 3, 'Knock out 3 boxers', 50], ['dodge', 12, 'Dodge 12 punches', 50], ['modes', 2, 'Fight in 2 different modes', 70], ['rival', 1, 'Knock out RIVAL', 80], ['perfect', 20, 'Make 20 perfect dodges', 100], ['streak', 80, 'Reach a streak of 80', 100], ['ko', 15, 'Knock out 15 boxers', 100], ['juggle', 12, 'Land 12 hits in the air', 100],
], BEFORE = 12; // so many there were when a day did not yet say which goals it had
const dayOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const goalsFor = (day, n) => { let h = 7; for (const c of day) h = (h * 31 + c.charCodeAt(0)) >>> 0; const left = [...Array(n)].map((_, i) => i), out = []; while (out.length < 3) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; out.push(left.splice((h >>> 8) % left.length, 1)[0]); } return out; };
const hash = s => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) >>> 8; };
// since there are levels: an easy one, a medium one and a hard one, never two of the same kind
const mixedFor = day => { const r = hash(day + 'mixed'), out = []; for (const t of ['easy', 'medium', 'hard']) { const l = GOALS.map((_, i) => i).filter(i => TIER(GOALS[i][3]) === t && !out.some(o => GOALS[o][0] === GOALS[i][0])); out.push(l[r() % l.length]); } return out; };
export const GIFT = 150; // to start with, so that the first visit to the shop is not empty-handed

export class Club {
  // store: get(key, default) and set(key, value). wins(): the ladder results
  constructor(store, wins, now = () => new Date()) {
    this.store = store; this.wins = wins; this.now = now; const s = store.get('club', {}) || {}, n = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    this.coins = s.coins === undefined ? GIFT : n(s.coins); this.owned = new Set(Array.isArray(s.owned) ? s.owned.filter(k => typeof k === 'string').map(k => MOVED[k] || k) : []); this.fresh = new Set(Array.isArray(s.fresh) ? s.fresh.map(k => MOVED[k] || k) : []);
    this.stats = newTally(); for (const k in this.stats) this.stats[k] = n(s.stats?.[k]); this.paid = new Set(Array.isArray(s.paid) ? s.paid : []);
    this.day = typeof s.day?.date === 'string' ? { date: s.day.date, did: { ...newTally(), ...s.day.did }, paid: Array.isArray(s.day.paid) ? s.day.paid : [], goals: this.fits(s.day.goals) ? s.day.goals : goalsFor(s.day.date, BEFORE), ...this.extras(s.day.date, s.day) } : null;
    this.worked = Object.fromEntries(Object.entries(s.worked && typeof s.worked === 'object' ? s.worked : {}).filter(([, at]) => Number.isFinite(at) && at > 0)); // when each exercise of the gym was finished last
    // levels: nothing saved yet means a new player, or one from before there were any
    this.trained = new Set(Array.isArray(s.trained) ? s.trained.filter(k => typeof k === 'string') : []); this.log = Array.isArray(s.log) ? s.log.filter(l => typeof l?.what === 'string' && Number.isFinite(l.xp)).slice(0, 6) : []; this.starred = n(s.starred); this.belted = Array.isArray(s.belted) ? s.belted : []; this.xp = n(s.xp); if (!Number.isFinite(s.xp)) this.begin();
    this.known = new Set(Array.isArray(s.known) ? s.known : []); this.row = Math.min(3, n(s.row)); this.look = clean(s.look); for (const k in SLOTS) if (!this.has(k, this.look[k])) this.look[k] = DEFAULT[k];
  }
  // what a day has besides its three goals: the one for the gym, a boxer to look for, the modes that were played, how often something known was practised
  extras(date, d = {}) { const met = ['chef', ...Object.keys(this.wins()).filter(k => FOES[k] && k !== 'chef')], n = v => Number.isInteger(v) && v > 0 ? v : 0, r = hash(date + 'gym'), g = r() % GYM.length, i = r(); return { gym: GYM[d.gym] ? d.gym : g, gymAt: n(d.gymAt), gymDone: d.gymDone === true, rival: FOES[d.rival] ? d.rival : met[i % met.length], modes: Array.isArray(d.modes) ? d.modes.filter(m => typeof m === 'string') : [], again: n(d.again), all: d.all === true }; }
  fits(g) { return Array.isArray(g) && g.length === 3 && new Set(g).size === 3 && g.every(i => Number.isInteger(i) && GOALS[i]); }
  save() { this.store.set('club', { coins: this.coins, owned: [...this.owned], fresh: [...this.fresh], stats: this.stats, paid: [...this.paid], day: this.day, known: [...this.known], row: this.row, look: this.look, xp: this.xp, starred: this.starred, belted: this.belted, trained: [...this.trained], log: this.log, worked: this.worked }); }
  total(key) { return key === 'stars' ? Object.values(this.wins()).reduce((a, w) => a + (w.stars || 0), 0) : key === 'owned' ? this.count : this.stats[key]; }
  has(slot, id) { const i = item(slot, id); if (!i) return false; if (i.level) return this.level >= i.level; if (i.belt && holds(this.store, i.belt)) return true; if (i.cost) return this.owned.has(slot + ':' + id); if (i.foe) return !!this.wins()[i.foe]; if (i.trophy) return this.paid.has(i.trophy); return !i.belt; }
  get count() { let n = 0; for (const s in SLOTS) for (const i of SLOTS[s].items) if ((i.cost || i.foe || i.trophy || i.belt) && this.has(s, i.id)) n++; return n; } // what is free from the start does not count
  buy(slot, id) { const i = item(slot, id); if (!i?.cost || this.has(slot, id) || this.coins < i.cost) return false; this.coins -= i.cost; this.owned.add(slot + ':' + id); this.trophies(); this.save(); return true; }
  wear(change) {
    for (const [k, v] of Object.entries(change)) if (k in SLOTS ? !this.has(k, v) : !(COLOURS[k]?.includes(v) || (k in SIZES && Number.isFinite(v)))) return false;
    this.look = clean({ ...this.look, ...change }); for (const [k, v] of Object.entries(change)) this.fresh.delete(k + ':' + v); this.save(); return true;
  }
  // The dice only play with looks: the gloves he relies on and whatever is in the corner stay, the gloves only change colour.
  random(rand = Math.random) { const pick = a => a[Math.floor(rand() * a.length)], { gloves, kit } = this.look, o = {}; for (const s in SLOTS) o[s] = pick(SLOTS[s].items.filter(i => this.has(s, i.id))).id; for (const c in COLOURS) o[c] = pick(COLOURS[c]); for (const z in SIZES) o[z] = rand(); o.kind = this.look.kind; /* chance never turns him into something else */
    for (const s of ['beard', 'tash', 'lashes', 'makeup', 'marks', 'face']) if (rand() < .4) o[s] = 'none'; if (o.beard !== 'none' || o.tash !== 'none') rand() < .5 ? o.beard = o.tash = 'none' : o.lashes = o.makeup = 'none'; /* a face with everything on it at once is for those who choose it */ return { ...o, gloves, kit }; }
  today() { const date = dayOf(this.now()); if (this.day?.date !== date) this.day = { date, did: newTally(), paid: [], goals: mixedFor(date), ...this.extras(date) }; return this.day.goals.map(i => { const [key, need, text, coins] = GOALS[i]; return { i, text: text.replace('RIVAL', FOES[this.day.rival].title), tier: TIER(coins), xp: XP[TIER(coins)], need, coins, at: Math.min(need, this.day.did[key]), done: this.day.paid.includes(i) }; }); }
  trophies() { // pays out every trophy that has been reached; returns the new ones
    const got = []; for (const t of TROPHIES) if (!this.paid.has(t.id) && this.total(t.key) >= t.need) { this.paid.add(t.id); this.coins += t.coins || 0; if (t.item) this.fresh.add(t.slot + ':' + t.item); got.push(t); } return got;
  }
  // items won in the ladder that have not been shown yet
  prizes() { const w = this.wins(), out = []; for (const s in SLOTS) for (const i of SLOTS[s].items) if (i.foe && w[i.foe] && !this.known.has(i.foe)) { out.push({ slot: s, ...i }); this.fresh.add(s + ':' + i.id); } for (const p of out) this.known.add(p.foe); return out; }
  // Ladder fights won in a row, 0 to 3; after three he is pumped up for the next one. A fight takes the count along and only a win brings it back, one higher (after a pumped fight it starts over):
  // so losing, leaving halfway, starting again and closing the page all end it.
  enter() { const n = this.row; this.row = 0; this.save(); return n; }
  won(n) { this.row = n < 3 ? n + 1 : 0; this.save(); }
  get level() { return levelOf(this.xp).level; }
  begin() { const g = this.store.get('gym', {}) || {}, l = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : [], learned = [...new Set([...l(g.learned), ...(this.store.get('taught', false) ? ['first'] : [])])], got = [...new Set(l(g.got))]; this.trained = new Set([...learned, ...got]); this.starred = starsOf(this.store, this.wins()); this.belted = beltsOf(this.store);
    this.xp = this.stats.fights || learned.length || got.length || this.starred ? headStart({ stats: this.stats, paid: this.paid.size, stars: this.starred, belts: this.belted.length, gym: { learned: learned.length, got: got.length } }) : 0; for (const i of REWARDS) if (i.level <= this.level) this.fresh.add(i.slot + ':' + i.id); }
  // XP for [what, how much], ...: returns what the bar needs to be drawn, and what the new levels brought. Coins for them are paid at once
  gain(list) {
    list = list.filter(([, xp]) => xp > 0); const from = levelOf(this.xp), xp = list.reduce((a, [, x]) => a + x, 0); this.xp += xp; const to = levelOf(this.xp), ups = to.level - from.level, items = REWARDS.filter(i => i.level > from.level && i.level <= to.level); this.coins += ups * COINS; for (const i of items) this.fresh.add(i.slot + ':' + i.id);
    this.log = [...list.map(([what, xp]) => ({ what, xp })).reverse(), ...this.log].slice(0, 6); return { xp, list, from, to, ups, coins: ups * COINS, items };
  }
  // the goal of the day for the gym, like those in today()
  gymGoal() { this.today(); const [, need, text, coins] = GYM[this.day.gym]; return { text, tier: 'gym', xp: XP.gym, need, coins, at: Math.min(need, this.day.gymAt), done: this.day.gymDone }; }
  bonus() { if (this.day.all || !this.day.gymDone || this.day.paid.length < 3) return []; this.day.all = true; return [['All four goals of the day', XP.all]]; }
  // Something was finished in the gym. id: a lesson, or a combo as 'chef:0'. clean: without a single mistake
  train(id, name, clean) {
    this.today(); const spar = id.includes(':'), list = [], add = k => !this.trained.has(k) && !!this.trained.add(k), d = this.day; let paid = 0;
    if (add(id)) { list.push([(spar ? 'Mastered: ' : 'Learned: ') + name, spar ? XP.combo : XP.lesson]); if (spar && [0, 1, 2].every(k => this.trained.has(id.split(':')[0] + ':' + k))) list.push([`All three of ${FOES[id.split(':')[0]].title}`, XP.trio]); } else if (d.again < XP.AGAIN) { d.again++; list.push(['Practised: ' + name, XP.again]); }
    if (spar && clean && add(id + '!')) list.push(['Not one mistake', XP.clean]);
    const [kind] = GYM[d.gym]; if (!d.gymDone && (kind === 'any' || spar && (kind === 'spar' || clean)) && ++d.gymAt >= GYM[d.gym][1]) { d.gymDone = true; paid = GYM[d.gym][3]; this.coins += paid; list.push(['Goal: ' + GYM[d.gym][2], XP.gym]); }
    const up = this.gain([...list, ...this.bonus()]); this.save(); return { ...up, paid };
  }
  // The exercises of the gym. rests: how many milliseconds until this one brings XP again; a clock that has been set back makes nobody wait longer than that. Until then it costs nothing either.
  // enrol: a round begins. 'paid', or 'fun' if it brings nothing, or null if he has not got the coins. refund: something got in the way that was not his fault. workout: a paid round has been finished, with 1 to 3 marks. It brings XP and nothing else; returns what gain() says
  rests(id) { const now = +this.now(), at = this.worked[id]; if (!at) return 0; if (at > now) { this.worked[id] = now; this.save(); } return Math.max(0, this.worked[id] + WORK.hours * 36e5 - now); }
  enrol(id) { if (this.rests(id)) return 'fun'; if (this.coins < WORK.cost) return null; this.coins -= WORK.cost; this.save(); return 'paid'; }
  refund() { this.coins += WORK.cost; this.save(); }
  workout(id, name, marks) { const xp = WORK.xp[marks - 1]; if (!xp || this.rests(id)) return null; this.worked[id] = +this.now(); const up = this.gain([['The gym: ' + name, xp]]); this.save(); return up; }
  // after a fight. extra: coins for new ladder stars. In t may also be secs (how long it took), mode and beat (who was knocked out)
  finish(t, extra = 0) {
    const { secs = 0, mode, beat = [], ...rest } = t; this.today(); const late = this.day.all; /* before this fight */ if (mode && !this.day.modes.includes(mode)) this.day.modes.push(mode); t = { ...rest, fights: 1, modes: Math.max(rest.modes || 0, this.day.modes.length), rival: (rest.rival || 0) + beat.filter(n => n === this.day.rival).length }; const base = coinsFor(t) + extra; this.coins += base; for (const to of [this.stats, this.day.did]) for (const k in t) to[k] = MOST.includes(k) ? Math.max(to[k], t[k]) : to[k] + t[k];
    const goals = this.today().filter(g => !g.done && g.at >= g.need); for (const g of goals) { this.day.paid.push(g.i); this.coins += g.coins; }
    const prizes = this.prizes(), trophies = this.trophies(), stars = starsOf(this.store, this.wins()), belts = beltsOf(this.store).filter(b => !this.belted.includes(b)), won = Math.max(0, stars - this.starred); this.starred = Math.max(stars, this.starred); this.belted.push(...belts);
    const own = fightXp(t, secs), skill = { points: t.skill || 0, late, xp: skillXp(t.skill || 0, own, late) }, up = this.gain([['The fight', own], ['Skill points: ' + skill.points, skill.xp], [won > 1 ? won + ' new stars' : 'A new star', won * XP.star], ...belts.map(() => ['A new belt', XP.belt]), ...goals.map(g => ['Goal: ' + g.text, XP[g.tier]]), ...trophies.map(x => ['Trophy: ' + x.name, XP.trophy]), ...this.bonus()]); this.save(); return { up, skill, base, goals, prizes, trophies, total: up.coins + base + goals.reduce((a, g) => a + g.coins, 0) + trophies.reduce((a, x) => a + (x.coins || 0), 0) };
  }
}
