// LED displays at the stops: texts as single dots, one byte per dot (0 = off, 255 = on). No canvas and no three.js in here; vel.js turns the dots into light.
// The letters are the same 5 x 9 dots as on the front of the buses (src/transit/bus/tekst.js), rows 7 and 8 are the descender; bit 16 = left dot.
const F = {}, put = (chars, rows) => { const k = [...chars]; rows.trim().split(/\s+/).forEach((r, i) => { F[k[i]] = r.split(',').map((v) => parseInt(v, 32)); }); };
put('0123456789', 'e,h,h,h,h,h,e 4,c,4,4,4,4,e e,h,1,2,4,8,v v,2,4,2,1,h,e 2,6,a,i,v,2,2 v,g,u,1,1,h,e 6,8,g,u,h,h,e v,1,2,4,8,8,8 e,h,h,e,h,h,e e,h,h,f,1,2,c');
put('ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'e,h,h,v,h,h,h u,h,h,u,h,h,u e,h,g,g,g,h,e s,i,h,h,h,i,s v,g,g,u,g,g,v v,g,g,u,g,g,g e,h,g,n,h,h,f h,h,h,v,h,h,h e,4,4,4,4,4,e 7,2,2,2,2,i,c h,i,k,o,k,i,h g,g,g,g,g,g,v h,r,l,l,h,h,h h,h,p,l,j,h,h e,h,h,h,h,h,e u,h,h,u,g,g,g e,h,h,h,l,i,d u,h,h,u,k,i,h f,g,g,e,1,1,u v,4,4,4,4,4,4 h,h,h,h,h,h,e h,h,h,h,h,a,4 h,h,h,l,l,l,a h,h,a,4,a,h,h h,h,h,a,4,4,4 v,1,2,4,8,g,v');
put('abcdefghijklmnopqrstuvwxyz', '0,0,e,1,f,h,f g,g,m,p,h,h,u 0,0,e,g,g,h,e 1,1,d,j,h,h,f 0,0,e,h,v,g,e 6,9,8,s,8,8,8 0,0,f,h,h,f,1,1,e g,g,m,p,h,h,h 4,0,c,4,4,4,e 2,0,6,2,2,2,2,i,c 8,8,9,a,c,a,9 c,4,4,4,4,4,e 0,0,q,l,l,l,l 0,0,m,p,h,h,h 0,0,e,h,h,h,e 0,0,u,h,h,u,g,g,g 0,0,f,h,h,f,1,1,1 0,0,m,p,g,g,g 0,0,e,g,e,1,u 8,8,s,8,8,9,6 0,0,h,h,h,j,d 0,0,h,h,h,a,4 0,0,h,h,l,l,a 0,0,h,a,4,a,h 0,0,h,h,h,f,1,1,e 0,0,v,2,4,8,v');
put(".,'-+/&():!", '0,0,0,0,0,c,c 0,0,0,0,0,c,4,8 c,4,8,0,0,0,0 0,0,0,e,0,0,0 0,4,4,v,4,4,0 1,1,2,4,8,g,g c,i,k,8,l,i,d 2,4,8,8,8,4,2 8,4,2,2,2,4,8 0,c,c,0,c,c,0 4,4,4,4,4,0,4');
for (const [c, base, top] of [['é', 'e', [2, 4]], ['è', 'e', [8, 4]], ['ë', 'e', [10, 0]], ['ê', 'e', [4, 10]], ['ö', 'o', [10, 0]], ['ü', 'u', [10, 0]], ['ï', 'i', [10, 0]], ['á', 'a', [2, 4]], ['à', 'a', [8, 4]], ['â', 'a', [4, 10]], ['ç', 'c', [0, 0]]]) { F[c] = F[base].slice(); F[c][0] = top[0]; F[c][1] = top[1]; } F['’'] = F["'"];
F['\u2019'] = F["'"]; F['*'] = [0, 0, 0, 0, 0, 0, 0];
const span = (c) => { const m = (F[c] ?? []).reduce((a, r) => a | r, 0); if (!m) return [0, 2]; let a = 0, b = 4; while (!(m & (16 >> a))) a++; while (!(m & (16 >> b))) b--; return [a, b - a + 1]; }, maat = new Map(), vorm = (c) => { let s = maat.get(c); if (!s) maat.set(c, s = c >= '0' && c <= '9' ? [0, 5] : span(c)); return s; }; // figures all have the same width: columns stay straight
const glyphs = (t) => [...String(t ?? '')].map((c) => (c === ' ' ? null : F[c] ? c : F[c.normalize('NFD')[0]] ? c.normalize('NFD')[0] : '-'));
export const breed = (t, k = 1) => glyphs(t).reduce((n, c) => n + (c ? vorm(c)[1] : 2) + 1, -1) * k;

/** Size of one display in dots: clock on top (rows 0 to 15), under it six lines of 14 dots. */
export const LED = { w: 140, h: 102, klokB: 54, klokH: 16, rij: 14, rijen: 6 };
const BUS = ['0fffffffff80', '1ffffffffff0', '192244891230', '192244891230', '1ffffffffff0', '1ffffffffff8', '1e3ffffe3ff8', '0c1ffffc1ff0', '001c00001c00']; // a bus from the side: it stands at the stop
export class Led {
  constructor() { this.d = new Uint8Array(LED.w * LED.h); }
  aan(x, y) { if (x >= 0 && y >= 0 && x < LED.w && y < LED.h) this.d[y * LED.w + x] = 255; }
  tekst(t, x, y, { k = 1, tot = LED.w } = {}) { for (const c of glyphs(t)) { if (!c) { x += 3 * k; continue; } const [a, w] = vorm(c); if (x + w * k > tot) return x; F[c].forEach((r, j) => { for (let i = 0; i < w; i++) if (r & (16 >> (a + i))) for (let u = 0; u < k; u++) for (let v = 0; v < k; v++) this.aan(x + i * k + u, y + j * k + v); }); x += (w + 1) * k; } return x; }
  bus(x, y) { BUS.forEach((r, j) => { for (let i = 0; i < 48; i += 2) if (parseInt(r[i >> 2], 16) & (8 >> (i & 3))) this.aan(x + (i >> 1), y + j); }); }
  /** rows: [{line, naar, min}] (min = '3 min' | '17:42' | null for the bus symbol), regel = free text on the last line, tijd = '08:15'. */
  zet({ tijd, rows, regel = '' }) {
    this.d.fill(0); this.tekst(tijd, 1, 1, { k: 2 - (tijd.length > 5) }); const y0 = LED.klokH + 3;
    rows.slice(0, LED.rijen - 1).forEach((r, i) => { const y = y0 + i * LED.rij; this.tekst(r.line, 1, y); const w = r.min === null ? 24 : breed(r.min); if (r.min === null) this.bus(LED.w - 25, y - 1); else this.tekst(r.min, LED.w - 1 - w, y); this.tekst(r.naar, 22, y, { tot: LED.w - w - 4 }); });
    if (regel) this.tekst(regel, Math.max(1, (LED.w - breed(regel)) >> 1), y0 + (LED.rijen - 1) * LED.rij); return this.d;
  }
}
