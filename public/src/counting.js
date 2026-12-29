// Which places people like: one small message for each fight, with nothing in it about who fought. The switch is on the page of places; tallies.mjs keeps the totals.
const BY = { ladder: 'home', gauntlet: 'chance', rush: 'chance' }; let now = null, before = null;
const quiet = () => ['debug', 'foe', 'place'].some(k => new URLSearchParams(globalThis.location?.search).has(k)); // practice is not counted, and test versions send nothing at all (net.js)
export const counted = store => { try { return store.get('count', true) !== false; } catch { return true; } };
// place: where the fight begins, also when a Gauntlet moves on later. again: chosen by hand, and the fight before this one was there too
export function begin(place, mode, chose) { now = BY[mode] && !quiet() ? { place, mode, by: chose ? 'hand' : BY[mode], again: chose && before === place } : null; before = now && place; }
export function end(g, how) { const m = now; now = null; if (m && counted(g.store)) g.net?.count({ ...m, end: how }); } // how: 'done' or 'left'
