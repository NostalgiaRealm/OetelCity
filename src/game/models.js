// Small procedural models. Each is one merged, vertex-coloured geometry (one draw call). Forward is -z, ground is y = 0.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import * as P from './people.js';

export const material = new THREE.MeshLambertMaterial({ vertexColors: true });

export function part(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (rx || ry || rz) g.applyQuaternion(new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)));
  g.translate(x, y, z);
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv');
  return g;
}
export const box = (w, h, d, color, x, y, z, rx, ry, rz) => part(new THREE.BoxGeometry(w, h, d), color, x, y, z, rx, ry, rz);
export const cyl = (r0, r1, h, n, color, x, y, z, rx, ry, rz) => part(new THREE.CylinderGeometry(r0, r1, h, n), color, x, y, z, rx, ry, rz);
export const ball = (r, color, x, y, z, d = 1) => part(new THREE.IcosahedronGeometry(r, d), color, x, y, z);
// indexed on purpose: the large non-indexed market mesh drew stray triangles on an AMD GPU (Chromium, ANGLE Vulkan)
export const merge = (parts) => mergeVertices(mergeGeometries(parts));
/** Same, for geometries that keep their own attributes (textured signs). */
export const mergeAll = merge;
export const mesh = (parts) => new THREE.Mesh(merge(parts), material);

// ---- people that are part of a stall; everybody else (the player too) is drawn by verkeer/soep.js from the same shapes
/** One standing figure as a single non-indexed geometry, to merge with box() parts (stall vendors). */
export function standingGeometry(coat = 0x2d5fa8, legs = 0x26344d, skin = 0xe0a986, hair = 'short', hairColor = 0x4a2f1c) {
  const colors = { skin, top: coat, bottom: legs, accent: 0xf4f2ee, hair: hairColor };
  return P.plain([P.BODIES.jacket(), P.headGeometry(), P.hairGeometry(hair)].map((g) => P.bake(g, colors))).toNonIndexed();
}
