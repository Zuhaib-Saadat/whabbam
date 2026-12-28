# Whabbam!

A 3D arcade boxing game for phones, played with taps, swipes and tilting the phone. Plain JavaScript and three.js, with no build step.

**Play it: https://zuhaib-saadat.github.io/whabbam/** (the old address, `/slip-slam/`, forwards here; the small repository `slip-slam` does that)

Three modes, eleven wacky boxers (a kangaroo among them), a gym to learn in, and a scoreboard for each mode:

- **Gauntlet**: boxers in a random order, a boss every fifth round, five hearts for the whole run.
- **Title Ladder**: every boxer in order, full hearts each time. No hits taken earns three stars, one or two hits earn two. Your ladder score is the sum of your best fights.
- **60-Second Rush**: no hearts, only time. Being hit costs 3 seconds, a knockout wins 5 (10 for the boss), getting through an opponent's combo or breaking it wins 3.

**Locker room**: change your boxer's size, skin, hair, eyes, lashes, brows, make-up, hat, face, outfit, gloves, corner kit, back, hit sparks and victory dance. **My designs** keeps up to twelve looks under a name, to change into with one tap, and Reset brings back the look everybody starts with.
Fights pay coins, each ladder boxer hands over something of his own when you beat him, and trophies unlock the rest. Three goals a day pay extra. About every fifth fight a present waits on the fight page: a mystery outfit for one fight, partly made of things you do not own yet. It is free and waits as long as you like.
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

When he covers his face, hit low; when he covers his belly, hit high. Every 4 clean hits or dodges in a row raise the multiplier, up to x10.
Getting hit resets it. A dodge at the last moment is perfect: time slows and your next punches count double.

## The moves

All of these are about timing, so hammering the screen does not bring them out. Points are worth the multiplier, like everything else.

| Move | How | What it does | Points |
|---|---|---|---|
| **Gut Buster** | down, down, tap, down: two body blows, a jab and another body blow on the beat, about half a second apart (.38 to .66 s). After the first two he covers his belly, and the jab brings his hands back up | keeps a high guard open and stuns him for 2.8 s, but does not stop a combo of his | 800 |
| **One-Two-Boom** | jab with one hand, jab with the other, then an uppercut, all on the same beat | keeps a low guard open and stuns him for 2.2 s | 600 |
| **Turnaround** | slip a punch to the left or right, then within .55 s hook the way your body is already turning (slip left, swipe left) | a spinning backhand that stuns him for 2.6 s | 800 |
| **WHABBAM!** | duck a punch at the very last moment, then swipe up within .6 s | sends him flying, ready to be juggled, and is the only thing that breaks a combo of his. Dodging one of his counters earns one too (see below) | 800 |
| **Juggling** | hit him again as he comes back down, with any punch, up to four times | every hit throws him up again, the fourth slams him into the mat. Too early and he drops, too late and he lands. The right moment gets shorter with every hit: .29, .22, .16 and then .13 s | 500, 700, 1000, 2000 |

After a Gut Buster or a One-Two-Boom he is ready for them for 6 seconds: another one still hurts him, but does not stun him and is worth less.
A hook or uppercut that sets off a moment before the dodge is certain still counts, so there is no need to wait for the word on the screen.

## Their counters

Now and then a boxer catches your punch, shouts GOTCHA! and sends one straight back. It comes with the usual arrow and the usual warning. Dodge it, and whatever you hit him with in the next .7 s is a WHABBAM!, no perfect timing needed.
Everybody has a favourite: Chef Meatball a hook, Jabaroo Jack a kick, and Marvo shows a fake one first. It happens every 20 to 40 seconds, sooner if you keep throwing the same punch, go wide while tired, or hit his guard three times;
never during a combo, never twice within 7 s, and not for at least 5 s after you have been hit. The first three boxers hardly ever do it, and whoever keeps getting caught is left alone for longer.

**Seeing stars.** If his counter hits you, you are dizzy for 5 seconds. Punches then cost twice the breath, resting brings none back, and the next hit is the last one, however many hearts are left. So dodge until your head is clear.
He plays fair meanwhile: no combos, no catching, and the usual arrows. Extra hearts (see below) take that hit for you, and in the 60-Second Rush it costs 10 seconds instead.

## Hearts

There are five. **Pumped:** every three opponents beaten in a row bring two extra hearts for the next one. They go first, never heal, and are gone when he is beaten; he does not count towards the next streak.
In the Title Ladder the streak goes from fight to fight and ends with a defeat.

## Getting tired

The blue bar with the little face, on top of the special meter, is your breath. An uppercut costs 17%, a hook 14%, a body blow 12%, a jab 11%; nothing while he is helpless or in the air.
It starts coming back .7 s after your last punch and is full again after about 7 s. A dodge gives back 4%, a timed move 12%, a perfect dodge 14%, and a normal hit brings it up to 70%.

- **Below 30%** your punches take longer, by up to a third.
- **Below 15%** they can also go wide, up to 4 in 10. A miss scores nothing but keeps your streak.

