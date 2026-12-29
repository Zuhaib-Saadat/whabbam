// Fingers to punches. Pure: the caller passes positions in CSS pixels and times in seconds.
// A swipe fires as soon as it has gone far enough, a tap fires on lift, so neither waits for the other.
// What a finger did not clearly say is not guessed at: a short flick is still a swipe, a thumb that rests on the glass and lifts is no punch, and a swipe that starts out crooked is given a little longer.
const FLICK = .5, REST = .6, SKEW = 1.25; // FLICK: this part of a swipe is one already, once the finger lifts. REST: seconds after which lifting is no tap. SKEW: how much longer one direction has to be than the other
export class Gestures {
  constructor(emit, opts = {}) { this.emit = emit; this.f = new Map(); this.o = { swipe: 26, w: 390, h: 844, strip: 0, hold: .25, ...opts }; }
  down(id, x, y, t) {
    const strip = this.o.strip && y > this.o.h * (1 - this.o.strip - (this.o.dodging?.() ? .1 : 0)); // while his punch is coming, a thumb that lands just above the strip means the strip
    this.f.set(id, { x, y, t, hand: x < this.o.w / 2 ? 'left' : 'right', done: false, strip, held: false });
    if (!strip && this.o.eager?.()) { this.f.get(id).done = true; this.emit({ punch: 'jab', hand: x < this.o.w / 2 ? 'left' : 'right' }); } // he is in the air: the touch itself is the punch, because lifting the finger takes longer than the smallest range lasts
  }
  // Call every frame. A finger that stays put winds up a special, but only when o.ready() says there is one to use.
  tick(t) { this.now = t; for (const f of this.f.values()) if (!f.done && !f.held && !f.strip && t - f.t > this.o.hold && this.o.ready?.()) { f.held = true; } }
  get holding() { for (const f of this.f.values()) if (f.held && !f.done) return true; return false; }
  move(id, x, y) {
    const f = this.f.get(id); if (!f || f.done) return;
    const dx = x - f.x, dy = y - f.y, ax = Math.abs(dx), ay = Math.abs(dy); const far = Math.max(ax, ay); if (far < this.o.swipe || far < this.o.swipe * 1.7 && far < Math.min(ax, ay) * SKEW) return;
    this.swipe(f, dx, dy, ax, ay);
  }
  swipe(f, dx, dy, ax, ay) {
    f.done = true; if (f.held) return this.emit({ release: ay > ax && dy < 0 ? 'rocket' : ax > ay ? 'hurricane' : 'haymaker' });
    if (f.strip) return dy < 0 && ay > ax ? this.emit({ punch: 'upper', hand: f.hand }) : this.emit({ dodge: ax > ay ? (dx < 0 ? 'left' : 'right') : 'duck' });
    if (ax > ay) this.emit({ punch: 'hook', hand: dx > 0 ? 'left' : 'right' }); // the left glove swings to the right
    else this.emit({ punch: dy < 0 ? 'upper' : 'body', hand: f.hand });
  }
  up(id, x, y) {
    this.move(id, x, y); const f = this.f.get(id); this.f.delete(id);
    if (!f || f.done) return; const dx = x - f.x, dy = y - f.y, ax = Math.abs(dx), ay = Math.abs(dy); if (!f.held && Math.max(ax, ay) >= this.o.swipe * FLICK) return this.swipe(f, dx, dy, ax, ay); if (!f.held && this.now - f.t > REST) return;
    this.emit(f.held ? { release: 'haymaker' } : { punch: 'jab', hand: f.hand });
  }
  cancel(id) { this.f.delete(id); }
  clear() { this.f.clear(); }
}
