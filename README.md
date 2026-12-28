# Slip Slam

A 3D arcade boxing game for phones, played with taps, swipes and tilting the phone. Plain JavaScript and three.js, with no build step.

**Play it: https://zuhaib-saadat.github.io/slip-slam/**

Three modes, ten wacky boxers, and a scoreboard for each mode:

- **Gauntlet**: boxers in a random order, a boss every fifth round, five hearts for the whole run.
- **Title Ladder**: ten fights in order, full hearts each time. No hits taken earns three stars, one or two hits earn two. Your ladder score is the sum of your best fights.
- **60-Second Rush**: no hearts, only time. Being hit costs 3 seconds, a knockout wins 5 (10 for the boss).

**Locker room**: change your boxer's height, build, skin, hair, hat, face, outfit, gloves, back, hit sparks and victory dance. Fights pay coins, each ladder boxer hands over something of his own when you beat him,
and trophies unlock the rest. Three goals a day pay extra. None of it changes how you fight, and nothing costs real money. Everything is kept in the browser, so clearing its data clears the wardrobe too.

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

Every 10 in a row the corner man throws something in: a heart if you are hurt (at most one every 3 opponents), otherwise a power:
Iron Gloves (double damage), Fire Fists (through guards), Quick Eyes (he slows down) or Golden Gloves (double points).
The special meter fills by itself and faster with good moves. Haymaker hits hardest, Rocket leaves him dizzy, Hurricane adds eight to the streak.

- `npm start` serves the game on 127.0.0.1:8091 with the shared high scores (`PORT` and `SCORES` change where). `npm test` checks the rules, controls, lesson and scores, and runs a bot that proves every attack can be avoided with human reactions.
- Add `?debug` to the address for the frame rate and tilt numbers, or `?foe=magic` to practise against one boxer (names are in `foes.js`). Neither sends a score.
- `scores.mjs` keeps each player's best per mode in `data/scores.json` (not in git). The published page reaches it through the address in `public/src/net.js`.
- `public/src/sim.js` holds the rules, `foes.js` the opponents, `modes.js` the game modes, `tutorial.js` the lesson, `look.js` the wardrobe as data, `wardrobe.js` how each item is built, `club.js` coins, goals and trophies, `locker.js` the locker room, `stage.js` the show behind the menu, `gestures.js` and `tilt.js` the controls, `casts.js` the looks, `fighter.js` the movement.
- `public/faces/` holds the portraits, which are pictures of the game's own 3D models.
- The picture gets slightly softer by itself on phones that cannot keep up. Settings has an option for less shaking and flashing.
- Every push to `main` publishes `public/` to GitHub Pages. Tilt needs HTTPS, so it works on the published page but not over plain HTTP.
