// Phone tilt to a lean: 'left', 'right', 'duck' or null. Pure: feed it the sensor's angles in degrees.
// It measures how far the phone has turned from the natural grip, in the phone's own directions, so it works
// flat, upright or in between. Tipping one side down, turning one side away and steering all count as sideways.
const DEG = 180 / Math.PI;
const mul = (a, b) => [a[0] * b[0] - a[1] * b[1] - a[2] * b[2] - a[3] * b[3], a[0] * b[1] + a[1] * b[0] + a[2] * b[3] - a[3] * b[2], a[0] * b[2] - a[1] * b[3] + a[2] * b[0] + a[3] * b[1], a[0] * b[3] + a[1] * b[2] - a[2] * b[1] + a[3] * b[0]];
const axis = (i, deg) => { const q = [Math.cos(deg / DEG / 2), 0, 0, 0]; q[i] = Math.sin(deg / DEG / 2); return q; };
export const quat = (alpha, beta, gamma) => mul(mul(axis(3, alpha || 0), axis(1, beta)), axis(2, gamma)); // Z, X, Y: the order the standard uses
export function turned(from, to) {
  let [w, x, y, z] = mul([from[0], -from[1], -from[2], -from[3]], to); if (w < 0) { w = -w; x = -x; y = -y; z = -z; }
  const s = Math.hypot(x, y, z), k = s < 1e-6 ? 2 * DEG : 2 * Math.atan2(s, w) / s * DEG; return { side: (y - z) * k, pitch: x * k };
}
const toward = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * Math.min(1, k)), n = Math.hypot(...q); return q.map(v => v / n); };

export class Tilt {
  constructor(need = 12) { this.need = need; this.reset(); }
  reset() { this.zero = null; this.n = 0; this.dir = null; this.since = 0; this.t = 0; this.side = this.pitch = this.vs = this.vp = 0; }
  // The first third of a second after a reset sets the natural grip. Phones held still may send few samples, so time counts too.
  feed(alpha, beta, gamma, t) {
    if (beta == null || gamma == null) return this.dir;
    const q = quat(alpha, beta, gamma), dt = Math.min(.1, Math.max(.001, t - this.t)); this.t = t;
    if (!this.n) this.start = t;
    if (this.n < 12 && t - this.start < .35) { this.n++; this.zero = this.zero ? toward(this.zero, q, 1 / this.n) : q; return null; }
    const { side, pitch } = turned(this.zero, q), ease = Math.min(1, dt / .03), need = this.need, half = need / 2;
    this.vs += ((side - this.side) / dt - this.vs) * ease; this.vp += ((pitch - this.pitch) / dt - this.vp) * ease; this.side = side; this.pitch = pitch;
    // look slightly ahead, so a quick tilt counts before it is finished
    const s = side + this.vs * .045, d = -(pitch + this.vp * .045);
    if (this.dir) {
      const now = this.dir === 'left' ? -side : this.dir === 'right' ? side : -pitch;
      if (now < half) { this.dir = null; this.since = t; }
    } else {
      const S = Math.abs(side) > half && Math.abs(s) >= need && Math.sign(s) === Math.sign(side) ? Math.abs(s) : 0, D = -pitch > half && d >= need ? d : 0;
      if (S || D) { this.dir = S >= D ? (s < 0 ? 'left' : 'right') : 'duck'; this.since = t; }
    }
    // Follow slow changes of grip. A lean held for over 1.5 seconds is a new grip, not a dodge.
    const stuck = this.dir && t - this.since > 1.5, calm = !this.dir && Math.abs(side) < half && -pitch < half, k = stuck ? dt / .5 : calm ? dt / 4 : 0;
    if (k) { this.zero = toward(this.zero, q, k); const a = turned(this.zero, q); this.side = a.side; this.pitch = a.pitch; }
    return this.dir;
  }
}