The moves above, juggling and the specials never miss and never slow down, and neither does a punch that carries one on.

## Their combos

Every boxer has three combos of their own, each with its own rhythm. Now and then he shouts the name of one, and from then on every punch lands on a fixed moment, feints included, so a combo can be learned like a tune.
Until it is over he is in his rhythm: punches still score, but do only half the harm and cannot stun him or knock him out, and a slip gives no Turnaround before the last punch. There are two ways out:

- **Dance through it.** Dodge every punch: 200 points for each of them, and he is worn out for 2.3 s, in which every hit is a counter.
- **Break it.** Only a WHABBAM! does that. A special stops him for a moment, but then he starts the same combo over.

In the 60-Second Rush either of them adds 3 seconds. The combos get faster with the rounds and with your streak, but always keep their shape.
The kicks of Jabaroo Jack, the kangaroo, have to be slipped to the left or right; ducking does not help.

**The gym** is under PICK A FIGHT: eight lessons in one path, four for staying on your feet (breath, paying back a counter, seeing stars, being pumped) and four big moves, and sparring against every combo of the boxers you have met, without losing hearts.
After a lost fight it offers the lesson for what went wrong, or else the combo that hit you last. On the main menu your boxer gives small tips: tap one for the next, or SHOW ME for the lesson.

## Help from the corner

Every 10 in a row the corner man throws something in: a heart if you are hurt (at most one every 3 opponents), otherwise a power:
Iron Gloves (double damage), Fire Fists (through guards), Quick Eyes (he slows down) or Golden Gloves (double points).
The special meter fills by itself and faster with good moves. Haymaker hits hardest, Rocket leaves him dizzy, Hurricane adds eight to the streak.

## For whoever works on it

- `npm start` serves the game on 127.0.0.1:8091 with the shared high scores (`PORT` and `SCORES` change where). `npm test` checks the rules, controls, combos, lessons and scores, runs a bot that proves every attack and every counter can be avoided with human reactions, and lets simulated players of every level fight to see that the game stays as hard as it was (`test/balance.mjs`).
- Add `?debug` to the address for the frame rate and tilt numbers, or `?foe=magic` to practise against one boxer (names are in `foes.js`). Neither sends a score.
- `scores.mjs` keeps each player's best per mode in `data/scores.json` (not in git). The published page reaches it through the address in `public/src/net.js`.
- `public/faces/` holds the portraits, which are pictures of the game's own 3D models. So is the glove in `icon.png`.
- The picture gets slightly softer by itself on phones that cannot keep up. Settings has an option for less shaking and flashing.
- Every push to `main` publishes `public/` to GitHub Pages. Tilt needs HTTPS, so it works on the published page but not over plain HTTP.
- What the browser remembers is stored under names that start with `slipslam.`, from before the game was renamed. Changing that would wipe everybody's progress.

The files in `public/src/`:

| File | What is in it |
|---|---|
| `main.js` | starts everything, draws, and turns what the rules report into pictures and sound |
| `sim.js` | the rules, and nothing but the rules |
| `foes.js` | the opponents as data: attacks, counters, combos and their rhythm |
| `modes.js` | the game modes |
| `fighter.js` | how a boxer stands, punches and gets hit; `motion.js` has the small sums it shares with the files below |
| `ground.js` | Gut Buster, One-Two-Boom and Turnaround: how they look |
| `air.js` | WHABBAM! and juggling: flying, falling, and the camera that follows |
| `calls.js` | the opponents' combos: how each boxer announces one, and being worn out |
| `breath.js` | getting tired: the bar, the sweat, the panting, a punch that goes wide |
| `counters.js` | the opponents' counters: how a punch is caught and comes back |
| `hearts.js` | the hearts at the top, being pumped, seeing stars |
| `roo.js` | the kangaroo's hop and his kick |
| `bubbles.js` | the comic words. WHABBAM! is kept for the launcher and nothing else |
| `gym.js` | the gym: the lessons and the sparring |
| `tutorial.js` | what happens in each lesson |
| `tips.js` | the tips your boxer gives on the main menu: what they say, which comes next, the bubble |
| `present.js` | the mystery outfit: when a present comes, what is in it, the box and its pages |
| `brand.js` | the name, the logo and how it comes in |
| `stage.js` | the show behind the menu |
| `hud.js`, `fx.js`, `audio.js`, `arena.js` | the display, the sparks, the sounds, the ring and the crowd |
| `designs.js` | saved looks: keeping them, and their page in the locker room |
| `salon.js` | how the newer hair, hats, eyes and make-up are built |
| `casts.js`, `look.js`, `wardrobe.js`, `locker.js` | the boxers' looks, the wardrobe as data, how each item is built, the locker room |
| `club.js`, `net.js` | coins, goals and trophies; the shared scores |
| `gestures.js`, `tilt.js` | the controls |
| `toy.js`, `icons.js` | simple shapes with dark outlines; the small drawings on the buttons |
