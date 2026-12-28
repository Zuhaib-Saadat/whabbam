// The boxers, as data. hand: which of HIS hands, seen from the player's side ('left' is on the left of the screen).
// A row in moves is played as one combination. Besides the four punches there are two tricks:
//   fake: he starts one punch and swaps to the next one in the row. The arrows only ever show the real one.
//   nap:  he dozes off, wide open, until the time is up or he has been hit `hits` times. Then the rest of the row follows.
// combos: played now and then. He shouts the name, then every punch lands on its own fixed moment, so each has a rhythm to learn.
//   c(name, 'oL .9 hR'): an overhead from his left hand, then .9 seconds later a hook from the right.
//   s straight (any dodge), h hook (duck), u uppercut (left or right), o overhead (to the side of that hand), k kick (left or right), ? a feint, nothing to dodge
const KIND = { s: 'straight', h: 'hook', u: 'upper', o: 'overhead', k: 'kick' };
const c = (name, tune) => { const beats = []; let gap = 0; for (const x of tune.split(' ')) if (/^[.\d]+$/.test(x)) gap = +x; else { beats.push({ kind: KIND[x[0]] || 'straight', hand: x[1] === 'R' ? 'right' : 'left', gap, fake: x[0] === '?' || undefined }); gap = 0; } return { name, beats }; };
const p = (kind, wind, hand) => ({ kind, wind, hand }), fake = (kind, hand) => ({ kind, hand, wind: 1, fake: .5 }), nap = (secs, hits) => ({ kind: 'nap', secs, hits });
export const FOES = {
  chef: { // slow and heavy, mostly from above
    title: 'CHEF MEATBALL', line: 'ORDER UP!', hp: 30, dizzyAt: 13, dizzyFor: 2.4, gap: [.9, 1.6],
    combos: [c('TWO SCOOPS', 'oL 1 oR .6 hL'), c('EXTRA CHEESE', 'sL .65 sR 1.25 oR'), c('HOT POTATO', 'hL .8 oL .8 hR .6 oR')],
    moves: [[p('overhead', 1.05)], [p('overhead', 1.0)], [p('straight', .85)], [p('hook', .95)], [p('upper', .95)], [p('straight', .8), p('overhead', .9)]],
  },
  disco: { // everything lands on the beat: left, right, and a big finish
    title: 'DISCO DAZZLE', line: 'FEEL THE BEAT!', hp: 28, dizzyAt: 12, dizzyFor: 2.2, gap: [1.2, 1.2],
    combos: [c('NIGHT SHIFT', 'oL .6 oR .6 oL .6 hR'), c('THE SHUFFLE', 'hL .9 oR .6 oL .9 hR'), c('GLITTER BOMB', 'sL .6 sR .6 hL 1.2 uR')],
    moves: [[p('straight', .7, 'left'), p('straight', .7, 'right'), p('hook', .7)], [p('upper', .7, 'right'), p('upper', .7, 'left')], [p('straight', .7, 'right'), p('straight', .7, 'left'), p('overhead', .7)], [p('hook', .7, 'left'), p('hook', .7, 'right')]],
  },
  snooze: { // long naps, sudden flurries
    title: 'CAPTAIN SNOOZE', line: 'FIVE MORE MINUTES...', hp: 32, dizzyAt: 15, dizzyFor: 2.2, gap: [.7, 1.2],
    combos: [c('SNOOZE BUTTON', 'sL 1.5 hR .6 oL'), c('SLEEPWALKER', 'oL 1.05 oR 1.05 oL'), c('BAD DREAM', 'hR 1.4 oR .6 oL .6 hL')],
    moves: [[nap(2.6, 5), p('straight', .62), p('hook', .62), p('straight', .62)], [nap(3.2, 6), p('upper', .65), p('overhead', .65)], [p('hook', 1.1)], [p('overhead', 1.15)]],
  },
  magic: { // the first glove is often a trick
    title: 'MARVO THE GREAT', line: 'WATCH CLOSELY...', hp: 28, dizzyAt: 12, dizzyFor: 2.2, gap: [.8, 1.4],
    combos: [c('PICK A CARD', 'oL .7 ? .7 oR'), c('VANISHING ACT', 'hR .65 ? .65 ? .65 hL'), c('RABBIT PUNCH', '? .8 sL .55 oR 1 hR')],
    moves: [[fake('straight', 'left'), p('hook', .75, 'right')], [fake('hook', 'right'), p('upper', .75, 'left')], [fake('overhead', 'left'), p('overhead', .8, 'right')], [p('straight', .75)], [fake('upper', 'left'), fake('straight', 'right'), p('hook', .75, 'left')], [p('overhead', .85)]],
  },
  lumber: { // wide swings, one after another
    title: 'LUMBER JILL', line: 'TIMBER!', hp: 36, dizzyAt: 15, dizzyFor: 2.4, gap: [.8, 1.3],
    combos: [c('CHOP CHOP CHOP', 'oL .75 oR .75 oL'), c('LOG ROLL', 'hL .95 hR .65 oR'), c('TREE FALL', 'uL .85 hR .85 oL 1.4 oR')],
    moves: [[p('hook', .85, 'left'), p('hook', .75, 'right')], [p('overhead', .95, 'left'), p('overhead', .8, 'right')], [p('hook', .8), p('upper', .8)], [p('hook', .9)], [p('straight', .8), p('hook', .75)]],
  },
  nana: { // knits in pairs: the same glove twice, then the other
    title: 'NANA KNIT', line: 'KNIT ONE, PUNCH TWO!', hp: 30, dizzyAt: 13, dizzyFor: 2.3, gap: [.8, 1.3],
    combos: [c('KNIT KNIT PURL', 'oL .7 oL 1.1 hR'), c('DROPPED STITCH', 'hL .7 hR 1.3 oL .6 oR'), c('TEA TIME', 'sR .7 sR .7 uL 1.2 uL')],
    moves: [[p('straight', .72, 'left'), p('straight', .66, 'left'), p('hook', .75, 'right')], [p('hook', .75, 'right'), p('hook', .68, 'right')], [p('upper', .75, 'left'), p('upper', .68, 'left'), p('overhead', .75, 'right')], [p('overhead', .85)]],
  },
  orbit: { // floats through long, slow wind-ups, then comes back down fast
    title: 'MAJOR ORBIT', line: 'PREPARE FOR IMPACT!', hp: 34, dizzyAt: 14, dizzyFor: 2.4, gap: [.9, 1.5], float: true,
    combos: [c('ZERO GRAVITY', 'oR 1.6 hL .6 oL'), c('SPLASHDOWN', 'uL 1.3 uR 1.3 hL'), c('METEOR SHOWER', 'oL 1.5 oR .55 oL .55 oR')],
    moves: [[p('upper', 1.35)], [p('overhead', 1.4), p('straight', .62)], [p('hook', 1.3), p('hook', .65)], [fake('upper'), p('hook', 1.1)], [p('straight', 1.25), p('upper', .65)]],
  },
  fizz: { // every punch in the row comes quicker than the one before
    title: 'PROFESSOR FIZZ', line: 'FOR SCIENCE!', hp: 32, dizzyAt: 13, dizzyFor: 2.2, gap: [.9, 1.4],
    combos: [c('CHAIN REACTION', 'oL 1.2 hR .9 oR .6 hL'), c('SLOW BURN', 'hL .6 oR .9 hR 1.3 oL'), c('SHAKE WELL', 'sL .55 sR .55 oL .8 hR')],
    moves: [[p('straight', 1.0), p('hook', .8), p('upper', .62)], [p('hook', 1.0, 'left'), p('hook', .78, 'right'), p('overhead', .64)], [fake('straight'), fake('hook'), p('upper', .75)], [p('overhead', 1.0), p('overhead', .7)]],
  },
  maestro: { // whole symphonies, with a big last note
    title: 'MAESTRO BOOM', line: 'AND A ONE, A TWO...', hp: 36, dizzyAt: 15, dizzyFor: 2.4, gap: [1.0, 1.5],
    combos: [c('BIG FINISH', 'sL .55 sR .55 sL 1.1 oR'), c('MAD WALTZ', 'oL .66 hR .66 hL 1.05 oR .66 hL'), c('CRESCENDO', 'uL 1 uR .8 oL .7 oR .6 hL')],
    moves: [[p('straight', .7, 'left'), p('straight', .7, 'right'), p('hook', .7, 'left'), p('hook', .7, 'right'), p('overhead', .85)], [p('upper', .7, 'left'), p('upper', .7, 'right'), p('hook', .75)], [p('overhead', .8, 'left'), p('overhead', .72, 'right'), p('straight', .7)], [fake('overhead'), p('straight', .75), p('hook', .7)]],
  },
  roo: { // never stands still, and kicks with both feet; only a step to the side helps
    title: 'JABAROO JACK', line: 'HOP, HOP, POP!', hp: 32, dizzyAt: 13, dizzyFor: 2.3, gap: [.7, 1.2], hop: true,
    combos: [c('HOP SKIP JUMP', 'uL .6 uR 1 kL'), c('POCKET ROCKET', 'hL .7 hR .7 kR .7 oL'), c('BOUNCY CASTLE', 'kL .9 oR .55 oL .9 kR')],
    moves: [[p('kick', .95)], [p('straight', .75, 'left'), p('kick', .8)], [p('hook', .8), p('hook', .75)], [p('upper', .8)], [p('kick', .9), p('overhead', .8)]],
  },
  champ: { // the boss: a bit of everything, and angrier below half
    title: 'THE GRAND CHAMP', line: 'BOW TO THE BELT!', boss: true, hp: 58, dizzyAt: 20, dizzyFor: 2.4, gap: [.7, 1.1],
    combos: [c('ROYAL DECREE', 'oL .6 oR .6 hL 1 uR'), c('CROWN JEWELS', 'hL .6 oR 1.1 oL .6 hR'), c('OFF WITH HIS HAT', 'oR .75 ? .75 hL .55 oL .75 oR')],
    moves: [[p('straight', .75, 'left'), p('straight', .7, 'right'), p('upper', .75)], [fake('hook'), p('straight', .75)], [p('hook', .75, 'left'), p('hook', .7, 'right'), p('overhead', .8)], [p('overhead', .85)], [fake('overhead', 'right'), p('upper', .75, 'left'), p('hook', .75, 'right')], [p('upper', .8)]],
  },
};
