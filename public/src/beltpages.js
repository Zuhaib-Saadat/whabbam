// The pages of the championships: the row of belts, the fights for each, the comic panels of its story and what is won. Data: belts.js and stories.js.
import * as THREE from 'three';
import { BELTS, belt, bout, winsOf, beaten, holds, opened, shut, visit, fresh, record, needs } from './belts.js';
import { STORIES, part, seen, saw, says } from './stories.js';
import { FOES } from './foes.js';
import { starsFor } from './modes.js';
import { place } from './places.js';
import { heroCast } from './wardrobe.js';
import { Fighter } from './fighter.js';
import { ICON, coin } from './icons.js';
import * as hearts from './hearts.js';

const num = n => n.toLocaleString('en-US'), soft = s => s.toLowerCase().replace(/(^|[ -])(\w)/g, (_, a, b) => a + b.toUpperCase()), nameOf = id => soft(belt(id).name);
const corners = (n, x, y, r) => [...Array(n)].map((_, i) => { const a = i / n * Math.PI * 2 - Math.PI / 2; return `${(x + Math.cos(a) * r).toFixed(1)},${(y + Math.sin(a) * r).toFixed(1)}`; }).join(' ');
const plate = (l, x, y, r) => l.sides === 20 ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${l.plate}"/>` : `<polygon points="${corners(l.sides, x, y, r * 1.12)}" fill="${l.plate}"/>`, STAR = (x, y, r) => [...Array(10)].map((_, i) => { const a = i / 10 * Math.PI * 2 - Math.PI / 2, q = i % 2 ? r * .45 : r; return `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)}`; }).join(' ');
// A belt lying in front of you, in its own colours. Not open yet: only its shape.
export const picture = id => { const l = belt(id).look, pale = l.plate === '#fff4dc' ? l.gem : '#fff4dc'; return `<svg class="belt" viewBox="0 0 120 60" aria-hidden="true"><path d="M5 17 Q60 33 115 17 V41 Q60 59 5 41 Z" fill="${l.strap}"/><path class="line" d="M9 23 Q60 39 111 23 M9 36 Q60 53 111 36" stroke="${l.plate}"/>${plate(l, 20, 31, 9)}${plate(l, 100, 31, 9)}${plate(l, 60, 33, 23)}<circle class="line" cx="60" cy="33" r="15.5" stroke="${l.edge}"/><polygon points="${STAR(60, 33, 12)}" fill="${pale}"/><circle class="gem" cx="60" cy="33.5" r="3.6" fill="${pale === l.gem ? '#ffd23f' : l.gem}"/></svg>`; };

// ---------------------------------------------------------------- the row of belts on top of every ladder page, and the buttons below it
let last = 'title';
const news = g => fresh(g.store).map(b => b.id);
export const note = g => { const l = news(g); return l.length ? `New: the ${nameOf(l[0])}!` : ''; }; // for the fight page
export const told = g => { const l = news(g); return l.length > 2 ? `<p class="note open">${l.length} more belts are open now!</p>` : l.length ? `<p class="note open">The ${l.map(nameOf).join(' and the ')} ${l.length > 1 ? 'are' : 'is'} open now!</p>` : ''; }; // for the result page
export const head = (g, id) => { last = id; const l = news(g); return `<div class="belts">${BELTS.map(b => { const open = opened(g.store, b.id); return `<button data-belt="${b.id}" class="${b.id === id ? 'on ' : ''}${open ? '' : 'shut '}${holds(g.store, b.id) ? 'won' : ''}" aria-label="${soft(b.name)}${open ? '' : ', not open yet'}">${picture(b.id)}${open ? holds(g.store, b.id) ? `<em>${ICON.tick}</em>` : l.includes(b.id) ? '<em class="new">!</em>' : '' : `<em class="lock">${ICON.lock}</em>`}</button>`; }).join('')}</div>`; };
export const foot = '<div class="pair"><button class="btn" id="back">Back</button><button class="btn" id="tale">The story</button></div>';
export function wireHead(g, id, ladder) { g.$('ui').querySelectorAll('[data-belt]').forEach(b => g.on(b, () => { if (b.dataset.belt !== id) page(g, b.dataset.belt, ladder); })); g.on('tale', () => read(g, id, () => page(g, id, ladder))); }
export const again = (g, ladder) => page(g, last, ladder); // the belt that was looked at last

