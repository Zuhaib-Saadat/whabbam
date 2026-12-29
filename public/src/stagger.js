// Hit in the middle of his combo: he goes on with it, and you stagger, rowing with your arms, until you have dodged one of his punches (the rules are in sim.js: STAGGER). Your body does what it does after a missed punch
// (reel and row in counters.js), only without the part in which your own fist pulls you along, and it starts at once, while you are still being hit.
export function show(e, g) {
  if (e.type !== 'hurt' || !e.on) return; const s = e.atk.hand === 'left' ? 1 : -1; // away from the glove
  g.me.trip = null; g.me.lurch = { hit: true, t: .44, s, kind: 'jab', m: g.me.lurch?.m || 0, top: g.set.calm ? .6 : 1, e: 0, r: 0, spin: 0, flail: 0, cut: false }; g.sfx('wobble');
}
