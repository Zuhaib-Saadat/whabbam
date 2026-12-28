// The score display: plain page elements over the 3D view, touched only when something changes.
import { STREAK_STEP, HEATS, DODGE, STRIKE } from './sim.js';
const $ = id => document.getElementById(id), el = {}; for (const id of ['hud', 'hearts', 'foeName', 'foeHp', 'foeLag', 'score', 'streak', 'mult', 'heat', 'cueWord', 'bubble', 'zone', 'pops', 'word', 'flash', 'cue-left', 'cue-right', 'cue-duck']) el[id] = $(id);
const HEAT_COL = ['#9be8ff', '#ffe08a', '#ffb347', '#ff7a3d', '#ff4b4b', '#ff4bd8'], HEART = '<svg viewBox="0 0 100 92"><path d="M50 88 L10 46 C-10 18 26 -10 50 18 C74 -10 110 18 90 46 Z"/></svg>';
let shown = 0, bump = 0, mb = 0, lost = 0, lag = 1, last = {}, flash = 0; const setText = (k, v) => { if (last[k] !== v) { last[k] = v; el[k].textContent = v; } };
export const hud = {
  show(on) { el.hud.hidden = !on; }, touch(on) { el.hud.classList.toggle('bytouch', on); },
  reset(sim) { shown = 0; last = {}; lag = 1; el.hearts.innerHTML = HEART.repeat(sim.p.hp); el.word.className = ''; el.pops.textContent = ''; flash = 0; },
  bump(n = 1) { bump = Math.min(1.5, bump + n); }, multUp() { mb = 1; }, lost() { lost = 1; },
  hurt(hp) { const h = el.hearts.children[hp]; if (h) h.setAttribute('class', 'off gone'); this.flash('#ff2a2a', 1); },
  flash(c, v) { el.flash.style.setProperty('--c', c); flash = v; },
  pop(x, y, s, color, size = 30) { const d = document.createElement('div'); d.className = 'pop'; d.textContent = s; d.style.cssText = `left:${Math.max(70, Math.min(innerWidth - 70, x))}px;top:${y}px;color:${color};font-size:${size}px;--r:${(Math.random() * 16 - 8).toFixed(1)}deg`; d.onanimationend = () => d.remove(); if (el.pops.children.length > 12) el.pops.firstChild.remove(); el.pops.append(d); },
  word(s, sub, color = '#ffd23f', len = 1.1) { const w = el.word; w.className = ''; w.textContent = s; if (sub) { const m = document.createElement('small'); m.textContent = sub; w.append(m); } w.style.color = color; w.style.setProperty('--len', len + 's'); void w.offsetWidth; w.className = 'go'; },
  step(sim, dt, tilt, arrows) {
    shown += (sim.score - shown) * Math.min(1, dt * 14); if (sim.score - shown < 1) shown = sim.score; setText('score', Math.round(shown).toLocaleString('en-US'));
    bump = Math.max(0, bump - dt * 5); mb = Math.max(0, mb - dt * 2.2); lost = Math.max(0, lost - dt * 1.6); flash = Math.max(0, flash - dt * 2.6); el.flash.style.opacity = flash;
    const h = sim.heat; el.score.style.setProperty('--b', 1 + bump * .22 + mb * .3); el.score.style.setProperty('--hue', h ? Math.round(sim.t * (40 + h * 60)) % 360 : 45); el.score.style.setProperty('--lit', h ? '72%' : '92%'); el.score.classList.toggle('lost', lost > 0);
    setText('mult', 'X' + sim.mult); el.mult.className = sim.mult > 1 ? '' : 'one'; el.mult.style.setProperty('--m', 1 + mb * .9); setText('heat', sim.chain ? HEATS[h] : ''); el.heat.style.color = HEAT_COL[h];
    const on = sim.mult >= 10 ? STREAK_STEP : sim.chain % STREAK_STEP; if (last.on !== on) { last.on = on; [...el.streak.children].forEach((d, i) => d.className = i < on ? 'on' : ''); }
    const f = sim.foe, r = Math.max(0, f.hp / f.max); setText('foeName', f.d.title + (sim.round > 1 ? '  ROUND ' + sim.round : '')); lag = r > lag ? r : Math.max(r, lag - dt * .35); el.foeHp.style.transform = `scaleX(${r})`; el.foeLag.style.transform = `scaleX(${lag})`;
    // arrows: they shrink onto the moment the glove lands and turn green for a perfect dodge
    const a = f.atk, live = arrows && a?.cued && (f.state === 'wind' || f.state === 'strike'), left = live ? (f.state === 'wind' ? a.T - f.t + STRIKE : STRIKE - f.t) : 0;
    for (const d of ['left', 'right', 'duck']) { const e = el['cue-' + d], show = live && a.beats.includes(d); e.style.display = show ? 'block' : 'none'; if (show) { const k = Math.max(0, left / a.lead); e.style.transform = `translate(${d === 'left' ? -k * 14 : d === 'right' ? k * 14 : 0}px, ${d === 'duck' ? k * 10 : 0}px) scale(${1 + k * .55})`; e.className = 'cue' + (sim.p.lean === d ? ' ok' : left < DODGE.PERFECT ? ' now' : ''); } }
    el.cueWord.style.display = live ? 'block' : 'none'; if (live) setText('cueWord', a.beats.length === 1 && a.beats[0] === 'duck' ? 'DUCK!' : a.beats.length === 1 ? (a.beats[0] === 'left' ? 'GO LEFT!' : 'GO RIGHT!') : 'DODGE!');
    if (tilt) { const k = Math.max(-1.6, Math.min(1.6, tilt.side / tilt.need)), d = Math.max(0, Math.min(1, -tilt.pitch / tilt.need)); el.bubble.style.transform = `translate(${k * 32}px, ${d * 12}px)`; el.bubble.className = tilt.dir ? 'on' : ''; }
  },
};
