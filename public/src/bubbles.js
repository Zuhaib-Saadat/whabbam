// Comic word bubbles. Which event gets which word is decided in show(); everything else here is drawing.
// WHABBAM! belongs to the launcher (combo 'launch') and to nothing else, whether it was earned with a perfect duck or by paying back one of his counters: that is what makes it worth chasing.
// It is written in exactly one place, LAUNCH, no list below may contain it, and bubble() refuses it in any other style.
import { hud, em } from './hud.js';
const LAUNCH = 'WHABBAM!';
const MOVE = { gut: ['OOF!', '#3ddbb4'], onetwo: ['BOOM!', '#ff4b4b'], spin: ['KAPOW!', '#ff9f1c'] }, RISE = [['BIFF!', '#5bb8ff'], ['BAM!', '#3ddbb4'], ['BOOM!', '#ff9f1c'], ['KA-BLAM!', '#ff4b4b']];
const SPECIAL = { haymaker: ['CRUNCH!', '#ff4b4b'], rocket: ['KABOOM!', '#ff7a3d'], hurricane: ['THWACK!', '#5bb8ff'] };
const CLEAN = ['POW!', 'SMACK!', 'WHACK!', 'BOP!', 'ZONK!', 'THWACK!'], OUCH = ['BONK!', 'OUCH!', 'CLONK!', 'SPLAT!', 'YOWCH!'], TINT = ['#ffd23f', '#ff7a3d', '#3ddbb4', '#5bb8ff', '#ff4bd8'];
const REST = 6; // seconds of the fight without any bubble before an ordinary good punch may have one

// ---------------------------------------------------------------- shapes, in pixels around 0,0
const n1 = v => v.toFixed(1), wob = i => (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1; // the same wobble every time, so a shape looks drawn and not random
export function star(w, h, n, depth, seed = 0) { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i + wob(i + seed) * .5 - .25) / n * Math.PI - Math.PI / 2, r = i % 2 ? 1 - depth : 1 + wob(i * 3 + seed) * depth * .55; d += `${i ? 'L' : 'M'}${n1(Math.cos(a) * r * w / 2)} ${n1(Math.sin(a) * r * h / 2)}`; } return d + 'Z'; }
function cloud(w, h, n) { let d = ''; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, x = Math.cos(a) * w / 2, y = Math.sin(a) * h / 2; if (!i) { d = `M${n1(x)} ${n1(y)}`; continue; } const b = (i - 1) / n * Math.PI * 2, r = Math.hypot(x - Math.cos(b) * w / 2, y - Math.sin(b) * h / 2) * .56; d += `A${n1(r)} ${n1(r)} 0 0 1 ${n1(x)} ${n1(y)}`; } return d + 'Z'; }
// A shouted speech bubble: a box with a jagged edge, and a tail to the point tx,ty.
function jagged(w, h, tx, ty) {
  const p = [], nx = Math.max(4, Math.round(w / 26)), ny = 2, side = (x0, y0, x1, y1, n, ox, oy) => { for (let i = 0; i < n; i++) { const a = i / n, b = (i + .5) / n, k = 6 + wob(p.length) * 7; p.push([x0 + (x1 - x0) * a, y0 + (y1 - y0) * a], [x0 + (x1 - x0) * b + ox * k, y0 + (y1 - y0) * b + oy * k]); } }, X = w / 2, Y = h / 2;
  side(-X, -Y, X, -Y, nx, 0, -1); side(X, -Y, X, Y, ny, 1, 0); side(X, Y, -X, Y, nx, 0, 1); side(-X, Y, -X, -Y, ny, -1, 0);
  const up = ty < 0, row = p.map((q, i) => [q, i]).filter(([q, i]) => i % 2 === 1 && (up ? q[1] < -Y : q[1] > Y)), near = row.reduce((a, b) => Math.abs(b[0][0] - tx * .6) < Math.abs(a[0][0] - tx * .6) ? b : a)[1]; p[near] = [tx, ty]; // one of the points reaches out to the mouth
  return p.map((q, i) => (i ? 'L' : 'M') + n1(q[0]) + ' ' + n1(q[1])).join('') + 'Z';
}

