// The score display: plain page elements over the 3D view, touched only when something changes.
import { STREAK_STEP, HEATS, DODGE, STRIKE, BUFFS } from './sim.js';
export const BUFF = { iron: ['IRON GLOVES', 'DOUBLE DAMAGE', '#aab8d0'], fire: ['FIRE FISTS', 'PUNCH THROUGH GUARDS', '#ff7a3d'], eyes: ['QUICK EYES', 'HE SLOWS DOWN', '#5bb8ff'], gold: ['GOLDEN GLOVES', 'DOUBLE POINTS', '#ffd23f'] };
const $ = id => document.getElementById(id), el = {}; for (const id of ['hud', 'hearts', 'foeName', 'foeHp', 'foeLag', 'score', 'streak', 'mult', 'heat', 'cueWord', 'bubble', 'zone', 'pops', 'word', 'flash', 'cue-left', 'cue-right', 'cue-duck', 'meter', 'buff', 'teach', 'teachDots', 'skip', 'clock']) el[id] = $(id);
const HEAT_COL = ['#9be8ff', '#ffe08a', '#ffb347', '#ff7a3d', '#ff4b4b', '#ff4bd8'], HEART = '<svg viewBox="0 0 100 92"><path d="M50 88 L10 46 C-10 18 26 -10 50 18 C74 -10 110 18 90 46 Z"/></svg>';
let shown = 0, bump = 0, mb = 0, lost = 0, lag = 1, last = {}, flash = 0; const setText = (k, v) => { if (last[k] !== v) { last[k] = v; el[k].textContent = v; } };
export const hud = {
  prompt(p) {}, // sim.prompt: which timed move is possible right now, and how long until its moment
  show(on) { el.hud.hidden = !on; }, touch(on) { el.hud.classList.toggle('bytouch', on); },
  reset(sim) { const timed = !!sim.mode.clock; el.clock.hidden = !timed; el.hearts.hidden = timed; el.clock.className = ''; shown = 0; last = {}; lag = 1; el.hearts.innerHTML = HEART.repeat(sim.maxHp); el.word.className = ''; el.pops.textContent = ''; flash = 0; },
  calm: false, bump(n = 1) { bump = Math.min(1.5, bump + n); }, multUp() { mb = 1; }, lost() { lost = 1; },
  hurt(hp) { const h = el.hearts.children[hp]; if (h) h.setAttribute('class', 'off gone'); this.flash('#ff2a2a', 1); },
  heal(hp) { const h = el.hearts.children[hp - 1]; if (h) h.setAttribute('class', 'gone'); this.flash('#3ddbb4', .6); },
  lesson(tut, good) { const on = !!tut && !tut.done; el.hud.classList.toggle('lesson', on); el.teach.hidden = el.skip.hidden = !on; if (!on) return; const s = tut.step; el.teach.children[0].textContent = s.say; el.teach.children[1].textContent = s.sub; el.teachDots.innerHTML = tut.steps.map((_, i) => `<i class="${i < tut.i ? 'on' : ''}"></i>`).join(''); el.teach.className = good ? 'good' : ''; },
  flash(c, v) { if (hud.calm) v *= .3; el.flash.style.setProperty('--c', c); flash = v; },
  pop(x, y, s, color, size = 30) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = s; d.style.cssText = `left:${Math.max(70, Math.min(innerWidth - 70, x))}px;top:${y}px;color:${color};font-size:${size}px;--r:${(Math.random() * 16 - 8).toFixed(1)}deg`; d.onanimationend = () => d.remove(); if (el.pops.children.length > 12) el.pops.firstChild.remove(); el.pops.append(d); },
  word(s, sub, color = '#ffd23f', len = 1.1) { const w = el.word; w.className = ''; w.textContent = s; if (sub) { const m = document.createElement('small'); m.textContent = sub; w.append(m); } w.style.color = color; const k = Math.min(17, 125 / s.length); w.style.fontSize = `min(${k}vw, ${k * 6}px)`; w.style.setProperty('--len', len + 's'); void w.offsetWidth; w.className = 'go'; },
  step(sim, dt, tilt, arrows) {
    shown += (sim.score - shown) * Math.min(1, dt * 14); if (sim.score - shown < 1) shown = sim.score; setText('score', Math.round(shown).toLocaleString('en-US'));
    bump = Math.max(0, bump - dt * 5); mb = Math.max(0, mb - dt * 2.2); lost = Math.max(0, lost - dt * 1.6); flash = Math.max(0, flash - dt * 2.6); el.flash.style.opacity = flash;
    const h = sim.heat; el.score.style.setProperty('--b', 1 + bump * .22 + mb * .3); el.score.style.setProperty('--hue', h ? Math.round(sim.t * (40 + h * 60)) % 360 : 45); el.score.style.setProperty('--lit', h ? '72%' : '92%'); el.score.classList.toggle('lost', lost > 0);
    setText('mult', 'X' + sim.mult); el.mult.className = sim.mult > 1 ? '' : 'one'; el.mult.style.setProperty('--m', 1 + mb * .9); setText('heat', sim.chain ? HEATS[h] : ''); el.heat.style.color = HEAT_COL[h];
    const on = sim.mult >= 10 ? STREAK_STEP : sim.chain % STREAK_STEP; if (last.on !== on) { last.on = on; [...el.streak.children].forEach((d, i) => d.className = i < on ? 'on' : ''); }
    const f = sim.foe, r = Math.max(0, f.hp / f.max); setText('foeName', f.d.title + (sim.mode.single ? '' : '  -  ROUND ' + sim.round)); if (sim.mode.clock) { const c = Math.ceil(sim.clock); setText('clock', c); if (last.low !== c <= 10) { last.low = c <= 10; el.clock.className = last.low ? 'low' : ''; } } lag = r > lag ? r : Math.max(r, lag - dt * .35); el.foeHp.style.transform = `scaleX(${r})`; el.foeLag.style.transform = `scaleX(${lag})`;
    const p = sim.p, full = p.meter >= 1; el.meter.firstChild.style.transform = `scaleX(${p.meter})`; const mc = full ? p.charge ? 'full charging' : 'full' : ''; if (last.mc !== mc) { last.mc = mc; el.meter.className = mc; el.meter.lastChild.textContent = p.charge ? 'LET GO!' : full ? 'HOLD!' : 'SPECIAL'; }
    if (p.buff) { if (last.buff !== p.buff.kind) { last.buff = p.buff.kind; const [n, , c] = BUFF[p.buff.kind]; el.buff.hidden = false; el.buff.firstChild.textContent = n; el.buff.style.setProperty('--c', c); } el.buff.lastChild.style.transform = `scaleX(${Math.max(0, p.buff.t / BUFFS[p.buff.kind].secs)})`; } else if (last.buff !== '') { last.buff = ''; el.buff.hidden = true; }
    // arrows: they shrink onto the moment the glove lands and turn green for a perfect dodge
    const a = f.atk, live = arrows && a?.cued && (f.state === 'wind' || f.state === 'strike'), left = live ? (f.state === 'wind' ? a.T - f.t + STRIKE : STRIKE - f.t) : 0;
    const lvl = sim.mode.level(sim), fade = sim.opts.safe ? 1 : Math.max(.45, 1 - Math.max(0, lvl - 3) * .05); // the help fades as you get further, but never goes away
    for (const d of ['left', 'right', 'duck']) { const e = el['cue-' + d], show = live && a.beats.includes(d); e.style.display = show ? 'block' : 'none'; if (show) { e.style.opacity = fade; const k = Math.max(0, left / a.lead); e.style.transform = `translate(${d === 'left' ? -k * 14 : d === 'right' ? k * 14 : 0}px, ${d === 'duck' ? k * 10 : 0}px) scale(${1 + k * .55})`; e.className = 'cue' + (sim.p.lean === d ? ' ok' : left < DODGE.PERFECT ? ' now' : ''); } }
    el.cueWord.style.display = live && lvl <= 4 ? 'block' : 'none'; if (live) setText('cueWord', a.beats.length === 1 && a.beats[0] === 'duck' ? 'DUCK!' : a.beats.length === 1 ? (a.beats[0] === 'left' ? 'GO LEFT!' : 'GO RIGHT!') : 'DODGE!');
    this.prompt(sim.prompt, sim);
    if (tilt) { const k = Math.max(-1.6, Math.min(1.6, tilt.side / tilt.need)), d = Math.max(0, Math.min(1, -tilt.pitch / tilt.need)); el.bubble.style.transform = `translate(${k * 32}px, ${d * 12}px)`; el.bubble.className = tilt.dir ? 'on' : ''; }
  },
};
