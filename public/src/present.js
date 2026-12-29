// The mystery outfit: about every fifth fight a present waits on the fight page. It dresses your boxer up for ONE fight, partly in things you do not own yet.
// It is free, waits as long as you like, and your own look is never touched: the outfit lives next to it and is only worn, never saved over it.
import { SLOTS, item, clean, gear } from './look.js';
import { TROPHIES } from './club.js';
import { FOES } from './foes.js';
import { coin, ICON } from './icons.js';

// ---------------------------------------------------------------- the rules of it: no drawing, so that the tests can read this file
export const EVERY = 5, FIRST = 3; // so many fights from one present to the next, and to the very first one
const LENT = ['gloves', 'kit', 'top', 'hat', 'back', 'face', 'hair', 'sparks', 'dance'], PAINTS = ['topCol', 'hatCol', 'gloveCol', 'backCol', 'shoes', 'shorts']; // all that a present may change. Everything else about him stays his own, also things that are only invented later
const BIG = ['top', 'hat'], GEAR = ['gloves', 'kit'], REST = ['top', 'hat', 'back', 'face', 'hair', 'sparks', 'dance'], WEIGHT = { kit: .5, top: 2.5, hat: 2.5, back: 2, face: 1.5, hair: .5, sparks: .5 }, FREE = ['band', 'none', 'bunny', 'halo', 'bow', 'cat', 'flowers', 'tiara']; // FREE: hats that leave the hair to be seen
const PAIRS = [['#ff4b4b', '#4fb6ff'], ['#3d6bff', '#ffd23f'], ['#8a4bff', '#5ad86a'], ['#ff9f1c', '#3d6bff'], ['#ff5fae', '#3ddbb4'], ['#3ddbb4', '#ff4b4b'], ['#5ad86a', '#ff5fae'], ['#ffd23f', '#8a4bff'], ['#4fb6ff', '#ff9f1c']]; // the outfit's own colour, and one for everything that sticks out
const power = l => { const g = gear(l); return g.acc + g.speed; }, keyOf = (s, i) => s + ':' + i, split = k => k.split(':');
// A costume with, if there are any left, three things that are not yours: one that helps in the ring, an outfit or a hat, and one more. seen: what earlier presents have shown, the latest at the end; that comes back last.
export function mix(club, seen = [], rand = Math.random) {
  const own = club.look, still = item('hat', own.hat).stays, look = { ...own }, news = [], pick = (a, w = () => 1) => { let r = rand() * a.reduce((n, x) => n + w(x), 0); return a.find(x => (r -= w(x)) < 0) || a.at(-1); };
  const good = i => i.slot !== 'gloves' || power({ gloves: i.id }) >= power(own); // never weaker gloves than the ones you came in
  const lacks = slots => slots.filter(s => !(still && ['hat', 'hair'].includes(s)) && !news.some(k => split(k)[0] === s)).flatMap(s => SLOTS[s].items.filter(i => !club.has(s, i.id) && (i.cost || !i.belt && !i.level) /* a belt or a level is won, never lent */).map(i => ({ slot: s, ...i }))).filter(good);
  const last = i => seen.indexOf(keyOf(i.slot, i.id)), lend = slots => { let all = lacks(slots); if (news.length > 1 && !news.some(k => item(...split(k)).cost) && all.some(i => i.cost)) all = all.filter(i => i.cost); /* always something to save for */ const fresh = all.filter(i => last(i) < 0), from = fresh.length ? fresh : all.sort((x, y) => last(x) - last(y)).slice(0, Math.ceil(all.length / 2)), i = all.length && pick(from, i => (WEIGHT[i.slot] || 1) * (i.cost < 200 ? .4 : 1) / from.filter(x => x.slot === i.slot).length); if (i) { news.push(keyOf(i.slot, i.id)); look[i.slot] = i.id; } };
  lend(GEAR); lend(BIG); lend(REST); while (news.length < 3 && lacks([...REST, ...GEAR]).length) lend([...REST, ...GEAR]);
  const isNew = s => news.some(k => split(k)[0] === s), mine = (s, ok = () => true) => { const l = SLOTS[s].items.filter(i => club.has(s, i.id) && ok(i.id)); return pick(l, i => i.id === 'none' ? .5 : i.cost || i.foe || i.trophy || i.level ? 3 : 1).id; }; // the rest comes out of your own wardrobe
  if (!isNew('hat')) look.hat = still ? own.hat /* a headscarf stays on, and nobody gets one by chance */ : mine('hat', i => !item('hat', i).stays && (!isNew('hair') || FREE.includes(i))); else if (isNew('hair') && !FREE.includes(look.hat)) { look.hair = own.hair; news.splice(news.findIndex(k => split(k)[0] === 'hair'), 1); lend(REST.filter(s => s !== 'hair')); } // hair under a hat is wasted
  for (const s of ['top', 'face', 'sparks', 'dance', 'back']) if (!isNew(s)) look[s] = mine(s, s === 'back' && look.top === 'bee' ? i => !['wings', 'butterfly', 'dragonwings'].includes(i) : undefined);
  const [a, b] = pick(PAIRS); return { look: clean({ ...look, topCol: a, hatCol: b, gloveCol: b, backCol: b, shoes: b, shorts: rand() < .5 ? '#2b2140' : '#fff4dc' }), news };
}
// What to call it. The outfit says how he is and the hat says what he is; without a hat it is his face, his back or his hair.
const HOW = { top: { stripes: 'Stripy', hoodie: 'Cosy', karate: 'Karate', bee: 'Buzzing', tux: 'Fancy', bones: 'Spooky', hero: 'Super', dino: 'Jurassic', sporty: 'Speedy', tennis: 'Bouncing', dungarees: 'Handy', gym: 'Bendy', cheer: 'Peppy', tutu: 'Twirling', gown: 'Royal', mermaid: 'Splashing', trunks: 'Mighty', tee: 'Breezy', soccer: 'Scoring', track: 'Jogging', jean: 'Rolling', palm: 'Sunny', waist: 'Dapper', bomber: 'Soaring', puffer: 'Toasty', mech: 'Oily', fire: 'Blazing', pirate: 'Salty', skater: 'Gliding', jumpsuit: 'Groovy', starry: 'Twinkling', cloak: 'Shadowy', space: 'Floating', knight: 'Gallant', wraith: 'Ghostly', jersey: 'Dribbling', flannel: 'Rugged', varsity: 'Popular', biker: 'Roaring', robe: 'Grand', champ: 'Unbeaten' }, gloves: { stars: 'Starry', paws: 'Furry', donuts: 'Sugary', cactus: 'Prickly', pans: 'Sizzling', claws: 'Snappy', robot: 'Rusty', kitten: 'Purring', tiger: 'Prowling', talons: 'Swooping', goldbells: 'Priceless', bells: 'Heavy', globes: 'Iron', dragon: 'Scaly', gold: 'Golden' }, kit: { bottle: 'Thirsty', towel: 'Sweaty', banana: 'Slippery', tape: 'Lucky' } };
const WHAT = { hat: { cap: 'Coach', party: 'Party Guest', cowboy: 'Cowboy', propeller: 'Pilot', bunny: 'Bunny', viking: 'Viking', wizard: 'Wizard', shark: 'Shark', chef: 'Chef', nightcap: 'Sleepwalker', beanie: 'Skier', helmet: 'Astronaut', tophat: 'Magician', crown: 'Majesty', halo: 'Angel', bow: 'Gift', flowers: 'Gardener', cat: 'Cat', tiara: 'Ballroom Star', bandana: 'Roadie', flatcap: 'Taxi Driver', backcap: 'Skateboarder', hood: 'Stranger', guard: 'Sparring Partner', helm: 'Knight', ghost: 'Phantom', laurel: 'Emperor' },
  face: { shades: 'Rock Star', patch: 'Pirate', clown: 'Clown', hearts: 'Heartbreaker', disco: 'Disco Star', nana: 'Librarian', goggles: 'Professor', monocle: 'Butler', ninja: 'Ninja', hoops: 'Dancer', cateye: 'Film Star' }, back: { pack: 'Hiker', cape: 'Stuntman', shell: 'Turtle', butterfly: 'Butterfly', jetpack: 'Rocketeer', joey: 'Babysitter', wings: 'Angel', swords: 'Swordfighter', dragonwings: 'Dragon', sunburst: 'Legend', bam: 'Billboard' }, hair: { afro: 'Funk Star', bun: 'Yoga Teacher', curls: 'Poet', pigtails: 'Skater', mohawk: 'Punk', flat: 'Drill Sergeant', flame: 'Hothead', long: 'Singer', waves: 'Surfer', bob: 'Reporter', pixie: 'Drummer', braids: 'Farmer', buns: 'DJ', locs: 'Guitarist', ribbon: 'Skater Star', plait: 'Archer', buzz: 'Swimmer', sidepart: 'Newsreader', fade: 'Barber', shag: 'Bassist', slick: 'Car Dealer', quiff: 'Rocker', mullet: 'Goalkeeper', topbun: 'Barista', rows: 'Sprinter' } };
