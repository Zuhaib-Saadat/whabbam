// The boxers, as data. hand: which of HIS hands, seen from the player's side ('left' is on the left of the screen).
// A row in moves is played as one combination. Besides the four punches there are two tricks:
//   fake: he starts one punch and swaps to the next one in the row. The arrows only ever show the real one.
//   nap:  he dozes off, wide open, until the time is up or he has been hit `hits` times. Then the rest of the row follows.
// combos: played now and then. He shouts the name, then every punch lands on its own fixed moment, so each has a rhythm to learn.
//   c(name, 'oL .9 hR', '0 7'): an overhead from his left hand, then .9 seconds later a hook from the right, sung on these two notes (half steps above the key).
//   s straight (any dodge), h hook (duck), u uppercut (left or right), o overhead (to the side of that hand), k kick (left or right), ?oL a feint of that punch, nothing to dodge
// counter: how he answers when he has evaded one of your punches (see COUNTER in sim.js): kind, how often compared to the others, and
//   fake: he shows that punch first. Whatever it is, dodging it opens him up for a WHABBAM!.
// guard: his way of defending himself, see GUARD in guard.js. The words next to it are his weakness: one per boxer, short enough for a player to find out and tell a friend.
// How to write a good one: count it aloud first. Short is .6 (less gets squeezed at full speed, and then the rhythm is gone), long is twice that, a held breath
// three times. A boxer's own three must start with different punches and part ways within a beat or two, and his character is in the beat: see the word next to 'combos'.
const KIND = { s: 'straight', h: 'hook', u: 'upper', o: 'overhead', k: 'kick' };
const c = (name, tune, song) => {
  const beats = [], notes = song.split(' ').map(Number); let gap = 0;
  for (const x of tune.split(' ')) if (/^[.\d]+$/.test(x)) gap = +x; else { const fake = x[0] === '?', b = fake ? x.slice(1) : x; beats.push({ kind: KIND[b[0]], hand: b[1] === 'R' ? 'right' : 'left', gap, fake: fake || undefined, note: notes[beats.length] }); gap = 0; }
  return { name, beats };
};
const p = (kind, wind, hand) => ({ kind, wind, hand }), fake = (kind, hand) => ({ kind, hand, wind: 1, fake: .5 }), nap = (secs, hits) => ({ kind: 'nap', secs, hits });
export const FOES = {
  chef: { // slow and heavy, mostly from above
    title: 'CHEF MEATBALL', line: 'ORDER UP!', hp: 30, dizzyAt: 13, dizzyFor: 2.4, gap: [.9, 1.6],
    counter: { kind: 'hook' },
    guard: { face: .15, wits: 14, moves: { low: 8 } }, // he looks after his belly, so his face is nearly always free
    combos: [ // heavy, square and slow: anybody can clap along
      c('TWO SCOOPS', 'oL .9 oR .9 hL', '0 4 7'), // one, two, three
      c('EXTRA CHEESE', 'sL .6 sR 1.2 oR', '7 4 12'), // ex-tra CHEESE
      c('HOT POTATO', 'oR 1.2 oL .6 oR 1.2 hL', '12 7 4 0'), // HOT, po-TA, to
    ],
    moves: [[p('overhead', 1.05)], [p('overhead', 1.0)], [p('straight', .85)], [p('hook', .95)], [p('upper', .95)], [p('straight', .8), p('overhead', .9)]],
  },
  disco: { // everything lands on the beat: left, right, and a big finish
    title: 'DISCO DAZZLE', line: 'FEEL THE BEAT!', hp: 28, dizzyAt: 12, dizzyFor: 2.2, gap: [1.2, 1.2],
    counter: { kind: 'straight', often: 1.1 },
    guard: { face: 1, wits: 99, moves: { high: 9, low: 9 }, swap: [.6, 9] }, // face first, and then the other one on every beat, whatever you do: count along
    combos: [ // on the beat, whatever happens
      c('FOUR ON THE FLOOR', 'oL .65 sR .65 oL .65 hR', '0 12 0 12'), // the bass drum
      c('THE SHUFFLE', 'oR 1.2 oL .6 oR 1.2 sL .6 hR', '0 7 12 7 12'), // boom, ba-boom, ba-DUCK
      c('BOOM BOOM CLAP', 'sL .6 sR .6 hL 1.2 sL .6 sR .6 hR', '0 0 12 0 0 12'), // what a whole stadium stamps
    ],
    moves: [[p('straight', .7, 'left'), p('straight', .7, 'right'), p('hook', .7)], [p('upper', .7, 'right'), p('upper', .7, 'left')], [p('straight', .7, 'right'), p('straight', .7, 'left'), p('overhead', .7)], [p('hook', .7, 'left'), p('hook', .7, 'right')]],
  },
  snooze: { // long naps, sudden flurries
    title: 'CAPTAIN SNOOZE', line: 'FIVE MORE MINUTES...', hp: 32, dizzyAt: 15, dizzyFor: 2.2, gap: [.7, 1.2],
    counter: { kind: 'upper', often: .8 },
    guard: { wits: 99, moves: { high: 6, low: 6 } }, // too sleepy to notice anything: a gap you have found stays open
    combos: [ // always late: he drops off in the middle and wakes with a jolt
      c('SNOOZE BUTTON', 'hL 1.5 oR .6 oL', '-5 12 12'), // zzz... BEEP-BEEP
      c('SLEEPWALKER', 'oL 1.2 oR 1.2 oL .6 hR', '0 3 0 6'), // step, step, step-TRIP
      c('LULLA-BYE-BYE', 'sL .6 sR .6 oL 2.1 hR', '4 4 7 12'), // Brahms: lul-la-BYE... (asleep) ...BYE!
    ],
    moves: [[nap(2.6, 5), p('straight', .62), p('hook', .62), p('straight', .62)], [nap(3.2, 6), p('upper', .65), p('overhead', .65)], [p('hook', 1.1)], [p('overhead', 1.15)]],
  },
  magic: { // the first glove is often a trick
    title: 'MARVO THE GREAT', line: 'WATCH CLOSELY...', hp: 28, dizzyAt: 12, dizzyFor: 2.2, gap: [.8, 1.4],
    counter: { kind: 'hook', fake: 'straight' },
    guard: { wits: 5, swap: [.35, 1] }, // the first guard is always a trick: wait for the change
    combos: [ // steady, only half of it is not there
      c('PICK A CARD', 'oL .75 ?sR .75 ?sL .75 oR .75 hL', '0 3 6 9 12'), // five even beats, the middle two are air
      c('VANISHING ACT', 'hL .6 ?oL 1.2 oR .6 ?oR 1.2 hR', '12 11 7 6 0'), // now you see it, now you don't
      c('RABBIT PUNCH', '?uL .9 ?uR .9 oL .6 oR .6 hL', '3 2 0 7 12'), // abra, cadabra, and out jump three
    ],
    moves: [[fake('straight', 'left'), p('hook', .75, 'right')], [fake('hook', 'right'), p('upper', .75, 'left')], [fake('overhead', 'left'), p('overhead', .8, 'right')], [p('straight', .75)], [fake('upper', 'left'), fake('straight', 'right'), p('hook', .75, 'left')], [p('overhead', .85)]],
  },
  lumber: { // wide swings, one after another
    title: 'LUMBER JILL', line: 'TIMBER!', hp: 36, dizzyAt: 15, dizzyFor: 2.4, gap: [.8, 1.3],
    counter: { kind: 'overhead' },
    guard: { face: .6, wits: 3.5, eye: { hook: 1.6, upper: 1.6, jab: .15, body: .3 } }, // sees every big swing coming and overlooks the small punches
    combos: [ // chopping and sawing
      c('CHOP CHOP CHOP', 'oL .6 oR .6 oL', '7 5 0'), // three quick ones
      c('LOG ROLL', 'hL 1.05 hR 1.05 hL 1.05 oR', '0 5 0 7'), // to and fro like a big saw
      c('TREE FALL', 'uL .6 uR .6 uL .6 uR 1.8 oL', '0 1 2 3 -5'), // crack crack crack crack... TIMBER!
    ],
    moves: [[p('hook', .85, 'left'), p('hook', .75, 'right')], [p('overhead', .95, 'left'), p('overhead', .8, 'right')], [p('hook', .8), p('upper', .8)], [p('hook', .9)], [p('straight', .8), p('hook', .75)]],
  },
  nana: { // knits in pairs: the same glove twice, then the other
    title: 'NANA KNIT', line: 'KNIT ONE, PUNCH TWO!', hp: 30, dizzyAt: 13, dizzyFor: 2.3, gap: [.8, 1.3],
    counter: { kind: 'upper' },
    guard: { wits: 2.6, hold: 1.6, rest: .6, fade: 1.2 }, // reads everything at once and forgets it as quickly: wait a moment
    combos: [ // everything in pairs, from the same glove
      c('KNIT TWO PURL TWO', 'oL .65 oL 1.3 hR .65 hR', '7 4 7 4'), // cuckoo, cuckoo
      c('DROPPED STITCH', 'hR .65 hR 1.2 oL 1.8 oR .6 oR', '7 4 7 7 4'), // two, one and a hole, two
      c('THREE LUMPS', 'uL 1.2 oR .6 oR 1.2 sL .6 sL .6 hL', '0 4 4 7 7 7'), // one lump, two lumps, three lumps
    ],
    moves: [[p('straight', .72, 'left'), p('straight', .66, 'left'), p('hook', .75, 'right')], [p('hook', .75, 'right'), p('hook', .68, 'right')], [p('upper', .75, 'left'), p('upper', .68, 'left'), p('overhead', .75, 'right')], [p('overhead', .85)]],
  },
  orbit: { // floats through long, slow wind-ups, then comes back down fast
    title: 'MAJOR ORBIT', line: 'PREPARE FOR IMPACT!', hp: 34, dizzyAt: 14, dizzyFor: 2.4, gap: [.9, 1.5], float: true,
    counter: { kind: 'overhead' },
    guard: { wits: 5, late: .45, moves: { high: 1, low: 2 } }, // his gloves float over slowly: the old gap is still there for one more punch
    combos: [ // weightless: ages in the air, and then all at once
      c('ZERO GRAVITY', 'oR 1.8 hL 1.8 oL', '0 7 12'), // Zarathustra: the sun comes up over a planet
      c('COUNTDOWN', 'sL .9 sR .9 hL 1.8 uR', '5 5 5 12'), // three, two, one... LIFT-OFF
      c('METEOR SHOWER', 'hR 1.8 oR .6 oL .6 oR .6 oL', '12 10 7 5 0'), // up it goes... and down they come
    ],
    moves: [[p('upper', 1.35)], [p('overhead', 1.4), p('straight', .62)], [p('hook', 1.3), p('hook', .65)], [fake('upper'), p('hook', 1.1)], [p('straight', 1.25), p('upper', .65)]],
  },
  fizz: { // every punch in the row comes quicker than the one before
    title: 'PROFESSOR FIZZ', line: 'FOR SCIENCE!', hp: 32, dizzyAt: 13, dizzyFor: 2.2, gap: [.9, 1.4],
    counter: { kind: 'hook', often: 1.1 },
    guard: { wits: 8, same: 0, beat: 5, moves: { high: 4, low: 6 } }, // measures the rhythm: punch unevenly and his sums are wrong
    combos: [ // faster and faster, until it pops
      c('CHAIN REACTION', 'oL 1.7 oR 1.2 hL .85 oR .6 oL', '0 4 7 10 14'), // a dropped ping-pong ball
      c('DOUBLE BUBBLE', 'hL 1.2 oL 1.2 oR .6 oL .6 hR', '0 7 0 7 12'), // the same again at twice the speed
      c('SHAKE WELL', 'sL .9 sR .75 oL .6 oR 1.5 uL', '0 2 4 5 12'), // shake, shake, shake-shake... POP
    ],
    moves: [[p('straight', 1.0), p('hook', .8), p('upper', .62)], [p('hook', 1.0, 'left'), p('hook', .78, 'right'), p('overhead', .64)], [fake('straight'), fake('hook'), p('upper', .75)], [p('overhead', 1.0), p('overhead', .7)]],
  },
  maestro: { // whole symphonies, with a big last note
    title: 'MAESTRO BOOM', line: 'AND A ONE, A TWO...', hp: 33, dizzyAt: 15, dizzyFor: 2.4, gap: [1.0, 1.5],
    counter: { kind: 'straight', often: 1.1 },
    guard: { wits: 10, same: 7, beat: 0, moves: { high: 1, low: 3 } }, // knows a note when it is played again: never the same punch twice
    combos: [ // famous tunes, with the drums at the end
      c('MAD WALTZ', 'hL .8 oL .8 oR .8 hR 1.6 oR .8 oL', '0 4 7 7 19 19'), // the Blue Danube: da da da DUM, plink plink
      c('OPERA NIGHT', 'oL 1.8 hR .6 oR 1.2 hL 1.2 oL', '0 7 3 7 0'), // Bizet's Habanera: DUMMM, da DUM, DUM, DUM
      c('SURPRISE SYMPHONY', 'sL .6 sR .6 oL .6 oR .6 hL 1.8 oR', '0 0 4 4 7 -5'), // Haydn: soft, soft, soft... BANG
    ],
    moves: [[p('straight', .7, 'left'), p('straight', .7, 'right'), p('hook', .7, 'left'), p('hook', .7, 'right'), p('overhead', .85)], [p('upper', .7, 'left'), p('upper', .7, 'right'), p('hook', .75)], [p('overhead', .8, 'left'), p('overhead', .72, 'right'), p('straight', .7)], [fake('overhead'), p('straight', .75), p('hook', .7)]],
  },
  roo: { // never stands still, and kicks with both feet; only a step to the side helps
    title: 'JABAROO JACK', line: 'HOP, HOP, POP!', hp: 32, dizzyAt: 13, dizzyFor: 2.3, gap: [.7, 1.2], hop: true,
    counter: { kind: 'kick', often: 1.1 },
    guard: { wits: 7, moves: { high: 1, low: 1 } }, // his guard hops away from every hit: after a high one hit low, and the other way round
    combos: [ // bounces: threes against twos
      c('HOP SKIP JUMP', 'uL .6 uR .9 oL 1.2 kR', '0 4 7 12'), // every leap longer than the last
      c('POCKET ROCKET', 'sL .6 sR .6 hL .6 oR .6 kL', '0 2 4 7 12'), // the whole pouch in one go
      c('BOUNCY CASTLE', 'kL .9 oR .9 hL 1.2 oL .6 kR', '0 4 7 4 0'), // the clave, mother of all dance beats
    ],
    moves: [[p('kick', .95)], [p('straight', .75, 'left'), p('kick', .8)], [p('hook', .8), p('hook', .75)], [p('upper', .8)], [p('kick', .9), p('overhead', .8)]],
  },
  // ---- the bosses who are only met on the way (modes.js says when). Each has one rule he or she never breaks, and whoever finds it out always knows what comes next.
  bins: { // recycles: every row and every combo comes back in the opposite order, so after the middle you know the rest
    title: 'LADY LANDFILL', line: 'REUSE, RE-BRUISE!', rage: 'YOU ARE SO BINNED!', boss: true, hp: 46, dizzyAt: 17, dizzyFor: 2.4, gap: [.8, 1.2],
    counter: { kind: 'straight', often: 1.1 },
    guard: { face: 0, wits: 9, swap: [.7, 1] }, // belly first and then the face, in that order every time: punch high early and low late
    combos: [ // the same forwards and backwards, and so are the tunes
      c('BOTTLE BANK', 'sL .6 oR 1.8 oR .6 sL', '12 7 7 12'), // clink-clank... clank-clink
      c('LOAD OF RUBBISH', 'oL .6 uR 1.2 hL 1.2 uR .6 oL', '0 4 7 4 0'), // up the heap and down again
      c('BOOMERANG BANANA', 'hR 1.35 oL 1.35 hR', '7 0 7'), // out... round... and back
    ],
    moves: [[p('overhead', .85, 'left'), p('hook', .75, 'right'), p('overhead', .75, 'left')], [p('upper', .8, 'right'), p('straight', .7, 'left'), p('upper', .75, 'right')], [p('straight', .75, 'right'), p('overhead', .75, 'left'), p('straight', .7, 'right')], [p('hook', .85, 'left'), p('upper', .75, 'right'), p('upper', .7, 'right'), p('hook', .75, 'left')], [p('straight', .7, 'left'), p('hook', .7, 'right'), p('overhead', .8, 'left'), p('hook', .7, 'right'), p('straight', .7, 'left')]],
  },
  tide: { // two waves, then he lies in the sun, and the splash after that is always a hook. Three punches wake him early
    title: 'TIDAL DAVE', line: 'SURF FIRST, SUN LATER!', rage: 'OW! MY SUNBURN!', boss: true, hp: 53, dizzyAt: 18, dizzyFor: 2.4, gap: [.8, 1.2],
    counter: { kind: 'upper', often: 1.1 },
    guard: { face: .75, wits: 11, moves: { high: 1, low: 7 } }, // his belly is sunburnt: one blow there and his hands stay down, and his face is yours
    combos: [ // the sea: it draws back, and then it comes
      c('HIGH TIDE', 'hL 1.6 oR .6 oL 1.6 hR', '0 7 12 0'), // swell... crash, splash... swell
      c('BELLY FLOP', 'sL .6 sR .6 sL 1.5 oR', '0 4 7 -5'), // three steps along the board... SPLAT
      c('SHARK ATTACK', 'oR .6 oL 1.8 oR .6 oL .9 oR .6 hL', '0 1 0 1 0 1'), // two notes, and everybody is out of the water
    ],
    moves: [[p('overhead', .85, 'left'), p('overhead', .75, 'right'), nap(1.9, 3), p('hook', .65, 'left')], [p('overhead', .85, 'right'), p('overhead', .75, 'left'), nap(1.9, 3), p('hook', .65, 'right')], [p('upper', .8, 'left'), p('upper', .75, 'right'), nap(1.9, 3), p('hook', .65)], [p('straight', .75, 'right'), p('straight', .7, 'left'), nap(1.9, 3), p('hook', .65)]],
  },
  express: { // runs like a train: the first cars come quickly, and the last one is always late
    title: 'MISS CONNECTION', line: 'MIND THE GAP!', rage: 'NOW I AM STEAMING!', boss: true, hp: 55, dizzyAt: 19, dizzyFor: 2.4, gap: [1, 1],
    counter: { kind: 'hook', fake: 'straight', often: 1.1 }, // one goes by, the next one is yours
    guard: { face: .6, wits: 5, moves: { high: 4 }, eye: { upper: 0, jab: 1.5 } }, // looks straight down the line, and never sees an uppercut coming from below
    combos: [ // on the rails, and then you wait
      c('CLICKETY CLACK', 'sL .6 sR .9 sL .6 sR 2.1 hL', '0 4 0 4 12'), // wheels over the joints of the rails... brakes
      c('DELAYED AGAIN', 'oR .6 oL 2.4 uR', '7 3 0'), // bing-bong... we are sorry to announce
      c('FULL STEAM AHEAD', 'hL 1.2 oR .9 oL .75 oR .6 oL 1.9 hR', '0 2 4 5 7 12'), // chuff, chuff, chuff-chuff... TOOOT
    ],
    moves: [[p('straight', .68, 'left'), p('straight', .66, 'right'), p('overhead', 1.4, 'left')], [p('hook', .72, 'right'), p('hook', .7, 'left'), p('upper', 1.35, 'right')], [p('overhead', .75, 'right'), p('straight', .66, 'right'), p('hook', 1.4, 'left')], [p('straight', .7), p('hook', 1.35)], [p('upper', .75, 'left'), p('straight', .66, 'right'), p('straight', .66, 'left'), p('overhead', 1.4, 'right')]],
  },
  champ: { // the boss: a bit of everything, and angrier below half
    title: 'THE GRAND CHAMP', line: 'BOW TO THE BELT!', boss: true, hp: 58, dizzyAt: 20, dizzyFor: 2.4, gap: [.7, 1.1],
    counter: { kind: 'overhead', often: 1.2 },
    guard: { face: .7, wits: 3, hold: 6, rest: 1, moves: { high: 3, low: 2 }, eye: { body: .3 } }, // guards his crown like nobody else, and cannot believe that anybody would hit a king in the belly
    combos: [ // a royal parade, with a trick up its sleeve
      c('ROYAL DECREE', 'uL 1.2 hR .6 oR .6 hL 1.2 oR', '0 0 4 7 12'), // TA, ta-ta-TA, TAA
      c('CROWN JEWELS', 'oL .6 oR .6 hL 1.2 oR 1.2 hR 1.2 oL', '0 4 7 12 7 0'), // quick quick, slow, slow, slow
      c('OFF WITH HIS HAT', 'oR .9 ?hR .9 hL .6 oR .6 oL .6 hR', '12 11 7 5 3 0'), // the trick, and then the axe
    ],
    moves: [[p('straight', .75, 'left'), p('straight', .7, 'right'), p('upper', .75)], [fake('hook'), p('straight', .75)], [p('hook', .75, 'left'), p('hook', .7, 'right'), p('overhead', .8)], [p('overhead', .85)], [fake('overhead', 'right'), p('upper', .75, 'left'), p('hook', .75, 'right')], [p('upper', .8)]],
  },
};
