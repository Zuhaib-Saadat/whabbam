// The ring, the crowd and the lights.
import * as THREE from 'three';
import { paint, box, tube, ball, merge, toon, toy, starShape } from './toy.js';
const pic = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };

export class Arena {
  constructor(scene) {
    scene.background = pic(4, 256, x => { const g = x.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#1b0b3a'); g.addColorStop(.45, '#5b1f7a'); g.addColorStop(.62, '#c2417f'); g.addColorStop(1, '#2a1147'); x.fillStyle = g; x.fillRect(0, 0, 4, 256); });
    scene.add(new THREE.HemisphereLight('#fff1dc', '#7d4bb0', 1.9)); const sun = new THREE.DirectionalLight('#fff', 2.1); sun.position.set(-2.5, 6, 5); scene.add(sun);
    const mat = pic(512, 512, x => {
      x.fillStyle = '#2fc4b2'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#28b0a3'; for (let i = 0; i < 8; i += 2) x.fillRect(i * 64, 0, 64, 512); x.strokeStyle = '#fff4dc'; x.lineWidth = 12; x.strokeRect(26, 26, 460, 460);
      x.translate(256, 256); x.fillStyle = '#fff4dc'; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.fill(); x.fillStyle = '#ff4b4b'; x.beginPath(); x.arc(0, 0, 100, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI - Math.PI / 2, r = i % 2 ? 36 : 84; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill();
    });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 6.4), new THREE.MeshBasicMaterial({ map: mat })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
    const L = 3.2, list = [paint(box(6.9, .5, 6.9), '#ff4b4b', [0, -.262, 0]), paint(box(6.95, .1, 6.95), '#fff4dc', [0, -.07, 0])];
    for (const [x, z, c] of [[-L, -L, '#ff4b4b'], [L, -L, '#3d6bff'], [-L, L, '#3d6bff'], [L, L, '#ff4b4b']]) { list.push(paint(tube(.09, .09, 1.7), '#e9e0f5', [x, .85, z]), paint(ball(.14, 12, 8), '#ffd23f', [x, 1.75, z])); for (const y of [.55, .95, 1.35]) list.push(paint(box(.26, .26, .26), c, [x * .97, y, z * .97], 1, [0, .78, 0])); }
    [[.55, '#fff4dc'], [.95, '#ff4b4b'], [1.35, '#fff4dc']].forEach(([y, c]) => { list.push(paint(tube(.035, .035, L * 2, 8), c, [0, y, -L], 1, [0, 0, Math.PI / 2])); for (const s of [-1, 1]) list.push(paint(tube(.035, .035, L * 2, 8), c, [s * L, y, 0], 1, [Math.PI / 2, 0, 0])); });
    scene.add(new THREE.Mesh(merge(list), toon()));

    // the crowd: one shape drawn many times, hopping in the graphics chip
    const fan = merge([paint(ball(.3, 9, 6), '#fff', [0, 0, 0], [1, 1.25, .9]), paint(ball(.24, 9, 6), '#ffe3cc', [0, .5, 0]), paint(ball(.09, 6, 4), '#fff', [-.32, .34, .06]), paint(ball(.09, 6, 4), '#fff', [.32, .34, .06])]), cols = ['#ff6b6b', '#ffd23f', '#3ddbb4', '#5b8cff', '#ff8ad8', '#ff9f1c', '#b388ff'];
    this.time = { value: 0 }; this.joy = { value: .2 }; const m = toon(); m.onBeforeCompile = s => { s.uniforms.uT = this.time; s.uniforms.uJoy = this.joy; s.vertexShader = 'uniform float uT, uJoy;\n' + s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position; float ph = float(gl_InstanceID) * 2.4; transformed.y += abs(sin(uT * (3. + 5. * uJoy) + ph)) * (.05 + .45 * uJoy);'); };
    const spots = []; for (let row = 0; row < 5; row++) for (let i = 0; i < 15 + row * 2; i++) spots.push([(i - (14 + row * 2) / 2) * .82 + (row % 2) * .3, .1 + row * .62, -5 - row * .95]); for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) spots.push([s * (4.9 + row * .95), .1 + row * .62, -3.8 + i * .9]);
    const crowd = new THREE.InstancedMesh(fan, m, spots.length), M = new THREE.Matrix4(), C = new THREE.Color(); spots.forEach(([x, y, z], i) => { const k = .92 + (i * 37 % 10) * .02; M.makeScale(k, k, k).setPosition(x, y, z); crowd.setMatrixAt(i, M); crowd.setColorAt(i, C.set(cols[(i * 5 + (i >> 2)) % cols.length]).lerp(new THREE.Color('#2a1147'), .58)); }); crowd.frustumCulled = false; scene.add(crowd);
    const steps = []; for (let r = 0; r < 5; r++) steps.push(paint(box(18, .62, .95), r % 2 ? '#3b1a5e' : '#4a2272', [0, -.55 + r * .62, -5 - r * .95])); scene.add(new THREE.Mesh(merge(steps), toon()));

    const beam = pic(64, 128, x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(26, 0); x.lineTo(38, 0); x.lineTo(64, 128); x.lineTo(0, 128); x.fill(); });
    this.beams = [-2.6, 0, 2.6].map((x, i) => { const b = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 7).translate(0, -3.5, 0), new THREE.MeshBasicMaterial({ map: beam, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 })); b.position.set(x, 7, -3.4); scene.add(b); return b; });
    this.stars = [0, 1, 2].map(() => { const s = toy([paint(new THREE.ExtrudeGeometry(starShape(.14, .06), { depth: .05, bevelEnabled: false }), '#ffd23f')], { ink: .016 }); s.visible = false; scene.add(s); return s; });
  }
  dizzy(at, t) { this.stars.forEach((s, i) => { s.visible = !!at; if (at) { const a = t * 4 + i * 2.094; s.position.set(at.x + Math.cos(a) * .55, at.y + .55 + Math.sin(a * 2) * .05, at.z + Math.sin(a) * .5); s.rotation.y = t * 5 + i; } }); }
  step(t, dt, joy) { this.time.value += dt * (1 + joy); this.joy.value += (joy - this.joy.value) * Math.min(1, dt * 4); this.beams.forEach((b, i) => b.rotation.z = Math.sin(t * .7 + i * 2) * .22); }
}
