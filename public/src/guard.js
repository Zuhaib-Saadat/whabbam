// How a boxer defends himself, and what a tap is worth. Pure rules like sim.js, which calls these.
// ---- taps. The first `full` clean jabs in a row count in full. The ones after them hurt him as much as ever, but are worth only a part of the points and the special meter, and no streak, until the player
// mixes in anything else: another punch (caught by his guard or not), a dodge, a timed move, a special. The jabs of a ONE-TWO-BOOM get back what they lost once the uppercut lands.
// Whoever is new taps a lot and should still win the first fights, only not with many points: against the first boxers those later taps fill the meter as before and hurt up to `soft` more, which wears off by the fifth.
export const TAPS = { full: 2, worth: .2, soft: .6 };
export const ease = s => Math.min(1, 2 * s.green);
// ---- his guard. 'high' covers the face, 'low' the belly, so one of the two is always open, and only somebody who is standing there (idle) has a guard at all.
// He watches what hits him: every punch at the same height adds 1, the same punch again `same`, in the same rhythm `beat`; it fades by half every `fade` seconds, and a punch at the other height wipes most of it out.
// When it comes to `wits` he has read the player: he covers that spot and keeps his hands there, attacks in between or not, for `hold` seconds at most (foe.tight counts down). Then they drop, that spot is open, and he needs `rest` seconds
// before he can read anybody again. Hitting where he is open moves his hands sooner, and whatever knocks him silly (a timed move, a special, being dizzy) makes him forget it all.
// A boxer's own style: guard: { any of these } in foes.js. face: how often he covers his face when nobody has given him a reason; moves: clean hits before his hands go where it hurts, on the belly (while the
// face is covered) and on the face; eye: { hook: 2 } he sees that punch coming twice as well, with .3 he hardly notices it, with 0 never. shy: up to so many times slower against the first boxers, which wears off up the ladder; there he also holds it shorter.
// late: gloves take this long to get somewhere, and a punch thrown before that still finds the old gap, so what the player saw when he punched is what counts. A longer one is a guard that floats over slowly.
// swap: [seconds, how often]: standing there he changes his guard by himself, every so many seconds, so often each time he gets back on his feet. A good style has one weakness that a player can find out and say in a sentence: see foes.js.
export const GUARD = { wits: 4, hold: 5, rest: 2, same: .7, beat: .4, fade: 4, face: .5, moves: { high: 2, low: 3 }, eye: {}, shy: 2.5, late: .1, swap: null };
export const of = f => f.style ||= { ...GUARD, ...f.d.guard, moves: { ...GUARD.moves, ...f.d.guard?.moves } }, mind = f => f.mind ||= { high: 0, low: 0, kind: '', at: -9, gap: 0 }, other = z => z === 'high' ? 'low' : 'high';
const forget = f => { const m = mind(f); m.high = m.low = 0; f.tight = 0; }, dull = s => !!(s.opts.safe || s.opts.drill); // lessons and sparring set his guard themselves
const read = (s, zone) => mind(s.foe)[zone] >= of(s.foe).wits * (1 + of(s.foe).shy * s.green) && !s.foe.tight && !s.foe.lazy && !dull(s);
function cover(s, zone, data) { const f = s.foe; f.guard = zone; f.guardHits = 0; f.moved = s.t; s.emit('guard', { guard: zone, ...data }); }
function hold(s) { const f = s.foe, m = mind(f); f.tight = of(f).hold * (1 - .4 * s.green); m.high = m.low = 0; return { read: true, kind: m.kind }; }
export const slipsBy = (s, q) => q.at < (s.foe.moved ?? -9) + of(s.foe).late;
// a clean punch at his guard: do his hands go where it hurts?
export function hurtThere(s, q, zone) { const f = s.foe; if (zone !== f.guard /* not the one that still slipped past his gloves */ && (f.guardHits += Math.min(1, of(f).eye[q.kind] ?? 1)) >= of(f).moves[f.guard]) { f.tight = 0; cover(s, other(f.guard)); } }
export function notice(s, q, zone, row) { // a row on the beat keeps his hands where they are, but he remembers one that came to nothing
  const f = s.foe, g = of(f), m = mind(f), gap = q.at - m.at;
  m[zone] += (1 + (q.kind === m.kind ? g.same : 0) + (gap < .9 && Math.abs(gap - m.gap) < .05 ? g.beat : 0)) * (g.eye[q.kind] ?? 1); m[other(zone)] *= .4; m.kind = q.kind; m.gap = gap; m.at = q.at;
  if (f.state === 'idle' && !row && read(s, zone)) cover(s, zone, hold(s));
}
export function watch(s, dt) {
  const f = s.foe, m = mind(f), k = .5 ** (dt / of(f).fade); m.high *= k; m.low *= k; f.lazy = Math.max(0, (f.lazy || 0) - dt); if (dull(s)) return;
  f.wise = f.tight || f.lazy ? 0 : Math.max(-1, Math.min(1, (m.high - m.low) / (of(f).wits * (1 + of(f).shy * s.green)))); // for his body: how close he is to reading the player, up for the face and down for the belly
  const w = of(f).swap; if (w && f.state === 'idle') { if (f.t < dt * 1.5) f.turns = 0; if (!f.tight && f.turns < w[1] && f.t >= w[0] * (f.turns + 1)) { f.turns++; cover(s, other(f.guard), { swap: true }); } }
  if (f.tight && !(f.tight = Math.max(0, f.tight - dt))) { f.lazy = of(f).rest; f.fell = s.t; if (f.state === 'idle') cover(s, other(f.guard), { drop: true }); }
}
// He gets back on his feet: where are his hands? Returns what the event has to say.
export function stance(s) {
  const f = s.foe, any = s.rand() < of(f).face ? 'high' : 'low'; if (['stun', 'dizzy', 'down'].includes(f.state)) forget(f); if (f.tight) return { guard: f.guard, read: true };
  for (const z of ['high', 'low']) if (read(s, z)) return { guard: z, ...hold(s) }; return { guard: any };
}
