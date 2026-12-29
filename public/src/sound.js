// The player's choice of music and sounds (0 to 1). It has to reach audio.js as soon as the page is open, not only when a button in the settings is tapped.
import { SAVES } from './trial.js';
const FRESH = { music: .7, sfx: .8 };
export function sound(set, store, audio) {
  const use = saved => { for (const k in FRESH) { const v = saved[k]; set[k] = typeof v === 'number' && v >= 0 && v <= 1 ? v : FRESH[k]; } audio.volume(set); }; // a broken value would stop every sound
  use(set); addEventListener('storage', e => { if (e.key === SAVES + 'set') use(store.get('set', {})); }); // chosen in another tab: otherwise this one plays on, and writes its old choice back over the new one
}
