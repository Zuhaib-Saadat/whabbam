// Jabaroo Jack, the kangaroo: his kick and his hop.
export const FOE = {};
export function hop(F, sim, dt) { F.body.position.y += Math.abs(Math.sin(F.t * 5)) * .18; }
