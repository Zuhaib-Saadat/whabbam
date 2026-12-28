// His counters: he catches a punch and sends one straight back. The rules are in sim.js (COUNTER), who throws what is in foes.js, and the words are in bubbles.js.
const { max } = Math;
// The opponent while he winds up and throws the punch he sends back. Returns his mood, or nothing for the usual pose of that punch.
export const FOE = { counter(F, sim, dt) {} };
export function show(e, g) {
  const { me, him, fx, V } = g, s = e.hand === 'left' ? -1 : 1;
  switch (e.type) {
    case 'parry': { // clap: his glove closes on yours, everything stands still for a moment, and then it comes back
      const h = him.gloves[e.hand]; h.kick([0, .4, 3.4], [0, 0, 0], [5, 5, 5]); him.gloves[e.hand === 'left' ? 'right' : 'left'].kick([0, .6, -1.5]); him.head.kick([0, .8, 1.4], [5, 0, 0]); him.torso.kick([0, 0, 1.2]);
      me.gloves[e.hand].kick([s * 1.2, .8, 5]); me.torso.kick([0, 0, 1.6], [0, -s * 4, 0]); me.head.kick([0, .3, 1.4], [6, 0, 0]);
      me.world(me.gloves[e.hand], V); fx.pop(V, .55, '#fff'); fx.wave(V, 1.5, '#ff4b4b'); fx.spray(V, 10, ['#fff', '#ff4b4b'], 2.6); g.stop(.09); fx.shake = max(fx.shake, .45); g.sfx('parry'); g.buzz([12, 30, 34]); break;
    }
  }
}
