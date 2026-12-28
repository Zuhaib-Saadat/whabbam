// The opponents' rhythm combos: how each boxer announces one, and what it looks like when you got through it.
export const FOE = {
  call(F, sim) { const o = F.stand(F.t * 2, { y: .08, nod: -.25 }); for (const s of [-1, 1]) F.glove(s < 0 ? 'left' : 'right', [s * .7 + o.x, 1.9, .3]); return 'glee'; },
};
export function show(e, g) {
  if (e.type === 'call') g.hud.word(e.name + '!', 'WATCH THE RHYTHM', '#ff9f1c', .8);
  if (e.type === 'read') g.hud.word('GOT IT!', 'HE IS WORN OUT', '#3ddbb4', .9);
}
