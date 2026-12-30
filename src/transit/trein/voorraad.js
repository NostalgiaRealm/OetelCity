// The shapes of all cars: one per drawing, livery and level of detail, shared by every train that uses it.
import * as THREE from 'three';
import { teken } from './tekening.js';

const af = new Map(), wacht = new Map(), naam = (key, kleur, lvl, len) => `${key}|${kleur}|${lvl}|${len.toFixed(2)}`;
function net(q) { if (!q) return null; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(q.p, 3)); g.setAttribute('aN', new THREE.BufferAttribute(q.n, 4, true)); g.setAttribute('aC', new THREE.BufferAttribute(q.c, 4, true)); g.setAttribute('aR', new THREE.BufferAttribute(q.r, 4)); g.setIndex(new THREE.BufferAttribute(q.i, 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(q.bol[0], q.bol[1], q.bol[2]), q.bol[3]); return g; }
const zet = (k, v) => { wacht.delete(k); if (!af.has(k)) af.set(k, { ...v, b: net(v.b), g: net(v.g) }); return af.get(k); };
/** Shape of a car, drawn right here when it is not there yet: { b, g, assen, pantos, ogen, driehoeken }. */
export function vorm(key, kleur, lvl, len) { const k = naam(key, kleur, lvl, len); return af.get(k) ?? zet(k, teken(key, kleur, lvl, len)); }

let werker; const zelf = () => { for (const [k, a] of wacht) { zet(k, teken(...a)); break; } if (wacht.size) setTimeout(zelf, 60); }; // without a worker: one at a time on the main thread
function start() { werker = null; if (typeof Worker === 'undefined') return; try { werker = new Worker(new URL('./bouwer.js', import.meta.url), { type: 'module' }); werker.onmessage = ({ data: [k, v] }) => zet(k, v); werker.onerror = (e) => { e.preventDefault?.(); werker = null; if (wacht.size) zelf(); }; } catch { werker = null; } }
/** The shape if it is there; otherwise the worker gets the order and null comes back. */
export function vraag(key, kleur, lvl, len) { const k = naam(key, kleur, lvl, len), v = af.get(k); if (v) return v; if (!wacht.has(k)) { if (werker === undefined) start(); const a = [key, kleur, lvl, len]; wacht.set(k, a); if (werker) werker.postMessage([k, ...a]); else if (wacht.size === 1) setTimeout(zelf, 30); } return null; }
export const bezig = () => wacht.size > 0;
