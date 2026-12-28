import assert from 'node:assert/strict';
import { Gestures } from '../public/src/gestures.js';
const go = (path, o) => { const out = [], g = new Gestures(e => out.push(e), o); const [a, ...r] = path; g.down(1, a[0], a[1], 0); r.forEach(([x, y]) => g.move(1, x, y)); g.up(1, ...path.at(-1)); return out; };
const one = (path, want, o) => assert.deepEqual(go(path, o), [want]);
one([[80, 600], [84, 606]], { punch: 'jab', hand: 'left' }); one([[300, 600]], { punch: 'jab', hand: 'right' });
one([[80, 600], [86, 580], [92, 540], [95, 480]], { punch: 'upper', hand: 'left' }); one([[300, 600], [306, 570], [330, 500]], { punch: 'upper', hand: 'right' });
one([[100, 600], [140, 610], [220, 620]], { punch: 'hook', hand: 'left' }); one([[300, 600], [250, 590]], { punch: 'hook', hand: 'right' });
one([[300, 500], [304, 540], [310, 600]], { punch: 'body', hand: 'right' });
one([[80, 600], [80, 560], [160, 560], [300, 700]], { punch: 'upper', hand: 'left' }); // one punch per finger
one([[100, 800], [60, 800]], { dodge: 'left' }, { strip: .16 }); one([[200, 760], [205, 800]], { dodge: 'duck' }, { strip: .16 }); one([[100, 800], [60, 800]], { punch: 'hook', hand: 'right' });
one([[100, 800], [104, 700]], { punch: 'upper', hand: 'left' }, { strip: .16 }); one([[100, 800]], { punch: 'jab', hand: 'left' }, { strip: .16 });
{ // two thumbs at once
  const out = [], g = new Gestures(e => out.push(e)); g.down(1, 80, 600, 0); g.down(2, 300, 600, .02); g.up(1, 82, 600); g.move(2, 300, 540); g.up(2, 300, 500); assert.deepEqual(out, [{ punch: 'jab', hand: 'left' }, { punch: 'upper', hand: 'right' }]);
  g.down(3, 10, 10, 0); g.cancel(3); g.up(3, 10, 10); assert.equal(out.length, 2);
}
{ // a swipe punches before the finger lifts
  const out = [], g = new Gestures(e => out.push(e)); g.down(1, 80, 600, 0); g.move(1, 82, 570); assert.equal(out.length, 1);
}
{ // holding: only when a special is ready; then lifting or swiping releases it
  const go = (ready, end) => { const out = [], g = new Gestures(e => out.push(e), { ready: () => ready }); g.down(1, 80, 600, 0); g.tick(.1); assert.equal(g.holding, false); g.tick(.4); assert.equal(g.holding, ready); g.move(1, ...end); g.up(1, ...end); assert.equal(g.holding, false); return out[0]; };
  assert.deepEqual([go(true, [82, 602]), go(true, [84, 500]), go(true, [200, 600]), go(true, [80, 700])].map(e => e.release), ['haymaker', 'rocket', 'hurricane', 'haymaker']); assert.deepEqual(go(false, [80, 600]), { punch: 'jab', hand: 'left' });
}
console.log('gestures ok');
