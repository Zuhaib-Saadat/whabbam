// What is told on the way to every belt, as data. How it is drawn is in beltpages.js.
// A panel is [place, caption, 'who: what they say', and perhaps a second one who answers]. who is a boxer from foes.js, or you.
//   intro: before the first fight. between: one for every fight after that, in the same order. end: when the belt is won; in its last panel you are wearing it.
// Keep it short (test/belts.mjs counts): a caption has up to 60 letters, a sentence up to 48, or 30 when two of them talk. Jokes come from jobs and hobbies.
export const STORIES = {
  title: {
    intro: [['ring', 'The Grand Champ never takes the belt off.', 'champ: Not in bed. Not in the bath.'], ['market', 'Ten boxers want it. They have queued for years.', 'chef: I brought snacks for the queue!'], ['alley', 'And right at the end of the queue: you.', 'you: Excuse me. Can I go first?']],
    between: [['beach', '', 'snooze: I was first in the queue. Then I fell asleep.'], ['alley', '', 'disco: I do not stand in line. I DANCE in line.'], ['yard', '', 'lumber: I cut the queue. With my axe.'], ['court', '', 'nana: I knitted while I waited. A scarf for a bus.'], ['roof', '', 'orbit: I can see that belt from space!'],
      ['market', '', 'magic: I made the belt vanish once. For a minute.'], ['court', '', 'roo: Jump the queue? I jump EVERYTHING.'], ['yard', '', 'fizz: My plan has 99 steps. You are step 3.'], ['metro', '', 'maestro: First the drums. Then you fall over.'], ['ring', 'Only one is left.', 'champ: At last! I was getting bored.']],
    end: [['ring', 'Click. The belt comes off.', 'champ: Ahh! I can breathe again!'], ['beach', 'The Grand Champ goes on holiday.', 'champ: Ten years without a bath. Bye!'], ['ring', 'And the belt? It fits you.', 'you: It smells a bit.']],
  },
  street: {
    intro: [['metro', 'One night the big escalator stops. Its belt is gone!', 'you: 214 steps? With MY knees?'], ['alley', 'All over town they are looking for it.', 'disco: Is it long and shiny? Then it is my style!'], ['market', 'You want it back. Today.', 'you: I do boxing. I do not do stairs.']],
    between: [['court', '', 'nana: No belt here, dear. Only a very quick hook.'], ['market', '', 'chef: A belt? I nearly cooked it. Great noodle!'], ['roof', '', 'roo: Stairs? I take ten at a time. Catch me!'], ['metro', 'Look who has it.', 'maestro: It holds up my trousers. Hands off!']],
    end: [['metro', 'You take the belt. Something else goes down.', 'maestro: My trousers!'], ['court', 'Nana can help. Nana can always help.', 'nana: Here, dear. I knitted you some braces.'], ['metro', 'The escalator runs again. On Sundays you wear its belt.', 'you: Going up!']],
  },
  teacup: {
    intro: [['court', 'Nana has a belt made of her best plates.', 'nana: Break one and you wash up. For ever.'], ['yard', 'Others have tried. It did not go well.', 'fizz: I dropped one. For science.'], ['market', 'So be careful: you only get 3 hearts.', 'you: I will be gentle. In boxing gloves.']],
    between: [['beach', '', 'snooze: I washed up all night. In my sleep.'], ['market', '', 'magic: Now I pull the tablecloth away. Oh. Oops.'], ['roof', '', 'lumber: Tiny cups! I drink my tea from a bucket.'], ['court', 'Tea is ready.', 'nana: Wipe your feet, dear. And your gloves.']],
    end: [['court', 'Not one plate is broken!', 'nana: Well done, dear. Have a biscuit.'], ['roof', 'The teapot had less luck.', 'lumber: Sorry. I sat on it.'], ['court', 'When you dance, it goes clink.', 'you: Nobody sneeze!']],
  },
  boss: {
    intro: [['ring', 'Four bosses have a meeting: who is the boss?', 'bins: Me! Without me it all piles up.'], ['beach', 'The meeting goes on. And on.', 'tide: Can we do this outside?', 'express: Sorry. Late again.'], ['ring', 'Somebody has to end it.', 'you: I only came to fix the printer.']],
    between: [['beach', '', 'tide: I am on my break. It started in May.'], ['metro', '', 'express: The next punch is five minutes late.'], ['ring', 'One boss is left.', 'champ: I am the boss. It says so on my mug.']],
    end: [['ring', 'The meeting is over.', 'champ: Fine. You can have the mug too.'], ['metro', 'Everybody goes home early.', 'express: Me? On time? I need to sit down.'], ['yard', 'You are the boss now. Any orders?', 'you: No more meetings!']],
  },
  long: {
    intro: [['alley', 'A new belt. It is much too long.', 'disco: It fits two!', 'snooze: Zzz. Three.'], ['market', 'So now they all come in pairs.', 'chef: I cook.', 'nana: I say: more salt.'], ['ring', 'You come alone, and your hearts must last for two.', 'you: Then I will have lunch twice.']],
    between: [['market', '', 'chef: Soup first!', 'nana: Then a sweet little nap.'], ['court', '', 'lumber: I chop.', 'roo: I hop. We are a team!'], ['roof', '', 'orbit: I fly the rocket.', 'fizz: I say sorry later.'], ['ring', 'The last pair.', 'maestro: I do the music.', 'champ: I do the winning.']],
    end: [['ring', 'You beat them two by two.', 'maestro: We kept falling over.', 'champ: You take it!'], ['court', 'Nana looks at it and shakes her head.', 'nana: Far too long, dear. Where are my scissors?'], ['alley', 'Now it fits. And the rest of it?', 'you: Belts for everybody!']],
  },
};
// The parts of a story: 'intro', 1, 2, ... (before that fight, counted from 0) and 'end'. slipslam.tales remembers which ones have been seen: ['street:intro', 'street:1']
export const part = (id, at) => at === 'intro' || at === 0 ? STORIES[id]?.intro : at === 'end' ? STORIES[id]?.end : STORIES[id]?.between[at - 1] && [STORIES[id].between[at - 1]];
const load = store => { const s = store.get('tales', []); return Array.isArray(s) ? s.filter(x => typeof x === 'string') : []; }, key = (id, at) => `${id}:${at || 'intro'}`;
export const seen = (store, id, at) => load(store).includes(key(id, at));
export const saw = (store, id, at) => { if (!seen(store, id, at)) store.set('tales', [...load(store), key(id, at)]); };
export const says = line => { const i = line.indexOf(': '); return { who: line.slice(0, i), text: line.slice(i + 2) }; };