export const title = l => `The ${HOW.top[l.top] || HOW.gloves[l.gloves] || HOW.kit[l.kit] || 'Mysterious'} ${WHAT.hat[l.hat] || WHAT.face[l.face] || WHAT.back[l.back] || WHAT.hair[l.hair] || 'Boxer'}`;

export class Present {
  // n: fights since the last one. box: the outfit, once it has been opened. seen: what has been lent before. on: worn right now; that is never saved
  constructor(store, club, rand = Math.random) {
    this.store = store; this.club = club; this.rand = rand; this.on = null; this.spent = false; const s = store.get('present', null), n = v => Number.isInteger(v) && v > 0 ? v : 0;
    this.had = n(s?.had); this.n = Number.isInteger(s?.n) ? n(s.n) : Math.min(this.need, club.stats.fights); /* whoever has played before finds the first one at once */ this.seen = Array.isArray(s?.seen) ? s.seen.filter(k => typeof k === 'string') : []; this.box = s?.box && typeof s.box === 'object' && s.box.look ? { look: clean(s.box.look) } : null;
  }
  save() { this.store.set('present', { n: this.n, had: this.had, seen: this.seen, box: this.box && { look: this.box.look } }); }
  get need() { return this.had ? EVERY : FIRST; }
  get ready() { return !!this.box || this.n >= this.need; }
  get look() { return this.on ? this.on.look : this.club.look; }
  // what in it is not yours, as 'slot:item'; things you have bought in the meantime drop out
  news(look = this.box?.look) { return look ? LENT.filter(s => !this.club.has(s, look[s])).map(s => keyOf(s, look[s])) : []; }
  // Opening it twice gives the same outfit, also after a reload, unless you have bought most of it by now.
  open() {
    if (!this.ready) return null; if (this.box && this.news().length > 1) return this.box; const b = mix(this.club, this.seen, this.rand); if (this.box && b.news.length < 2) return this.box; // nearly everything is yours: it is as good as it gets
    this.box = { look: b.look }; this.n = this.need; this.seen = [...this.seen.filter(k => !b.news.includes(k)), ...b.news]; this.save(); return this.box;
  }
  // On the same boxer as ever, also if he has been changed since it was opened.
  wear() { const b = this.open(), own = this.club.look; this.on = b && { look: { ...own, ...Object.fromEntries([...LENT, ...PAINTS].map(k => [k, b.look[k]])) } }; this.spent = false; return this.on; }
  off() { const was = !!this.on; this.on = null; this.spent = false; return was; }
  // A real fight has been fought to the end. Returns what was lent for it, or null. Only this uses a present up: not a lesson, not leaving halfway, not closing the page.
  fought() {
    if (this.on && !this.spent) { const l = this.news(this.on.look); this.spent = true; this.box = null; this.had++; this.n = 1; this.save(); return l; }
    this.n++; if (this.box && this.n >= this.need + EVERY) this.box = null; /* left lying for five more fights: something else is in it now */ this.save(); return null;
  }
}

