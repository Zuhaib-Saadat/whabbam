// Hints in a fight: the small "Enemy Combo!" next to the name of his combo, and the switch in the settings for this and every other word that says what to do.
// Only words go. Whatever shows WHEN something happens stays, because without it a punch could not be dodged and a flying boxer could not be hit: the arrows, the rhythm strip, the timing bar, the target.
export const running = s => !!s.foe.combo && !s.p.dead && !s.won && !s.timeUp; // from the moment he shouts its name until it is over, whatever ends it
let el = null, on = false;
export const apply = set => document.body.classList.toggle('nohints', !set.hints); // hints.css does the rest, and leaves the lessons alone
export function step(g) {
  if (!el) { el = document.createElement('span'); el.id = 'enemyCombo'; el.textContent = 'Enemy Combo!'; g.$('foe').append(el); }
  const now = running(g.sim); if (now !== on) { on = now; el.className = on ? 'on' : ''; }
}
