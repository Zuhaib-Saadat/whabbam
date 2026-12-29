// The boxing ring: home. The menu, the locker room and the champ live here.
import { THREE, box, tube, ball, pic } from './kit.js';
export default {
  id: 'ring', name: 'THE BIG RING', boxers: ['champ'], sky: ['#1b0b3a', '#5b1f7a .45', '#c2417f .62', '#2a1147'], haze: '#2a1147', dull: 0,
  light: { sky: '#fff1dc', ground: '#7d4bb0', power: 1.9, sun: '#ffffff', sunPower: 2.1, from: [-2.5, 6, 5] },
  build(k) {
    const mat = k.keep(pic(512, 512, x => {
      x.fillStyle = '#2fc4b2'; x.fillRect(0, 0, 512, 512); x.fillStyle = '#28b0a3'; for (let i = 0; i < 8; i += 2) x.fillRect(i * 64, 0, 64, 512); x.strokeStyle = '#fff4dc'; x.lineWidth = 12; x.strokeRect(26, 26, 460, 460);
      x.translate(256, 256); x.fillStyle = '#fff4dc'; x.beginPath(); x.arc(0, 0, 118, 0, 7); x.fill(); x.fillStyle = '#ff4b4b'; x.beginPath(); x.arc(0, 0, 100, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 5 * Math.PI - Math.PI / 2, r = i % 2 ? 36 : 84; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill();
    }));
    k.mesh(new THREE.PlaneGeometry(6.4, 6.4).rotateX(-Math.PI / 2), k.keep(new THREE.MeshBasicMaterial({ map: mat })));
    const L = 3.2, put = (...a) => k.far(...a); put(box(6.9, .5, 6.9), '#ff4b4b', [0, -.262, 0]); put(box(6.95, .1, 6.95), '#fff4dc', [0, -.07, 0]);
    for (const [x, z, c] of [[-L, -L, '#ff4b4b'], [L, -L, '#3d6bff'], [-L, L, '#3d6bff'], [L, L, '#ff4b4b']]) { put(tube(.09, .09, 1.7), '#e9e0f5', [x, .85, z]); put(ball(.14, 12, 8), '#ffd23f', [x, 1.75, z]); for (const y of [.55, .95, 1.35]) put(box(.26, .26, .26), c, [x * .97, y, z * .97], 1, [0, .78, 0]); }
    [[.55, '#fff4dc'], [.95, '#ff4b4b'], [1.35, '#fff4dc']].forEach(([y, c]) => { put(tube(.035, .035, L * 2, 8), c, [0, y, -L], 1, [0, 0, Math.PI / 2]); for (const s of [-1, 1]) put(tube(.035, .035, L * 2, 8), c, [s * L, y, 0], 1, [Math.PI / 2, 0, 0]); });
    const spots = []; for (let row = 0; row < 5; row++) for (let i = 0; i < 15 + row * 2; i++) spots.push([(i - (14 + row * 2) / 2) * .82 + (row % 2) * .3, row * .62, -5 - row * .95]); for (const s of [-1, 1]) for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) spots.push([s * (4.9 + row * .95), row * .62, -3.8 + i * .9]); k.fans(spots);
    for (let r = 0; r < 5; r++) put(box(18, .62, .95), r % 2 ? '#3b1a5e' : '#4a2272', [0, -.55 + r * .62, -5 - r * .95]);
    const map = k.keep(pic(64, 128, x => { const g = x.createLinearGradient(0, 0, 0, 128); g.addColorStop(0, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(26, 0); x.lineTo(38, 0); x.lineTo(64, 128); x.lineTo(0, 128); x.fill(); })), light = k.keep(new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: .5 })), cone = k.keep(new THREE.PlaneGeometry(2.6, 7).translate(0, -3.5, 0));
    const beams = [-2.6, 0, 2.6].map(x => { const b = new THREE.Mesh(cone, light); b.position.set(x, 7, -3.4); k.group.add(b); return b; });
    return t => beams.forEach((b, i) => { b.rotation.z = Math.sin(t * .7 + i * 2) * .22; });
  },
};