// ---------------------------------------------------------------- the box: drawn on the page, and built of toy bricks in the ring
const PINK = '#ff5fae', GOLD = '#ffd23f', CREAM = '#fff4dc';
const picture = (cls = '') => `<svg class="gift ${cls}" viewBox="0 0 120 124" aria-hidden="true"><g class="all"><path class="gap" d="M21 42 H94 V84 H21 Z"/><g class="eyes"><circle cx="37" cy="48" r="9.5"/><circle cx="59" cy="52" r="9.5"/><g><circle cx="37" cy="48" r="4.8"/><circle cx="59" cy="52" r="4.8"/></g></g>
  <rect class="wrap" x="18" y="58" width="84" height="58" rx="7"/><path class="dot" d="M28 74h.1M40 96h.1M82 96h.1M92 74h.1"/><path class="bind" d="M50 59 H70 V115 H50 Z"/><g class="lid"><rect class="wrap" x="11" y="37" width="98" height="25" rx="7"/><path class="bind" d="M50 38 H70 V61 H50 Z"/><path class="bow" d="M60 34 C40 4 14 12 24 27 C30 36 48 36 60 34 C80 4 106 12 96 27 C90 36 72 36 60 34 Z"/><circle class="bow" cx="60" cy="32" r="8"/></g></g></svg>`;
