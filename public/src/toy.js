// Toy-like shapes: painted pieces merged into one mesh each, with stepped shading and a dark outline.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/utils/BufferGeometryUtils.js';

const ramp = new THREE.DataTexture(new Uint8Array([120, 190, 255]), 3, 1, THREE.RedFormat); ramp.minFilter = ramp.magFilter = THREE.NearestFilter; ramp.needsUpdate = true;
export const toon = (o = {}) => new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: ramp, ...o });
const INK = '#1c0f2e';
const outline = width => { const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide }); m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${width.toFixed(4)};`); }; m.customProgramCacheKey = () => 'ink' + width; return m; };

export const ball = (r = 1, w = 24, h = 16) => new THREE.SphereGeometry(r, w, h);
export const tube = (r0, r1, h, n = 20) => new THREE.CylinderGeometry(r0, r1, h, n);
export const ring = (r, t, arc = Math.PI * 2, n = 24) => new THREE.TorusGeometry(r, t, 8, n, arc);
export const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
export const cone = (r, h, n = 14) => new THREE.ConeGeometry(r, h, n);
export const starShape = (r0, r1, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, r = i % 2 ? r1 : r0; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return s; };

// paint(shape, colour, position, scale, rotation)
export function paint(geo, color, p = [0, 0, 0], s = 1, r = [0, 0, 0]) {
  const g = geo.index ? geo : geo, c = new THREE.Color(color), n = g.attributes.position.count, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) col.set([c.r, c.g, c.b], i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.deleteAttribute('uv');
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s))); return g;
}
export const merge = list => mergeGeometries(list.map(g => g.index ? g.toNonIndexed() : g));
export function toy(list, { ink = .022, mat = toon() } = {}) {
  const geo = merge(list), g = new THREE.Group(), m = new THREE.Mesh(geo, mat); g.add(m); g.skin = mat;
  if (ink) { g.ink = new THREE.Mesh(geo, outline(ink)); g.add(g.ink); } return g;
}
