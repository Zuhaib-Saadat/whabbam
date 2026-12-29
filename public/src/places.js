// Which place a fight is in: the list, who is at home where, the player's choice and its page, and the curtain that hides the change.
import ring from './places/ring.js';
import alley from './places/alley.js';
import roof from './places/roof.js';
import court from './places/court.js';
import market from './places/market.js';
import metro from './places/metro.js';
import beach from './places/beach.js';
import yard from './places/yard.js';
import hall from './places/hall.js';
import { GUESTS, nextBoss } from './modes.js';
import { begin, end, counted } from './counting.js';
export const PLACES = [ring, alley, roof, court, market, metro, beach, yard, hall]; // a new place: write its file, add it here and in the line above, done
export const place = id => PLACES.find(p => p.id === id);
export const homeOf = foe => PLACES.find(p => p.boxers?.includes(foe))?.id || 'ring'; // whoever has no home fights in the ring
const TOUR = PLACES.filter(p => !p.gym).map(p => p.id), ANY = 'any';
export const chosen = store => { let v; try { v = store.get('place', ANY); } catch {} return TOUR.includes(v) ? v : ANY; };

// what: { mode, foe, gym }. last: where the previous fight of this kind was, so that chance does not pick it again
export function where({ mode, foe, gym }, choice = ANY, last, rand = Math.random) {
  if (gym) return PLACES.find(p => p.gym)?.id || 'ring'; if (choice !== ANY) return choice; if (mode === 'ladder' || mode === 'one') return homeOf(foe);
  const l = TOUR.filter(id => id !== last); return l[Math.floor(rand() * l.length)];
}

// ---------------------------------------------------------------- the curtain: two halves of a comic page with the name of the place on them
const wait = ms => new Promise(r => setTimeout(r, ms)), IN = 230, HOLD = 520; let el = null, trip = 0, last = null, phase = 0, next = null;
const asked = typeof location === 'undefined' ? null : place(new URLSearchParams(location.search).get('place'))?.id; // ?place=roof: always there, for whoever builds one
function curtain(name) { if (!el) { el = document.createElement('div'); el.id = 'curtain'; el.innerHTML = '<i></i><i></i><b></b>'; document.getElementById('view').after(el); } el.lastChild.textContent = name; el.className = ''; void el.offsetWidth; el.className = 'shut'; }
const open = () => { if (el) el.className = 'open'; };
// Called at the start of a fight; done when the place is there and its name has been read. The same place again: no curtain, no waiting.
export async function travel(g, what) {
  const id = asked || where(what, chosen(g.store), last); phase = 0; last = id; left = () => end(g, 'left'); begin(id, what.gym ? '' : what.mode, chosen(g.store) !== ANY); if (id === g.arena.id) return open(); const me = ++trip; curtain(place(id).name); g.sfx('lean'); await wait(IN); if (me !== trip) return; g.arena.go(id); await wait(HOLD); if (me === trip) open();
}
export function home(g) { end(g, 'left'); trip++; phase = 0; if (el) el.className = ''; g.arena.go('ring'); }
// In the Gauntlet every boss is met somewhere else, those who are not on the ladder at home. The change happens while the boxer before him is still lying there.
export function show(e, g) { if (['won', 'dead', 'timeUp'].includes(e.type)) end(g, 'done'); if (e.type === 'ko' && g.sim.mode?.id === 'gauntlet' && !g.lesson && g.sim.round % 5 === 4 && chosen(g.store) === ANY && !asked) { const b = nextBoss(g.sim); next = GUESTS.includes(b) ? homeOf(b) : where({ mode: 'gauntlet' }, ANY, last); phase = next === last ? 0 : 1; } }
export function step(g) {
  if (!phase) return; const f = g.sim.foe, t = f.state === 'ko' ? f.t : 9;
  if (phase === 1 && t > 1) { phase = 2; curtain(place(next).name); g.sfx('lean'); } else if (phase === 2 && t > 1.3) { phase = 3; last = next; g.arena.go(next); } else if (phase === 3 && t > 1.9) { phase = 0; open(); }
}

let left = null; globalThis.addEventListener?.('pagehide', () => left?.()); // closing the game in the middle of a fight is leaving it

// ---------------------------------------------------------------- the choice
const nameOf = id => id === ANY ? 'Surprise me' : place(id).name, small = s => s[0] + s.slice(1).toLowerCase(), tile = id => id === ANY ? '<span class="dice"><i>?</i></span>' : `<canvas width="192" height="144" data-place="${id}"></canvas>`;
export const card = g => { const id = chosen(g.store); return `<button class="where" id="where">${tile(id)}<span><small>Where to fight</small>${small(nameOf(id))}</span></button>`; };
const paint = g => g.$('ui').querySelectorAll('canvas[data-place]').forEach(c => g.arena.picture(c));
export function wire(g) { g.on('where', () => page(g)); paint(g); }
export function page(g) {
  const now = chosen(g.store); g.show(`<h2>WHERE TO?</h2><div class="places">${[ANY, ...TOUR].map(id => `<button data-go="${id}" class="${id === now ? 'on' : ''}">${tile(id)}<span>${small(nameOf(id))}</span></button>`).join('')}</div><p class="note" id="whereNote"></p><div class="row count"><span>Places are counted, never who you are</span><div class="seg">${[[1, 'On'], [0, 'Off']].map(([v, n]) => `<button data-count="${v}" class="${counted(g.store) === !!v ? 'on' : ''}">${n}</button>`).join('')}</div></div><button class="btn" id="back">Back</button>`, true);
  const ui = g.$('ui'), say = id => { g.$('whereNote').textContent = id === ANY ? 'In the Title Ladder every boxer waits at home. In the Gauntlet each boss is somewhere new.' : 'Every fight is here, whoever you meet.'; }; say(now);
  ui.querySelectorAll('[data-go]').forEach(b => g.on(b, () => { g.store.set('place', b.dataset.go); ui.querySelectorAll('[data-go]').forEach(x => x.classList.toggle('on', x === b)); say(b.dataset.go); })); ui.querySelectorAll('[data-count]').forEach(b => g.on(b, () => { g.store.set('count', b.dataset.count === '1'); ui.querySelectorAll('[data-count]').forEach(x => x.classList.toggle('on', x === b)); })); g.on('back', () => g.modes()); paint(g);
}
