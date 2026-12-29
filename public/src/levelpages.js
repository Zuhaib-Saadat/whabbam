// Levels as they are seen: the badge in the menu, the bar after a fight or a lesson with whatever a new level brings, the page about the level and the Goals page. The numbers are in levels.js, the counting is in club.js.
import { ICON, coin } from './icons.js';
import { SLOTS, item } from './look.js';
import { TROPHIES } from './club.js';
import { REWARDS, levelOf } from './levels.js';
const num = n => n.toLocaleString('en-US'), calm = () => document.body.classList.contains('calm'); let queue = [], told = null;
const shield = (n, cls = '') => `<b class="lvl ${cls}"><svg viewBox="0 0 60 64" aria-hidden="true"><path d="M30 4 L55 12 V34 C55 48 44 57 30 61 C16 57 5 48 5 34 V12 Z"/></svg><span>${n}</span></b>`;
const bar = (at, need, text = '') => `<i class="xp"><u style="transform:scaleX(${Math.min(1, at / need)})"></u>${text ? `<span>${text}</span>` : ''}</i>`;
const thing = (r, note = '') => `<button class="won" data-won="${r.slot}:${r.id}"><canvas width="128" height="128" data-s="${r.slot}" data-p="${r.id}"></canvas><span>${r.name}</span><small>${note || SLOTS[r.slot].title}</small></button>`;
// in the menu, next to the coins
export const badge = g => { const { level, at, need } = levelOf(g.club.xp); return `<button class="chip lvlchip" id="lvl" aria-label="Level ${level}, ${at} of ${need} XP">${shield(level)}${bar(at, need)}</button>`; };

// ---------------------------------------------------------------- what was just earned. up: what club.gain() returned
export function earned(up, cls = '') {
  if (!up?.xp) return ''; const { from, to, ups, items } = up, big = ups > 0;
  return `<div class="gained ${cls}${big ? ' up' : ''}" data-from="${from.at / from.need}" data-to="${to.at / to.need}" data-ups="${ups}" data-level="${from.level}">${shield(big && calm() ? to.level : from.level)}<div><p><b>+${num(up.xp)} XP</b><small>${num(to.need - to.at)} to level ${to.level + 1}</small></p>${bar(...calm() ? [to.at, to.need] : [from.at, from.need])}</div></div>${big ? `<div class="lvlup"><h3>LEVEL ${to.level}!<span>${coin}+${up.coins}</span></h3>${items.length ? `<div class="wons">${items.slice(-3).map(r => thing(r, 'NEW')).join('')}</div>` : ''}</div>` : ''}`;
}
// one line under it: what the skill points of this fight were worth
export const skill = s => s?.xp ? `<li class="skill"><span>Skill: ${num(s.points)}<i> point${s.points > 1 ? 's' : ''}</i>${s.late ? ', doubled' : ''}</span><span>+${s.xp} XP</span></li>` : '';
// The bar fills up to where it is now, through every new level. Called once the page is there; again: where to go back to
export function run(g, again) {
  pictures(g, again); for (const e of document.querySelectorAll('.gained')) {
    if (calm() || e.dataset.run) { if (+e.dataset.ups) g.sfx('multUp', 3); continue; } e.dataset.run = 1; const { from, to, ups, level } = e.dataset, fill = e.querySelector('u'), n = e.querySelector('.lvl span'), all = +ups + +to - from, T = Math.min(1.6, .7 + all * .4) * 1000, t0 = performance.now() + 350; let was = 0;
    const go = () => { if (!e.isConnected) return; const u = Math.max(0, Math.min(1, (performance.now() - t0) / T)), v = +from + all * (1 - (1 - u) ** 2), k = u === 1 ? +ups : Math.min(+ups, Math.floor(v)); fill.style.transform = `scaleX(${u === 1 ? to : v - k})`; if (k > was) { was = k; n.textContent = +level + k; e.querySelector('.lvl').classList.remove('hop'); void e.offsetWidth; e.querySelector('.lvl').classList.add('hop'); g.sfx('multUp', 2 + k); g.buzz(20); g.joy(1); } if (u < 1) requestAnimationFrame(go); }; go();
  }
}
// after a lesson: kept until the next page of the gym is there, and told once
export const keep = up => { told = up; };
export const tell = () => { const up = told; told = null; return up ? earned(up, 'slim') + (up.list.length ? `<p class="note why">${up.list.map(([t, x]) => `${t} <b>+${x}</b>`).join('<br>')}${up.paid ? `<br>${coin}+${up.paid}` : ''}</p>` : '') : ''; };

