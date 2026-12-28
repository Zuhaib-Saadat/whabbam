// Hit effects in the 3D scene: star bursts, rings and flying bits. Everything is reused, nothing is created during a fight.
import * as THREE from 'three';
import { starShape } from './toy.js';
import { SPARKS } from './wardrobe.js';
export class Fx {
  constructor(scene, camera) {
    this.camera = camera; this.pops = []; this.rings = []; this.shake = 0; this.zoom = 0;
    const burst = (r0, r1, n) => new THREE.ShapeGeometry(starShape(r0, r1, n));
    for (let i = 0; i < 6; i++) { const g = new THREE.Group(), a = new THREE.Mesh(burst(1.12, .62, 9), new THREE.MeshBasicMaterial({ color: '#1c0f2e', depthTest: false, transparent: true })), b = new THREE.Mesh(burst(1, .55, 9), new THREE.MeshBasicMaterial({ depthTest: false, transparent: true })), c = new THREE.Mesh(burst(.62, .32, 9), new THREE.MeshBasicMaterial({ color: '#fff', depthTest: false, transparent: true })); a.renderOrder = 20; b.renderOrder = 21; c.renderOrder = 22; g.add(a, b, c); g.visible = false; scene.add(g); this.pops.push({ g, b, t: 9, size: 1 }); }
    for (let i = 0; i < 4; i++) { const m = new THREE.Mesh(new THREE.RingGeometry(.82, 1, 40), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, side: THREE.DoubleSide })); m.renderOrder = 19; m.visible = false; scene.add(m); this.rings.push({ m, t: 9, size: 1 }); }
    const N = this.N = 160; this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(.045, 0), new THREE.MeshBasicMaterial(), N); this.bits.frustumCulled = false; this.b = [...Array(N)].map(() => ({ t: 9, life: 1, p: new THREE.Vector3(), v: new THREE.Vector3(), s: 1 })); this.next = 0; this.M = new THREE.Matrix4(); this.C = new THREE.Color(); for (let i = 0; i < N; i++) { this.bits.setMatrixAt(i, this.M.makeScale(0, 0, 0)); this.bits.setColorAt(i, this.C); } scene.add(this.bits);
  }
  pop(at, size, color) { const q = this.pops.reduce((a, b) => a.t > b.t ? a : b); q.t = 0; q.size = size; q.g.position.copy(at); q.g.quaternion.copy(this.camera.quaternion); q.g.rotateZ(Math.random() * 6); q.b.material.color.set(color); q.g.visible = true; }
  wave(at, size, color, flat) { const q = this.rings.reduce((a, b) => a.t > b.t ? a : b); q.t = 0; q.size = size; q.m.position.copy(at); if (flat) q.m.rotation.set(-Math.PI / 2, 0, 0); else q.m.quaternion.copy(this.camera.quaternion); q.m.material.color.set(color); q.m.visible = true; }
  spray(at, n, colors, speed = 3, up = 1.5) { colors = this.tint || colors; for (let i = 0; i < n; i++) { const k = this.next = (this.next + 1) % this.N, q = this.b[k]; q.t = 0; q.life = .35 + Math.random() * .45; q.p.copy(at); q.v.set(Math.random() - .5, Math.random() - .35, Math.random() - .2).normalize().multiplyScalar(speed * (.4 + Math.random())); q.v.y += up; q.s = .6 + Math.random() * 1.3; this.bits.setColorAt(k, this.C.set(colors[i % colors.length])); } this.bits.instanceColor.needsUpdate = true; }
  dress(kind) { const [make, tint] = SPARKS[kind]; this.bits.geometry.dispose(); this.bits.geometry = make(); this.tint = tint; }
  step(dt) {
    for (const q of this.pops) if (q.g.visible) { q.t += dt; const u = q.t / .2; if (u >= 1) { q.g.visible = false; continue; } q.g.scale.setScalar(q.size * (.45 + .75 * Math.sqrt(u))); for (const m of q.g.children) m.material.opacity = u < .55 ? 1 : (1 - u) / .45; }
    for (const q of this.rings) if (q.m.visible) { q.t += dt; const u = q.t / .42; if (u >= 1) { q.m.visible = false; continue; } q.m.scale.setScalar(q.size * (.2 + Math.sqrt(u))); q.m.material.opacity = (1 - u) * .9; }
    this.b.forEach((q, i) => { if (q.t > q.life) return; q.t += dt; q.v.y -= 9 * dt; q.p.addScaledVector(q.v, dt); if (q.p.y < .04 && q.v.y < 0) { q.p.y = .04; q.v.y *= -.4; } const s = q.t > q.life ? 0 : q.s * (1 - q.t / q.life * .7); this.bits.setMatrixAt(i, this.M.makeScale(s, s, s).setPosition(q.p)); }); this.bits.instanceMatrix.needsUpdate = true;
    this.shake = Math.max(0, this.shake - dt * (2 + this.shake * 6)); this.zoom += (0 - this.zoom) * Math.min(1, dt * 9);
  }
}
