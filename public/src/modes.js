// The game modes, as data. next(sim): who steps into the ring for this round.
import { FOES } from './foes.js';
const REGULARS = Object.keys(FOES).filter(n => !FOES[n].boss), BOSSES = Object.keys(FOES).filter(n => FOES[n].boss);
export const MODES = {
  gauntlet: {
    title: 'GAUNTLET', hearts: 5, bossEvery: 5,
    next(sim) {
      if (sim.round === 1) return REGULARS[0]; if (sim.round % this.bossEvery === 0) return BOSSES[Math.floor(sim.rand() * BOSSES.length)];
      if (!sim.bag?.length) { sim.bag = REGULARS.filter(n => n !== sim.foe?.name); for (let i = sim.bag.length - 1; i > 0; i--) { const j = Math.floor(sim.rand() * (i + 1)); [sim.bag[i], sim.bag[j]] = [sim.bag[j], sim.bag[i]]; } } // nobody comes twice in a row
      return sim.bag.pop();
    },
  },
};
