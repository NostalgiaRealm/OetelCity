// PLUG-IN POINT for gameplay and UI. See docs/architecture.md, "Gameplay API". Order matters: input first, UI last.
import { input } from './input.js';
import { player } from './player.js';
import { crowd } from './crowd.js';
import { verkeer } from './verkeer/index.js';
import { decor } from './decor.js';
import { edge } from './edge.js';
import { ui } from './ui.js';

/** @returns {boolean} true when gameplay controls the camera (turns the debug camera off) */
export function registerGame(engine) {
  if (new URLSearchParams(location.search).has('fly')) return false;
  for (const m of [input, player, crowd, verkeer, decor, edge, ui]) engine.register(m);
  // once the stalls exist, turn the player towards them
  engine.register({ name: 'intro', init() { const c = decor.marketCentre; if (c && Math.hypot(c[0] - player.x, c[1] - player.z) < 70) player.place(player.x, player.z, Math.atan2(c[0] - player.x, player.z - c[1])); } });
  return true;
}
