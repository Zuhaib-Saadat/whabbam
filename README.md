# Whabbam!

A 3D arcade boxing game for phones, played with taps, swipes and tilting the phone. Plain JavaScript and three.js, with no build step.

**Play it: https://zuhaib-saadat.github.io/whabbam/** (the old address, `/slip-slam/`, forwards here; the small repository `slip-slam` does that)

Three modes, fourteen wacky boxers (a kangaroo among them), tutorials to learn from, a gym to work out in, and a scoreboard for each mode:

- **Gauntlet**: boxers in a random order, a boss every fifth round, five hearts for the whole run. Lady Landfill, Tidal Dave and Miss Connection take turns, and the Grand Champ comes when you have met all three. Each keeps to one rule: Lady Landfill throws everything back in the opposite order, Tidal Dave lies down after two waves and always wakes with a hook, and Miss Connection's last car is always late.
- **Title Ladder**: every boxer in order, full hearts each time. No hits taken earns three stars, one or two hits earn two. Your ladder score is the sum of your best fights.
- **60-Second Rush**: no hearts, only time. Being hit costs 3 seconds, a knockout wins 5 (10 for the boss), getting through an opponent's combo or breaking it wins 3.

**Belts**: there are five. The Title Ladder is the first; the Street, Teacup, Boss and Long Belt open by winning, never by paying. Each is a short ladder with its own twist, pays coins once and can be worn. Every belt tells a small comic story: before the first fight, a panel between fights, and an ending. One tap skips it, and it can be read again on the page of the belt.

**Places**: fights happen in the ring and in seven street places, from a back alley to the beach. In the Title Ladder every boxer waits at home, in the Gauntlet each boss is somewhere new, and the Rush takes one at random. *Arena* under PICK A FIGHT lets you choose one for every fight; it is only scenery.

**Locker room**: change your boxer's size, skin, hair, beard, moustache (any of them goes with any beard), eyes, lashes, brows, make-up, marks, hat, face, outfit, trousers, gloves, corner kit, back, hit sparks and victory dance. **My designs** keeps up to twelve looks under a name, to change into with one tap, has fourteen ready-made ones to start from, and Reset brings back the look everybody starts with.
Fights pay coins, each ladder boxer hands over something of his own when you beat him, and trophies unlock the rest. Four goals a day pay extra: an easy one, a medium one, a hard one and one for the tutorials. About every fifth fight a present waits on the fight page: a mystery outfit for one fight, partly made of things you do not own yet. It is free and waits as long as you like.
**Levels**: fights, goals, new stars, belts, trophies, tutorials and the gym all give XP (table in `levels.js`). A fight pays mostly for the time spent boxing, so every mode is worth about the same for a minute; practising in the tutorials what is known already counts five times a day. A new level brings 50 coins, and about every second one something to wear that cannot be bought, up to level 50 (the levels go on after it). No reward wins a fight: the gloves among them are no better than the shop's. Whoever played before levels existed starts with up to level 12. Nothing is lost by staying away, and levels stay on the phone: they are never sent. The badge in the menu shows the level, what was earned last and what comes next; today's goals and the trophies are under *Goals*.

**Skill points** come only from what has to be mastered: a perfect dodge gives 1, a counter paid back 2, a GUT BUSTER, ONE-TWO-BOOM, Turnaround or WHABBAM! 3, all four hits on a boxer in the air 5 (`SKILL` in `levels.js`). Five of them are worth 1 XP, at most a third of what the fight itself brings. Once the four goals of the day are done they count double, up to half. They are no score and buy nothing, and neither lessons nor the exercises in the gym give any. The result page shows them, the page about the level has the total.

Under **Type** he can be a human, a skeleton, a zombie, an alien, a robot or a beast, each with skin colours and details of its own. Types only change looks. What does not fit one of them (earrings without ears, a beard on a snout) is hidden and comes back with the next type it fits; the dice and the mystery outfit never change the type. Everybody has the same neutral body: shoulders as wide as the hips, and never bare. What makes a boxer look one way or another is what you put on. Trousers go with every outfit that has none of its own; suits and dresses keep theirs. Dumbbells are held in a real hand of the boxer's skin colour.
Size and clothes never change a fight. Gloves have an accuracy and a speed from 1 to 4, and one thing from the corner kit comes along (more breath, faster rest, better dodges or fewer misses). They only help when you are tired: with breath left, all gloves are equal.
Nothing costs real money. Everything is kept in the browser, so clearing its data clears the wardrobe too.

## Controls