let crate = null, building = false, act = null, queue = []; const HI = 1.35, LONG = 1.3, DEEP = 1.15, THUD = .28, POP = 1.1, JOLT = [.46, .66, .86], quiet = () => document.body.classList.contains('calm');
async function build(g) { // once, while the present is still waiting on the page
  if (crate || building) return; building = true; const { toy, paint: P, box, ball, ring } = await import('./toy.js'), T = .06, dots = (w, flat) => [[-.3, .26], [.34, .3], [-.36, .68], [.31, .72], [-.29, 1.08], [.35, 1.12]].map(([x, y]) => P(ball(.065, 14, 10), CREAM, flat ? [0, y, x * w] : [x * w, y, 0], flat ? [.65, 1, 1] : [1, 1, .65]));
  const wall = (w, side) => toy(side ? [P(box(T, HI, w), PINK, [0, HI / 2, 0]), P(box(T + .03, HI, .26), GOLD, [0, HI / 2, 0]), ...dots(w, true)] : [P(box(w, HI, T), PINK, [0, HI / 2, 0]), P(box(.26, HI, T + .03), GOLD, [0, HI / 2, 0]), ...dots(w)]);
  crate = toy([P(box(LONG, .04, DEEP), '#c23f86', [0, .02, 0])]); const c = crate; c.walls = [[wall(LONG), 0, DEEP / 2, 'x', 1], [wall(LONG), 0, -DEEP / 2, 'x', -1], [wall(DEEP, true), LONG / 2, 0, 'z', -1], [wall(DEEP, true), -LONG / 2, 0, 'z', 1]].map(([m, x, z, axis, way]) => { m.position.set(x, .02, z); c.add(m); return { m, axis, way }; });
  c.lid = toy([P(box(LONG + .16, .26, DEEP + .16), '#ff86c3', [0, .13, 0]), P(box(.27, .28, DEEP + .19), GOLD, [0, .13, 0]), P(box(LONG + .19, .28, .27), GOLD, [0, .13, 0]), ...[-1, 1].flatMap(s => [P(ring(.17, .065), GOLD, [s * .24, .42, 0], [1.25, .85, 1.2], [0, 0, s * .45]), P(ball(.07, 10, 8), GOLD, [s * .16, .3, .16], [2, .7, .8], [0, s * -.5, s * -.2])]), P(ball(.12, 14, 10), '#ffb800', [0, .36, 0])]); c.add(c.lid); c.visible = false; g.me.root.parent.add(c); building = false;
}
export function stow(g) { act = null; if (crate) crate.visible = false; g.me.root.visible = true; }

