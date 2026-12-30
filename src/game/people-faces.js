// 64 invented faces drawn on one canvas. Every face has its own skin and hair colour; none is based on a real person.
import * as THREE from 'three';

const T = 128, N = 8;
const SKINS = ['#f7d7c2', '#efc6a8', '#f2cdb0', '#e6b391', '#d9a17a', '#c68a60', '#a86e48', '#8a5636', '#6c4029', '#4f2f20'];
const HAIRS = ['#1d1410', '#3a2417', '#5a3a20', '#7a5230', '#a67c45', '#d2ae6a', '#e3c98a', '#8c3c18', '#b4581f'];
const GREYS = ['#8d8a86', '#b9b6b0', '#dedbd4', '#a29a90'];
const EYES = ['#3a2210', '#2c1a0c', '#4a7ab0', '#5a8a9a', '#4f7040', '#6a5a30', '#6a7078'];

let seed = 1529; // fixed: the same faces after every reload
const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = (a) => a[rnd() * a.length | 0];
const range = (a, b) => a + rnd() * (b - a);

const GROUPS = [['child', null, 12], ['adult', 'f', 20], ['adult', 'm', 20], ['old', 'f', 6], ['old', 'm', 6]];
/** Descriptions only; the drawing follows the same list. skin and hair are hex numbers. */
export const FACES = [];
for (const [age, sex, n] of GROUPS) for (let i = 0; i < n; i++) {
  // a mix of light, tan and dark skin, light ones most often; dark skin goes with dark hair
  const k = [0, 1, 2, 3, 4, 0, 5, 6, 1, 7, 2, 8, 0, 3, 1, 9, 2, 4, 0, 5][(i + (sex === 'm' ? 7 : 0) + (age === 'old' ? 11 : 0)) % 20];
  const hair = age === 'old' ? pick(GREYS) : k >= 6 ? pick(HAIRS.slice(0, 2)) : k >= 4 ? pick(HAIRS.slice(0, 3)) : pick(HAIRS);
  FACES.push({ age, sex: sex ?? (i % 2 ? 'f' : 'm'), skinCss: SKINS[k], hairCss: hair, skin: parseInt(SKINS[k].slice(1), 16), hair: parseInt(hair.slice(1), 16) });
}

