// Fingers to punches. Pure: the caller passes positions in CSS pixels and times in seconds.
// A swipe fires as soon as it has gone far enough, a tap fires on lift, so neither waits for the other.
export class Gestures {
  constructor(emit, opts = {}) { this.emit = emit; this.f = new Map(); this.o = { swipe: 26, w: 390, h: 844, strip: 0, hold: .25, ...opts }; }
  down(id, x, y, t) {
    const strip = this.o.strip && y > this.o.h * (1 - this.o.strip);
    this.f.set(id, { x, y, t, hand: x < this.o.w / 2 ? 'left' : 'right', done: false, strip, held: false });
    if (!strip && this.o.eager?.()) { this.f.get(id).done = true; this.emit({ punch: 'jab', hand: x < this.o.w / 2 ? 'left' : 'right' }); } // he is in the air: the touch itself is the punch, because lifting the finger takes longer than the smallest range lasts
  }
  // Call every frame. A finger that stays put winds up a special, but only when o.ready() says there is one to use.
  tick(t) { for (const f of this.f.values()) if (!f.done && !f.held && !f.strip && t - f.t > this.o.hold && this.o.ready?.()) { f.held = true; } }
  get holding() { for (const f of this.f.values()) if (f.held && !f.done) return true; return false; }
  move(id, x, y) {
    const f = this.f.get(id); if (!f || f.done) return;
    const dx = x - f.x, dy = y - f.y, ax = Math.abs(dx), ay = Math.abs(dy); if (Math.max(ax, ay) < this.o.swipe) return;
    f.done = true; if (f.held) return this.emit({ release: ay > ax && dy < 0 ? 'rocket' : ax > ay ? 'hurricane' : 'haymaker' });
    if (f.strip) return dy < 0 && ay > ax ? this.emit({ punch: 'upper', hand: f.hand }) : this.emit({ dodge: ax > ay ? (dx < 0 ? 'left' : 'right') : 'duck' });
    if (ax > ay) this.emit({ punch: 'hook', hand: dx > 0 ? 'left' : 'right' }); // the left glove swings to the right
    else this.emit({ punch: dy < 0 ? 'upper' : 'body', hand: f.hand });
  }
  up(id, x, y) {
    this.move(id, x, y); const f = this.f.get(id); this.f.delete(id);
    if (f && !f.done) this.emit(f.held ? { release: 'haymaker' } : { punch: 'jab', hand: f.hand });
  }
  cancel(id) { this.f.delete(id); }
  clear() { this.f.clear(); }
}