// ---------------------------------------------------------------- the pages
// on the fight page, as long as there is one
export const card = g => { const p = g.present; if (!p.ready) return ''; build(g); return `<button class="present" id="present">${picture()}<span>${p.box ? `${title(p.box.look)}<small>Still waiting for you, for one fight</small>` : 'A present!<small>A mystery outfit for one fight. Free!</small>'}</span></button>`; };
// next to the coins on the result page: small, and only until it has been opened
export const chip = g => { const p = g.present; if (!p.ready || p.box) return ''; build(g); return `<button class="chip present-chip" id="present" aria-label="A present is waiting">${picture('small')}</button>`; };
export const wire = (g, before = () => {}) => g.on('present', () => { before(); unwrap(g); });
function unwrap(g) { build(g); g.present.wear(); g.enter('present'); act = { t: 0, jolt: 0, state: 'shut' }; const r = g.me.root; r.position.set(0, 0, 1.05); r.rotation.y = g.me.face = Math.PI; page(g); }
const about = (s, i) => i.acc ? `accuracy&nbsp;${i.acc}, speed&nbsp;${i.speed}` : i.does || { sparks: 'hit sparks', dance: 'victory dance' }[s] || '';
// What came out of it, and straight on to the fight. While it is worn this page stands in for PICK A FIGHT.
export function page(g) {
  const p = g.present, news = p.news(p.on.look), shut = act?.state === 'shut', go = (id, img, name, c) => `<button id="m-${id}" style="--c:${c}"><img src="${g.face(img)}" alt="">${name}</button>`;
  g.show(`<div class="who"><small>Your mystery outfit</small><h2>${title(p.on.look)}</h2></div><div class="sill"><p class="note">${news.length ? 'On loan for <b>one fight</b>' : 'All yours already, mixed for <b>one fight</b>'}</p>${news.length ? `<ul class="lent">${news.map(k => { const i = item(...split(k)), s = about(split(k)[0], i); return `<li>${i.name}${s ? `<small>${s}</small>` : ''}</li>`; }).join('')}</ul>` : ''}<div class="trio">${go('gauntlet', 'chef', 'Gauntlet', '#ff4b4b')}${go('ladder', 'champ', 'Ladder', '#3d6bff')}${go('rush', 'disco', 'Rush', '#1fa98f')}</div><button class="btn" id="later">Save it for later</button></div>${shut ? '<button class="peel" id="go" aria-label="Open it"></button>' : ''}`, 'live outfit' + (shut ? ' shut' : ''));
  g.choose(); g.on('later', () => { g.idle(); g.modes(); }); if (shut) document.getElementById('go').onclick = () => { if (act?.state === 'shut') act.t = Math.max(act.t, POP); }; shut ? Object.assign(g.room, { d: 5.4, y: .85, shift: 0 }) : g.fit();
}
// Behind the menu: the box lands on him, somebody is changing in there, and out he comes.
export function step(g, dt) {
  const a = act; if (!a) return; const me = g.me, was = a.t, calm = quiet(); a.t += dt; const t = a.t, at = s => was < s && t >= s, c = crate, V = g.V, change = () => { if (a.worn) return; a.worn = true; g.dress(); };
  if (a.state === 'shut') {
    if (c) { c.visible = true; c.position.set(0, calm ? 0 : Math.max(0, 5 * (1 - (t / THUD) ** 2)), 1.05); } if (t < THUD) me.show('shock', .3 + t, dt); else me.root.visible = false;
    if (at(THUD)) { g.sfx('land'); g.fx.shake = Math.max(g.fx.shake, .7); g.buzz(25); V.set(0, .05, 1.05); g.fx.wave(V, 2.2, '#fff4dc', true); a.jolt = 1; }
    if (t >= .4) { change(); g.me.root.visible = false; } JOLT.forEach((s, i) => { if (at(s)) { g.sfx('hit', { kind: 'body', chain: i * 3 }); a.jolt = .7 + i * .25; a.way = i % 2 ? -1 : 1; g.buzz(10); V.set((i - 1) * .7, 1.1, 1.8); g.fx.spray(V, 6, [PINK, GOLD, CREAM], 2.2, 1.6); } });
    a.jolt *= Math.exp(-dt * 7); if (c) { const j = calm ? 0 : a.jolt, w = Math.sin(t * 34) * (a.way || 0); c.rotation.z = j * .09 * w; c.scale.set(1 + j * .1, 1 - j * .14, 1 + j * .1); c.position.y += Math.abs(w) * j * .12; c.lid.position.set(0, HI + .02 + j * .16 * Math.abs(Math.sin(t * 26)), 0); c.lid.rotation.set(0, 0, -j * .12 * w); for (const { m } of c.walls) m.rotation.set(0, 0, 0); c.lid.visible = true; }
    if (t < POP) return; change(); a.state = 'open'; a.t = 0; g.me.root.visible = true; g.fit(); if (c) { c.rotation.z = 0; c.scale.setScalar(1); c.position.y = 0; }
    g.sfx('combo', 'onetwo'); g.sfx('cheer', .8); g.buzz([20, 30, 50]); g.joy(1); g.fx.shake = Math.max(g.fx.shake, .6); g.fx.zoom = .5; V.set(0, 1.2, 1.4); g.fx.wave(V, 2.4, '#fff'); g.fx.pop(V, calm ? .5 : 1, GOLD); g.fx.spray(V, calm ? 16 : 46, [PINK, GOLD, '#3ddbb4', '#4fb6ff', '#fff'], 4.6, 2.8);
    g.me.settle(); g.me.torso.kick([0, 2, 0], [0, 0, 0], [-3, 6, -3]); g.me.head.kick([0, 4.5, 0]); return;
  }
  if (at(.16)) { document.getElementById('ui').classList.remove('shut'); document.getElementById('go')?.remove(); }
  if (c?.visible) { const u = Math.min(1, t / (calm ? .8 : .42)), n = 1 - (1 - u) ** 2, fall = u < .72 ? (u / .72) ** 2 : 1 - .07 * Math.sin((u - .72) / .28 * Math.PI); for (const { m, axis, way } of c.walls) m.rotation[axis] = way * (calm ? n : fall) * Math.PI / 2; const s = t, away = Math.min(1, Math.max(0, (t - 1) / .3)); /* the paper is swept away again */ if (away) { c.scale.setScalar(Math.max(.01, 1 - away)); if (away === 1) { c.visible = false; g.sfx('poof'); V.set(0, .1, 1.3); g.fx.spray(V, 14, [PINK, GOLD, CREAM], 2.4, 1.5); } } c.lid.visible = s < 1; c.lid.position.set(s * 1.5, HI + s * 6.2 - s * s * 3.4, -s * 1.2); c.lid.rotation.set(s * 5, 0, -s * 6); }
  // then he shows it off: a hop for joy, the dance that came with it, and a rest
  const k = t < 1 ? 0 : (t - 1) % 6.4, len = t < 1 ? 1 : k < 3.6 ? 3.6 : 2.8, s = t < 1 ? t : k < 3.6 ? k : k - 3.6; me.face = Math.PI; me.show(t < 1 ? 'hop' : k < 3.6 ? g.present.look.dance : 'stand', s, dt, { out: Math.min(1, t < 1 ? 1 : s / .25, (len - s) / .3) });
}

