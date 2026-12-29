// The championships, as data: a belt is a short ladder of its own. No drawing here (that is in beltpages.js); what is told on the way is in stories.js.
// How to add one: a few lines below, a story in stories.js, and `it('b-<id>', name, { belt: '<id>' })` with the outfits in look.js. The rest follows by itself.
//   after: what has to be won before it opens: boxers of the Title Ladder or other belts. hearts: how many you get (5 if it is not said). coins: once, for the belt.
//   rule: its own twist in one short sentence. fights: [who, where, health, speed]. 'a b': two boxers, one after the other, on the same hearts. Only add fights at the end or in the middle: a win is
//   remembered by who was beaten. health is times the boxer's own (the ladder goes from 2.24 to 2.84, its last boxer has 4), speed is the level of the rules (the ladder goes from 1 to 19)
//   look: strap, plate, the edge and the stone on it, and how many corners the plate has. The picture and the thing round his waist are both made from it.
import { LADDER, MODES } from './modes.js';
export const BELTS = [
  { id: 'title', name: 'TITLE BELT', page: 'TITLE LADDER', rule: '', wear: 'champ', look: { strap: '#4a2a6a', plate: '#ffd23f', edge: '#ff9f1c', gem: '#ff4b4b', sides: 20 } }, // the Title Ladder: its fights and its rules are in modes.js, its wins are saved where they always were
  { id: 'street', name: 'STREET BELT', after: ['nana'], coins: 300, rule: 'On the street everybody is in a hurry: fast from the first punch.', wear: 'b-street', look: { strap: '#4c4668', plate: '#c9d2e6', edge: '#8d97b8', gem: '#3ddbb4', sides: 6 },
    fights: [['disco', 'alley', 1.8, 14], ['nana', 'court', 1.9, 15], ['chef', 'market', 2, 17], ['roo', 'roof', 2.1, 18], ['maestro', 'metro', 2.9, 20]] },
  { id: 'teacup', name: 'TEACUP BELT', after: ['street'], coins: 400, hearts: 3, rule: 'Handle with care: only 3 hearts.', wear: 'b-teacup', look: { strap: '#ff5fae', plate: '#fff4dc', edge: '#4fb6ff', gem: '#4fb6ff', sides: 20 },
    fights: [['fizz', 'yard', 1.8, 8], ['snooze', 'beach', 1.9, 10], ['magic', 'market', 2, 12], ['lumber', 'roof', 2, 13], ['nana', 'court', 2.9, 16]] },
  { id: 'boss', name: 'BOSS BELT', after: ['champ', 'street'], coins: 600, rule: 'Nobody but bosses, all four of them.', wear: 'b-boss', look: { strap: '#d8343f', plate: '#ff9f1c', edge: '#8a4a12', gem: '#2b2140', sides: 4 },
    fights: [['bins', 'yard', 2.6, 14], ['tide', 'beach', 2.8, 16], ['express', 'metro', 2.8, 18], ['champ', 'ring', 3.9, 20]] },
  { id: 'long', name: 'LONG BELT', after: ['teacup', 'boss'], coins: 1000, rule: 'Two in every fight, and your hearts must last.', wear: 'b-long', look: { strap: '#1fa98f', plate: '#b388ff', edge: '#6a3fd0', gem: '#ffd23f', sides: 8 },
    fights: [['snooze disco', 'alley', 1.5, 12], ['chef nana', 'market', 1.5, 14], ['lumber roo', 'court', 1.6, 16], ['orbit fizz', 'roof', 1.7, 18], ['maestro champ', 'ring', 2.1, 20]] },
].map(b => ({ after: [], coins: 0, hearts: 5, ...b, fights: b.id === 'title' ? LADDER.map(n => ({ key: n, foes: [n] })) : b.fights.map(([key, at, hp, level]) => ({ key, foes: key.split(' '), at, hp, level })) }));
export const belt = id => BELTS.find(b => b.id === id);

// One fight for the rules. The second boxer of a pair is simply the next round, and the fight is won when nobody is left.
export function bout(b, i) {
  const f = b.fights[i], n = f.foes.length; if (b.id === 'title') return MODES.ladder;
  const m = { id: 'belt', belt: b.id, title: b.name, hearts: b.hearts, single: n < 2, hp: () => f.hp, level: () => f.level, next: sim => { m.single = sim.round >= n; return f.foes[Math.min(sim.round, n) - 1]; } }; return m;
}

// ---------------------------------------------------------------- what has been won. slipslam.belts: { wins: { street: { 'disco': { stars, score } } }, seen: ['street'] }; the Title Ladder stays in slipslam.ladder
const obj = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, load = store => { const s = obj(store.get('belts', {})); return { wins: obj(s.wins), seen: Array.isArray(s.seen) ? s.seen.filter(x => typeof x === 'string') : [] }; };
export const winsOf = (store, id) => obj(id === 'title' ? store.get('ladder', {}) : load(store).wins[id]);
export const beaten = (store, id) => { const w = winsOf(store, id), f = belt(id).fights; let n = 0; while (n < f.length && w[f[n].key]) n++; return n; }; // in a row, from the first
export const holds = (store, id) => !!winsOf(store, id)[belt(id).fights.at(-1).key];
export const opened = (store, id) => belt(id).after.every(x => belt(x) ? holds(store, x) : !!winsOf(store, 'title')[x]) || Object.keys(winsOf(store, id)).length > 0; // what was open stays open
export const shut = (store, id, i) => i > beaten(store, id) && !belt(id).fights.slice(i).some(f => winsOf(store, id)[f.key]);
export const visit = (store, id) => { const s = load(store); if (!s.seen.includes(id)) { s.seen.push(id); store.set('belts', s); } };
export const fresh = store => BELTS.filter(b => b.id !== 'title' && opened(store, b.id) && !load(store).seen.includes(b.id)); // open, and never looked at
// Writes a win down. Returns how many stars are new, and whether the belt has just been won for the first time.
export function record(store, id, i, { stars, score }) {
  const s = load(store), had = holds(store, id), f = belt(id).fights[i], w = s.wins[id] = obj(s.wins[id]), old = obj(w[f.key]); w[f.key] = { stars: Math.max(stars, old.stars || 0), score: Math.max(score, old.score || 0) }; store.set('belts', s);
  return { stars: Math.max(0, stars - (old.stars || 0)), first: !had && holds(store, id) };
}
export const needs = (store, id) => belt(id).after.filter(x => belt(x) ? !holds(store, x) : !winsOf(store, 'title')[x]); // what is still missing
