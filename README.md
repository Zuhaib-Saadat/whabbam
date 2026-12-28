# Slip Slam

A 3D arcade boxing game for phones, played with taps, swipes and tilting the phone. Plain JavaScript and three.js, with no build step.
**This is the first version, made to test how it feels:** one opponent who comes back tougher every round.

| Action | Phone | Keyboard |
|---|---|---|
| Jab | tap left or right | A / D |
| Uppercut | swipe up | W |
| Hook | swipe sideways | Q / E |
| Body blow | swipe down | S |
| Slip | tilt left or right | Left / Right |
| Duck | tip the top of the phone forward | Down |

When he covers his face, hit low; when he covers his belly, hit high. Every 4 clean hits or dodges in a row raise the multiplier, up to x10.
Getting hit resets it. A dodge at the last moment is perfect: time slows and your next punches count double.

- `npm start` serves the game on 127.0.0.1:8091 (`PORT` changes it). `npm test` checks the rules, gestures and tilt, and runs a bot that proves every attack can be avoided with human reactions.
- Add `?debug` to the address for the frame rate and tilt numbers.
- `public/src/sim.js` holds the rules, `foes.js` the opponents, `gestures.js` and `tilt.js` the controls, `casts.js` the looks, `fighter.js` the movement.
- Every push to `main` publishes `public/` to GitHub Pages. Tilt needs HTTPS, so it works on the published page but not over plain HTTP.
