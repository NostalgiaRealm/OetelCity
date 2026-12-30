import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { chromium, firefox, webkit } from 'playwright-core'; import { preview } from 'vite'; import { ROOT } from '../config.mjs';
/** Serves dist/ on a free local port. */
export async function serve() { const s = await preview({ root: ROOT, preview: { port: 0, host: '127.0.0.1' }, logLevel: 'silent' }); return { url: `http://127.0.0.1:${s.httpServer.address().port}/`, close: () => new Promise((r) => { s.httpServer.closeAllConnections?.(); s.httpServer.close(r); }) }; }
/** Launches an already installed Playwright browser (newest one in the cache). */
export async function launch(name = 'chromium', args = ['--use-angle=vulkan', '--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio']) {
  const dir = path.join(os.homedir(), '.cache/ms-playwright'), T = { chromium, firefox, webkit }[name]; const v = fs.readdirSync(dir).filter((d) => d.startsWith(name + '-')).sort((a, b) => +b.split('-')[1] - +a.split('-')[1])[0];
  const exe = { chromium: ['chrome-linux64/chrome', 'chrome-linux/chrome'], firefox: ['firefox/firefox'], webkit: ['pw_run.sh'] }[name].map((p) => path.join(dir, v, p)).find((p) => fs.existsSync(p));
  return T.launch({ executablePath: exe, args: name === 'chromium' ? args : [], headless: true });
}
