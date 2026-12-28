// Getting tired: the green bar on top of the SPECIAL bar, the sweat and the panting, and a punch that goes wide.
// The rules are in sim.js (BREATH), the tired pose is droop() below, and the words are in bubbles.js.
import { BREATH } from './sim.js';
const { sin, max, min } = Math;
let bar = null, fill = null, was = {}, puff = 0, drip = 0; const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
function build(g) { bar = document.createElement('div'); bar.id = 'breath'; bar.innerHTML = '<i></i><u></u><b>TIRED!</b>'; g.$('meter').before(bar); fill = bar.firstChild; bar.children[1].style.left = BREATH.LOW * 100 + '%'; }

// How he stands when he is short of breath: d goes from 0 to 1 and follows the bar smoothly, so that he never jumps from one pose to the other.
export function droop(F, sim, dt) {
  const to = sim.p.dead ? 0 : max(0, min(1, 1 - sim.p.breath / BREATH.OK)), d = F.tired = (F.tired || 0) + (to - (F.tired || 0)) * min(1, dt * 7), b = sin(F.t * 11) * d;
  return { d, y: -.1 * d + b * .035, nod: .2 * d - b * .07, glove: -.24 * d + b * .03 };
}
// Where a tired punch goes instead of his face, sideways and up; s is -1 for the left hand and 1 for the right.
export const stray = (q, s) => q.wide ? [s * .5, .16] : [0, 0];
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
    case 'miss': him.torso.kick([-s * 2.2, 0, -.8], [0, 0, s * 3]); him.head.kick([-s * 3.4, 0, -.6], [0, 0, s * 5]); me.torso.kick([-s * .8, 0, -2], [0, s * 5, -s * 3]); me.head.kick([-s * .8, -.6, -1.6]); g.sfx('miss'); g.buzz(6); break; // right past his ear
    case 'winded': puff = .3; drip = 0; g.sfx('winded'); g.buzz([10, 60, 10]); break;
    case 'fresh': g.sfx('fresh'); break;
  }
}
