// What every place is made of. A place is one file that says what stands where; the kit paints it, dulls it with distance and packs it into a handful of meshes,
// so that a whole street costs a phone about ten draw calls. Measured in metres: the boxers stand at z 1 and z -.75, the camera at z 4.85 and 3 m up, looking down a little.
// An upright phone sees only this much: 2 m to each side at z -4, 2.5 at z -6, 3.5 at z -10, and up to 5 m high. A wide screen sees 15 m and more, so floor and backdrop go on.
// Keep the middle calm: nothing solid nearer than z -2.6 between x -4 and 4. The last number of put, lit and glow is `live`: how much it sways (metres) or flickers (0 to .9), plus a whole number that shifts the moment.
import * as THREE from 'three';
import { paint, box, tube, ball, merge, toon } from '../toy.js';
export const pic = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const INK = '#1c0f2e', FAN = ['#ff6b6b', '#ffd23f', '#3ddbb4', '#5b8cff', '#ff8ad8', '#ff9f1c', '#b388ff'], ATLAS = 512, clamp = v => Math.max(0, Math.min(1, v));

// One set of materials for all places, made once and never thrown away, so that a new place needs no new shader.
export const now = { time: { value: 0 }, joy: { value: .2 }, busy: { value: 1 } }; // busy 0: less flickering
const live = (m, name, code, at = '#include <begin_vertex>') => { m.onBeforeCompile = s => { s.uniforms.uT = now.time; s.uniforms.uJoy = now.joy; s.uniforms.uBusy = now.busy; s.vertexShader = 'uniform float uT, uJoy, uBusy;\n' + (name === 'fan' || name === 'puff' ? '' : 'attribute float live;\n') + s.vertexShader.replace(at, code); }; m.customProgramCacheKey = () => 'place ' + name; return m; };
const SWAY = (out = '') => `vec3 transformed = position${out}; { float a = fract(live), b = uT * 1.7 + floor(live) * 1.9 + position.x * .8; transformed.z += a * sin(b); transformed.x += a * .5 * sin(b * .7 + 1.); }`;
const BLINK = '#include <color_vertex>\n { float a = fract(live), b = floor(live); if (a > 0.) vColor.rgb *= 1. - a * uBusy * step(.62, fract(sin(floor(uT * 9. + b) * 12.9898 + b * 7.) * 43758.5)) * step(.35, sin(uT * .9 + b * 2.)); }';
let M = null; const mats = () => M ||= {
  solid: live(toon(), 'solid', SWAY()), ink: live(new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }), 'ink', SWAY(' + normalize(normal) * .028')),
  lit: live(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'lit', BLINK, '#include <color_vertex>'),
  fan: live(toon(), 'fan', 'vec3 transformed = position; float ph = float(gl_InstanceID) * 2.4; transformed.y += abs(sin(uT * (3. + 5. * uJoy) + ph)) * (.05 + .45 * uJoy);'),
  puff: live(new THREE.MeshBasicMaterial({ transparent: true, opacity: .2, depthWrite: false }), 'puff', 'float u = fract(uT * .28 + float(gl_InstanceID) * .1913); vec3 transformed = position * (.35 + u) * (1. - smoothstep(.65, 1., u)); transformed.y += u * 2.4; transformed.x += sin(u * 5. + float(gl_InstanceID)) * .22;'),
  glow: live(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, map: pic(64, 128, x => { // above a soft ball, below a beam that opens downwards
    let g = x.createRadialGradient(32, 32, 0, 32, 32, 31); g.addColorStop(0, 'rgba(255,255,255,.8)'); g.addColorStop(.35, 'rgba(255,255,255,.3)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    g = x.createLinearGradient(0, 64, 0, 128); g.addColorStop(0, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(27, 65); x.lineTo(37, 65); x.lineTo(63, 128); x.lineTo(1, 128); x.fill(); }) }), 'glow', BLINK, '#include <color_vertex>'),
};
const flag = (g, v) => { g.setAttribute('live', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(v), 1)); return g; };
const round = geo => { // for the outline: corners pushed out as one, or a box would come apart at its edges
  if (/Sphere|Torus/.test(geo.type)) return geo; // no edges to begin with
  const g = geo.clone(), p = g.attributes.position, n = g.attributes.normal, sum = new Map(), key = i => (Math.round(p.getX(i) * 1e3) * 1e5 + Math.round(p.getY(i) * 1e3)) * 1e5 + Math.round(p.getZ(i) * 1e3), keys = [];
  for (let i = 0; i < p.count; i++) { const k = keys[i] = key(i), s = sum.get(k) || [0, 0, 0]; s[0] += n.getX(i); s[1] += n.getY(i); s[2] += n.getZ(i); sum.set(k, s); }
  for (let i = 0; i < p.count; i++) { const s = sum.get(keys[i]); if (Math.abs(s[0]) + Math.abs(s[1]) + Math.abs(s[2]) > .01) n.setXYZ(i, ...s); } return g;
};

export class Kit {
  constructor(spec) { this.spec = spec; this.group = new THREE.Group(); this.group.name = 'place ' + spec.id; this.trash = []; this.lists = { solid: [], ink: [], lit: [], glow: [] }; this.haze = new THREE.Color(spec.haze || '#2a1147'); this.crowds = []; this.steam = []; this.sheet = []; this.floorN = 0; this.C = new THREE.Color(); }
  // colour that fades into the haze: a little everywhere, more with every metre away from the boxers
  dull(g, base = this.spec.dull ?? .2) { if (this.spec.clear) return g; const p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { this.C.fromBufferAttribute(c, i).lerp(this.haze, clamp(base + (-p.getZ(i) - 3) * .035)); c.setXYZ(i, this.C.r, this.C.g, this.C.b); } return g; }
  put(geo, color, p, s, r, sway = 0) { const g = flag(this.dull(paint(geo, color, p, s, r)), sway); this.lists.solid.push(g); this.lists.ink.push(round(g)); return this; } // with a dark outline
  far(geo, color, p, s, r, sway = 0) { this.lists.solid.push(flag(this.dull(paint(geo, color, p, s, r)), sway)); return this; } // without: walls, and whatever is small or far away
  lit(geo, color, p, s, r, blink = 0) { this.lists.lit.push(flag(paint(geo, color, p, s, r), blink)); return this; } // shines by itself, never dulled
  // the ground: 60 by 42 m, lighter where the fight is and fading into the haze. Then marks on it, each a hair above the last
  floor(color, { pool = color, size = 5, at = [0, .2], edge = this.haze } = {}) {
    const g = paint(new THREE.PlaneGeometry(60, 42, 60, 42), color, [0, 0, -9], 1, [-Math.PI / 2, 0, 0]), p = g.attributes.position, c = g.attributes.color, A = new THREE.Color(color), B = new THREE.Color(pool), E = new THREE.Color(edge);
    for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i) - at[0], (p.getZ(i) - at[1]) * 1.1), u = clamp(1 - d / size); this.C.copy(A).lerp(B, u * u * (3 - 2 * u)).lerp(E, clamp((d - 5) / 14)); c.setXYZ(i, this.C.r, this.C.g, this.C.b); } this.lists.lit.push(flag(g, 0)); return this;
  }
  mark(geo, color, x, z, turn = 0, s = 1) { const g = flag(paint(geo, color, [x, .004 + ++this.floorN * .0006, z], s, [-Math.PI / 2, 0, turn]), 0); this.lists.lit.push(z < -3 ? this.dull(g, 0) : g); return this; }
  line(x, z, w, d, color, turn = 0) { return this.mark(new THREE.PlaneGeometry(w, d), color, x, z, turn); }
  disc(x, z, r0, r1, color, s = 1) { return this.mark(r0 ? new THREE.RingGeometry(r0, r1, 48) : new THREE.CircleGeometry(r1, 40), color, x, z, 0, s); }
  glow(x, y, z, w, h, color, { beam = false, turn = 0, blink = 0 } = {}) { // a halo, or a beam that hangs down from its point
    const g = new THREE.PlaneGeometry(w, h); if (beam) g.translate(0, -h / 2, 0); const uv = g.attributes.uv.clone(); for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * .5 + (beam ? 0 : .5)); paint(g, color, [x, y, z], 1, [0, 0, turn]); g.setAttribute('uv', uv); this.lists.glow.push(flag(g, blink)); return this;
  }
  // a board, a poster, a neon sign: draw(x, w, h) paints it on its part of one shared picture. px: how fine. text() below writes on it
  sign(at, w, h, draw, { px = 90, r = [0, 0, 0] } = {}) { this.sheet.push({ at, w, h, draw, r, W: Math.min(ATLAS - 4, Math.round(w * px)), H: Math.min(ATLAS - 4, Math.round(h * px)) }); return this; }
  // onlookers. spots: [x, y, z] of their feet; extra: painted pieces that all of them wear (their own colour shines through)
  fans(spots, { cols = FAN, extra = [], mix = this.spec.fanMix ?? .58, size = 1 } = {}) { this.crowds.push({ spots, cols, extra, mix, size }); return this; }
  row(n, x0, x1, y, z, wild = .12) { return [...Array(n)].map((_, i) => [n > 1 ? x0 + (x1 - x0) * i / (n - 1) : x0, y, z + (i % 2 ? wild : -wild)]); }
  steamAt(x, y, z, n = 6, size = 1) { for (let i = 0; i < n; i++) this.steam.push([x + (i % 3 - 1) * .1, y, z, size]); return this; }
  // something that moves by itself: costs a draw call, or two with an outline. Set its position in step()
  own(list, { ink = true, lit = false } = {}) { const g = new THREE.Group(), m = mats(), geo = this.keep(merge(list.map(q => flag(q, 0)))); g.add(new THREE.Mesh(geo, lit ? m.lit : m.solid)); if (ink) g.add(new THREE.Mesh(this.keep(merge(list.map(round))), m.ink)); g.children.forEach(o => { o.frustumCulled = true; }); this.group.add(g); return g; }
  piece(geo, color, p, s, r, z) { const g = paint(geo, color, p, s, r); const c = g.attributes.color; for (let i = 0; i < c.count; i++) { this.C.fromBufferAttribute(c, i).lerp(this.haze, clamp((this.spec.dull ?? .2) + (-(z ?? p[2]) - 3) * .035)); c.setXYZ(i, this.C.r, this.C.g, this.C.b); } return g; } // one part of it; z: how far away it will be
  keep(x) { this.trash.push(x); return x; }
  mesh(geo, mat) { const o = new THREE.Mesh(this.keep(geo), mat); o.frustumCulled = false; o.matrixAutoUpdate = false; this.group.add(o); return o; }
  done() { // pack it all up
    const m = mats(), { solid, ink, lit, glow } = this.lists; if (solid.length) this.mesh(merge(solid), m.solid); if (ink.length) this.mesh(merge(ink), m.ink); if (lit.length) this.mesh(merge(lit), m.lit);
    if (this.sheet.length) this.signs(); if (this.steam.length) { const o = new THREE.InstancedMesh(this.keep(ball(.24, 8, 6)), m.puff, this.steam.length), X = new THREE.Matrix4(); this.steam.forEach(([x, y, z, s], i) => o.setMatrixAt(i, X.makeScale(s, s, s).setPosition(x, y, z))); o.frustumCulled = false; o.renderOrder = 2; this.keep(o); this.group.add(o); }
    if (this.crowds.length) this.people(); if (glow.length) this.mesh(merge(glow), m.glow).renderOrder = 1; this.lists = this.sheet = null; return this.group;
  }
  people() { // all of them in one mesh when they are dressed alike
    const X = new THREE.Matrix4(), C = new THREE.Color(), H = this.haze; for (const { spots, cols, extra, mix, size } of this.crowds) {
      const fan = merge([paint(ball(.3, 9, 6), '#fff', [0, 0, 0], [1, 1.25, .9]), paint(ball(.24, 9, 6), '#ffe3cc', [0, .5, 0]), paint(ball(.09, 6, 4), '#fff', [-.32, .34, .06]), paint(ball(.09, 6, 4), '#fff', [.32, .34, .06]), ...extra.map(e => paint(...e))]), o = new THREE.InstancedMesh(this.keep(fan), mats().fan, spots.length);
      spots.forEach(([x, y, z], i) => { const k = (.92 + (i * 37 % 10) * .02) * size; o.setMatrixAt(i, X.makeScale(k, k, k).setPosition(x, y + .1, z)); o.setColorAt(i, C.set(cols[(i * 5 + (i >> 2)) % cols.length]).lerp(H, mix)); }); o.frustumCulled = false; this.keep(o); this.group.add(o);
    }
  }
  signs() { // shelves: the tallest first, side by side
    const list = [...this.sheet].sort((a, b) => b.H - a.H); let x = 2, y = 2, high = 0; for (const s of list) { if (x + s.W + 2 > ATLAS) { x = 2; y += high + 3; high = 0; } s.x = x; s.y = y; x += s.W + 3; high = Math.max(high, s.H); } this.sheetFull = y + high; const size = this.sheetFull > ATLAS ? ATLAS * 2 : ATLAS;
    const map = this.keep(pic(ATLAS, size, c => { for (const s of list) { c.save(); c.translate(s.x, s.y); c.beginPath(); c.rect(0, 0, s.W, s.H); c.clip(); s.draw(c, s.W, s.H); c.restore(); } })), geos = list.map(s => { const g = new THREE.PlaneGeometry(s.w, s.h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, (s.x + uv.getX(i) * s.W) / ATLAS, 1 - (s.y + (1 - uv.getY(i)) * s.H) / size); return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...s.at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...s.r)), new THREE.Vector3(1, 1, 1))); });
    this.mesh(merge(geos), this.keep(new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: .05 })));
  }
  dispose() { for (const x of this.trash) x.dispose(); this.trash = []; }
}
// Lettering for signs. text(x, w, h, 'OPEN', { back, col, edge }): as large as it fits, one line per entry of an array
export const text = (x, w, h, words, { back, col = '#fff4dc', edge, frame, font = 'Lilita, sans-serif', pad = .1 } = {}) => {
  const lines = [words].flat(); if (back) { x.fillStyle = back; x.fillRect(0, 0, w, h); } if (frame) { x.strokeStyle = frame; x.lineWidth = Math.min(w, h) * .09; x.strokeRect(x.lineWidth / 2, x.lineWidth / 2, w - x.lineWidth, h - x.lineWidth); }
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; const each = h * (1 - pad * 2) / lines.length; let s = each * .95; for (const l of lines) { x.font = `${s}px ${font}`; s = Math.min(s, s * w * (1 - pad * 2) / (x.measureText(l).width || 1)); } x.font = `${s}px ${font}`;
  lines.forEach((l, i) => { const y = h * pad + each * (i + .54); if (edge) { x.strokeStyle = edge; x.lineWidth = s * .2; x.strokeText(l, w / 2, y); } x.fillStyle = col; x.fillText(l, w / 2, y); });
};
export { THREE, paint, box, tube, ball };
