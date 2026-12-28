// Where the fight is: builds a place when it is needed (see places/), lights it, keeps it alive and throws it away again. The ring is always kept, and one other place.
import * as THREE from 'three';
import { paint, toy, starShape } from './toy.js';
import { Kit, pic, now } from './places/kit.js';
import { PLACES, place } from './places.js';

const lamps = () => [new THREE.HemisphereLight(), new THREE.DirectionalLight()], sky = p => pic(4, 256, x => { const g = x.createLinearGradient(0, 0, 0, 256); p.sky.forEach((s, i, l) => { const [c, at] = s.split(' '); g.addColorStop(at ? +at : i / (l.length - 1), c); }); x.fillStyle = g; x.fillRect(0, 0, 4, 256); });
function shine([hemi, sun], { sky, ground, power, sun: c, sunPower, from }) { hemi.color.set(sky); hemi.groundColor.set(ground); hemi.intensity = power; sun.color.set(c); sun.intensity = sunPower; sun.position.set(...from); }
export function build(p) { const t0 = performance.now(), kit = new Kit(p), step = p.build(kit), group = kit.done(); return { p, kit, group, step, sky: kit.keep(sky(p)), ms: performance.now() - t0 }; }

export class Arena {
  constructor(scene, gl) {
    this.scene = scene; this.gl = gl; this.lamps = lamps(); scene.add(...this.lamps); this.built = new Map(); this.pics = new Map(); this.queue = []; this.age = 0; this.go('ring');
    this.stars = [0, 1, 2].map(() => { const s = toy([paint(new THREE.ExtrudeGeometry(starShape(.14, .06), { depth: .05, bevelEnabled: false }), '#ffd23f')], { ink: .016 }); s.visible = false; scene.add(s); return s; });
  }
  get id() { return this.here?.p.id; }
  go(id) {
    const p = place(id) || PLACES[0]; if (this.id === p.id) return; let b = this.built.get(p.id); if (!b) { for (const [k, old] of this.built) if (k !== 'ring') { this.scene.remove(old.group); old.kit.dispose(); this.built.delete(k); } this.built.set(p.id, b = build(p)); this.scene.add(b.group); }
    if (this.here) this.here.group.visible = false; this.here = b; b.group.visible = true; this.scene.background = b.sky; shine(this.lamps, p.light); b.step?.(0, 0, .2); b.group.updateMatrixWorld(true);
  }
  dizzy(at, t) { this.stars.forEach((s, i) => { s.visible = !!at; if (at) { const a = t * 4 + i * 2.094; s.position.set(at.x + Math.cos(a) * .55, at.y + .55 + Math.sin(a * 2) * .05, at.z + Math.sin(a) * .5); s.rotation.y = t * 5 + i; } }); }
  step(t, dt, joy) {
    now.time.value += dt * (1 + joy); now.joy.value += (joy - now.joy.value) * Math.min(1, dt * 4); now.busy.value = document.body.classList.contains('calm') ? 0 : 1; this.age += dt; this.here.step?.(t, dt, now.joy.value);
    if (this.queue.length && (this.wait = !this.wait)) this.paint(this.queue.shift()); // one picture every other frame
  }
  // Small pictures of the places for the chooser, drawn by the game itself in a corner of the screen just before the real picture, so a new place has one too
  picture(canvas) { const p = this.pics.get(canvas.dataset.place); if (p) canvas.getContext('2d').drawImage(p, 0, 0); else if (this.gl) this.queue.push(canvas); }
  paint(c) {
    const id = c.dataset.place, gl = this.gl; if (!c.isConnected) return; if (this.pics.has(id)) return this.picture(c); const old = this.built.get(id), b = old || build(place(id)), W = 192, H = 144;
    if (!this.set) { this.set = new THREE.Scene(); this.setLamps = lamps(); this.set.add(...this.setLamps); this.eye = new THREE.PerspectiveCamera(38, W / H, .1, 60); this.eye.position.set(0, 2.4, 6); this.eye.lookAt(0, 2.05, -3); } shine(this.setLamps, b.p.light); this.set.background = b.sky; const seen = b.group.visible; b.group.visible = true; b.step?.(3, 0, .2); this.set.add(b.group);
    const r = gl.getPixelRatio(), D = gl.domElement; gl.setViewport(0, 0, W / r, H / r); gl.setScissor(0, 0, W / r, H / r); gl.setScissorTest(true); gl.render(this.set, this.eye); gl.setScissorTest(false); gl.setViewport(0, 0, D.width / r, D.height / r); const q = Object.assign(document.createElement('canvas'), { width: W, height: H }); q.getContext('2d').drawImage(D, 0, D.height - H, W, H, 0, 0, W, H);
    this.pics.set(id, q); if (old) { this.scene.add(b.group); b.group.visible = seen; } else { this.set.remove(b.group); this.set.background = null; b.kit.dispose(); } this.picture(c);
  }
}
