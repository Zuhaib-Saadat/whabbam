// The page after a fight has to fit on every phone. The buttons are always on the screen, at the bottom; what there is to tell stands above them and gets tighter in up to four steps
// (.t1 to .t4 in endpage.css), only as far as it has to. A page that fits anyway looks as it always did.
const STEPS = ['t1', 't2', 't3', 't4'];
export function settle(ui) {
  const main = ui.querySelector('.btn.main'); if (!main) return; const box = c => Object.assign(document.createElement('div'), { className: c }), tale = box('tale'), acts = box('acts'); let to = tale;
  for (const e of [...ui.children]) { if (e === main) to = acts; (e.matches('.loans') ? tale : to).append(e); } ui.append(tale, acts); ui.classList.add('end'); fit(ui);
}
export function fit(ui) {
  const tale = ui.querySelector('.tale'); if (!tale || tale.contains(document.activeElement)) return; // not while a name is being typed: the keyboard takes half of the screen
  const over = () => tale.scrollHeight > tale.clientHeight + 1; ui.classList.remove(...STEPS, 'more'); for (const s of STEPS) { if (!over()) return; ui.classList.add(s); } ui.classList.toggle('more', over());
}
