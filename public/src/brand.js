// The name of the game and its logo: Lilita's letters, bent so that both words burst out of one middle, on a comic bang.
export const NAME = 'Whabbam!';
// width and outline of each letter, 700 high, up is up
const GLYPH = {
  'W': [953, 'M21 690Q18 701 122 701Q237 701 240 682L289 261L395 687Q400 702 473 702Q546 702 551 688L655 259L713 684Q715 695 759 699Q803 703 830 703Q935 703 932 689L811 26Q807 11 754 4Q701 -3 668 -3Q544 -3 538 25L470 300L396 26Q392 8 326 0Q292 -3 258 -3L194 0Q128 7 124 25Z'],
  'H': [644, 'M594 17Q594 0 493 0Q392 0 392 17L392 247L252 247L252 17Q252 0 151 0Q50 0 50 17L50 680Q50 701 151 701Q252 701 252 680L252 445L392 445L392 678Q392 692 442 698Q468 700 493 700L544 698Q594 692 594 678Z'],
  'A': [655, 'M520 -2Q433 -2 426 26L393 155L234 155L205 31Q199 0 109 0Q61 0 38 6Q15 11 15 14L192 691Q192 699 329 699Q466 699 466 691L639 13Q639 6 593 2Q547 -2 520 -2ZM259 282L364 282L319 489L313 489Z'],
  'B': [594, 'M541 519Q541 415 451 361Q500 343 533 299Q566 255 566 175Q566 94 507 47Q447 0 336 0L100 0Q83 0 72 12Q61 23 61 42L61 682Q61 693 65 697Q68 700 79 700L307 700Q541 700 541 519ZM253 538L253 407L258 407Q354 407 354 471Q354 506 336 522Q317 538 274 538ZM253 289L253 159L271 159Q314 159 334 175Q354 191 354 226Q354 261 336 275Q317 289 274 289Z'],
  'M': [907, 'M750 -1Q661 -1 661 19L640 420L518 14Q514 2 450 2Q386 2 384 13L258 424L244 25Q243 10 206 5Q169 -1 145 -1Q120 -1 97 2Q49 9 50 27L73 677Q73 701 195 701Q231 701 283 696Q335 690 341 674L453 359L551 675Q560 701 689 701Q726 701 778 696Q829 690 829 676L858 20Q858 9 819 4Q780 -1 750 -1Z'],
  '!': [287, 'M210 210Q210 204 139 204Q67 204 67 209L47 702Q47 710 139 710Q230 710 230 703ZM45 150Q45 157 138 157Q230 157 230 151L230 7Q230 -3 138 -3Q45 -3 45 3Z'],
};
const W = 1000, H = 540, n = v => Math.round(v * 10) / 10, arc = u => 1 - (2 * u - 1) ** 2; // the drawing's size; arc: 0 at both ends of a line, 1 in the middle
// Each line of letters sits between two bent edges: top(u) and foot(u), u from 0 to 1 along the line. fan spreads it at the top (+) or the foot (-).
// lean: how far each letter is tipped, in degrees. paint: light edge, face, shaded half, side.
const LINES = [
  { text: 'WHAB', from: 52, to: 838, fan: .08, lean: [-4, 2, -2, 5], top: u => 128 - 92 * arc(u) - 36 * u, foot: u => 268 - 14 * arc(u) - 22 * u, paint: ['#fff', '#fff', '#ffe27a', '#ff8a1c'] },
  { text: 'BAM!', from: 128, to: 966, fan: -.08, lean: [-3, 1, -1, 7], top: u => 296 - 16 * arc(u) - 40 * u, foot: u => 474 + 66 * arc(u) - 14 * u, paint: ['#ffa08a', '#ff4b4b', '#ea2347', '#a30f45'] },
];
// moves every point of an outline; straight edges become curves so that they bend too
function bend(d, map) {
  let x = 0, y = 0, out = ''; const box = [1e4, 1e4, -1e4, -1e4], see = ([a, b]) => { box[0] = Math.min(box[0], a); box[1] = Math.min(box[1], b); box[2] = Math.max(box[2], a); box[3] = Math.max(box[3], b); return `${n(a)} ${n(b)}`; };
  for (const [, c, r] of d.matchAll(/([MLQZ])([^MLQZ]*)/g)) {
    const v = r.split(' ').map(Number); if (c === 'Z') { out += 'Z'; continue; }
    if (c === 'M') out += 'M' + see(map(v[0], v[1])); else if (c === 'Q') out += `Q${see(map(v[0], v[1]))} ${see(map(v[2], v[3]))}`; else { const a = map(x, y), b = map(v[0], v[1]), m = map((x + v[0]) / 2, (y + v[1]) / 2); out += `Q${see(m.map((q, i) => 2 * q - (a[i] + b[i]) / 2))} ${see(b)}`; }
    [x, y] = v.slice(-2);
  } return { d: out, box };
}
const DEEP = 22, PAD = 30, letters = [];
for (const l of LINES) {
  const all = [...l.text].reduce((a, c) => a + GLYPH[c][0], 0), mid = (l.from + l.to) / 2; let at = 0;
  [...l.text].forEach((c, i) => {
    const [w, d] = GLYPH[c], from = at, put = (gx, gy) => { const u = (from + gx) / all, v = gy / 700, x = l.from + u * (l.to - l.from); return [mid + (x - mid) * (1 + l.fan * (l.fan > 0 ? v : 1 - v)), l.foot(u) + (l.top(u) - l.foot(u)) * v]; };
    const [ox, oy] = put(w / 2, 350), a = l.lean[i] * Math.PI / 180, C = Math.cos(a), N = Math.sin(a); const tip = ([x, y]) => { const p = x - ox, q = y - oy; return [ox + p * C - q * N, oy + p * N + q * C]; }; letters.push({ paint: l.paint, shade: [-20, w / 2, w + 20].map(gx => tip(put(gx, 310))), ...bend(d, (gx, gy) => tip(put(gx, gy))) }); at += w;
  });
}
const pc = (v, of) => n(v / of * 100) + '%';
const letter = ({ paint, d, shade: [p, q, r], box: [a, b, e, f] }, i) => {
  const x = a - PAD, y = b - PAD, w = e - a + PAD * 2, h = f - b + PAD * 2 + DEEP, use = o => `<use href="#wb${i}"${o || ''}/>`, side = [1, 2, 3, 4].map(k => use(` y="${k * DEEP / 4}"`)).join('');
  return `<i style="--i:${i};left:${pc(x, W)};top:${pc(y, H)};width:${pc(w, W)}"><b><svg viewBox="${n(x)} ${n(y)} ${n(w)} ${n(h)}"><mask id="wm${i}" maskUnits="userSpaceOnUse" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}">${use(' class="fat" fill="#fff" stroke="#fff"')}</mask><g class="ink"><path id="wb${i}" d="${d}" fill-rule="evenodd"/>${side}</g><g class="fat" fill="${paint[3]}" stroke="${paint[3]}">${side}</g>${use(' class="rim"')}<g mask="url(#wm${i})"><path fill="${paint[0]}" d="M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z"/><g class="fat" fill="${paint[1]}" stroke="${paint[1]}">${use(' x="6" y="9"')}</g><g class="low" fill="${paint[2]}"><path d="M${p.map(n)}Q${q.map((v, k) => n(2 * v - (p[k] + r[k]) / 2))} ${r.map(n)}V${n(f + PAD)}H${n(p[0])}z"/></g></g></svg></b></i>`;
};
// The bang: spikes with hollow sides. The lengths come from a list, so that it looks the same every time.
const REACH = [1, .8, 1.04, .82, .87 /* the one above his hat */, .76, 1.02, .84, .98, .8, 1.05, .82, .97, .78, 1.03, .8], TURN = Math.PI * 2 / REACH.length;
const star = (rx, ry, dip) => { const p = (a, r) => [n(Math.cos(a) * rx * r), n(Math.sin(a) * ry * r)].join(' '), at = i => (i + .22) * TURN; return `M${p(at(0), REACH[0])}` + REACH.map((r, i) => `Q${p(at(i + .24), dip + .02)} ${p(at(i + .5), dip)}Q${p(at(i + .76), dip + .02)} ${p(at(i + 1), REACH[(i + 1) % REACH.length])}`).join('') + 'Z'; };
const dots = [...Array(17 * 12)].map((_, i) => { const row = Math.floor(i / 17), x = (i % 17 - 8 + row % 2 / 2) * 52, y = (row - 5.5) * 44, r = Math.hypot(x / 420, y / 235); return r > .55 ? `<circle cx="${x}" cy="${y}" r="${n(Math.min(17, (r - .45) * 30))}"/>` : ''; }).join('');
const bang = `<svg class="bang" viewBox="-600 -360 1200 720"><clipPath id="wbang"><path d="${star(530, 304, .8)}"/></clipPath><path class="b0" d="${star(592, 352, .82)}"/><path class="b1" d="${star(530, 304, .8)}"/><g class="dots" clip-path="url(#wbang)">${dots}</g></svg>`;
const rays = `<svg class="rays" viewBox="-600 -360 1200 720"><path d="${[...Array(18)].map((_, i) => { const a = (i + .5) * Math.PI / 9, q = i % 3 ? .024 : .045, p = (b, r) => `${n(Math.cos(b) * r)} ${n(Math.sin(b) * r * .72)}`; return `M${p(a - q, 640)}L${p(a, i % 2 ? 330 : 250)}L${p(a + q, 640)}Z`; }).join('')}"/></svg>`;
const mark = `${rays}${bang}<span class="row whab">${letters.slice(0, 4).map(letter).join('')}</span><span class="row bam">${letters.slice(4).map((l, i) => letter(l, i + 4)).join('')}</span>`;
// The entrance: W H A B drop in one after another, then BAM! hits the screen. LAND: seconds until that hit (the times in brand.css belong to it).
// shown: when the logo last came in, for the boxer behind it. Back from a quick look at the settings, it just pops.
export const LAND = .86; export let shown = -1e9;
export function logo() { const now = performance.now(), quick = now - shown < 2e4; if (!quick) shown = now; return `<h1 aria-label="${NAME}"${quick ? ' class="quick"' : ''}><span class="mark" aria-hidden="true">${mark}</span></h1>`; }
export const still = () => document.body.classList.contains('calm'); // less movement, by the player's own setting
// The logo goes off again when the boxer behind it launches somebody (1), and jumps a little with every hit after that (smaller).
export function boom(k = 1) {
  const h = document.querySelector('#ui.live h1'); if (!h || !h.animate || still()) return;
  const go = (el, frames, duration, delay = 0) => el.animate(frames, { duration, delay, easing: 'ease-out' }), t = (...f) => f.map(transform => ({ transform }));
  go(h.querySelector('.bang'), t('none', `scale(${1 + .2 * k}) rotate(${4 * k}deg)`, `scale(${1 - .06 * k})`, 'none'), 420); if (k >= 1) go(h.querySelector('.rays'), [{ transform: 'scale(.5)', opacity: 1 }, { opacity: 1, offset: .5 }, { transform: 'scale(1.75) rotate(4deg)', opacity: 0 }], 520);
  h.querySelectorAll('b').forEach((b, i) => go(b, t('none', `translateY(${-26 * k}%) rotate(${(i % 2 ? 7 : -7) * k}deg) scale(${1 + .1 * k})`, `translateY(${5 * k}%) scale(${1 + .09 * k}, ${1 - .12 * k})`, 'none'), 460, i * 14));
}
// The name steps aside, small and up, while two boxers need the room. A new menu always starts with the big one.
export const aside = on => document.querySelector('#ui.live h1')?.classList.toggle('aside', on);
