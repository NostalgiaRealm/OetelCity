// The horn of a car: two tones, made with the audio of the browser (no sound files). Soft, and softer when it is further away.
let ctx = null;
export function toeter(afstand, toon = 1) {
  try {
    ctx ??= new (window.AudioContext ?? window.webkitAudioContext)(); if (ctx.state !== 'running') { ctx.resume(); if (ctx.state !== 'running') return; } const t = ctx.currentTime, g = ctx.createGain(), f = ctx.createBiquadFilter(), hard = .05 / (1 + afstand * afstand / 200), kort = Math.random() < .5; f.type = 'lowpass'; f.frequency.value = 1500; g.connect(f).connect(ctx.destination);
    g.gain.setValueAtTime(0, t); for (const [a, e] of kort ? [[0, .16], [.26, .5]] : [[0, .55]]) { g.gain.linearRampToValueAtTime(hard, t + a + .02); g.gain.setValueAtTime(hard, t + e - .03); g.gain.linearRampToValueAtTime(0, t + e); } for (const h of [415, 523]) { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = h * toon; o.connect(g); o.start(t); o.stop(t + .7); }
  } catch { /* no audio: no horn */ }
}
