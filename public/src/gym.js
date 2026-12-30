// Tutorials (this file and everything in it was called the gym before there was a real one, see gympage.js): learn the timed moves and practise against each boxer's combos. g is the game's toolbox from main.js.
// The lessons themselves are in tutorial.js; here are the screens, the progress and the line of beats in the lesson panel.
import * as levels from './levelpages.js';
import { FOES } from './foes.js';
import { LADDER, GUESTS } from './modes.js';
import { audio } from './audio.js';
import { ICON } from './icons.js';
import { Tutorial, Move, MOVES, SKILLS, Spar, tuneOf } from './tutorial.js';

// ---------------------------------------------------------------- progress
const ALL = [...LADDER, ...GUESTS].flatMap(f => FOES[f].combos.map((_, k) => f + ':' + k)), list = v => Array.isArray(v) ? v.filter(x => typeof x === 'string') : null;
// met: boxers seen in a real fight; learned: moves; got: combos read three times in a row, as 'chef:0'
function load(g) { const s = g.store.get('gym', {}) || {}; return { met: list(s.met) || (g.club?.stats.ko >= 12 ? [...LADDER] : []) /* fought plenty before there was a gym */, learned: list(s.learned) || [], got: (list(s.got) || []).filter(x => ALL.includes(x)) }; }
function add(g, key, what) { const d = load(g); if (d[key].includes(what)) return; d[key].push(what); g.store.set('gym', d); }
// Who can be practised against: everyone met in any mode, everyone beaten on the ladder and whoever comes next there.
function known(g, d) { const w = g.store.get('ladder', {}) || {}; let n = 0; while (n < LADDER.length && w[LADDER[n]]) n++; return { next: LADDER[n], open: f => d.met.includes(f) || !GUESTS.includes(f) && LADDER.indexOf(f) <= n || LADDER.slice(LADDER.indexOf(f)).some(k => w[k]) }; }
// Listens to the real fights (see PARTS in main.js): who has been met, and what went wrong: which combo did the damage, a counter that hit, a hit while seeing stars, or punches that missed for want of breath.
const OFTEN = 3; // so many misses within a minute, and it was no bad luck
let shouted = null, caught = null, countered = false, starry = false, breathless = false, wide = [];
export function show(e, g) {
  if (g.lesson || g.state !== 'play') return;
  if (e.type === 'enter') { add(g, 'met', e.name); if (g.sim.round === 1) { shouted = caught = null; countered = starry = breathless = false; wide = []; } } else if (e.type === 'call') shouted = { foe: e.foe, k: e.k, name: e.name };
  else if (e.type === 'hurt') { if (e.atk.combo && shouted) caught = shouted; if (e.atk.counter) countered = true; if (e.woozy) starry = true; } else if (e.type === 'miss') { wide = [...wide.filter(t => g.sim.t - t < 60), g.sim.t]; if (wide.length >= OFTEN) breathless = true; }
}
// The lesson that would have helped in the last fight, as long as it has not been learned: first what ends a fight, then what costs a heart, then the misses.
const need = d => starry && !d.learned.includes('stars') ? 'stars' : countered && !d.learned.includes('payback') ? 'payback' : breathless && !d.learned.includes('breathe') ? 'breathe' : '';
// why the button in the menu has a '!': that lesson, or that there is a gym at all, as long as nothing has been learned there
export const nudge = g => { const d = load(g), s = { stars: 'Seeing stars? A tutorial shows what to do!', payback: 'His counter got you? A tutorial shows how to hit back!', breathe: 'Out of breath? A tutorial can help!' }[need(d)] || (d.learned.length || d.got.length ? '' : 'Learn the big moves in the tutorials!'); return s; };
// After a lost fight: that lesson, { learn, name }, or else the combo that hit the player last, { foe, k, name }, unless it has been mastered. The button says 'Practise ' + name, and openGym(g, tip) goes straight there.
export const tip = g => { const d = load(g), learn = need(d); return learn ? { learn, name: SKILLS[learn].drill } : caught && !d.got.includes(caught.foe + ':' + caught.k) ? caught : null; };

