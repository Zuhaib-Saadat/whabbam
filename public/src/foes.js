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
  nana: { // knits in pairs: the same glove twice, then the other
    title: 'NANA KNIT', line: 'KNIT ONE, PUNCH TWO!', hp: 30, dizzyAt: 13, dizzyFor: 2.3, gap: [.8, 1.3],
    moves: [[p('straight', .72, 'left'), p('straight', .66, 'left'), p('hook', .75, 'right')], [p('hook', .75, 'right'), p('hook', .68, 'right')], [p('upper', .75, 'left'), p('upper', .68, 'left'), p('overhead', .75, 'right')], [p('overhead', .85)]],
  },
  orbit: { // floats through long, slow wind-ups, then comes back down fast
    title: 'MAJOR ORBIT', line: 'PREPARE FOR IMPACT!', hp: 34, dizzyAt: 14, dizzyFor: 2.4, gap: [.9, 1.5], float: true,
    moves: [[p('upper', 1.35)], [p('overhead', 1.4), p('straight', .62)], [p('hook', 1.3), p('hook', .65)], [fake('upper'), p('hook', 1.1)], [p('straight', 1.25), p('upper', .65)]],
  },
  fizz: { // every punch in the row comes quicker than the one before
    title: 'PROFESSOR FIZZ', line: 'FOR SCIENCE!', hp: 32, dizzyAt: 13, dizzyFor: 2.2, gap: [.9, 1.4],
    moves: [[p('straight', 1.0), p('hook', .8), p('upper', .62)], [p('hook', 1.0, 'left'), p('hook', .78, 'right'), p('overhead', .64)], [fake('straight'), fake('hook'), p('upper', .75)], [p('overhead', 1.0), p('overhead', .7)]],
  },
  maestro: { // whole symphonies, with a big last note
    title: 'MAESTRO BOOM', line: 'AND A ONE, A TWO...', hp: 36, dizzyAt: 15, dizzyFor: 2.4, gap: [1.0, 1.5],
    moves: [[p('straight', .7, 'left'), p('straight', .7, 'right'), p('hook', .7, 'left'), p('hook', .7, 'right'), p('overhead', .85)], [p('upper', .7, 'left'), p('upper', .7, 'right'), p('hook', .75)], [p('overhead', .8, 'left'), p('overhead', .72, 'right'), p('straight', .7)], [fake('overhead'), p('straight', .75), p('hook', .7)]],
  },
  champ: { // the boss: a bit of everything, and angrier below half
    title: 'THE GRAND CHAMP', line: 'BOW TO THE BELT!', boss: true, hp: 58, dizzyAt: 20, dizzyFor: 2.4, gap: [.7, 1.1],
    moves: [[p('straight', .75, 'left'), p('straight', .7, 'right'), p('upper', .75)], [fake('hook'), p('straight', .75)], [p('hook', .75, 'left'), p('hook', .7, 'right'), p('overhead', .8)], [p('overhead', .85)], [fake('overhead', 'right'), p('upper', .75, 'left'), p('hook', .75, 'right')], [p('upper', .8)]],
  },
};