| Action | Phone | Keyboard |
|---|---|---|
| Jab | tap left or right | A / D |
| Uppercut | swipe up | W |
| Hook | swipe sideways | Q / E |
| Body blow | swipe down | S |
| Slip | tilt left or right | Left / Right |
| Duck | tip the top of the phone forward | Down |
| Special (full meter) | hold until the glove glows, then let go, swipe up or swipe sideways | hold Space, then let go, W or Q |

When he covers his face, hit low; when he covers his belly, hit high.
Two taps in a row count in full; after that they are worth little until you mix in anything else. Boxers notice when you repeat yourself and cover that spot for a while, so watch the gloves and hit where they are not.
Every boxer defends himself in his own way, and each has one weakness to find out: Disco changes his guard on the beat, Marvo's first guard is a trick, Nana reads everything and forgets it at once.
Every 4 clean hits or dodges in a row raise the multiplier, up to x10.
Getting hit resets it. A dodge at the last moment is perfect: time slows and your next punches count double.

While he is sending a punch, a swipe that starts just above the bottom strip is a dodge too.

## The moves

All of these are about timing, so hammering the screen does not bring them out. Points are worth the multiplier, like everything else.

| Move | How | What it does | Points |
|---|---|---|---|
| **Gut Buster** | down, down, tap, down: two body blows, a jab and another body blow on the beat, about half a second apart (.4 to .64 s), after a short pause. After the first two he covers his belly, and the jab brings his hands back up | keeps a high guard open and stuns him for 2.8 s, but does not stop a combo of his | 800 |
| **One-Two-Boom** | jab with one hand, jab with the other, then an uppercut, all on the same beat | keeps a low guard open and stuns him for 2.2 s | 600 |
| **Turnaround** | slip a punch to the left or right **at the very last moment**, then within .55 s hook the way your body is already turning (slip left, swipe left) | a spinning backhand that stuns him for 2.6 s | 800 |
| **WHABBAM!** | duck a punch at the very last moment, then swipe up within .6 s | sends him flying, ready to be juggled, and is the only thing that breaks a combo of his. Dodging one of his counters earns one too (see below) | 800 |
| **Juggling** | hit him again as he comes back down, with any punch, up to four times | every hit throws him up again, the fourth slams him into the mat. Too early and he drops, too late and he lands. The right moment, blue on the bar, is somewhere else every time and gets shorter with every hit: .22, .14, .09 and then .065 s. Three dots count you in; the middle of the range is the fourth beat | 500, 700, 1000, 2000 |

After a Gut Buster or a One-Two-Boom he is ready for them for 6 seconds: another one still hurts him, but does not stun him and is worth less.
A hook or uppercut that sets off up to .14 s before the dodge is certain still counts, so there is no need to wait for the word on the screen.
A row only begins after a short pause of .58 s, so tapping along never sets one off halfway. On a phone, a punch at a boxer in the air counts when your finger lands, and every one of them is a jab.

## Their counters

Now and then a boxer sees your punch coming, gets out of its way and shouts GOTCHA! Your own punch pulls you off balance: until you have caught yourself you cannot punch, only dodge, and he sends one straight back. It comes with the usual arrow and the usual warning. Dodge it, and whatever you hit him with in the next .7 s is a WHABBAM!, no perfect timing needed.
Everybody has a favourite: Chef Meatball a hook, Jabaroo Jack a kick, and Marvo shows a fake one first. It happens every 20 to 40 seconds, sooner if you keep throwing the same punch, go wide while tired, or hit his guard three times;
never during a combo, never twice within 7 s, and not for at least 5 s after you have been hit. The first three boxers hardly ever do it, and whoever keeps getting hit by them is left alone for longer.

**Seeing stars.** If his counter hits you, you are dizzy for 5 seconds. Punches then cost twice the breath, resting brings none back, and the next hit is the last one, however many hearts are left. No big move works meanwhile, not even after a perfect dodge: no combos, no Turnaround, no WHABBAM! and no specials. So dodge until your head is clear.
He plays fair meanwhile: no combos, no evading, and the usual arrows. Extra hearts (see below) take that hit for you, and in the 60-Second Rush it costs 10 seconds instead.

## Hearts

There are five. **Pumped:** every three opponents beaten in a row bring two extra hearts for the next one. They go first, never heal, and are gone when he is beaten; he does not count towards the next streak.
In the Title Ladder the streak goes from fight to fight and ends with a defeat.

## Getting tired