let ladderPage = null;
export function page(g, id = last, ladder = ladderPage) {
  ladderPage = ladder; if (id === 'title') return ladder(); const b = belt(id), open = opened(g.store, id), w = winsOf(g.store, id), n = beaten(g.store, id), had = holds(g.store, id); if (open) visit(g.store, id);
  const rung = (f, i) => { const no = shut(g.store, id, i), q = w[f.key], two = f.foes.length > 1; return `<button class="rung${i === n ? ' next' : ''}${two ? ' two' : ''}" data-r="${i}" ${no ? 'disabled' : ''}>${f.foes.map(k => `<img src="${g.face(k)}" alt="">`).join('')}<span>${i + 1}. ${no ? '???' : f.foes.map(k => FOES[k].title).join(' + ')}<small>${no ? 'Win the fight before' : q ? 'Best: ' + num(q.score) : soft(place(f.at).name)}</small></span>${no ? '' : g.stars(q?.stars || 0)}</button>`; };
  const list = open ? `<div class="rungs">${b.fights.map(rung).join('')}</div>` : `<div class="rungs notyet">${picture(id)}<p>To open it:</p>${needs(g.store, id).map(x => belt(x) ? `<p><b>Win the ${nameOf(x)}</b></p>` : `<p><img src="${g.face(x)}" alt=""><b>Beat ${FOES[x].title}</b><small>in the Title Ladder</small></p>`).join('')}</div>`;
  g.show(`<h2>${b.name}</h2>${head(g, id)}<p class="note rule">${b.rule}${had ? '' : ` <span>${coin}${num(b.coins)}</span>`}</p>${list}${open ? foot : '<button class="btn" id="back">Back</button>'}`, 'dim beltpage');
  wireHead(g, id, ladder); g.on('back', () => g.modes()); g.$('ui').querySelectorAll('.rung').forEach(r => g.on(r, () => start(g, id, +r.dataset.r))); const next = g.$('ui').querySelector('.next'); if (next && n) next.scrollIntoView({ block: 'center' });
}
// a boxer who is at home in the place of the fight takes us there; whoever has chosen a place of his own stays in it
export const trip = f => ({ mode: 'one', foe: place(f.at)?.boxers?.[0] || f.foes[0] });
export const start = (g, id, i) => before(g, id, i, () => { const b = belt(id); g.ring(Object.assign(bout(b, i), { trip: trip(b.fights[i]) }), i); });
// Whatever is told before this fight comes first, but only once, and never before a fight that has been won already.
export function before(g, id, i, go) { const p = part(id, i); if (!p || seen(g.store, id, i) || winsOf(g.store, id)[belt(id).fights[i].key]) return go(); saw(g.store, id, i); comic(g, { title: i ? '' : belt(id).name, panels: p, label: 'FIGHT!', done: go }); }

// ---------------------------------------------------------------- comic panels
const look = g => g.club.look, scene = { set: null, eye: null, rt: null }, pics = new Map(), W = 256;
// Your own boxer on nothing at all, like the pictures of the others: his head, or all of him with a belt on. Drawn once with the game's own renderer into a picture of its own.
function hero(g, wear) {
  const l = wear ? { ...look(g), top: wear, back: 'none' } : look(g), key = JSON.stringify(l) + !!wear; if (pics.has(key)) return pics.get(key); const gl = g.arena.gl, S = scene;
  if (!S.set) { S.set = new THREE.Scene(); S.set.add(new THREE.HemisphereLight('#fff1dc', '#7d4bb0', 1.9)); const d = new THREE.DirectionalLight('#fff', 2.1); d.position.set(-2.5, 6, 5); S.set.add(d); S.eye = new THREE.PerspectiveCamera(22, 1, .1, 20); S.rt = new THREE.WebGLRenderTarget(W, W, { samples: 4 }); }
  const f = new Fighter(heroCast(l), 0, -1); f.root.rotation.y = f.face = Math.PI + (wear ? .12 : .3); for (let i = 0; i < 30; i++) f.show('stand', 1 + i / 60, 1 / 60); f.root.position.y = 0; S.set.add(f.root); f.root.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(f.head.obj), low = wear ? .27 : box.min.y - .1, high = Math.max(box.max.y, wear ? 1.5 : 0) + .04, y = (low + high) / 2, d = (high - low) / 2 / Math.tan(11 * Math.PI / 180) + .35; S.eye.position.set(0, y + .12, d); S.eye.lookAt(0, y, 0);
  const col = gl.getClearColor(new THREE.Color()), a = gl.getClearAlpha(); gl.setRenderTarget(S.rt); gl.setClearColor(0, 0); gl.clear(); gl.render(S.set, S.eye); const px = new Uint8Array(W * W * 4); gl.readRenderTargetPixels(S.rt, 0, 0, W, W, px); gl.setRenderTarget(null); gl.setClearColor(col, a);
  S.set.remove(f.root); f.root.traverse(m => { if (m.isMesh) { m.geometry.dispose(); m.material.dispose(); } });
  const c = Object.assign(document.createElement('canvas'), { width: W, height: W }), x = c.getContext('2d'), img = x.createImageData(W, W), lin = [...Array(256)].map((_, v) => { v /= 255; return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055)); }); // the renderer hands back plain light, a picture wants it for the eye
  for (let r = 0; r < W; r++) for (let q = 0; q < W; q++) { const i = ((W - 1 - r) * W + q) * 4, o = (r * W + q) * 4, al = px[i + 3]; for (let k = 0; k < 3; k++) img.data[o + k] = al ? lin[Math.min(255, Math.round(px[i + k] * 255 / al))] : 0; img.data[o + 3] = al; } x.putImageData(img, 0, 0); if (pics.size > 5) pics.clear(); pics.set(key, c); return c;
}
const esc = t => t.replace(/[&<>]/g, c => `&#${c.charCodeAt(0)};`);
function panel(g, [at, caption, ...lines], wear) {
  const who = lines.map(says), face = ({ who: n }) => n === 'you' ? `<canvas class="who" width="${W}" height="${W}" data-you="${wear || ''}"></canvas>` : `<img class="who" src="${g.face(n)}" alt="${FOES[n].title}">`;
  return `<div class="panel${who.length > 1 ? ' both' : ''}${wear ? ' prize' : ''}"><canvas width="192" height="144" data-place="${at}"></canvas>${caption ? `<b>${esc(caption)}</b>` : ''}<div>${face(who[0])}<p>${esc(who[0].text)}</p>${who[1] ? `<p>${esc(who[1].text)}</p>${face(who[1])}` : ''}</div></div>`;
}
const paint = g => { const ui = g.$('ui'); ui.querySelectorAll('canvas[data-place]').forEach(c => g.arena.picture(c)); ui.querySelectorAll('canvas[data-you]').forEach(c => c.getContext('2d').drawImage(hero(g, c.dataset.you), 0, 0)); };
// One page, one tap: whoever does not want to read is through at once.
export function comic(g, { title, panels, label, done, wear }) {
  g.show(`${title ? `<h2>${title}</h2>` : ''}<div class="panels n${panels.length}">${panels.map((p, i) => panel(g, p, i === panels.length - 1 && wear)).join('')}</div><button class="btn main" id="go">${label}</button>`, 'dim comic'); paint(g); g.on('go', done);
}
export const ending = (g, id, done) => { saw(g.store, id, 'end'); g.sfx('cheer', 1); comic(g, { title: 'THE END', panels: part(id, 'end'), label: 'HOORAY!', wear: belt(id).wear, done }); };
export const due = (g, id) => holds(g.store, id) && !seen(g.store, id, 'end');
// All of the story that has been reached so far, to read again.
export function read(g, id, back) {
  const n = belt(id).fights.length, k = beaten(g.store, id), had = holds(g.store, id), all = [...part(id, 0), ...[...Array(n - 1)].flatMap((_, i) => i < k ? part(id, i + 1) || [] : []), ...(had ? part(id, 'end') : [])];
  g.show(`<h2>${belt(id).name}</h2><div class="rungs reel">${all.map((p, i) => panel(g, p, had && i === all.length - 1 && belt(id).wear)).join('')}${had ? '' : '<p class="note">To be continued...</p>'}</div><button class="btn" id="back">Back</button>`, 'dim comic'); paint(g); g.on('back', back); if (had) saw(g.store, id, 'end'); saw(g.store, id, 0);
}

