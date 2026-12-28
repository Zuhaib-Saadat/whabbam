// Getting tired, and his counters: the green bar on top of the SPECIAL bar, the sweat and the panting, a punch that goes wide, and a punch that he catches.
// The rules are in sim.js (BREATH and COUNTER), the tired pose is droop() below, and the words are in bubbles.js.
import { BREATH } from './sim.js';
const { sin, max, min } = Math;
let bar = null, fill = null, was = {}, puff = 0, drip = 0; const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
function build(g) { bar = document.createElement('div'); bar.id = 'breath'; bar.innerHTML = '<i></i><u></u><b>TIRED!</b>'; g.$('meter').before(bar); fill = bar.firstChild; bar.children[1].style.left = BREATH.LOW * 100 + '%'; }

// How he stands when he is short of breath: d goes from 0 to 1 and follows the bar smoothly, so that he never jumps from one pose to the other.
export function droop(F, sim, dt) {
  const to = sim.p.dead ? 0 : max(0, min(1, 1 - sim.p.breath / BREATH.OK)), d = F.tired = (F.tired || 0) + (to - (F.tired || 0)) * min(1, dt * 7), b = sin(F.t * 11) * d;
  return { d, y: -.1 * d + b * .035, nod: .2 * d - b * .07, glove: -.24 * d + b * .03 };
}
export function step(g, dt) {
  if (!bar) build(g); const { sim, me, V } = g, p = sim.p, off = !!sim.opts.safe && !sim.opts.breath; set('off', off, v => { bar.hidden = v; }); if (off) return;
  set('w', p.breath.toFixed(3), v => { fill.style.transform = `scaleX(${v})`; }); set('c', p.winded ? p.breath < BREATH.MISS ? 'low empty' : 'low' : '', v => { bar.className = v; });
  if (!p.winded || p.dead || !dt) { puff = 0; return; }
  if ((puff -= dt) <= 0) { puff = .56; g.sfx('puff'); } // blowing like a whale
  if ((drip -= dt) <= 0) { drip = p.breath < BREATH.MISS ? .16 : .3; me.world(me.head, V); V.y += .12; g.fx.spray(V, 2, ['#9be8ff', '#fff'], 1.5, 1.9); }
}
export function show(e, g) {
  const { me, him, fx, V } = g, s = e.hand === 'left' ? -1 : 1;
  switch (e.type) {
    case 'parry': { // clap: his glove closes on yours, everything stands still for a moment, and then it comes back
      const h = him.gloves[e.hand]; h.kick([0, .4, 3.4], [0, 0, 0], [5, 5, 5]); him.gloves[e.hand === 'left' ? 'right' : 'left'].kick([0, .6, -1.5]); him.head.kick([0, .8, 1.4], [5, 0, 0]); him.torso.kick([0, 0, 1.2]);
      me.gloves[e.hand].kick([s * 1.2, .8, 5]); me.torso.kick([0, 0, 1.6], [0, -s * 4, 0]); me.head.kick([0, .3, 1.4], [6, 0, 0]);
      me.world(me.gloves[e.hand], V); fx.pop(V, .55, '#fff'); fx.wave(V, 1.5, '#ff4b4b'); fx.spray(V, 10, ['#fff', '#ff4b4b'], 2.6); g.stop(.09); fx.shake = max(fx.shake, .45); g.sfx('parry'); g.buzz([12, 30, 34]); break;
    }
    case 'miss': him.torso.kick([-s * 2.2, 0, -.8], [0, 0, s * 3]); him.head.kick([-s * 3.4, 0, -.6], [0, 0, s * 5]); me.torso.kick([-s * .8, 0, -2], [0, s * 5, -s * 3]); me.head.kick([-s * .8, -.6, -1.6]); g.sfx('miss'); g.buzz(6); break; // right past his ear
    case 'winded': puff = .3; drip = 0; g.sfx('winded'); g.buzz([10, 60, 10]); break;
    case 'fresh': g.sfx('fresh'); break;
  }
}