The blue bar with the little face, on top of the special meter, is your breath. An uppercut costs 17%, a hook 14%, a body blow 12%, a jab 11%; nothing while he is helpless or in the air.
It starts coming back .7 s after your last punch and is full again after about 7 s. A dodge gives back 5%, a timed move 12%, a perfect dodge 14%, and a normal hit brings it up to 70%. **A special costs a lot of it:** Rocket 30%, Haymaker 35%, Hurricane 40%. With less than that it works all the same and leaves you empty. While you wind up, the bar shows what it may take.

- **Below 35%** the bar is red: punches take longer and go wide, the more the emptier it is. With 20% left about 1 in 4 misses and all are a quarter slower, with nothing left it is almost every second one, and they are slower by nearly half. That holds from the ninth boxer on; against the first one it is a fifth of it, and it grows from boxer to boxer. A miss scores nothing but keeps your streak, and he cannot use it.
- **With nothing left, a miss is dangerous:** your own punch whirls you round, for 1.1 s you cannot punch, and from the fourth boxer on he hits back at once. That cannot be dodged and costs a heart (3 seconds in the 60-Second Rush). Then you have 45% of your breath again and are dizzy for 3 seconds: stars, and the music wobbles. While you are dizzy it does not happen again. On your last heart his punch comes with an arrow and can be dodged, so a miss alone never ends a fight. It does not happen during his combos, while you are seeing stars, or in the tutorials.
- **Dodging** is always as quick as ever.

The moves above, juggling and the specials never miss and never slow down, and neither does a punch that carries one on.

## Their combos

Every boxer has three combos of their own, each with its own rhythm. Now and then he shouts the name of one, and from then on every punch lands on a fixed moment, feints included, so a combo can be learned like a tune.
Until it is over he is in his rhythm: punches still score, but do only half the harm and cannot stun him or knock him out, and a slip gives no Turnaround before the last punch. There are two ways out:

- **Dance through it.** Dodge every punch: 200 points for each of them, and he is worn out for 2.3 s, in which every hit is a counter.
- **Break it.** Only a WHABBAM! does that. A special stops him for a moment, but then he starts the same combo over.

A punch that hits you does not end it. You stagger, and until you have dodged one of his punches you can do nothing but dodge. The first two hits of a combo cost a heart each (3 seconds in the 60-Second Rush), further ones only the streak, and he is not worn out at the end. In the tutorials a hit still stops him, so that you can read what went wrong.

As long as one goes on, a small "Enemy Combo!" stands next to its name. The unnamed rows of punches in between do not count as combos: those a Turnaround does end.

In the 60-Second Rush either of them adds 3 seconds. The combos get faster with the rounds and with your streak, but always keep their shape.
The kicks of Jabaroo Jack, the kangaroo, have to be slipped to the left or right; ducking does not help.

**Tutorials** are on the main menu, with a *!* when a lesson would help: eight lessons in one path, four for staying on your feet (breath, paying back a counter, seeing stars, being pumped) and four big moves, and sparring against every combo of the boxers you have met, without losing hearts. Bosses join the sparring once you have met them.
After a lost fight the game offers the lesson for what went wrong, or else the combo that hit you last. On the main menu your boxer gives small tips: tap one for the next, or SHOW ME for the lesson.
In a lesson a move only counts when you really did it. After two misses the lesson helps with slow motion or beeps, then you do it without.

## The gym

Short exercises for in between, each about half a minute. A round costs 30 coins, and whoever gets to the end has 12, 16 or 20 XP, depending on how well it went. **The third mistake ends the round**: start again, and pay again. Once finished, that exercise brings no XP for eight hours, but it can be played as often as you like, for nothing and for fun. The coins are taken at START and come back if you stop during 3-2-1, or if a phone call gets in the way. There is no score, no list, no reminder and nothing is sent.