// ---------------------------------------------------------------- pictures: yellow arrows dodge, coloured squares are punches
const pic = (c, d) => `<svg viewBox="0 0 100 100" class="${c}" aria-hidden="true">${d}</svg>`, turn = (a, d) => `<g transform="rotate(${a} 50 50)">${d}</g>`, pad = d => '<rect x="8" y="8" width="84" height="84" rx="22"/>' + d;
const DOWN = '<path d="M50 94 L10 50 H32 V8 H68 V50 H90 Z"/>', SWIPE = '<circle cx="50" cy="27" r="9"/><path d="M50 82 L25 54 H41 V40 H59 V54 H75 Z"/>', HEART = '<path d="M50 90 L12 50 C-8 24 24 -4 50 22 C76 -4 108 24 88 50 Z"/>', PLUS = '<path class="plus" d="M50 32 V66 M33 49 H67"/>', SPIKES = '<path d="M50 5 L63 36 L96 39 L71 61 L79 94 L50 76 L21 94 L29 61 L4 39 L37 36 Z"/>', half = x => `<path class="cut" d="M50 20 V80"/><circle cx="${x}" cy="50" r="12"/>`;
const PIC = {
  duck: pic('go', DOWN), left: pic('go', turn(90, DOWN)), right: pic('go', turn(-90, DOWN)), side: pic('go', '<path d="M4 50 L36 16 V37 H64 V16 L96 50 L64 84 V63 H36 V84 Z"/>'), any: pic('go', '<path d="M50 14 A36 36 0 1 1 49.9 14 Z"/>'),
  trick: pic('what', '<circle cx="50" cy="50" r="40"/><path d="M36 40 Q36 26 50 26 Q65 26 65 39 Q65 48 54 53 Q50 56 50 62"/><circle class="dot" cx="50" cy="76" r="6"/>'), beep: pic('note', '<circle cx="50" cy="50" r="24"/>'), rest: pic('air', '<path d="WIND"/><path d="WIND"/>'.replaceAll('WIND', 'M12 36 H56 A13 13 0 1 0 43 23 M12 57 H76 A13 13 0 1 1 63 70 M12 78 H40')), star: pic('star', SPIKES), heart: pic('heart', HEART), extra: pic('heart more', HEART + PLUS), spent: pic('heart gone', HEART), ko: pic('p ko', pad('<path class="x" d="M24 34 L42 52 M42 34 L24 52 M58 34 L76 52 M76 34 L58 52 M38 72 H62"/>')), three: pic('p three', pad('<path class="x" d="M36 26 H64 L48 46 Q68 46 66 62 Q62 78 36 74"/>')), nofist: pic('p nofist', pad(half(31) + '<path class="no" d="M18 82 L82 18"/>')), fist: pic('pow', '<path d="M50 4 L61 27 L86 16 L77 41 L98 54 L73 62 L76 90 L52 75 L30 95 L29 67 L3 59 L25 43 L14 18 L40 27 Z"/>'),
  body: pic('p body', pad(SWIPE)), upper: pic('p upper', pad(turn(180, SWIPE))), hookL: pic('p hook', pad(turn(90, SWIPE))), hookR: pic('p hook', pad(turn(-90, SWIPE))), hook: pic('p hook', pad('<path d="M14 50 L36 28 V41 H64 V28 L86 50 L64 72 V59 H36 V72 Z"/>')), jab: pic('p jab', pad('<circle cx="50" cy="50" r="13"/>')), jabL: pic('p jab', pad(half(31))), jabR: pic('p jab', pad(half(69))),
}, KEYS = { body: 'S', upper: 'W', hookL: 'E', hookR: 'Q', hook: 'E Q', jab: 'A', jabL: 'A', jabR: 'D' };
export const icon = (n, touch) => !touch && KEYS[n] ? `<kbd class="${n.replace(/[LR]$/, '')}">${KEYS[n]}</kbd>` : PIC[n], icons = (l, touch) => `<span class="does${l.length > 3 ? ' four' : ''}">${l.map(n => icon(n, touch)).join('')}</span>`;
// marks on a line, spaced as they are in time; wide = share of the width that one second takes
const line = (marks, touch, wide = 31) => { const a = marks[0]?.at || 0, len = (marks.at(-1)?.at || 0) - a; return `<span class="tune${marks[0]?.icon === 'heart' ? ' row' : ''}" style="--w:${Math.min(100, Math.max(marks.length * 13, len * wide))}%"><span>${marks.map(m => `<i style="left:${len ? ((m.at - a) / len * 100).toFixed(1) : 50}%">${icon(m.icon, touch)}</i>`).join('')}<b></b></span></span>`; };

