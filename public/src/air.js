// The WHABBAM! launcher and the juggling that follows it.
// HERO: the uppercut. FOE: flying and lying down. show: the effects. camera: how far the view follows him up.
export const HERO = {};
export const FOE = {
  air(F, sim) { F.body.position.y = sim.height; F.stand(0, { nod: -.5 }); for (const s of [-1, 1]) F.glove(s < 0 ? 'left' : 'right', [s * .9, 1.5, 0]); return 'ouch'; },
  down(F) { F.stand(0, { y: -.5 }); return 'dizzy'; },
};
export function show(e, g) {
  if (e.type === 'juggle' || (e.type === 'combo' && e.id === 'launch')) { g.him.world(g.him.torso, g.V); g.fx.pop(g.V, 1.1, '#ff4bd8'); g.fx.wave(g.V, 2, '#fff'); g.fx.shake = .8; g.stop(.08); }
}
export const camera = (g, dt) => 0;