function drawFace(g, f) {
  const old = f.age === 'old', child = f.age === 'child', woman = f.sex === 'f', dark = 'rgba(60,30,20,';
  g.fillStyle = f.skinCss; g.fillRect(0, 0, T, T);
  g.lineCap = 'round'; g.lineJoin = 'round';
  const line = (pts, w, style) => { g.strokeStyle = style; g.lineWidth = w; g.beginPath(); g.moveTo(pts[0], pts[1]); if (pts.length === 6) g.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else g.lineTo(pts[2], pts[3]); g.stroke(); };
  const oval = (x, y, rx, ry, style, rot = 0) => { g.fillStyle = style; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill(); };
  // cheeks
  const blush = child ? 0.3 : rnd() < 0.4 ? 0.22 : 0.08;
  for (const s of [-1, 1]) { const x = 64 + s * 24, gr = g.createRadialGradient(x, 80, 1, x, 80, 13); gr.addColorStop(0, `rgba(210,70,60,${blush})`); gr.addColorStop(1, 'rgba(210,70,60,0)'); g.fillStyle = gr; g.fillRect(x - 14, 66, 28, 28); }
  // eyes
  const gap = range(15.5, 19.5), ey = child ? 66 : 62, ew = range(7, 8.8) * (child ? 1.05 : 1), eh = range(3.6, 5.4) * (child ? 1.2 : old ? 0.8 : 1), tilt = range(-0.12, 0.16), iris = f.skin < 0xa00000 ? pick(EYES.slice(0, 2)) : pick(EYES);
  const liner = woman && !child && rnd() < 0.55, shadow = liner && rnd() < 0.4 ? pick(['rgba(90,60,140,.35)', 'rgba(60,110,120,.35)', 'rgba(150,90,50,.35)']) : null;
  for (const s of [-1, 1]) {
    const x = 64 + s * gap, rot = -s * tilt;
    if (shadow) oval(x, ey - 3, ew + 1.5, eh + 1.5, shadow, rot);
    oval(x, ey, ew, eh, '#f6f1ec', rot);
    oval(x, ey + 0.4, eh * 0.92, eh * 0.92, iris); oval(x, ey + 0.4, eh * 0.44, eh * 0.44, '#0c0806'); oval(x - 1.3, ey - 1, 1.2, 1.2, '#ffffff');
    line([x - ew - 0.5, ey + 0.5 - s * tilt * 2, x, ey - eh * 1.75, x + ew + 0.5, ey + 0.5 + s * tilt * 2], liner ? 3 : 1.8, liner ? '#1a0c08' : `${dark}.75)`);
    if (liner) line([x + s * ew, ey, x + s * (ew + 4), ey - 4], 2, '#1a0c08');
    line([x - ew + 2, ey + eh - 0.5, x, ey + eh + 1.3, x + ew - 2, ey + eh - 0.5], 1, `${dark}.3)`);
  }
  // brows
  const bw = woman || child ? range(1.8, 3) : range(3.2, 5.6), by = ey - range(9, 13), arch = range(-1, 6), slant = range(-2.5, 2.5);
  g.globalAlpha = 0.92;
  for (const s of [-1, 1]) line([64 + s * (gap - 9), by + slant, 64 + s * gap, by - arch, 64 + s * (gap + 10), by + 2], bw, f.hairCss);
  g.globalAlpha = 1;
  // nose
  const nw = range(5, 9.5) * (child ? 0.75 : 1), ny = child ? 82 : range(83, 88);
  line([64 - 3.5, ey + 3, 64 - 5, ny - 10, 64 - nw * 0.8, ny - 2], 1.6, `${dark}.25)`);
  line([64 - nw, ny - 2, 64, ny + 4.5, 64 + nw, ny - 2], 2, `${dark}.45)`);
  oval(64 - nw * 0.6, ny - 0.5, 1.8, 1.1, `${dark}.55)`); oval(64 + nw * 0.6, ny - 0.5, 1.8, 1.1, `${dark}.55)`);
  oval(63, ny - 7, 2.5, 5, 'rgba(255,255,255,.16)');
  // mouth
  const my = child ? 99 : range(99, 104), mw = range(10, 17) * (child ? 0.75 : 1), smile = range(-1, 7);
  const lipstick = woman && !child && rnd() < 0.6, lip = lipstick ? pick(['#b01830', '#c8405a', '#8a1a2a', '#d0604a']) : f.skin < 0xa00000 ? '#6c2e2a' : '#a85048';
  if (rnd() < (child ? 0.5 : 0.22)) {
    g.fillStyle = '#4a1614'; g.beginPath(); g.moveTo(64 - mw, my - 2); g.quadraticCurveTo(64, my + 13, 64 + mw, my - 2); g.closePath(); g.fill();
    g.fillStyle = '#f4efe6'; g.fillRect(64 - mw * 0.7, my - 1.8, mw * 1.4, 3.4);
    line([64 - mw, my - 2, 64, my - 3, 64 + mw, my - 2], 2, lip);
  } else {
    g.fillStyle = lip; g.globalAlpha = lipstick ? 0.95 : 0.8; g.beginPath();
    g.moveTo(64 - mw, my - smile * 0.5); g.quadraticCurveTo(64 - mw * 0.4, my - 4.5, 64, my - 2); g.quadraticCurveTo(64 + mw * 0.4, my - 4.5, 64 + mw, my - smile * 0.5);
    g.quadraticCurveTo(64, my + 7 + smile * 0.6 + (woman ? 1.5 : 0), 64 - mw, my - smile * 0.5); g.fill(); g.globalAlpha = 1;
    line([64 - mw, my - smile * 0.5, 64, my + smile * 0.7, 64 + mw, my - smile * 0.5], 1.6, `${dark}.8)`);
  }
  // age and freckles
  if (old || (!child && rnd() < 0.15)) {
    const a = old ? 0.4 : 0.22, w = `${dark}${a})`;
    for (let i = 0; i < 3; i++) line([44 + i * 2, 34 + i * 6, 64, 30 + i * 6 + range(-2, 2), 84 - i * 2, 34 + i * 6], 1.3, w);
    for (const s of [-1, 1]) {
      line([64 + s * (nw + 3), ny - 3, 64 + s * (mw + 7), ny + 6, 64 + s * (mw + 3), my + 4], 1.5, w);
      for (const d of [-4, 0, 4]) line([64 + s * (gap + ew + 2), ey + d * 0.4, 64 + s * (gap + ew + 8), ey + d], 1, w);
      line([64 + s * (gap - 6), ey + 9, 64 + s * gap, ey + 12, 64 + s * (gap + 6), ey + 9], 1.2, w);
    }
  }
  if ((child && rnd() < 0.45) || f.hairCss === '#8c3c18' || f.hairCss === '#b4581f' || rnd() < 0.06) for (let i = 0; i < 46; i++) oval(64 + range(-32, 32), 76 + range(-7, 8), range(0.7, 1.5), range(0.7, 1.4), 'rgba(140,70,30,.45)');
  // beard, moustache
  if (!woman && !child) {
    const r = rnd();
    g.fillStyle = f.hairCss; g.strokeStyle = f.hairCss;
    if (r < 0.2) { // full beard
      g.beginPath(); g.moveTo(20, 74); g.quadraticCurveTo(30, 96, 64 - mw - 2, my - 6); g.quadraticCurveTo(64, my - 11, 64 + mw + 2, my - 6); g.quadraticCurveTo(98, 96, 108, 74); g.lineTo(114, 128); g.lineTo(14, 128); g.fill();
      oval(64, my + 1, mw * 0.72, 3.6, lip); line([64 - mw * 0.7, my, 64, my + 2, 64 + mw * 0.7, my], 1.3, `${dark}.8)`);
    } else if (r < 0.38) { g.globalAlpha = 0.45; for (let i = 0; i < 520; i++) { const x = range(26, 102), y = range(86, 126); if (Math.abs(x - 64) < mw + 2 && Math.abs(y - my) < 7) continue; g.fillRect(x, y, 1.3, 1.3); } g.globalAlpha = 1; }
    else if (r < 0.46) { g.beginPath(); g.ellipse(64, 118, 15, 11, 0, 0, Math.PI * 2); g.fill(); line([64 - mw - 2, my + 6, 64 - mw - 3, my - 4, 64, my - 6], 3, f.hairCss); line([64, my - 6, 64 + mw + 3, my - 4, 64 + mw + 2, my + 6], 3, f.hairCss); }
    if ((r > 0.38 && r < 0.6) || r < 0.2) { line([64 - mw - 2, my - 1, 64 - mw * 0.5, my - 10, 64, my - 6], 4.5, f.hairCss); line([64, my - 6, 64 + mw * 0.5, my - 10, 64 + mw + 2, my - 1], 4.5, f.hairCss); }
  }
  // glasses
  if (rnd() < (old ? 0.6 : child ? 0.12 : 0.24)) {
    const sun = !old && !child && rnd() < 0.18, round = rnd() < 0.5, frame = pick(['#1c1c1e', '#5a2a18', '#8a8f96', '#a01830', '#b08a30']);
    g.strokeStyle = frame; g.lineWidth = 2.4;
    for (const s of [-1, 1]) {
      g.beginPath(); if (round) g.ellipse(64 + s * gap, ey + 0.5, 11.5, 10.5, 0, 0, Math.PI * 2); else g.roundRect(64 + s * gap - 12, ey - 8, 24, 16, 4);
      if (sun) { g.fillStyle = 'rgba(20,24,34,.93)'; g.fill(); } g.stroke();
      line([64 + s * (gap + 12), ey - 3, 64 + s * 62, ey - 1], 2.4, frame);
    }
    line([64 - gap + 11, ey - 2, 64, ey - 7, 64 + gap - 11, ey - 2], 2, frame);
  }
}

let tex = null;
/** The atlas: tile t is at column t % 8, row floor(t / 8) from the top. */
export function faceTexture() {
  if (tex) return tex;
  const cv = document.createElement('canvas'); cv.width = cv.height = T * N;
  const g = cv.getContext('2d');
  FACES.forEach((f, i) => { g.save(); g.translate((i % N) * T, (i / N | 0) * T); g.beginPath(); g.rect(0, 0, T, T); g.clip(); drawFace(g, f); g.restore(); });
  tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  return tex;
}