// ---------------------------------------------------------------- the elements: made once, then used again and again
const NS = 'http://www.w3.org/2000/svg', all = []; let box = null, last = '', quietT = 0, puffT = 0, drawn = false, turn = 0, toys = null;
function build() {
  box = document.createElement('div'); box.id = 'bubs'; box.innerHTML = `<svg width="0" height="0"><defs><pattern id="dots" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(28)"><circle cx="4.5" cy="4.5" r="2.5" fill="#1c0f2e"/></pattern></defs></svg>`; document.getElementById('pops').before(box);
  for (const [style, n] of [['burst', 2], ['cloud', 1], ['shout', 1], ['whabbam', 1]]) for (let i = 0; i < n; i++) {
    const at = document.createElement('div'), e = document.createElement('div'), svg = document.createElementNS(NS, 'svg'), b = document.createElement('b'), pts = document.createElement('i'), tag = document.createElement('i'); at.className = 'bub ' + style; at.hidden = true;
    const paths = ['shade', 'skin', 'tone', 'core'].map(c => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', c); svg.append(p); return p; });
    if (style === 'whabbam') b.innerHTML = [...LAUNCH].map(c => `<u>${c}</u>`).join(''); e.append(svg, b, pts, tag); tag.className = 'tag'; at.append(e); box.append(at); all.push({ style, at, e, svg, b, pts, tag, paths, run: [], ends: 0, text: '' });
  }
}
const hide = q => { q.at.hidden = true; q.ends = 0; q.text = ''; for (const a of q.run) a.cancel(); q.run.length = 0; };
const play = (q, el, keys, ms, o = {}) => { const a = el.animate(keys, { duration: ms, fill: 'both', easing: 'ease-out', ...o }); q.run.push(a); return a; };
const IN = r => [{ opacity: 1, transform: `scale(.3) rotate(${r - 14}deg)` }, { opacity: 1, transform: `scale(1.18) rotate(${r + 3}deg)`, offset: .14 }, { opacity: 1, transform: `scale(.96) rotate(${r - 1}deg)`, offset: .24 }, { opacity: 1, transform: `scale(1) rotate(${r}deg)`, offset: .34 }, { opacity: 1, transform: `scale(1.02) rotate(${r}deg)`, offset: .8 }, { opacity: 0, transform: `scale(.7) rotate(${r + 5}deg)` }];
const CALM = r => [{ opacity: 0, transform: `rotate(${r}deg)` }, { opacity: 1, transform: `rotate(${r}deg)`, offset: .1 }, { opacity: 1, transform: `rotate(${r}deg)`, offset: .8 }, { opacity: 0, transform: `rotate(${r}deg)` }];

const SMALL = [{ opacity: 0, scale: .2 }, { opacity: 1, scale: 1.3, offset: .6 }, { opacity: 1, scale: 1 }];

// Draws a bubble at a point of the screen. style: 'burst' | 'cloud' | 'shout' (its tail points at the opponent's mouth; give the mouth itself and it hangs below it) | 'whabbam' (fills the width).
// more: { color, pts, big, small } for a different paint, points under the word and another size; top keeps a shout above his mouth on any screen.
export function bubble(x, y, text, style = 'burst', more = {}) {
  if (!box) build(); if (style === 'whabbam' || /whabbam/i.test(text)) return style === 'whabbam' ? whabbam(more) : undefined;
  const W = innerWidth, H = innerHeight, now = performance.now(), mine = all.filter(q => q.style === style), q = mine.find(m => m.at.hidden) || mine.reduce((a, b) => a.ends < b.ends ? a : b); hide(q); last = text;
  const k = Math.min(1.15, W / 390), shout = style === 'shout', size = Math.min((shout ? 38 : style === 'cloud' ? more.small ? 19 : 25 : more.big ? 46 : 36) * k, (W - (shout ? 74 : 60)) / em(text)), tw = em(text) * size, pts = more.pts || '';
  let mx = x, my = y; if (shout && toys) { toys.him.world(toys.him.head, toys.V); [mx, my] = toys.at(toys.V); my += H * .022; } // the tail always finds his mouth, wherever the caller wants the bubble
  const w = shout ? tw + 34 : style === 'cloud' ? tw + 44 : tw * 1.24 + 38, h = shout ? size + 24 : style === 'cloud' ? size * (pts ? 3 : 2.1) : size * (pts ? 2.75 : 2.35), half = w / 2 + (shout ? 14 : 8);
  const top = hud.roof + h / 2, over = shout && (more.top || H >= 640 && y < my - 40 && my - h / 2 - H * .1 > top) /* above his eyes if there is room, else over his chest */, cx = Math.max(half, Math.min(W - half, x)), cy = Math.max(top, Math.min(H * .8 - h / 2, !shout ? y : over ? Math.min(y, my - h / 2 - H * .1) : my + h / 2 + (H < 640 ? 58 : 40))), [shade, skin, tone, core] = q.paths;
  const tx = mx + (over ? Math.sign(cx - mx) * 24 : 0) - cx, ty = my - cy, d = shout ? jagged(w, h, tx, ty) : style === 'cloud' ? cloud(w, h, 11) : star(w, h, 13, .24, text.length * 7);
  shade.setAttribute('d', d); skin.setAttribute('d', d); tone.setAttribute('d', shout ? '' : d); core.setAttribute('d', style === 'burst' ? star(w * .8, h * .76, 13, .2, text.length * 5) : '');
  q.at.style.transform = `translate(${n1(cx)}px, ${n1(cy)}px)`; q.at.style.setProperty('--c', more.color || '#ffd23f'); q.b.textContent = q.text = text; q.b.style.fontSize = n1(size) + 'px'; q.pts.textContent = pts; const ps = Math.max(18, size * .46); q.pts.style.fontSize = n1(ps) + 'px'; q.pts.style.top = n1(size * .42 + ps * .3) + 'px'; q.b.style.top = pts ? n1(-ps * .42) + 'px' : ''; q.at.hidden = false;
  const ms = more.ms || (shout ? 820 /* gone when the first arrow of his combo comes */ : style === 'cloud' ? 850 : more.big ? 800 : 620), r = shout ? -3 : (turn = -turn || 7); q.ends = now + ms; if (shout) q.e.style.transformOrigin = `${n1(tx)}px ${n1(ty)}px`; // a shout grows out of the mouth
  play(q, q.e, (hud.calm ? CALM : IN)(r), ms).onfinish = () => hide(q); if (style !== 'shout') drawn = true;
}
// The big one: it slams across the middle at the moment of impact, then gets out of the way to just under the score, so that the flight and the timing bar can be seen.
function whabbam({ pts = '', tag = '', ko, back }) {
  const q = all.find(a => a.style === 'whabbam'), W = Math.min(innerWidth, 620), H = innerHeight; all.forEach(hide); hud.hush();
  const size = Math.min(110, (W - 30) / em(LAUNCH)), w = W * 1.06, h = size * 2.7, [shade, skin, tone, core] = q.paths, calm = hud.calm, cy = H * (H < 640 ? .54 : .565), up = hud.roof + h * .37;
  shade.setAttribute('d', star(w * 1.16, h * 1.2, 21, .3, 4)); skin.setAttribute('d', star(w, h, 21, .24, 9)); tone.setAttribute('d', star(w, h, 21, .24, 9)); core.setAttribute('d', star(w * .84, h * .7, 21, .2, 2));
  q.at.style.transform = `translate(${n1(innerWidth / 2)}px, ${n1(calm ? up : cy)}px)`; q.b.style.fontSize = n1(size) + 'px'; q.at.classList.toggle('back', !!back); q.pts.textContent = pts; q.pts.style.fontSize = n1(size * .42) + 'px'; q.pts.style.top = n1(size * .78) + 'px'; q.tag.textContent = tag; q.tag.style.fontSize = n1(size * .46) + 'px'; q.tag.style.top = n1(-size * .8) + 'px'; q.at.hidden = false; drawn = true;
  if (ko) hud.hold = .55; // the K.O. takes its place
  if (calm) return void (play(q, q.e, CALM(-4).map(k => ({ ...k, scale: .62 })), ko ? 620 : 960).onfinish = () => hide(q));
  if (ko) play(q, q.e, [[1, 1], [1, 1.03], [0, 1.4]].map(([opacity, k], i) => ({ opacity, transform: `scale(${k}) rotate(-4deg)`, offset: [0, .8, 1][i] })), 680).onfinish = () => hide(q);
  else play(q, q.e, [[1, 0, 1, 0], [1, 0, 1.03, .42], [1, up - cy - 10, .56, .57], [1, up - cy, .62, .63], [1, up - cy, .63, .87], [0, up - cy, .8, 1]].map(([opacity, y, k, offset]) => ({ opacity, transform: `translateY(${n1(y)}px) scale(${k}) rotate(-4deg)`, offset })), 960).onfinish = () => hide(q);
  play(q, shade, [{ transform: 'scale(.1) rotate(-30deg)' }, { transform: 'scale(1.12) rotate(4deg)', offset: .5 }, { transform: 'none' }], 230); for (const [i, p] of [skin, tone, core].entries()) play(q, p, [{ transform: 'scale(.05)' }, { transform: 'scale(1.15)', offset: .55 }, { transform: 'none' }], 240, { delay: 30 + i * 25 });
  [...q.b.children].forEach((u, i) => play(q, u, [{ opacity: 0, transform: `translateY(-70%) scale(2.1) rotate(${i % 2 ? 24 : -24}deg)` }, { opacity: 1, transform: `translateY(8%) scale(1.12, .84) rotate(${i % 2 ? 5 : -5}deg)`, offset: .5 }, { opacity: 1, transform: 'translateY(-10%) scale(.95, 1.1)', offset: .75 }, { opacity: 1, transform: 'none' }], 230, { delay: 50 + i * 34 }));
  play(q, q.pts, SMALL, 180, { delay: 300 }); play(q, q.tag, SMALL, 180, { delay: 380 }); hud.flash('#ff4bd8', .8);
}

// ---------------------------------------------------------------- when a word appears
const pick = list => { let w; do w = list[Math.floor(Math.random() * list.length)]; while (w === last); return w; }, paint = () => TINT[Math.floor(Math.random() * TINT.length)];
// Beside him, never on him: left or right of a part of his body, far enough out that his face and gloves stay readable.
function beside(g, part, left, up = 0) { g.him.world(part, g.V); const [x, y] = g.at(g.V), out = Math.min(innerWidth * .33, 190); return [x + (left ? -out : out), y - up]; }
export function show(e, g) { toys = g; drawn = false; tell(e, g); if (drawn) quietT = g.sim.t; }
function tell(e, g) {
  if (e.type === 'hurt' && e.atk.counter) return; // then the player sees stars, and that stands above his head
  switch (e.type) {
    case 'combo': {
      const pts = '+' + e.pts; if (e.id === 'launch') return bubble(0, 0, LAUNCH, 'whabbam', { pts, tag: e.broke ? 'COMBO BREAKER!' : e.payback ? 'PAYBACK!' : '', ko: g.sim.foe.state === 'ko', back: e.payback });
      if (e.armor && !e.stun) { const due = g.sim.foe.atk?.beats?.[0], [x, y] = beside(g, g.him.torso, due === 'left' ? false : due === 'right' ? true : e.hand !== 'left', -innerHeight * .1); bubble(x, y, 'NOT NOW!', 'cloud', { ms: 520, small: true, pts }); break; } // he is busy with his combo and goes on with it, so nobody may think this stopped him: a small cloud, low and away from the arrow
      const [w, color] = MOVE[e.id], [x, y] = beside(g, g.him.torso, e.id === 'spin' ? e.hand === 'left' : e.hand !== 'left', 6); hud.hush(); /* the row's own points replace those of its last punch */
      bubble(x, y, w, 'burst', { color, pts, big: !!e.stun }); if (e.stun) hud.word(e.name, '', color, .95, 'high'); break; // a row that did not stun him is worth a small word and no title
    }
    case 'juggle': { const [w, color] = RISE[e.n - 1], [x, y] = beside(g, g.him.torso, e.hand === 'left', -20); bubble(x, Math.min(y, innerHeight * .56) /* never on the timing bar: the next range is already there */, w, 'burst', { color, big: e.last, pts: '+' + e.pts }); break; }
    case 'drop': { const [x, y] = beside(g, g.him.torso, false); bubble(x, y, e.early ? 'TOO SOON!' : 'TOO LATE!', 'cloud'); break; } // so that the next one is better timed
    case 'evade': { all.forEach(q => { if (q.style === 'cloud') hide(q); }); g.him.world(g.him.head, g.V); const [x, y] = g.at(g.V), a = g.sim.foe.atk; bubble(x + (a.hand === 'left' ? 1 : -1) * innerWidth * .23, y - 108, 'GOTCHA!', 'shout', { ms: 620, top: true }); break; } // short, always high up, because his arrow is already on its way, above your own fist that flies past him, and never on the side of the glove that comes back
    case 'miss': { if (e.empty) break; /* the big words say it already */ const [x, y] = beside(g, g.him.head, e.hand !== 'left', 26); bubble(x, y, 'MISS!', 'cloud', { ms: 720 }); break; }
    case 'winded': { if (g.sim.t < puffT) break; puffT = g.sim.t + 20; /* the bar says it every time, this only now and then */ g.me.world(g.me.head, g.V); const [x, y] = g.at(g.V); bubble(x + Math.min(innerWidth * .29, 170), y - 44, 'PUFF! PUFF!', 'cloud', { ms: 900 }); break; }
    case 'guard': if (e.read && e.kind) sign(e, g, 'SEEN IT!', g.him.head, true); break;
    case 'cue': all.forEach(q => { if (q.text === 'SEEN IT!' || q.text === 'MIX IT UP!') hide(q); }); break; // the arrow comes first
    case 'hit': if (!e.stale) mixed = true; else if (mixed) { mixed = false; sign(e, g, 'MIX IT UP!', g.him.torso, e.hand !== 'left'); }
      // the points stand on the side of the glove, so the word goes on the other one
      if (e.special ? e.last : g.sim.t - quietT > REST && !e.armor && (e.counter || e.kind === 'upper' || e.kind === 'hook')) { const [w, color] = e.special ? SPECIAL[e.special] : [pick(CLEAN), paint()], [x, y] = beside(g, g.him.head, e.hand !== 'left'); bubble(x, y, w, 'burst', { color, big: !!e.special }); } break;
    case 'hurt': if (e.extra) break; { g.me.world(g.me.head, g.V); const [x, y] = g.at(g.V), left = e.atk.hand !== 'left'; bubble(x + (left ? -1 : 1) * Math.min(innerWidth * .3, 170), y - 30, e.atk.kind === 'kick' ? 'THUMP!' : pick(OUCH), 'burst', { color: '#b388ff' }); break; }
    case 'ko': all.forEach(q => { if (q.style !== 'whabbam') hide(q); }); break; // the K.O. has its own big star
  }
}
// The two small signs about repeating yourself: each now and then only, not in lessons, and only with time left before his next punch.
let mixed = true; const signs = {};
function sign(e, g, text, part, left) { const f = g.sim.foe, t = g.sim.t; if (g.lesson || f.combo || t < (signs[text] || 0) || f.atk?.cued && (f.state === 'wind' || f.state === 'strike') || f.state === 'idle' && f.wait - f.t < .45) return; signs[text] = t + 14; const [x, y] = beside(g, part, left, 10); bubble(x, y, text, 'cloud', { ms: 750, small: true }); }
export function clear() { all.forEach(hide); quietT = puffT = 0; mixed = true; for (const k in signs) delete signs[k]; }
