// LED destination displays: a dot-matrix font of our own, drawn dot by dot on a small canvas. One canvas holds the front, side and rear display of one text; buses with the same text share it.
import * as THREE from 'three';

/** 5 x 9 dots per character (rows 7 and 8 are the descender), one number per row, bit 16 = left dot. */
const F = {}, put = (chars, rows) => { const k = [...chars]; rows.trim().split(/\s+/).forEach((r, i) => { F[k[i]] = r.split(',').map((v) => parseInt(v, 32)); }); };
put('0123456789', 'e,h,h,h,h,h,e 4,c,4,4,4,4,e e,h,1,2,4,8,v v,2,4,2,1,h,e 2,6,a,i,v,2,2 v,g,u,1,1,h,e 6,8,g,u,h,h,e v,1,2,4,8,8,8 e,h,h,e,h,h,e e,h,h,f,1,2,c');
put('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'e,h,h,v,h,h,h u,h,h,u,h,h,u e,h,g,g,g,h,e s,i,h,h,h,i,s v,g,g,u,g,g,v v,g,g,u,g,g,g e,h,g,n,h,h,f h,h,h,v,h,h,h e,4,4,4,4,4,e 7,2,2,2,2,i,c h,i,k,o,k,i,h g,g,g,g,g,g,v h,r,l,l,h,h,h h,h,p,l,j,h,h e,h,h,h,h,h,e u,h,h,u,g,g,g e,h,h,h,l,i,d u,h,h,u,k,i,h f,g,g,e,1,1,u v,4,4,4,4,4,4 h,h,h,h,h,h,e h,h,h,h,h,a,4 h,h,h,l,l,l,a h,h,a,4,a,h,h h,h,h,a,4,4,4 v,1,2,4,8,g,v');
put('abcdefghijklmnopqrstuvwxyz', '0,0,e,1,f,h,f g,g,m,p,h,h,u 0,0,e,g,g,h,e 1,1,d,j,h,h,f 0,0,e,h,v,g,e 6,9,8,s,8,8,8 0,0,f,h,h,f,1,1,e g,g,m,p,h,h,h 4,0,c,4,4,4,e 2,0,6,2,2,2,2,i,c 8,8,9,a,c,a,9 c,4,4,4,4,4,e 0,0,q,l,l,l,l 0,0,m,p,h,h,h 0,0,e,h,h,h,e 0,0,u,h,h,u,g,g,g 0,0,f,h,h,f,1,1,1 0,0,m,p,g,g,g 0,0,e,g,e,1,u 8,8,s,8,8,9,6 0,0,h,h,h,j,d 0,0,h,h,h,a,4 0,0,h,h,l,l,a 0,0,h,a,4,a,h 0,0,h,h,h,f,1,1,e 0,0,v,2,4,8,v');
put(".,'-+/&():!", '0,0,0,0,0,c,c 0,0,0,0,0,c,4,8 c,4,8,0,0,0,0 0,0,0,e,0,0,0 0,4,4,v,4,4,0 1,1,2,4,8,g,g c,i,k,8,l,i,d 2,4,8,8,8,4,2 8,4,2,2,2,4,8 0,c,c,0,c,c,0 4,4,4,4,4,0,4');
for (const [c, base, top] of [['é', 'e', [2, 4]], ['è', 'e', [8, 4]], ['ë', 'e', [10, 0]], ['ê', 'e', [4, 10]], ['ö', 'o', [10, 0]], ['ü', 'u', [10, 0]], ['ï', 'i', [10, 0]], ['á', 'a', [2, 4]], ['à', 'a', [8, 4]], ['â', 'a', [4, 10]], ['ç', 'c', [0, 0]]]) { F[c] = F[base].slice(); F[c][0] = top[0]; F[c][1] = top[1]; } F['’'] = F["'"];
const span = (c) => { const m = (F[c] ?? []).reduce((a, r) => a | r, 0); if (!m) return [0, 3]; let a = 0, b = 4; while (!(m & (16 >> a))) a++; while (!(m & (16 >> b))) b--; return [a, b - a + 1]; };
const glyphs = (t) => [...String(t ?? '')].map((c) => (c === ' ' ? null : F[c] ? c : '-')), width = (t, k) => glyphs(t).reduce((n, c) => n + (c ? span(c)[1] : 2) + 1, -1) * k;

/** Sizes in dots: the whole canvas is 160 x 36; front 160 x 20, side 112 x 16, rear 48 x 16. */
export const LED = { w: 160, h: 36, voor: [0, 0, 160, 20], zij: [0, 20, 112, 16], achter: [112, 20, 48, 16] };
const AMBER = '#ffbe4d', cache = new Map();
/** Dark or light digits on a coloured line-number box, by brightness. */
const licht = (hex) => { const n = parseInt(hex.slice(1), 16); return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 160; }, bleek = (hex) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * .5 + 127).toString(16).padStart(2, '0')).join('')}`; // Yutong: the box shines almost white behind black digits (photo of 340); Irizar: white digits on the line colour (photo of 2)
export function tekenLed(g, K, { line, destination, via, lineColor, lineText, kleur = AMBER, blok }) {
  g.fillStyle = '#0b0a08'; g.fillRect(0, 0, LED.w * K, LED.h * K); const on = (x, y, c, b = .12) => { g.fillStyle = c; g.fillRect((x - b) * K, (y + .04) * K, K * (1 + 2 * b), K * .92); }; // dots flow together sideways, as they do on photos
  const text = (t, x, y, k, c) => { for (const ch of glyphs(t)) { if (!ch) { x += 3 * k; continue; } const [a, w] = span(ch); F[ch].forEach((r, j) => { for (let i = 0; i < w; i++) if (r & (16 >> (a + i))) for (let u = 0; u < k; u++) for (let v = 0; v < k; v++) on(x + i * k + u, y + j * k + v, c, k > 1 ? -.04 : .12); }); x += (w + 1) * k; } };
  const panel = ([X, Y, W, H], big) => { let x = X + 2; const box = blok && lineColor, nk = Math.floor(H / 8) || 1, nw = width(line, nk);
    if (line) { if (box) { for (let i = 0; i < nw + 6; i++) for (let j = 0; j < H - 2; j++) on(X + 1 + i, Y + 1 + j, blok === 'bleek' ? bleek(lineColor) : lineColor); text(line, X + 4, Y + Math.round((H - 7 * nk) / 2), nk, lineText ?? (blok === 'bleek' || licht(lineColor) ? '#0c0c0c' : '#ffffff')); x = X + nw + 10; } else { text(line, x + 1, Y + Math.round((H - 7 * nk) / 2), nk, kleur); x += nw + 8; } }
    if (!big && W < 60) return; const room = X + W - 1 - x, d = String(destination ?? ''), mid = (t, k) => x + Math.max(0, Math.round((room - width(t, k)) / 2)); if (!d) return;
    if (!via && width(d, 2) <= room) text(d, mid(d, 2), Y + Math.round((H - 14) / 2), 2, kleur); else if (via) { text(d, mid(d, 1), Y + (H > 18 ? 1 : 0), 1, kleur); text(via, mid(via, 1), Y + (H > 18 ? 11 : 8), 1, kleur); } else if (width(d, 1) <= room) text(d, mid(d, 1), Y + Math.round((H - 7) / 2), 1, kleur);
    else { const w = d.split(' '); let k = 1; while (k < w.length && width(w.slice(0, k + 1).join(' '), 1) <= room) k++; const p = w.slice(0, k).join(' '), q = w.slice(k).join(' '); text(p, mid(p, 1), Y + (H > 18 ? 1 : 0), 1, kleur); text(q, mid(q, 1), Y + (H > 18 ? 11 : 8), 1, kleur); } };
  panel(LED.voor, true); panel(LED.zij, true); panel([LED.achter[0], LED.achter[1], 48, 16], false);
}
/** Shared texture for one text; give it back with laatLos(). */
export function ledTextuur(t) {
  const key = JSON.stringify([t.line, t.destination, t.via, t.lineColor, t.lineText, t.blok, t.kleur]); let e = cache.get(key);
  if (!e) { const K = 4; let map; if (typeof document === 'undefined') map = new THREE.Texture(); else { const c = document.createElement('canvas'); c.width = LED.w * K; c.height = LED.h * K; tekenLed(c.getContext('2d'), K, t); map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; } e = { key, map, n: 0 }; cache.set(key, e); }
  e.n++; return e;
}
export function laatLos(e) { if (e && --e.n <= 0) { e.map.dispose(); cache.delete(e.key); } }

// ---- the screen inside: line, destination, clock-free next stop; one canvas, because only the bus of the player needs its own text
let sch = null, schTekst = null;
export function scherm(t, s) {
  if (!sch) { if (typeof document === 'undefined') return (sch = new THREE.Texture()); const c = document.createElement('canvas'); c.width = 512; c.height = 192; sch = new THREE.CanvasTexture(c); sch.colorSpace = THREE.SRGBColorSpace; sch.anisotropy = 4; }
  if (!s && schTekst) return sch; const k = s ? `${t.line}|${t.destination}|${s.next}|${s.stop}` : '|'; if (k === schTekst || !sch.image?.getContext) return sch; schTekst = k; const g = sch.image.getContext('2d'), regel = (x, y, w, h, v, f, a = 'left') => { g.font = `${f} ${h}px system-ui, sans-serif`; g.textAlign = a; g.fillText(v, x, y, w); };
  g.fillStyle = '#f4f5f6'; g.fillRect(0, 0, 512, 192); g.fillStyle = '#4b2a83'; g.fillRect(0, 0, 512, 62); g.fillStyle = '#d5121b'; g.fillRect(0, 62, 512, 7); if (s) { g.fillStyle = '#fff'; regel(16, 45, 90, 40, t.line, 'bold'); regel(116, 43, 380, 32, t.destination, '600'); g.fillStyle = '#555b63'; regel(16, 102, 480, 22, s.stop ? 'Halte' : 'Volgende halte', '500'); g.fillStyle = '#16181c'; regel(16, 152, 480, 44, s.next || t.destination, 'bold'); } sch.needsUpdate = true; return sch;
}
