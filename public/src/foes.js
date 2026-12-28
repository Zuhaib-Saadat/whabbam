// The boxers, as data. hand: which of HIS hands, seen from the player's side ('left' is on the left of the screen).
// A row in moves is played as one combination. Besides the four punches there are two tricks:
//   fake: he starts one punch and swaps to the next one in the row. The arrows only ever show the real one.
//   nap:  he dozes off, wide open, until the time is up or he has been hit `hits` times. Then the rest of the row follows.
const p = (kind, wind, hand) => ({ kind, wind, hand }), fake = (kind, hand) => ({ kind, hand, wind: 1, fake: .5 }), nap = (secs, hits) => ({ kind: 'nap', secs, hits });
export const FOES = {
  chef: { // slow and heavy, mostly from above
    title: 'CHEF MEATBALL', line: 'ORDER UP!', hp: 30, dizzyAt: 13, dizzyFor: 2.4, gap: [.9, 1.6],
    moves: [[p('overhead', 1.05)], [p('overhead', 1.0)], [p('straight', .85)], [p('hook', .95)], [p('upper', .95)], [p('straight', .8), p('overhead', .9)]],
  },
  disco: { // everything lands on the beat: left, right, and a big finish
    title: 'DISCO DAZZLE', line: 'FEEL THE BEAT!', hp: 28, dizzyAt: 12, dizzyFor: 2.2, gap: [1.2, 1.2],
    moves: [[p('straight', .7, 'left'), p('straight', .7, 'right'), p('hook', .7)], [p('upper', .7, 'right'), p('upper', .7, 'left')], [p('straight', .7, 'right'), p('straight', .7, 'left'), p('overhead', .7)], [p('hook', .7, 'left'), p('hook', .7, 'right')]],
  },
  snooze: { // long naps, sudden flurries
    title: 'CAPTAIN SNOOZE', line: 'FIVE MORE MINUTES...', hp: 32, dizzyAt: 15, dizzyFor: 2.2, gap: [.7, 1.2],
    moves: [[nap(2.6, 5), p('straight', .62), p('hook', .62), p('straight', .62)], [nap(3.2, 6), p('upper', .65), p('overhead', .65)], [p('hook', 1.1)], [p('overhead', 1.15)]],
  },
  magic: { // the first glove is often a trick
    title: 'MARVO THE GREAT', line: 'WATCH CLOSELY...', hp: 28, dizzyAt: 12, dizzyFor: 2.2, gap: [.8, 1.4],
    moves: [[fake('straight', 'left'), p('hook', .75, 'right')], [fake('hook', 'right'), p('upper', .75, 'left')], [fake('overhead', 'left'), p('overhead', .8, 'right')], [p('straight', .75)], [fake('upper', 'left'), fake('straight', 'right'), p('hook', .75, 'left')], [p('overhead', .85)]],
  },
  lumber: { // wide swings, one after another
    title: 'LUMBER JILL', line: 'TIMBER!', hp: 36, dizzyAt: 15, dizzyFor: 2.4, gap: [.8, 1.3],
    moves: [[p('hook', .85, 'left'), p('hook', .75, 'right')], [p('overhead', .95, 'left'), p('overhead', .8, 'right')], [p('hook', .8), p('upper', .8)], [p('hook', .9)], [p('straight', .8), p('hook', .75)]],
  },
  champ: { // the boss: a bit of everything, and angrier below half
    title: 'THE GRAND CHAMP', line: 'BOW TO THE BELT!', boss: true, hp: 58, dizzyAt: 20, dizzyFor: 2.4, gap: [.7, 1.1],
    moves: [[p('straight', .75, 'left'), p('straight', .7, 'right'), p('upper', .75)], [fake('hook'), p('straight', .75)], [p('hook', .75, 'left'), p('hook', .7, 'right'), p('overhead', .8)], [p('overhead', .85)], [fake('overhead', 'right'), p('upper', .75, 'left'), p('hook', .75, 'right')], [p('upper', .8)]],
  },
};
