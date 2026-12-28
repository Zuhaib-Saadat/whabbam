// The score display: plain page elements over the 3D view, touched only when something changes.
import { star } from './bubbles.js';
import { STREAK_STEP, HEATS, DODGE, STRIKE, BUFFS, PUNCH, JUGGLE, COMBOS } from './sim.js';
export const BUFF = { iron: ['IRON GLOVES', 'DOUBLE DAMAGE', '#aab8d0'], fire: ['FIRE FISTS', 'PUNCH THROUGH GUARDS', '#ff7a3d'], eyes: ['QUICK EYES', 'HE SLOWS DOWN', '#5bb8ff'], gold: ['GOLDEN GLOVES', 'DOUBLE POINTS', '#ffd23f'] };
const $ = id => document.getElementById(id), el = {}; for (const id of ['hud', 'hearts', 'foeName', 'foeHp', 'foeLag', 'score', 'streak', 'mult', 'heat', 'cueWord', 'bubble', 'zone', 'pops', 'word', 'flash', 'cue-left', 'cue-right', 'cue-duck', 'meter', 'buff', 'teach', 'teachDots', 'skip', 'clock', 'scoreBox']) el[id] = $(id);
const HEAT_COL = ['#9be8ff', '#ffe08a', '#ffb347', '#ff7a3d', '#ff4b4b', '#ff4bd8'], HEART = '<svg viewBox="0 0 100 92"><path d="M50 88 L10 46 C-10 18 26 -10 50 18 C74 -10 110 18 90 46 Z"/></svg>';
// ---- parts added to the page here: the word under the multiplier, the rhythm of his combo, and which timed move is possible right now
const TOUCH = matchMedia('(pointer:coarse)').matches || new URLSearchParams(location.search).has('touch');
const ARROW = { left: 'M8 50 L52 10 V32 H92 V68 H52 V90 Z', right: 'M92 50 L48 10 V32 H8 V68 H48 V90 Z', duck: 'M50 92 L10 48 H32 V8 H68 V48 H90 Z', up: 'M50 8 L90 52 H68 V92 H32 V52 H10 Z', side: 'M2 50 L34 16 V37 H66 V16 L98 50 L66 84 V63 H34 V84 Z', any: 'M2 36 L30 8 V25 H70 V8 L98 36 L70 64 V47 H63 V64 H82 L50 97 L18 64 H37 V47 H30 V64 Z', turn: 'M96 88 C100 44 76 26 46 27 V5 L4 41 L46 77 V54 C62 52 72 62 70 88 Z', tap: 'M50 16 A34 34 0 1 1 49.9 16 Z', fist: 'M26 60 C4 56 2 34 20 30 C20 6 84 2 88 34 C90 52 80 62 74 66 V92 H30 V66 Z' };
const svg = d => `<svg viewBox="0 0 100 100"><path d="${d}"/></svg>`, add = (id, html) => { const d = document.createElement('div'); d.id = id; d.innerHTML = html; el.hud.append(d); return el[id] = d; };
add('chip', '<b></b><span></span>'); add('tune', `<div><u></u>${`<i>${svg('')}<b>?</b></i>`.repeat(10)}<em></em></div>`);
add('tip', `<div class="t-air"><b></b><div><i></i><u></u></div></div><div class="t-up">${svg(ARROW.up)}<b>UPPERCUT!</b><small>${TOUCH ? 'SWIPE UP' : 'PRESS W'}</small></div><div class="t-any">${svg(ARROW.fist)}<b>HIT BACK!</b><small>ANY PUNCH</small></div><div class="t-spin">${svg(ARROW.turn)}<b></b></div><div class="t-beat">${`<i><u></u>${svg('')}<b></b></i>`.repeat(3)}<b></b></div>`);
el.word.innerHTML = '<svg><path/><path/></svg><span></span><small></small>'; const line = el.tune.firstChild, marks = [...line.querySelectorAll('i')], tips = Object.fromEntries([...el.tip.children].map(d => [d.className, d])), slots = [...tips['t-beat'].querySelectorAll('i')];
const pen = document.createElement('canvas').getContext('2d'); export const em = s => { pen.font = '100px Lilita'; return pen.measureText(s).width / 100; }; // how wide a word is, in letter heights, without asking the page
const STEPS = { gut: ['duck', 'duck', 'duck'], onetwo: ['tap', 'tap', 'up'] }, KEYS = { gut: ['S', 'S', 'S'], onetwo: ['A', 'D', 'W'] }, SAY = TOUCH ? { duck: 'DOWN!', tap: 'TAP!', up: 'UP!' } : { duck: 'S!', tap: 'JAB!', up: 'W!' };
const LANE = { mid: [68, .17], high: [46, .12], ko: [120, .3] }; // the tallest letters, in pixels and as part of the screen's width
let anim = null, chipAnim = null, tune = null, tuneOut = 0, wide = 0, t0 = 0, t1 = 1, tip = '';
let popY = 0, popT = -9, rules = null; // where and when the last points appeared, and the fight that is going on
let shown = 0, bump = 0, mb = 0, lost = 0, lag = 1, last = {}, flash = 0; const setText = (k, v) => { if (last[k] !== v) { last[k] = v; el[k].textContent = v; } };
export const hud = {
  // sim.prompt: which timed move is possible right now, and how long until its moment
  prompt(p, sim, fade = 1) {
    const id = !p ? '' : p.id === 'juggle' ? 't-air' : p.any ? 't-any' : p.id === 'launch' ? 't-up' : p.id === 'spin' ? 't-spin' : 't-beat'; if (id !== tip) { if (tip) tips[tip].classList.remove('on'); if (id) tips[id].classList.add('on'); if ((id === 't-air') !== (tip === 't-air')) el.hud.classList.toggle('juggling', id === 't-air'); tip = id; } if (!p) return;
    const box = tips[id], o = id === 't-beat' && p.n < 2 && !sim.opts.safe ? fade * .55 : fade; if (last.tipO !== o) { last.tipO = o; el.tip.style.opacity = o; } const open = p.open; if (last.open !== open + id) { last.open = open + id; box.classList.toggle('now', open); }
    if (id === 't-air') { // the bar is one flight, the green part is when to throw the punch (it lands a little later)
      const f = sim.foe, T = f.air.T; if (last.flight !== T) { last.flight = T; const from = JUGGLE.zone[0] - PUNCH.jab.hit / T, z = box.lastChild.firstChild.style; z.left = from * 100 + '%'; z.width = (JUGGLE.zone[1] - PUNCH.upper.hit / T - from) * 100 + '%'; }
      box.lastChild.lastChild.style.transform = `translateX(${Math.min(1, f.t / T) * 100}%)`; const s = open ? 'NOW!' : p.wait > p.total * .4 ? 'WAIT' : p.wait ? 'READY' : ''; if (last.air !== s) box.firstChild.textContent = last.air = s;
    }
    else if (id === 't-spin') { if (last.dir !== p.dir) { last.dir = p.dir; box.classList.toggle('flip', p.dir === 'right'); box.lastChild.textContent = TOUCH ? 'SWIPE!' : p.dir === 'left' ? 'PRESS E!' : 'PRESS Q!'; } }
    else if (id === 't-beat') {
      const key = p.id + p.n + (sim.p.flow?.hand || ''); if (last.row !== key) { last.row = key; const first = p.n === 2 ? sim.p.flow.hand === 'right' : sim.p.flow.hand === 'left'; slots.forEach((e, i) => { const w = STEPS[p.id][i]; e.className = i < p.n ? 'in' : i === p.n ? 'next' : ''; e.children[1].firstChild.setAttribute('d', TOUCH ? ARROW[w] : ''); e.lastChild.textContent = TOUCH ? '' : p.id === 'onetwo' && i < 2 ? (first === !i ? 'A' : 'D') : KEYS[p.id][i]; }); box.lastChild.textContent = p.n > 1 || sim.opts.safe ? SAY[STEPS[p.id][p.n]] : ''; }
      slots[p.n].firstChild.style.transform = `scale(${1 - p.wait / p.total})`;
    }
  },
  // The rhythm of his combo: one mark for each punch, placed by time. The line reaches a mark at the moment the glove lands.
  tune(sim, dt) {
    const f = sim.foe, c = f.combo;
    if (c && c !== tune) {
      tune = c; tuneOut = 0; wide = Math.min(innerWidth, 620) - 78; t0 = c.beats[0].at - 1.15; t1 = c.total; marks.forEach((m, i) => { const b = c.beats[i]; m.hidden = !b; if (!b) return; const need = b.kind === 'hook' ? 'duck' : b.kind === 'overhead' ? b.hand : b.kind === 'upper' || b.kind === 'kick' ? 'side' : 'any'; m.firstChild.firstChild.setAttribute('d', b.fake ? '' : ARROW[need]); m.style.setProperty('--x', ((b.at - t0) / (t1 - t0) * wide).toFixed(1) + 'px'); }); last.at = -1;
      const free = Math.min(innerWidth, 620) - 240, k = Math.min(.62, free / (em(el.score.textContent) * 46)); el.scoreBox.style.setProperty('--k', k.toFixed(2)); el.hud.classList.add('tuned'); el.tune.className = 'on';
    }
    if (!tune) return;
    if (!c) { if (!tuneOut) { tuneOut = .75; const all = f.why === 'tired' && f.state === 'stun'; el.tune.className = all ? 'on all' : f.state === 'gloat' ? 'on bad' : 'cut'; /* a WHABBAM! knocks the whole strip off its nail */ if (all) marks.forEach(m => m.className = 'in'); else if (f.state === 'gloat') marks[Math.min(tune.i, 9)].className = 'bad'; } else if ((tuneOut -= dt) <= 0) this.untune(); return; }
    if (last.at !== c.i) { last.at = c.i; marks.forEach((m, i) => { m.className = (i < c.i ? 'in' : i === c.i ? 'next' : '') + (c.beats[i]?.fake ? ' fake' : ''); }); }
    const u = Math.max(0, Math.min(1, (c.t - t0) / (t1 - t0))); line.lastChild.style.transform = `translateX(${(u * wide).toFixed(1)}px)`; line.firstChild.style.transform = `scaleX(${u.toFixed(4)})`;
  },
  untune() { tune = null; tuneOut = 0; el.tune.className = ''; el.hud.classList.remove('tuned'); },
  hush() { el.pops.textContent = ''; }, // the big word wants no numbers around it
  show(on) { el.hud.hidden = !on; }, touch(on) { el.hud.classList.toggle('bytouch', on); },
  reset(sim) { rules = sim; popT = -9; this.top = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--st')) || 0; const timed = !!sim.mode.clock; el.clock.hidden = !timed; el.hearts.hidden = timed; el.clock.className = ''; shown = 0; last = {}; lag = 1; el.hearts.innerHTML = HEART.repeat(sim.maxHp); anim?.cancel(); chipAnim?.cancel(); el.pops.textContent = ''; flash = 0; this.untune(); this.prompt(null); },
  calm: false, hold: 0 /* seconds the next K.O. waits for the word before it */, top: 0 /* pixels under a notch */, get roof() { return el.hud.classList.contains('lesson') ? el.teach.offsetTop + el.teach.offsetHeight + 8 : 168 + this.top; }, /* nothing that pops up may stand above this */ bump(n = 1) { bump = Math.min(1.5, bump + n); }, multUp() { mb = 1; }, lost() { lost = 1; },
  hurt(hp) { const h = el.hearts.children[hp]; if (h) h.setAttribute('class', 'off gone'); this.flash('#ff2a2a', 1); },
  heal(hp) { const h = el.hearts.children[hp - 1]; if (h) h.setAttribute('class', 'gone'); this.flash('#3ddbb4', .6); },
  lesson(tut, good) { const on = !!tut && !tut.done; el.hud.classList.toggle('lesson', on); el.teach.hidden = el.skip.hidden = !on; if (!on) return; const s = tut.step; el.teach.children[0].textContent = s.say; el.teach.children[1].textContent = s.sub; el.teachDots.innerHTML = tut.steps.map((_, i) => `<i class="${i < tut.i ? 'on' : ''}"></i>`).join(''); el.teach.className = good ? 'good' : ''; },
  flash(c, v) { if (hud.calm) v *= .3; el.flash.style.setProperty('--c', c); flash = v; },
  // points: kept inside the screen however long they are, below the score (only the clock's own stand beside it) and above the timing display
  pop(x, y, s, color, size = 30) { const d = document.createElement('div'), half = em(s) * size * .62 + 8; if (half * 2 > innerWidth) size *= innerWidth / half / 2; if (/^HIT LOW|LOST$/.test(s)) y = innerHeight * .52; /* over his belly, not over his face */ if (y >= 90) y = y < this.roof + 46 ? this.roof + 46 : y > innerHeight * .55 && y < innerHeight * .77 ? innerHeight * .55 : y; popY = y; popT = rules ? rules.t : -9; d.className = 'pop'; d.textContent = s; d.style.cssText = `left:${Math.max(half, Math.min(innerWidth - half, x))}px;top:${y}px;color:${color};font-size:${size}px;--r:${(Math.random() * 16 - 8).toFixed(1)}deg`; d.onanimationend = () => d.remove(); if (el.pops.children.length > 12) el.pops.firstChild.remove(); el.pops.append(d); },
  // Big words have fixed places, so that they never cover his face: 'mid' over his belly, 'high' above his head, 'ko' anywhere (he is flying off).
  // A new multiplier goes to the corner, under the X it belongs to.
  word(s, sub, color = '#ffd23f', len = 1.1, lane = this.lane(s)) {
    if (/^X\d+$/.test(s)) return this.chip(s, sub, color, len); const w = el.word, [mark, text, small] = w.children, W = innerWidth, short = innerHeight < 640, [px, vw] = LANE[lane], size = Math.min(lane === 'high' && short ? 34 : px, W * vw, (W - 44) / em(s));
    text.textContent = s; small.textContent = sub || ''; small.style.fontSize = Math.min(Math.max(17, size * .34), sub ? (W - 30) / em(sub) : 99).toFixed(1) + 'px'; w.style.color = color; w.style.fontSize = size.toFixed(1) + 'px'; w.className = lane; w.style.top = lane === 'high' && el.hud.classList.contains('lesson') ? this.roof + 26 + 'px' : '';
    if (lane === 'ko') { const bw = size * em(s) * 1.25 + 40, bh = Math.min(size * 2.6, innerHeight * .33); [...mark.children].forEach((p, i) => p.setAttribute('d', star(bw * (1 - i * .2), bh * (1 - i * .24), 17, .24, i * 5))); }
    anim?.cancel(); const ko = lane === 'ko', r = lane === 'high' ? -2 : -4, at = (k, a, offset, turn = r, y = 0) => ({ opacity: a, transform: `translateY(${y}px) scale(${k}) rotate(${turn}deg)`, offset }), down = Math.round(innerHeight * (short ? .15 : .22)); // the K.O. drops down to the mat, so that he can be seen flying off
    anim = w.animate(ko ? hud.calm ? [[0, 0], [1, .06], [1, .85], [0, 1]].map(([a, o]) => at(.62, a, o, r, down)) : [at(2, .2, 0, -11), at(.9, 1, .07), at(1.05, 1, .11), at(1, 1, .15), at(1, 1, .28), at(.54, 1, .38, 3, down + 14), at(.62, 1, .43, r, down), at(.62, 1, .87, r, down), at(.4, 0, 1, r, down)] : hud.calm ? [at(1, 0, 0), at(1, 1, .08), at(1, 1, .8), at(1, 0, 1)] : [at(1.5, .2, 0, r - 7), at(.9, 1, .11), at(1.03, 1, .16), at(1, 1, .2), at(1, 1, .8), at(1.08, 0, 1)], { duration: (len - (ko ? this.hold : 0)) * 1000, delay: ko ? this.hold * 1000 : 0, fill: 'forwards' }); this.hold = 0;
  },
  // His belly is free for words while he stands still or falls down, not while he fights, and not when points have just appeared there.
  lane(s) { if (s === 'K.O.!') return 'ko'; const f = rules?.foe, calm = !f || rules.p.dead || rules.won || rules.timeUp || ['enter', 'ko', 'stun', 'dizzy', 'nap', 'call'].includes(f.state) || !!rules.opts.safe; return calm && !(rules && rules.t - popT < .6 && Math.abs(popY / innerHeight - .55) < .1 && (innerHeight >= 640 || this.hush())) ? 'mid' : 'high'; }, // a short screen has no room above his eyes: there the points give way
  chip(s, sub, color, len) { const c = el.chip; c.firstChild.textContent = s + ' '; c.lastChild.textContent = sub; c.style.color = color; chipAnim?.cancel(); const at = (x, k, a, offset) => ({ opacity: a, transform: `translateX(${x}px) scale(${k}) rotate(-4deg)`, offset }); chipAnim = c.animate(hud.calm ? [at(0, 1, 0, 0), at(0, 1, 1, .1), at(0, 1, 1, .8), at(0, 1, 0, 1)] : [at(60, .6, 0, 0), at(-6, 1.2, 1, .16), at(0, 1, 1, .28), at(0, 1, 1, .8), at(0, .9, 0, 1)], { duration: Math.max(1100, len * 1000), fill: 'both' }); },
  step(sim, dt, tilt, arrows) {
    shown += (sim.score - shown) * Math.min(1, dt * 14); if (sim.score - shown < 1) shown = sim.score; setText('score', Math.round(shown).toLocaleString('en-US'));
    bump = Math.max(0, bump - dt * 5); mb = Math.max(0, mb - dt * 2.2); lost = Math.max(0, lost - dt * 1.6); flash = Math.max(0, flash - dt * 2.6); el.flash.style.opacity = flash;
    const h = sim.heat; el.score.style.setProperty('--b', 1 + bump * .22 + mb * .3); el.score.style.setProperty('--hue', h ? Math.round(sim.t * (40 + h * 60)) % 360 : 45); el.score.style.setProperty('--lit', h ? '72%' : '92%'); el.score.classList.toggle('lost', lost > 0);
    setText('mult', 'X' + sim.mult); el.mult.className = sim.mult > 1 ? '' : 'one'; el.mult.style.setProperty('--m', 1 + mb * .9); setText('heat', sim.chain ? HEATS[h] : ''); el.heat.style.color = HEAT_COL[h];
    const on = sim.mult >= 10 ? STREAK_STEP : sim.chain % STREAK_STEP; if (last.on !== on) { last.on = on; [...el.streak.children].forEach((d, i) => d.className = i < on ? 'on' : ''); }
    const f = sim.foe, r = Math.max(0, f.hp / f.max); setText('foeName', f.combo ? f.combo.name : f.d.title + (sim.mode.single ? '' : '  -  ROUND ' + sim.round)); if (sim.mode.clock) { const c = Math.ceil(sim.clock); setText('clock', c); if (last.low !== c <= 10) { last.low = c <= 10; el.clock.className = last.low ? 'low' : ''; } } lag = r > lag ? r : Math.max(r, lag - dt * .35); el.foeHp.style.transform = `scaleX(${r})`; el.foeLag.style.transform = `scaleX(${lag})`;
    const p = sim.p, full = p.meter >= 1; el.meter.firstChild.style.transform = `scaleX(${p.meter})`; const mc = full ? p.charge ? 'full charging' : 'full' : ''; if (last.mc !== mc) { last.mc = mc; el.meter.className = mc; el.meter.lastChild.textContent = p.charge ? 'LET GO!' : full ? 'HOLD!' : 'SPECIAL'; }
    if (p.buff) { if (last.buff !== p.buff.kind) { last.buff = p.buff.kind; const [n, , c] = BUFF[p.buff.kind]; el.buff.hidden = false; el.buff.firstChild.textContent = n; el.buff.style.setProperty('--c', c); } el.buff.lastChild.style.transform = `scaleX(${Math.max(0, p.buff.t / BUFFS[p.buff.kind].secs)})`; } else if (last.buff !== '') { last.buff = ''; el.buff.hidden = true; }
    // arrows: they shrink onto the moment the glove lands and turn green for a perfect dodge
    const a = f.atk, live = arrows && a?.cued && (f.state === 'wind' || f.state === 'strike'), left = live ? (f.state === 'wind' ? a.T - f.t + STRIKE : STRIKE - f.t) : 0;
    const lvl = sim.mode.level(sim), fade = sim.opts.safe ? 1 : Math.max(.45, 1 - Math.max(0, lvl - 3) * .05); // the help fades as you get further, but never goes away
    for (const d of ['left', 'right', 'duck']) { const e = el['cue-' + d], show = live && a.beats.includes(d); e.style.display = show ? 'block' : 'none'; if (show) { e.style.opacity = fade; const k = Math.max(0, left / a.lead); e.style.transform = `translate(${d === 'left' ? -k * 14 : d === 'right' ? k * 14 : 0}px, ${d === 'duck' ? k * 10 : 0}px) scale(${1 + k * .55})`; e.className = 'cue' + (sim.p.lean === d ? ' ok' : left < DODGE.PERFECT ? ' now' : ''); } }
    const say = !live || lvl > 4 || tip && a.beats.length > 1 ? '' : a.beats.length === 1 ? a.beats[0] : 'any'; if (last.say !== say) { last.say = say; el.cueWord.className = say; if (say) el.cueWord.textContent = { left: 'GO LEFT!', right: 'GO RIGHT!', duck: 'DUCK!', any: 'DODGE!' }[say]; } // stands on the arrow it belongs to
    // while a dodge arrow is up the two must not stand on each other: his own punch comes first
    let q = sim.prompt; if (live && q && COMBOS[q.id]?.seq && !sim.opts.safe) q = null; const spot = !q || !live || !a.beats.includes('duck') ? '' : a.beats.length > 1 ? 'lift' : q.dir === 'left' ? 'west' : 'east'; if (last.spot !== spot) el.tip.className = last.spot = spot;
    this.prompt(q, sim, fade); this.tune(sim, dt);
    if (tilt) { const k = Math.max(-1.6, Math.min(1.6, tilt.side / tilt.need)), d = Math.max(0, Math.min(1, -tilt.pitch / tilt.need)); el.bubble.style.transform = `translate(${k * 32}px, ${d * 12}px)`; el.bubble.className = tilt.dir ? 'on' : ''; }
  },
};
