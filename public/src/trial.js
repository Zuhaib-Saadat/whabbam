// A pull request can be played before it is merged, under /try/<its number>/ next to the real game (see tools/site.mjs). Such a version must be harmless:
// it keeps its own progress, copied once from the real one, and never sends a score or a name (net.js). On the menu it says what it is.
// Published test versions always get this file from main, so a branch cannot switch it off by mistake.
export const trial = location.pathname.match(/\/try\/(\d+)\//)?.[1] || '';
export const SAVES = trial ? `slipslam.try${trial}.` : 'slipslam.'; // what the names in localStorage start with
if (trial) {
  try {
    if (!localStorage.getItem(SAVES + 'copied')) {
      const own = Object.keys(localStorage).filter(k => k.startsWith('slipslam.') && !/^slipslam\.(try\d|player$|unsent$)/.test(k)); // who he is to the scoreboard and what it has not heard yet stay with the real game
      for (const k of own) localStorage.setItem(SAVES + k.slice(9), localStorage.getItem(k)); localStorage.setItem(SAVES + 'copied', '1');
    }
  } catch { /* no storage: plays like a newcomer */ }
  const v = new URL(import.meta.url).searchParams.get('v'), name = 'TEST VERSION ' + trial; document.title = `Test ${trial}: Whabbam!`;
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#trial { display: none; position: absolute; left: 0; right: 0; bottom: 0; padding: 4px 8px calc(4px + var(--sb)); text-align: center; pointer-events: none; font-size: 13px; line-height: 15px; color: var(--ink); background: var(--yellow); border-top: 4px solid var(--ink); } #ui.live ~ #trial { display: block; } #ui.live:has(~ #trial) { padding-bottom: calc(40px + var(--sb)); }' }));
  document.body.append(Object.assign(document.createElement('div'), { id: 'trial', textContent: `${name}${v ? ` (${v})` : ''}: no scores are sent` }));
}