- **Jump rope**: tap when the rope comes down to his feet; the ring on the floor closes at the right moment. Every hop plays the next note of *Pop Goes the Weasel*, and at the POP he jumps high and the rope goes round twice. The second verse is faster, and now and then the rope waits up there to tease you.
- **Heavy bag**: a spot lights up and says which punch it wants: tap, swipe up, down, left or right, as in a fight. The rows get longer and faster, and in the end the bag comes flying back for an uppercut.
- **Reaction time**: two alarm clocks are asleep. Tap the side of the one that rings, as fast as you can. A cactus is not to be touched, and in the end both of them ring.
- **Speed bag**: tap the side the ball swings to, once a beat, when the ring has closed. It mostly goes left, right, left, but now and then it comes back to the same side. Every hit plays the next note of the *Can-Can* (Offenbach, 1858), the second verse is faster, and in the end the ball tears itself off.
- **Weights**: tap as fast as you can, with one thumb or two (A and D on a keyboard), and he pulls. Every tap brings the bar higher, it sinks all the time, and it has to be at his shoulders before his strength is gone. Then a hand runs across the scale: one tap in the green, and he pushes it up. Seven lifts, and what hangs on the bar gets sillier and heavier: plates and tyres take about 3 and 4 taps a second, cheese 5, melons 5½, the bathtubs 6. Too slow is a mistake; a push beside the green is not, it only wobbles and is worth half.
- **Cardio**: a treadmill with a hatch from which things come. Swipe up to jump over the ducks, down to duck under the washing, to the side to get out of the way of the ball. The first ones carry an arrow. Too early does not work, he is back before they are there.

A mistake is a stumble over the rope (hammering on the screen is one too), the wrong punch or none in time, the wrong side, a tap too early, the cactus, a weight he cannot get up, or running into something. Two with the same spot or the same clock count as one.

What counts is the moment of the touch, not of the picture after it. `npm test` lets clumsy, average and good players play each exercise 400 times. To the end get 0, 73 and 100 % of them with the rope, 53, 83 and 100 % with the bag, 57, 96 and 100 % with the clocks, 1, 81 and 99 % with the speed bag, 69, 99 and 100 % with the weights, 15, 85 and 100 % with cardio. Of those, most of the average ones get 16 XP and most of the good ones 20.
To add an exercise: a class with its rules and a line in `workouts.js`, a file that shows it like `rope.js`, its line with picture and instructions in `gympage.js` (`way` there says what a finger does: tap, side, punch, swipe or mash), its sounds in `gymsound.js`.

## Help from the corner

Every 10 in a row the corner man throws something in: a heart if you are hurt (at most one every 3 opponents), otherwise a power:
Iron Gloves (double damage), Fire Fists (through guards), Quick Eyes (he slows down) or Golden Gloves (double points).
The special meter fills only with punches that land: more with the big ones and with combos. A dodge counts too, but comes in with your next hit. Haymaker hits hardest, Rocket leaves him dizzy, Hurricane adds eight to the streak.

## Join in

Want to add something? Open the repository with Claude Code: it reads [CLAUDE.md](CLAUDE.md) and knows how to work on a branch of its own. By hand it is the same: a branch `feature/<name>`, `npm test`, `npm run report`, then a pull request. A few minutes later a comment brings a link to play your version and a list of what it changes. All open versions are at https://zuhaib-saadat.github.io/whabbam/try/. The owner plays it before it goes into the real game. Test versions keep their own progress and never send a score.

## For whoever works on it

- `npm start` serves the game on 127.0.0.1:8091 with the shared high scores (`PORT` and `SCORES` change where). `npm test` checks the rules, controls, combos, lessons and scores, runs a bot that proves every attack and every counter can be avoided with human reactions, and lets simulated players of every level fight to see that the game stays as hard as it was (`test/balance.mjs`).
- Add `?debug` to the address for the frame rate and tilt numbers, or `?foe=magic` to practise against one boxer (names are in `foes.js`). Neither sends a score.
- `scores.mjs` keeps each player's best per mode in `data/scores.json` (not in git). The published page reaches it through the address in `public/src/net.js`.
- The game counts which places are fought in: totals per week for each place and mode (picked or by chance, finished or left, played again), without names, ids or addresses. The switch is in the settings. Test versions and practice send nothing. `npm run places` shows the owner the totals from `data/places.json` (not in git) and what they suggest; `tallies.mjs` keeps them.
- To add a place, copy a file in `public/src/places/`, change its id, name, colours, light, `boxers` (who is at home there) and `build(k)`, and add it to the list in `places.js`. `?place=yourid` always fights there. `node test/arenas.mjs` checks draw calls, triangles, homes and that nothing blocks the view. The picture for the chooser makes itself.
- To add a boxer: besides his looks, `guard` in `foes.js` is his way of defending himself (the numbers are explained in `guard.js`), and `ACT` in `counters.js` is how he evades.
- `public/faces/` holds the portraits, which are pictures of the game's own 3D models. So is the glove in `icon.png`.
- The picture gets slightly softer by itself on phones that cannot keep up. Settings has an option for less shaking and flashing, and one that takes away the words that say what to do in a fight ("Enemy Combo!", DUCK!, UPPERCUT!, HIT LOW! and so on). The arrows, the rhythm strip and the timing bar always stay, and so do the words in lessons.
- Every push to `main` publishes `public/` to GitHub Pages, and every open pull request under `/try/<number>/`. Tilt needs HTTPS, so it works on the published page but not over plain HTTP.
- What the browser remembers is stored under names that start with `slipslam.`, from before the game was renamed. Changing that would wipe everybody's progress.

