// A miss with nothing left in you (EMPTY in sim.js): your own punch whirls you round, he helps himself, and for a while your head spins and the band is out of tune.
// The whirl is the stumble of counters.js, the stars round your head are in hearts.js, the bar says DIZZY! in breath.js. Seeing stars sounds the same: it means the same, be careful.
import { audio } from './audio.js';
import { swish } from './counters.js';
export const step = g => { const p = g.sim.p; audio.dizzy(!p.dead && (p.giddy > 0 || p.woozy > 0)); };
export function show(e, g) {
  if (e.type === 'miss' && e.empty) {
    swish(e, g, true); g.me.trip = null; g.me.lurch.top = g.set.calm ? .7 : 1; g.sfx('whirl'); g.buzz([12, 60, 12, 60, 12]); if (e.sure) g.slow(.2, .45); g.hud.word('OUT OF BREATH!', 'REST BEFORE YOU PUNCH', '#7fdcff', 1.3);
    const s = e.hand === 'left' ? -1 : 1; g.him.torso.kick([-s * 2.4, 0, -1], [0, 0, s * 3]); g.him.head.kick([-s * 4, 0, -.8], [0, 0, s * 6]);
  } else if (e.type === 'hurt' && e.atk.sure) { if (g.me.lurch) g.me.lurch.hit = true; g.joy(.6); } // he goes on rowing with his arms while it hurts
  else if (e.type === 'giddy') g.sfx('giddy');
}
