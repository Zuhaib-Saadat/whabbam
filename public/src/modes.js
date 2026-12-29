// The game modes, as data. next(sim): who steps into the ring for this round.
import { FOES } from './foes.js';
const REGULARS = Object.keys(FOES).filter(n => !FOES[n].boss);
export const BOSSES = ['bins', 'tide', 'express', 'champ']; // from the easiest to the hardest
// They take turns: one of the two easiest who have not been here yet, and the champ when all the others have. Then it starts over. nextBoss can be asked at any time, so that a place can be ready for them.
export const nextBoss = sim => { if (sim.due) return sim.due; let left = BOSSES.filter(n => !sim.faced?.includes(n)); if (!left.length) { left = BOSSES; sim.faced = null; } return sim.due = left[Math.floor(sim.rand() * Math.min(2, Math.max(1, left.length - 1)))]; };
const boss = sim => { const n = nextBoss(sim); sim.due = null; (sim.faced ||= []).push(n); return n; };
const shuffled = sim => { // the chef first, a boss every fifth round, nobody twice in a row
  if (sim.round === 1) return REGULARS[0]; if (sim.round % 5 === 0) return boss(sim);
  if (!sim.bag?.length) { sim.bag = REGULARS.filter(n => n !== sim.foe?.name); for (let i = sim.bag.length - 1; i > 0; i--) { const j = Math.floor(sim.rand() * (i + 1)); [sim.bag[i], sim.bag[j]] = [sim.bag[j], sim.bag[i]]; } }
  return sim.bag.pop();
};
export const LADDER = ['chef', 'snooze', 'disco', 'lumber', 'nana', 'orbit', 'magic', 'roo', 'fizz', 'maestro', 'champ'];
export const GUESTS = BOSSES.filter(n => !LADDER.includes(n)); // bosses who have no place on the ladder
export const MODES = {
  gauntlet: { id: 'gauntlet', title: 'GAUNTLET', hearts: 5, hp: sim => Math.min(2.2, .85 + .07 * (sim.round - 1)), level: sim => sim.round, next: shuffled },
  // one opponent, full hearts, stars for not getting hit. opts.rung: which step of the ladder, from 0; opts.streak: fights won in a row before this one (0 to 3, see PUMP in sim.js)
  ladder: { id: 'ladder', title: 'TITLE LADDER', hearts: 5, single: true, hp: sim => (sim.opts.rung || 0) === LADDER.length - 1 ? 4.2 : 2.45 + .11 * (sim.opts.rung || 0), level: sim => 1 + 1.8 * (sim.opts.rung || 0), next: sim => LADDER[sim.opts.rung || 0] },
  // no hearts, only time: being hit costs HIT seconds, or STARS while seeing stars, a knockout adds KO, getting through a combo or breaking it READ
  rush: { id: 'rush', title: '60-SECOND RUSH', hearts: 5, clock: 60, HIT: 3, STARS: 10, KO: 5, READ: 3, quick: true, hp: sim => .8 + .22 * (sim.round - 1), level: sim => sim.round, next: shuffled },
};
export const starsFor = taken => taken === 0 ? 3 : taken <= 2 ? 2 : 1;