// ---------------------------------------------------------------- the page behind the badge: level, what was earned last, what comes next
export function level(g) {
  const { club } = g, late = club.today() && club.day.all, { level: n, at, need } = levelOf(club.xp), next = REWARDS.filter(r => r.level > n).slice(0, 3);
  g.show(`<h2>YOUR LEVEL</h2><div class="rungs"><div class="mylevel">${shield(n, 'big')}<div><p><b>Level ${n}</b><small>${num(need - at)} XP to level ${n + 1}</small></p>${bar(at, need, `${num(at)} / ${num(need)}`)}</div></div><p class="note">Fights, goals and the gym all give XP.</p>
    <p class="note">Skill points give a little more: for perfect dodges, counters, big moves and all four hits in the air. ${late ? 'Today they count double, because your four goals are done.' : 'They count double once the four goals of the day are done.'}${club.stats.skill ? ` So far you have made <b>${num(club.stats.skill)}</b>.` : ''}</p>
    ${club.log.length ? `<h3>Last earned</h3><ul class="gains">${club.log.slice(0, 3).map(l => `<li><span>${l.what}</span><b>+${l.xp}</b></li>`).join('')}</ul>` : ''}
    ${next.length ? `<h3>Coming up</h3><div class="wons">${next.map(r => thing(r, 'Level ' + r.level)).join('')}</div>` : ''}<p class="note">Every level also brings ${coin}50.</p></div><button class="btn" id="back">Back</button>`, true);
  g.on('back', g.title); pictures(g, () => level(g));
}
// ---------------------------------------------------------------- the Goals page: today and the trophies
export function goals(g) {
  const { club } = g, day = [...club.today(), club.gymGoal()], TIERS = { easy: 'Easy', medium: 'Medium', hard: 'Hard', gym: 'Gym' };
  const pay = (n, xp) => coin + n + (xp ? `<small>+${xp} XP</small>` : ''), fill = (a, n) => `<div class="fill"><i style="transform:scaleX(${Math.min(1, a / n)})"></i><span>${num(Math.min(a, n))} / ${num(n)}</span></div>`, row = (done, name, text, a, n, gift) => `<li class="${done ? 'done' : ''}"><div><b>${name}</b>${text ? `<small>${text}</small>` : ''}${done ? '' : fill(a, n)}</div><span class="gift">${done ? ICON.tick : gift}</span></li>`;
  g.show(`<h2>GOALS</h2><div class="rungs"><h3>Today <small>${day.filter(d => d.done).length} of ${day.length}</small></h3><ul class="goals">${day.map(d => row(d.done, d.text, `${TIERS[d.tier]}`, d.at, d.need, pay(d.coins, d.xp))).join('')}</ul><p class="note">${club.day.all ? 'All four done. New ones tomorrow!' : 'All four together give 40 XP more. New ones every day.'}</p>
    <h3>Trophies</h3><ul class="goals">${TROPHIES.map(t => row(club.paid.has(t.id), t.name, t.text, club.total(t.key), t.need, t.coins ? pay(t.coins) : `<small>${item(t.slot, t.item).name}</small>`)).join('')}</ul></div><button class="btn" id="back">Back</button>`, true);
  g.on('back', g.title);
}
// The pictures come from the locker room, one a frame, just before the real picture is drawn (like the loans in present.js). A tap tries the thing on.
function pictures(g, back) { queue = [...document.querySelectorAll('.won canvas')]; document.querySelectorAll('[data-won]').forEach(b => g.on(b, () => g.tryOn(b.dataset.won, back))); }
export function paint(locker) { const c = queue.shift(); if (c?.isConnected) locker.paint(c); }