// ---------------------------------------------------------------- screens
let scroll = 0; const COLOUR = { gut: '#1fa98f', onetwo: '#3d6bff', spin: '#ff9f1c', launch: '#e0359f', breathe: '#2291c9', payback: '#d8433f', stars: '#7b52e0', pumped: '#d9622b' }, PATH = { ...SKILLS, ...MOVES }, GROUPS = [['Stay standing', Object.keys(SKILLS)], ['Big moves', Object.keys(MOVES)]] /* first what helps against everybody, then the big moves, the hardest last */, each = (q, f) => document.querySelectorAll('#ui ' + q).forEach(b => { b.onclick = () => { audio.start(); audio.sfx('ui'); f(b.dataset); }; });
// The way into the gym. to:
//   nothing            the whole gym
//   { learn: id }      straight into that lesson: 'first' (the first steps), 'breathe', 'payback', 'stars', 'pumped', 'gut', 'onetwo', 'spin' or 'launch'. Call it from a tap: the phone may ask about tilting
//   { foe, k }         that boxer's page, with combo k (0 to 2) glowing
//   { just: id }       the whole gym, with the tick of that lesson jumping up
// Whatever tip(g) returns can be passed on as it is.
export function openGym(g, to = {}) {
  if (to?.foe && FOES[to.foe]) return boxer(g, to.foe, to.k, true); if (to?.learn === 'first' || PATH[to?.learn]) return learn(g, to.learn);
  const d = load(g), { next, open } = known(g, d), ids = Object.keys(PATH), taught = g.store.get('taught', false), up = taught ? need(d) || ids.find(i => !d.learned.includes(i)) : 'first', has = f => [0, 1, 2].filter(k => d.got.includes(f + ':' + k)).length, who = [...LADDER, ...GUESTS.filter(open)] /* the other bosses stay a surprise until they have been met */, foe = [next, ...who].find(f => f && open(f) && has(f) < 3);
  const tick = `<em>${ICON.tick}</em>`, tile = i => { const m = PATH[i], ok = d.learned.includes(i); return `<button class="move${ok ? ' ok' : ''}${i === to?.just ? ' just' : ''}${i === up ? ' try' : ''}" data-m="${i}" style="--c:${COLOUR[i]}"><i>${ids.indexOf(i) + 1}</i>${m.name}${icons(m.icons, g.touch)}<small>${m.does}</small>${ok ? tick : i === up ? '<b>NEXT</b>' : ''}</button>`; };
  const NOW = 'id="gymNext" ', card = (at, pic, over, name, text, c) => `<button class="first" ${at} style="--c:${c}">${pic}<span><small>${over}</small>${name}<small>${text}</small></span></button>`, head = f => `<img src="${g.face(f)}" alt="">`, basics = (at, over, c) => card(at + 'data-m="first"', head('chef'), over, 'First steps', 'Punch, dodge, special', c);
  const spar = f => { const k = has(f), ok = open(f); return `<button class="spar${ok ? k === 3 ? ' ok' : f === next ? ' next' : '' : ' shut'}" ${ok ? `data-f="${f}" aria-label="${FOES[f].title}, ${k} of 3"` : 'disabled aria-label="Not met yet"'}>${head(f)}${ok ? `<span>${[0, 1, 2].map(i => `<i class="${i < k ? 'on' : ''}"></i>`).join('')}</span>` : '<span>?</span>'}${f === next ? '<b>NEXT</b>' : ''}</button>`; };
  const now = !taught ? basics(NOW, 'Start here', 'var(--red)') : up ? card(NOW + `data-m="${up}"`, icons(PATH[up].icons, g.touch), 'Next lesson', PATH[up].name, PATH[up].does, COLOUR[up]) : foe ? card(NOW + `data-f="${foe}"`, head(foe), 'All learned! Now spar with', FOES[foe].title, `${3 - has(foe)} combos to go`, 'var(--red)') : '<p class="note">You know everything. Your teachers are proud of you!</p>';
  g.show(`<h2>TUTORIALS</h2><div class="rungs gym">${levels.tell()}${now}${GROUPS.map(([name, l]) => `<h3>${name} <small>${l.filter(i => d.learned.includes(i)).length} of ${l.length}</small></h3><div class="moves">${l.map(tile).join('')}</div>`).join('')}<h3>Sparring <small>${d.got.length} of ${who.length * 3} combos</small></h3><div class="spars">${who.map(spar).join('')}</div><p class="note">Pick a boxer and learn the combos. Shadows are boxers you have not met yet.</p>${taught ? basics('', 'Once more', 'var(--plum)') : ''}</div><button class="btn" id="back">Back</button>`, true);
  levels.run(g, () => openGym(g)); const box = document.querySelector('.gym'); box.scrollTop = SKILLS[to?.just] ? 0 : scroll; /* its tick and the card with the next lesson are both up there */ const go = f => d => { scroll = box.scrollTop; f(d); };
  each('[data-m]', go(({ m }) => learn(g, m))); each('[data-f]', go(({ f }) => boxer(g, f))); g.on('back', () => { scroll = 0; g.title(); });
}
function boxer(g, foe, k = -1, glow) {
  const d = load(g), c = FOES[foe].combos, ok = i => d.got.includes(foe + ':' + i), n = c.filter((_, i) => ok(i)).length, first = glow && !ok(k) ? +k : c.findIndex((_, i) => !ok(i)), all = new Set(c.flatMap(x => tuneOf(x).map(m => m.icon)));
  g.show(`<h2 class="long">${FOES[foe].title}</h2><div class="rungs gym">${levels.tell()}<img class="face" src="${g.face(foe)}" alt=""><p class="note">${n === 3 ? 'You know all three by heart!' : n ? `${n} of 3 combos mastered` : 'Tap a combo to practise it'}</p>${c.map((x, i) => `<button class="combo${ok(i) ? ' ok' : ''}${i === +k && !glow ? ' just' : ''}${i === first ? ' try' : ''}" data-k="${i}"><span>${x.name}${ok(i) ? `<em>${ICON.tick}</em>` : '<em class="t">TRY IT</em>'}</span>${line(tuneOf(x), true)}</button>`).join('')}<div class="key"><span>${PIC.left}Go that way</span>${all.has('any') ? `<span>${PIC.any}Any way</span>` : ''}${all.has('trick') ? `<span>${PIC.trick}A trick: wait</span>` : ''}</div><p class="note">Dodge all of it to earn free hits. In a fight, only a WHABBAM! breaks it.</p></div><button class="btn" id="back">Tutorials</button>`, true);
  levels.run(g, () => boxer(g, foe)); each('.combo', ({ k }) => spar(g, foe, +k)); g.on('back', () => openGym(g));
}
const learn = (g, id) => {
  const tilt = !g.byTouch(); if (id === 'first') return play(g, new Tutorial(g.touch, tilt), { foe: 'chef' }, () => { g.store.set('taught', true); openGym(g); }, () => g.train('first', 'First steps'));
  const { open } = known(g, load(g)), l = SKILLS[id] ? SKILLS[id].make(g.touch, tilt, LADDER.filter(f => open(f) && !FOES[f].boss)) : new Move(id, g.touch, tilt); play(g, l, { foe: 'chef', ...l.asks }, () => openGym(g, { just: l.done ? id : '' }), () => { add(g, 'learned', id); g.train(id, PATH[id].name); });
};
const spar = (g, foe, k) => { const l = new Spar(foe, k); play(g, l, { foe, drill: { k } }, () => boxer(g, foe, l.done ? k : -1), slips => { add(g, 'got', foe + ':' + k); g.train(foe + ':' + k, FOES[foe].combos[k].name, !slips); }); };

