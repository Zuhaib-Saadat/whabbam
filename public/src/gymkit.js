// What the speed bag, the weights and the treadmill share: flat signs that lie on top of everything, the camera in front of him, and his body between two poses.
import * as THREE from 'three';
import { mix } from './motion.js';
const INK = '#1c0f2e';
// a flat shape that nothing covers. order: which of them is on top
export const flat = (geo, col, order = 0, o = 1) => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: o, depthTest: false, depthWrite: false })); m.renderOrder = 20 + order; m.position.z = order * .004; return m; };
export const arrowShape = (s = 1) => { const a = new THREE.Shape(); [[0, .125], [.125, 0], [.055, 0], [.055, -.115], [-.055, -.115], [-.055, 0], [-.125, 0]].forEach(([x, y], i) => a[i ? 'lineTo' : 'moveTo'](x * s, y * s)); return new THREE.ShapeGeometry(a); };
export function badge(col) { const b = new THREE.Group(), way = flat(arrowShape(1.5), INK, 2); b.add(flat(new THREE.CircleGeometry(.3, 28), INK, 0), flat(new THREE.CircleGeometry(.25, 28), col, 1), way); b.way = way; return b; }
// He is seen from the front, from his feet up to top, and as wide as half on either side. low: 1 while something stands on the lower part of the screen, free: how much of its height is left above that
export function front(g, at, to, low, free, top, half, feet = .8, z = 1.05) { const c = g.fx.camera, k = Math.tan(c.fov * Math.PI / 360), f = mix(feet, free - .035, low), h0 = mix(.12, .15, low), d = Math.max(top / ((f - h0) * 2 * k), half / (k * c.aspect)), h = 2 * k * d; to.set(0, (f - .5) * h, z); at.set(0, to.y + .7, z + d); }
// before every pose of our own: gloves quick and clean, body where it belongs
export function ready(me, dt) { me.t += dt; me.trip = null; for (const s of ['left', 'right']) { const q = me.gloves[s]; q.k = 520; q.damp = 30; q.obj.skin.color.setRGB(1, 1, 1); q.obj.skin.emissive.setRGB(0, 0, 0); } me.turn(dt); me.body.position.set(0, 0, 0); me.body.rotation.set(0, 0, 0); }
export const posed = (me, mood, dt) => { me.mood(mood); me.trim(dt); me.finish(dt); };
// how high he is with whatever he has on his head
export const tall = me => Math.max(1.9, me.root.scale.y * me.S.head[1] + new THREE.Box3().setFromObject(me.head.obj).max.y - me.world(me.head).y);
export const lay = (g, kit) => { g.me.root.parent.add(kit.group); kit.group.visible = true; }, clear = kit => { if (kit) { kit.group.removeFromParent(); kit.group.visible = false; } };