// ---------------------------------------------------------------- after the fight: what was not his, and what it takes to keep it
const price = (g, k) => { const [s, id] = split(k), i = item(s, id); return i.cost ? { can: g.club.coins >= i.cost, tag: coin + i.cost, far: i.cost - g.club.coins } : { far: 1e5, tag: ICON.lock + (i.foe ? 'Beat ' + FOES[i.foe].title : TROPHIES.find(t => t.id === i.trophy).text) }; };
// the one the locker room opens with: the best he can pay for, or else the nearest
export const wish = (g, l) => { const a = l.filter(k => !g.club.has(...split(k))).map(k => ({ k, ...price(g, k) })), c = a.filter(x => x.can); return (c.length ? c.sort((x, y) => y.far - x.far) : a.sort((x, y) => x.far - y.far))[0]?.k; };
export function loans(g, l) {
  l = l.filter(k => !g.club.has(...split(k))); if (!l.length) return ''; const best = wish(g, l);
  return `<div class="loans"><p>On loan today. Tap one to try it on:</p><div>${l.map(k => { const [s, id] = split(k), { can, tag } = price(g, k); return `<button data-loan="${k}" class="${can ? 'can' : ''}${k === best ? ' best' : ''}"><canvas width="128" height="128"></canvas><span>${item(s, id).name}</span><em>${tag}</em></button>`; }).join('')}</div></div>`;
}
export const wireLoans = g => { queue = [...document.querySelectorAll('[data-loan]')]; for (const b of queue) { g.on(b, () => g.tryOn(b.dataset.loan)); } };
// their pictures come from the locker room, one a frame, just before the real picture is drawn
export function paint(locker) { const b = queue.shift(); if (!b?.isConnected) return; const tab = locker.tab, c = b.firstChild; [locker.tab, c.dataset.p] = split(b.dataset.loan); try { locker.paint(c); } finally { locker.tab = tab; } }
