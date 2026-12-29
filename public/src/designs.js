// MY DESIGNS: whole looks saved under a name, to change into with one tap. The first half only keeps them, the second half is the page in the locker room.
import { SLOTS, DEFAULT, clean } from './look.js';
import { ICON } from './icons.js';
export const PLACES = 12, LONG = 14; // how many designs, and how long a name may be
const FIRST = ['Captain', 'Doctor', 'Super', 'Turbo', 'Disco', 'Mighty', 'Sneaky', 'Grumpy', 'Jolly', 'Fluffy', 'Cosmic', 'Crispy', 'Wobbly', 'Bouncy', 'Tiny', 'Royal', 'Lucky', 'Spicy', 'Fizzy', 'Major', 'Sleepy', 'Sparkly'], LAST = ['Waffle', 'Noodle', 'Pickle', 'Muffin', 'Biscuit', 'Banana', 'Pancake', 'Cactus', 'Teapot', 'Penguin', 'Turnip', 'Potato', 'Walrus', 'Sock', 'Pudding', 'Goose', 'Otter', 'Toast', 'Comet', 'Rocket', 'Pretzel', 'Llama'];
export const tidy = s => [...String(typeof s === 'string' || typeof s === 'number' ? s : '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, LONG).join('').trim();
const same = (a, b) => Object.keys(DEFAULT).every(k => a[k] === b[k]);

export class Designs {
  // club: whose look it is and what they own. Everything is written down at once; kept says whether that worked
  constructor(club) { this.club = club; this.store = club.store; this.kept = true; const raw = this.store.get('designs', []); this.n = 0; this.list = (Array.isArray(raw) ? raw : []).filter(d => d && typeof d === 'object' && d.look && typeof d.look === 'object').slice(0, PLACES).map(d => ({ id: ++this.n, name: tidy(d.name) || 'My boxer', look: clean(d.look) })); }
  write() { const data = this.list.map(({ name, look }) => ({ name, look })); this.store.set('designs', data); return this.kept = JSON.stringify(this.store.get('designs', null)) === JSON.stringify(data); } // full storage says nothing by itself
  find(id) { return id < 0 ? READY[-id - 1] : this.list.find(d => d.id === id); } // -1 is the first of the ready-made ones
  get full() { return this.list.length >= PLACES; }
  get worn() { return this.list.find(d => same(this.owned(d.look), this.club.look)); } // the one he has on right now
  owned(look) { const o = clean(look); for (const s in SLOTS) if (!this.club.has(s, o[s])) o[s] = DEFAULT[s]; return o; } // never more than what is his
  free(name, id) { name = tidy(name) || this.suggest(); const taken = n => this.list.some(d => d.id !== id && d.name.toLowerCase() === n.toLowerCase()); if (!taken(name)) return name; for (let i = 2; ; i++) { const n = [...name].slice(0, LONG - String(i).length - 1).join('').trim() + ' ' + i; if (!taken(n)) return n; } }
  suggest(rand = Math.random) { const pick = a => a[Math.floor(rand() * a.length)]; for (let i = 0; i < 60; i++) { const n = `${pick(FIRST)} ${pick(LAST)}`; if (n.length <= LONG && !this.list.some(d => d.name === n)) return n; } return 'My boxer'; }
  save(name) { if (this.full) return null; const d = { id: ++this.n, name: this.free(name), look: this.owned(this.club.look) }; this.list.unshift(d); this.write(); return d; } // the newest comes first
  wear(id) { const d = this.find(id); return !!d && this.club.wear(id < 0 ? d.look : this.owned(d.look)); }
  rename(id, name) { const d = this.find(id); if (!d || !tidy(name)) return false; d.name = this.free(name, id); this.write(); return true; }
  // both of these give back a way to undo them
  overwrite(id) { const d = this.find(id); if (!d) return null; const old = d.look; d.look = this.owned(this.club.look); this.write(); return () => { d.look = old; this.write(); }; }
  remove(id) { const at = this.list.findIndex(d => d.id === id); if (at < 0) return null; const [d] = this.list.splice(at, 1); this.write(); return () => { if (this.full) return; this.list.splice(at, 0, d); this.write(); }; }
}
// Ready-made looks to start from, out of things that are free from the first day. What helps in a fight stays as it is.
const like = (name, look) => ({ name, look: { ...plain(), hat: 'none', ...look } });
export const READY = [
  like('Slick Vic', { skin: '#d99a6c', build: .55, eyes: 'steely', brows: 'bushy', beard: 'stubble', hair: 'sidepart', hairCol: '#2b1d1a', top: 'trunks', topCol: '#ffd23f', shorts: '#3d6bff', shoes: '#fff4dc', gloveCol: '#3d6bff' }),
  like('Ace', { skin: '#a9714b', height: .6, build: .25, eyes: 'almond', lashes: 'flick', brows: 'fine', hair: 'pony', hairCol: '#2b1d1a', tieCol: '#3ddbb4', top: 'tennis', topCol: '#3ddbb4', shoes: '#fff4dc', gloveCol: '#ff5fae' }),
  like('Timber', { skin: '#ffd9c0', height: .75, build: .9, eyes: 'heavy', brows: 'bushy', beard: 'full', hair: 'shag', hairCol: '#b5652b', top: 'flannel', topCol: '#ff4b4b', shoes: '#8a6248', gloveCol: '#ffd23f' }),
  like('Sunny', { skin: '#f2b188', height: .4, build: .35, eyes: 'sparkle', eyeCol: '#2f7fe0', lashes: 'long', makeup: 'freckles', hair: 'braids', hairCol: '#f4c95d', tieCol: '#ff4b4b', top: 'dungarees', topCol: '#ff4b4b', shoes: '#ff4b4b', gloveCol: '#ffd23f' }),
  like('Rookie', { skin: '#d99a6c', height: .55, build: .45, eyes: 'steely', brows: 'bold', beard: 'stubble', hair: 'fade', hairCol: '#6b3f22', top: 'tee', pants: 'jeans', topCol: '#3ddbb4', shoes: '#fff4dc', gloveCol: '#ff9f1c' }),
  like('Striker', { skin: '#4f2f22', height: .7, build: .35, eyes: 'almond', brows: 'bold', hair: 'buzz', hairCol: '#2b1d1a', top: 'soccer', topCol: '#3d6bff', shorts: '#fff4dc', shoes: '#ff4b4b', gloveCol: '#ffd23f' }),
  like('Reaper', { kind: 'skeleton', height: .8, build: .3, eyes: 'steely', brows: 'none', hair: 'bald', hat: 'hood', hatCol: '#8a4bff', top: 'cloak', topCol: '#8a4bff', shoes: '#2b2140', gloveCol: '#8a4bff', boneBit: 'glow' }),
  like('Captain Rib', { kind: 'skeleton', height: .55, build: .6, eyes: 'round', beard: 'full', hair: 'bald', hairCol: '#ff4b4b', hat: 'bandana', hatCol: '#ff4b4b', top: 'trunks', topCol: '#3ddbb4', shoes: '#8a6248', gloveCol: '#ffd23f', boneBit: 'crack' }),
  like('Mouldy', { kind: 'zombie', height: .55, build: .5, eyes: 'heavy', brows: 'bushy', hair: 'shag', hairCol: '#6b3f22', beard: 'goatee', top: 'flannel', topCol: '#8a4bff', pants: 'jeans', shoes: '#8a6248', gloveCol: '#ff9f1c', deadBit: 'stitch' }),
  like('Zorp', { kind: 'alien', height: .3, build: .3, eyes: 'sparkle', eyeCol: '#8a4bff', brows: 'none', hair: 'bald', top: 'track', topCol: '#ff5fae', shoes: '#ffd23f', gloveCol: '#ffd23f' }),
  like('Rusty', { kind: 'robot', height: .5, build: .8, eyes: 'round', eyeCol: '#2f7fe0', brows: 'bold', hairCol: '#ff8a2b', beard: 'broom', hair: 'bald', top: 'dungarees', topCol: '#ff9f1c', shoes: '#ff4b4b', gloveCol: '#4fb6ff', robotBit: 'aerial' }),
  like('Growler', { kind: 'beast', height: .7, build: .7, eyes: 'steely', brows: 'bushy', hair: 'bald', hairCol: '#6b3f22', top: 'jersey', topCol: '#3d6bff', shorts: '#fff4dc', shoes: '#ffd23f', gloveCol: '#ff4b4b' }),
  like('Hoops', { skin: '#7a4a30', height: 1, build: .3, brows: 'bold', beard: 'goatee', hair: 'fade', hairCol: '#2b1d1a', top: 'jersey', topCol: '#ff9f1c', shoes: '#fff4dc', gloveCol: '#8a4bff' }),
  like('Flash', { skin: '#7a4a30', height: .5, build: .3, eyes: 'almond', lashes: 'flick', brows: 'arch', makeup: 'lips', makeCol: '#ff4b4b', hair: 'bob', hairCol: '#2b1d1a', hat: 'bow', hatCol: '#ff5fae', top: 'sporty', topCol: '#8a4bff', shorts: '#2b2140', shoes: '#ff5fae', gloveCol: '#ff5fae' }),
];
// back to the look everybody starts with; what helps in a fight stays on
export function plain() { const { gloves, kit, ...rest } = DEFAULT; return rest; }

// ---------------------------------------------------------------- the page. L: the locker room. Names only ever go in as text, never as HTML
const el = (q, L) => L.g.ui.querySelector(q);
export function page(L) {
  const { list, full, worn } = L.designs;
  return `<div class="keep"><button class="btn" id="keep"${full || worn ? ' disabled' : ''}>${worn ? 'Saved' : full ? 'All places taken' : 'Save this look'}</button><button class="btn" id="plain">${ICON.undo}Reset</button></div><div class="shelf looks">${list.map(d => `<div class="look${d === worn ? ' on' : ''}"><button class="tile" data-d="${d.id}"><canvas width="128" height="128" data-s="designs" data-p="${d.id}"></canvas><span></span></button><button class="pen" data-e="${d.id}">${ICON.pen}</button></div>`).join('')}${list.length ? '' : '<p class="honest">Save the look you have on under a name. Later, one tap puts it back on, with gloves and corner kit.</p>'}${full ? `<p class="honest">All ${PLACES} places are taken. Tap a pencil to replace or delete one.</p>` : ''}<h4>Ready to wear</h4>${READY.map((_, i) => `<div class="look"><button class="tile" data-d="${-i - 1}"><canvas width="128" height="128" data-s="designs" data-p="${-i - 1}"></canvas><span></span></button></div>`).join('')}</div>`;
}
export function wire(L, tap) {
  const { designs: D } = L, was = () => { const { ...l } = L.g.club.look; return l; };
  for (const d of D.list) { const t = el(`[data-d="${d.id}"]`, L), p = el(`[data-e="${d.id}"]`, L); t.querySelector('span').textContent = d.name; t.setAttribute('aria-label', 'Put on ' + d.name); p.setAttribute('aria-label', 'Change ' + d.name); }
  READY.forEach((d, i) => { const t = el(`[data-d="${-i - 1}"]`, L); t.querySelector('span').textContent = d.name; t.setAttribute('aria-label', 'Put on ' + d.name); });
  tap('#keep', () => naming(L)); tap('#plain', () => L.reset());
  tap('[data-d]', b => { const d = D.find(+b.dataset.d), old = was(); if (d === D.worn) return naming(L, d); D.wear(+b.dataset.d); L.g.sfx('buff'); L.sorry(`Wearing ${d.name}`, () => L.g.club.wear(old)); L.changed(true); });
  tap('[data-e]', b => naming(L, D.find(+b.dataset.e)));
}
// The little form at the very top of the screen, where no keyboard can cover it. d: the design to change; without it the look he has on is saved as a new one
export function naming(L, d) {
  const { designs: D, g } = L; el('.naming', L)?.remove(); const f = document.createElement('form'); f.className = 'naming'; f.autocomplete = 'off';
  f.innerHTML = `<div><b>${d ? 'Change this design' : 'Name your design'}</b><button type="button" class="shut" aria-label="Close">${ICON.cross}</button></div><div class="field"><input maxlength="${LONG}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="Name of the design"><button type="button" class="other" aria-label="Another name">${ICON.dice}</button><button class="btn main">Save</button></div>${d ? '<div class="more"><button type="button" class="btn over">Use the look I wear</button><button type="button" class="btn gone">Delete</button></div>' : ''}`;
  const q = s => f.querySelector(s), field = q('input'), done = () => { field.blur(); f.remove(); g.ui.classList.remove('writing'); }; field.value = d ? d.name : D.suggest(); if (d && d === D.worn) q('.over').disabled = true;
  const note = text => D.kept ? text : 'Your phone has no room left: this is gone when you close the game';
  f.onsubmit = e => { e.preventDefault(); const name = field.value; done(); if (d) { if (D.rename(d.id, name)) L.sorry(note(`Now called ${d.name}`)); } else { const n = D.save(name); if (n) { g.sfx('buff'); g.burst(); L.sorry(note(`Saved: ${n.name}`)); } } L.changed(!d); };
  f.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') done(); }); // the game's own keys stay out of it
  q('.shut').onclick = () => { g.sfx('ui'); done(); }; q('.other').onclick = () => { g.sfx('ui'); field.value = D.suggest(); };
  if (d) { q('.over').onclick = () => { g.sfx('buff'); const back = D.overwrite(d.id); done(); L.sorry(note(`${d.name} is the look you wear now`), back); L.changed(); }; q('.gone').onclick = () => { g.sfx('ui'); const back = D.remove(d.id); done(); L.sorry(`Deleted ${d.name}`, back); L.changed(); }; }
  field.onfocus = () => { if (!d) field.select(); }; g.ui.append(f); g.ui.classList.add('writing');
}
