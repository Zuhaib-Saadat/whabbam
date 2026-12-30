// Levels: what gives XP and how much of it a level takes. Only numbers, no drawing. XP is won by playing, never bought, and stays on this phone; what a level brings is coins and things to wear, nothing that wins a fight.
import { SLOTS } from './look.js';
import { BELTS, holds, winsOf } from './belts.js';
export const TOP = 50, COINS = 50; // after level 50 it goes on, every level as long as the last one; coins for each level
export const step = level => 140 + 30 * (Math.min(level, TOP) - 1); // XP from this level to the next
export const total = level => { let n = 0; for (let l = 1; l < level; l++) n += step(l); return n; }; // XP it takes to get there
export const levelOf = xp => { let level = 1, at = Math.max(0, xp); while (at >= step(level)) at -= step(level++); return { level, at, need: step(level) }; };
export const XP = { star: 15, belt: 100, trophy: 100, easy: 30, medium: 50, hard: 80, gym: 50, all: 40, lesson: 40, combo: 25, trio: 75, clean: 15, again: 8, AGAIN: 5 }; // AGAIN: so many times a day something that is known already counts in the gym
// A fight: mostly for the time spent boxing, so that no mode is worth more than another, and a little for doing it well. Whoever hardly lands a punch gets nothing. Beyond LONG it counts a bit less.
const LONG = 120, SLOWER = .6;
export const fightXp = (t, secs) => { if (t.hits < 10) return 0; const x = 5 + secs / 5 + t.ko * 3 + t.perfect * .5 + t.launch + t.read * 3; return Math.round(x > LONG ? LONG + (x - LONG) * SLOWER : x); };
// Skill points, for what has to be mastered: a perfect dodge, a counter paid back, any of the four big moves, a flight with all four hits. PER of them are one XP, and all together never more than a part of what the fight itself brought: `most`.
// Once the four goals of the day are done there is little else left to win, so then they count double, up to `lateMost`. They are counted for good, but they buy nothing and are no score.
export const SKILL = { perfect: 1, payback: 2, move: 3, full: 5, PER: 5, most: 1 / 3, late: 2, lateMost: 1 / 2 };
export const skillOf = e => e.type === 'dodge' ? e.perfect ? SKILL.perfect : 0 : e.type === 'combo' ? SKILL.move + (e.payback ? SKILL.payback : 0) : e.type === 'juggle' && e.last ? SKILL.full : 0;
export const skillXp = (points, fight, late) => Math.min(Math.round(points / SKILL.PER * (late ? SKILL.late : 1)), Math.floor(fight * (late ? SKILL.lateMost : SKILL.most)));
// Everybody who has played before levels existed starts with something for it, but not further than this, so that there is something left to win.
export const HEAD = 12;
export const headStart = ({ stats, paid, stars, belts, gym }) => Math.min(total(HEAD), stats.fights * 20 + stats.ko * 3 + stars * XP.star + paid * 50 + belts * XP.belt + gym.learned * XP.lesson + gym.got * XP.combo);
export const starsOf = (store, wins) => BELTS.reduce((n, b) => n + Object.values(b.id === 'title' ? wins : winsOf(store, b.id)).reduce((a, w) => a + (w?.stars || 0), 0), 0), beltsOf = store => BELTS.filter(b => holds(store, b.id)).map(b => b.id);
// what can be won with a level, the lowest first: { slot, id, name, level }
export const REWARDS = Object.entries(SLOTS).flatMap(([slot, s]) => s.items.filter(i => i.level).map(i => ({ slot, ...i }))).sort((a, b) => a.level - b.level);
export const TIER = coins => coins < 70 ? 'easy' : coins < 90 ? 'medium' : 'hard'; // of a daily goal
// The exercises of the gym (gympage.js): what one costs in coins, how many hours it takes until it brings XP again, and the XP for 1, 2 and 3 marks. About what boxing brings in the same time.
export const WORK = { cost: 30, hours: 8, xp: [12, 16, 20] };
// The fourth goal of the day is for the tutorials (gym.js): [what counts, how often, text, coins]
export const GYM = [['any', 1, 'Finish a tutorial or a sparring combo', 60], ['spar', 1, 'Finish a sparring combo in Tutorials', 70], ['spar', 2, 'Finish 2 sparring combos in Tutorials', 80], ['clean', 1, 'Finish a sparring combo without a mistake', 90]];
