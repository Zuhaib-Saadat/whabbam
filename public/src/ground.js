// The timed moves on the ground: Gut Buster, One-Two-Boom and the Turnaround punch.
// HERO: how the player throws them. FOE: how the opponent takes them. show: the effects.
export const HERO = {};
export const FOE = {};
export function show(e, g) {
  if (e.type !== 'combo' || e.id === 'launch') return; g.him.world(g.him.head, g.V); g.fx.pop(g.V, 1.2, '#ffd23f'); g.fx.wave(g.V, 2, '#fff'); g.fx.shake = 1; g.stop(.1);
}