The files in `public/src/`:

| File | What is in it |
|---|---|
| `main.js` | starts everything, draws, and turns what the rules report into pictures and sound |
| `sim.js` | the rules, and nothing but the rules |
| `guard.js` | how a boxer defends himself, and what a tap is worth |
| `foes.js` | the opponents as data: attacks, counters, guards, combos and their rhythm |
| `modes.js` | the game modes |
| `belts.js`, `stories.js`, `beltpages.js` | the belts as data, what is open and won; their stories as data; the pages and comic panels |
| `bosses.js`, `bosscasts.js` | the three Gauntlet bosses: how they announce, evade and get angry; how they look |
| `fighter.js` | how a boxer stands, punches and gets hit; `motion.js` has the small sums it shares with the files below |
| `ground.js` | Gut Buster, One-Two-Boom and Turnaround: how they look |
| `air.js` | WHABBAM! and juggling: flying, falling, and the camera that follows |
| `calls.js` | the opponents' combos: how each boxer announces one, and being worn out |
| `breath.js`, `giddy.js` | getting tired: the bar, the sweat, the panting, a punch that goes wide; a miss with nothing left, and being dizzy |
| `counters.js` | the opponents' counters: how each of them evades a punch, how you stumble past him, and what comes back |
| `stagger.js` | staggering after a hit in the middle of a combo |
| `hearts.js` | the hearts at the top, being pumped, seeing stars |
| `roo.js` | the kangaroo's hop and his kick |
| `bubbles.js` | the comic words. WHABBAM! is kept for the launcher and nothing else |
| `gym.js` | Tutorials: the lessons and the sparring (called the gym until there was a real one, hence the name) |
| `tutorial.js` | what happens in each lesson |
| `gympage.js`, `workouts.js`, `gymsound.js` | the gym: its page and the way through an exercise; the rules of the exercises, and nothing but the rules; their sounds |
| `rope.js`, `bag.js`, `clocks.js` | how the jump rope, the heavy bag and the reaction time look |
| `speedbag.js`, `weights.js`, `treadmill.js`, `gymkit.js` | how the speed bag, the weights and cardio look; what those three share |
| `tips.js` | the tips your boxer gives on the main menu: what they say, which comes next, the bubble |
| `present.js` | the mystery outfit: when a present comes, what is in it, the box and its pages |
| `brand.js` | the name, the logo and how it comes in |
| `stage.js` | the show behind the menu |
| `hud.js`, `fx.js`, `audio.js`, `sound.js` | the display, the sparks, the sounds, and the player's choice of how loud they are |
| `places.js`, `places/`, `arena.js` | where a fight is: the choice and the curtain; one file per place, `kit.js` to build them; what lights them and throws them away |
| `counting.js` | the one message per fight for the totals of places |
| `trial.js` | makes test versions harmless: own progress, no scores sent |
| `designs.js` | saved looks: keeping them, and their page in the locker room |
| `salon.js` | how the newer hair, hats, eyes and make-up are built, and `SIT`: how far a hat moves so that it sits on a certain hairstyle and not in it (`test/hats.mjs` measures it) |
| `barber.js`, `tailor.js` | short hair, beards, tougher eyes and brows, scars, caps; the newer outfits |
| `casts.js`, `look.js`, `wardrobe.js`, `locker.js` | the boxers' looks, the wardrobe as data, how each item is built, the locker room |
| `kinds.js`, `heads.js` | the types (human, skeleton, zombie, alien, robot, beast): what fits whom, and how their heads and tails are built |
| `levels.js`, `levelpages.js`, `prizes.js` | XP, how long a level takes and what is in it; the badge, the bar, the page about the level and the Goals page; the things that come with a level |
| `threads.js`, `fists.js` | the newer outfits and the trousers; dumbbells, paws and claws |
| `hints.js` | "Enemy Combo!", and the switch for the words that say what to do |
| `endpage.js` | the page after a fight: the buttons always on the screen, the rest as tight as the phone needs |
| `club.js`, `net.js` | coins, goals and trophies; the shared scores |
| `gestures.js`, `tilt.js` | the controls |
| `toy.js`, `icons.js` | simple shapes with dark outlines; the small drawings on the buttons |