// ---------------------------------------------------------------- the result of a fight for a belt. extra: coins; html: the page
export function result(g, mode, i) {
  const { sim } = g, b = belt(mode.belt), f = b.fights[i], n = starsFor(sim.taken), end = i === b.fights.length - 1, r = sim.won ? record(g.store, b.id, i, { stars: n, score: sim.score }) : { stars: 0 }, foe = FOES[sim.foe.name].title; if (r.first) { g.club.fresh.add('top:' + b.wear); g.club.save(); g.sfx('cheer', 1.6); }
  if (sim.won) for (let k = 0; k < n; k++) setTimeout(() => g.sfx('hit', { kind: 'upper', chain: k * 2 }), 250 + k * 250);
  return { extra: 25 * r.stars + (r.first ? b.coins : 0), html: (spoils, after, closet) => `<h2>${sim.won ? end ? 'NEW CHAMPION!' : 'YOU WIN!' : 'KNOCKED OUT'}</h2>${r.first ? `<div class="prize">${picture(b.id)}<p>The ${soft(b.name)} is yours! ${coin}${num(b.coins)}<small>Wear it: it is in the locker room.</small></p></div>` : ''}${sim.won ? g.stars(n, true) : `<img class="face" src="${g.face(sim.foe.name)}" alt="">`}<div class="big">${num(sim.score)}</div><p class="note" id="rank">${sim.won ? n === 3 ? 'Not a scratch!' : n === 2 ? 'No hits taken earns 3 stars' : 'Two hits or fewer earn 2 stars' : foe + ' wins this one'}</p>${sim.won ? told(g) : hearts.why()}${spoils}${sim.won && !end ? '<button class="btn main" id="next">NEXT FIGHT</button><button class="btn" id="go">Fight again</button>' : due(g, b.id) && sim.won ? takeIt : `<button class="btn main" id="go">${sim.won ? 'DEFEND THE BELT' : 'TRY AGAIN'}</button>`}${after}<div class="pair">${closet}<button class="btn" id="quit">The fights</button></div>` };
}
export const takeIt = '<button class="btn main" id="end">TAKE THE BELT</button>', wireEnd = (g, id, done) => g.on('end', () => ending(g, id, done));
