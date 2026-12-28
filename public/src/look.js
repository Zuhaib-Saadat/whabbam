// Everything the player can wear, as data. How each thing is built is in wardrobe.js, how it is earned in club.js.
// cost: coins. foe: won by beating that boxer in the ladder. trophy: won with that trophy. None of these: free from the start.
export const PAINT = ['#ff4b4b', '#ff9f1c', '#ffd23f', '#5ad86a', '#3ddbb4', '#4fb6ff', '#3d6bff', '#8a4bff', '#ff5fae', '#fff4dc', '#8a6248', '#2b2140'];
export const SKINS = ['#ffd9c0', '#f2b188', '#d99a6c', '#a9714b', '#7a4a30', '#4f2f22', '#8fdc7a', '#7fc4ff', '#c79bff', '#ff9fc4'];
export const HAIRS = ['#5a2d82', '#2b1d1a', '#6b3f22', '#b5652b', '#f4c95d', '#f0ecff', '#ff4b4b', '#ff8a2b', '#ff5fae', '#4fb6ff', '#3ddbb4', '#5ad86a'];
const it = (id, name, how = {}) => ({ id, name, ...(typeof how === 'number' ? { cost: how } : how) });
export const SLOTS = {
  hair: { title: 'Hair', items: [it('spikes', 'Spikes'), it('afro', 'Afro'), it('pony', 'Ponytail'), it('bald', 'Bald'), it('bun', 'Top knot', 120), it('curls', 'Curls', 150), it('pigtails', 'Pigtails', 150), it('mohawk', 'Mohawk', 200), it('flat', 'Flat top', 200), it('flame', 'On fire', { trophy: 'special' })] },
  hat: { title: 'Hats', items: [it('band', 'Headband'), it('none', 'No hat'), it('cap', 'Cap', 100), it('party', 'Party hat', 150), it('cowboy', 'Cowboy', 300), it('propeller', 'Propeller', 350), it('bunny', 'Bunny ears', 400), it('viking', 'Viking', 450), it('wizard', 'Wizard', 600), it('shark', 'Shark bite', 900), it('chef', 'Chef hat', { foe: 'chef' }), it('nightcap', 'Nightcap', { foe: 'snooze' }), it('beanie', 'Bobble hat', { foe: 'lumber' }), it('helmet', 'Space helmet', { foe: 'orbit' }), it('tophat', 'Top hat', { foe: 'magic' }), it('crown', 'The crown', { foe: 'champ' }), it('halo', 'Halo', { trophy: 'stars' })] },
  face: { title: 'Face', items: [it('none', 'Nothing'), it('shades', 'Shades', 120), it('stache', 'Moustache', 180), it('patch', 'Eye patch', 200), it('clown', 'Clown nose', 250), it('hearts', 'Heart glasses', 350), it('disco', 'Disco shades', { foe: 'disco' }), it('nana', 'Nana glasses', { foe: 'nana' }), it('goggles', 'Lab goggles', { foe: 'fizz' }), it('monocle', 'Monocle', { foe: 'maestro' }), it('ninja', 'Ninja mask', { trophy: 'dodge' })] },
  top: { title: 'Outfit', items: [it('star', 'Star vest'), it('plain', 'Plain vest'), it('stripes', 'Stripes', 120), it('hoodie', 'Hoodie', 250), it('karate', 'Karate suit', 300), it('bee', 'Bumblebee', 400), it('tux', 'Tuxedo', 500), it('bones', 'Skeleton', 600), it('hero', 'Superhero', 700), it('dino', 'Dino suit', 900)] },
  gloves: { title: 'Gloves', items: [it('classic', 'Classic', { acc: 1, speed: 1 }), it('stars', 'Star gloves', { cost: 200, acc: 1, speed: 2 }), it('paws', 'Bear paws', { cost: 350, acc: 2, speed: 2 }), it('donuts', 'Donuts', { cost: 500, acc: 2, speed: 3 }), it('cactus', 'Cactus', { cost: 550, acc: 3, speed: 2 }), it('pans', 'Frying pans', { cost: 600, acc: 4, speed: 2 }), it('claws', 'Lobster claws', { cost: 650, acc: 2, speed: 4 }), it('robot', 'Robot fists', { cost: 750, acc: 4, speed: 3 }), it('gold', 'Solid gold', { trophy: 'ko', acc: 4, speed: 4 })] },
  kit: { title: 'Corner kit', items: [it('none', 'Nothing'), it('bottle', 'Water bottle', { cost: 300, does: '10% more breath' }), it('towel', 'Towel', { cost: 300, does: 'Breath comes back 10% faster' }), it('banana', 'Banana', { cost: 450, does: 'Dodges give a third more breath' }), it('tape', 'Lucky tape', { cost: 450, does: 'A quarter fewer misses' })] },
  back: { title: 'Back', items: [it('none', 'Nothing'), it('pack', 'Backpack', 200), it('cape', 'Cape', 300), it('shell', 'Turtle shell', 600), it('butterfly', 'Butterfly', 800), it('jetpack', 'Jetpack', 1000), it('joey', 'Joey on board', { foe: 'roo' }), it('wings', 'Angel wings', { trophy: 'perfect' }), it('bam', 'Big BAM', { trophy: 'read' })] },
  sparks: { title: 'Hit sparks', items: [it('confetti', 'Confetti'), it('stars', 'Stars', 200), it('hearts', 'Hearts', 250), it('coins', 'Coins', 300), it('donuts', 'Donuts', 400), it('bolts', 'Lightning', { trophy: 'rush' }), it('pow', 'POW!', { trophy: 'launch' })] },
  dance: { title: 'Victory dance', items: [it('hop', 'Happy hop'), it('flex', 'Flex', 150), it('spin', 'Whirlwind', 200), it('rock', 'Headbanger', 250), it('robot', 'Robot', 300), it('floss', 'Swing it', 400), it('break', 'Head spin', 700), it('moon', 'Moonwalk', { trophy: 'streak' })] },
};
export const COLOURS = { skin: SKINS, hairCol: HAIRS, hatCol: PAINT, topCol: PAINT, shorts: PAINT, gloveCol: PAINT, shoes: PAINT, backCol: PAINT }; // all free
export const SIZES = { height: [0, 1, .5], build: [0, 1, .4] }; // smallest, largest, normal. Only looks: the rules never read them
export const DEFAULT = { skin: '#f2b188', height: .5, build: .4, hair: 'spikes', hairCol: '#5a2d82', hat: 'band', hatCol: '#ffd23f', face: 'none', top: 'star', topCol: '#ff4b4b', shorts: '#2b2140', gloves: 'classic', gloveCol: '#ff4b4b', shoes: '#ffd23f', back: 'none', backCol: '#3d6bff', kit: 'none', sparks: 'confetti', dance: 'hop' };
export const item = (slot, id) => SLOTS[slot].items.find(i => i.id === id);
// What the rules get to know about a look, and nothing else of it: how accurate and how quick the gloves are when he is tired (1 to 4), and what is in the corner.
export const gear = l => ({ acc: item('gloves', l.gloves)?.acc || 1, speed: item('gloves', l.gloves)?.speed || 1, kit: l.kit || 'none' });
// anything unknown or broken in a saved look falls back to the normal one
export function clean(l) {
  const o = { ...DEFAULT }; if (!l || typeof l !== 'object') return o;
  for (const s in SLOTS) if (item(s, l[s])) o[s] = l[s];
  for (const c in COLOURS) if (COLOURS[c].includes(l[c])) o[c] = l[c];
  for (const z in SIZES) if (Number.isFinite(l[z])) o[z] = Math.max(SIZES[z][0], Math.min(SIZES[z][1], l[z])); return o;
}
