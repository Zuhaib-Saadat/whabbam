// Fingers to punches. Pure: the caller passes positions in CSS pixels and times in seconds.
// A swipe fires as soon as it has gone far enough, a tap fires on lift, so neither waits for the other.
export class Gestures {
  constructor(emit, opts = {}) { this.emit = emit; this.f = new Map(); this.o = { swipe: 26, w: 390, h: 844, strip: 0, hold: .3, ...opts }; }
  down(id, x, y, t) {
    const strip = this.o.strip && y > this.o.h * (1 - this.o.strip);
    this.f.set(id, { x, y, t, hand: x < this.o.w / 2 ? 'left' : 'right', done: false, strip, held: false });
  }
  move(id, x, y) {
    const f = this.f.get(id); if (!f || f.done) return;
    const dx = x - f.x, dy = y - f.y, ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) < this.o.swipe) return;
    f.done = true;
    if (f.strip) return dy < 0 && ay > ax ? this.emit({ punch: 'upper', hand: f.hand }) : this.emit({ dodge: ax > ay ? (dx < 0 ? 'left' : 'right') : 'duck' });
    if (ax > ay) this.emit({ punch: 'hook', hand: dx > 0 ? 'left' : 'right' }); // the left glove swings to the right
    else this.emit({ punch: dy < 0 ? 'upper' : 'body', hand: f.hand });
  }
  up(id, x, y) {
    this.move(id, x, y); const f = this.f.get(id); this.f.delete(id);
    if (f && !f.done && !f.held) this.emit({ punch: 'jab', hand: f.hand });
  }
  cancel(id) { this.f.delete(id); }
  clear() { this.f.clear(); }
}