// ---------------------------------------------------------------- a lesson in the ring
async function play(g, lesson, sim, end, won) { lesson.quiet = true; lesson.end = end; await g.fight({ lesson, sim: { safe: true, ...sim } }); if (g.lesson === lesson) watch(g, lesson, won); }
// Redraws the panel when the lesson has something new: its words, the marks on the line with the ball that hops from one to the next, beeps and the count.
function watch(g, lesson, won) {
  const teach = g.$('teach'), skip = g.$('skip'), box = Object.assign(document.createElement('div'), { id: 'gymLine' }), badge = Object.assign(document.createElement('div'), { id: 'gymCount' }), label = skip.textContent, shield = e => e.stopPropagation(); teach.addEventListener('pointerdown', shield); /* whoever taps on the panel is reading, not punching */ teach.insertBefore(box, g.$('teachDots')); teach.append(badge); teach.dataset.gym = 'on'; g.$('hud').dataset.skill = lesson.id || ''; skip.textContent = 'Tutorials';
  let slips = 0, rev = -1, i = lesson.i, beeps = lesson.beeps, marks = null, dots = [], ball = null, moodT = 0, then = performance.now(), over = 0, tilt = !g.byTouch(), count = '', gifts = lesson.gifts, starts = lesson.starts; audio.band = lesson.seq ? 0 : .4; audio.volume(g.set); // the beeps are the beat now
  const mood = m => { delete teach.dataset.mood; void teach.offsetWidth; if (m) { teach.dataset.mood = m; moodT = .9; } };
  const frame = now => {
    const dt = Math.min(.1, (now - then) / 1000); then = now; if (g.lesson !== lesson) { box.remove(); badge.remove(); teach.removeEventListener('pointerdown', shield); delete teach.dataset.gym; delete teach.dataset.mood; delete teach.dataset.slow; delete g.$('hud').dataset.skill; skip.textContent = label; audio.band = 1; audio.volume(g.set); return; } requestAnimationFrame(frame);
    const slow = lesson.speed < 1 && g.state === 'play'; if (slow) g.slow(.3, lesson.speed); teach.toggleAttribute('data-slow', slow); box.classList.toggle('wait', !!lesson.resting && !!lesson.seq && lesson.mood !== 'good'); if (starts !== lesson.starts) { starts = lesson.starts; if (lesson.seq && !lesson.step?.beep) g.sfx('ui'); } // a clear beginning for every try
    if (moodT > 0 && (moodT -= dt) <= 0) mood('');
    if (lesson.done) { if (teach.hidden) { g.$('hud').classList.add('lesson'); teach.hidden = skip.hidden = false; } if (!over) { won?.(slips); mood('good'); if (lesson.name) { teach.children[0].textContent = lesson.foe ? 'MASTERED!' : 'LEARNED!'; teach.children[1].textContent = lesson.use || lesson.name; for (const x of g.$('teachDots').children) x.className = 'on'; } } const was = over; over += dt; if (was < .6 && over >= .6 /* a last WHABBAM! has left the middle by then */ && lesson.name) { g.hud.word(lesson.foe ? 'MASTERED!' : 'LEARNED!', lesson.use || lesson.name, '#3ddbb4', 1.1, 'mid'); g.joy(1); g.sfx('cheer', 1); } }
    else if (tilt !== !g.byTouch()) { tilt = !tilt; lesson.speak(g.touch, tilt); g.hud.lesson(lesson); }
    if (lesson.rev !== undefined && rev !== lesson.rev) { const fresh = rev >= 0; rev = lesson.rev; if (!lesson.done) { g.hud.lesson(lesson, lesson.mood === 'good'); if (fresh) { mood(lesson.mood); if (lesson.mood === 'miss') slips++, g.sfx('buffEnd'); else if (lesson.mood === 'hint') g.sfx('ui'); else if (lesson.mood && lesson.i === i) g.sfx('coin', lesson.got * 2); } } i = lesson.i; }
    if (gifts !== lesson.gifts) { gifts = lesson.gifts; const e = Object.assign(document.createElement('strong'), { textContent: '+ BREATH', onanimationend: () => e.remove() }); g.$('breath')?.append(e); g.sfx('fresh'); }
    if (beeps !== lesson.beeps) { beeps = lesson.beeps; g.sfx('tick'); }
    if (!lesson.marks) return; if (count !== (lesson.count || '')) { count = lesson.count || ''; badge.textContent = count; badge.className = count === 'GO!' ? 'go' : ''; }
    if (marks !== lesson.marks) { marks = lesson.marks; box.innerHTML = line(marks, g.touch, lesson.foe ? 42 : 52); dots = [...box.querySelectorAll('i')]; ball = box.querySelector('b'); box.hidden = !marks.length; } if (!marks.length) return;
    dots.forEach((e, k) => { const s = marks[k]?.state || ''; if (e.className !== s) e.className = s; });
    const t = lesson.now, a = marks[0].at, z = marks.at(-1).at; ball.style.opacity = t === null || z === a ? 0 : 1; if (t === null || z === a) return; // the ball comes down on every mark at its moment
    let k = 0; while (k < marks.length && marks[k].at <= t) k++; const p = k ? marks[k - 1].at : a - .5, q = k < marks.length ? marks[k].at : z + .5, u = Math.max(0, Math.min(1, (t - p) / (q - p))); ball.style.left = (Math.max(a - .25, Math.min(z + .25, t)) - a) / (z - a) * 100 + '%'; ball.style.transform = `translateY(${(-4 * u * (1 - u) * Math.min(1.2, .4 + (q - p) * .6) * 17).toFixed(1)}px)`;
  };
  requestAnimationFrame(frame);
}
