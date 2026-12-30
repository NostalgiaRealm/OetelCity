// Browser check of the gameplay: node test/game.spec.mjs <url> [chromium|firefox|webkit]
import { devices } from 'playwright-core';
import { launch } from '../tools/lib/browser.mjs';

const url = process.argv[2], name = process.argv[3] ?? 'chromium', mobile = process.argv[4] === 'mobile';
const browser = await launch(name);
const context = await browser.newContext(mobile ? { ...devices['Pixel 7'] } : { viewport: { width: 1280, height: 720 } });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
await page.goto(url + '?debug');
await page.waitForSelector('#ui', { timeout: 90000 }); await page.waitForTimeout(4000);
const shot = (n) => page.screenshot({ path: `shots/game_${name}${mobile ? '_mobile' : ''}_${n}.png` });
const state = () => page.evaluate(async () => { const e = window.engine, p = e.modules.find((m) => m.name === 'player'); return { x: +p.x.toFixed(1), y: +p.y.toFixed(2), z: +p.z.toFixed(1), vehicle: p.vehicle?.type ?? 'walk', msg: p.message, surface: e.query.surfaceAt(p.x, p.z).name, covered: e.query.isCovered(p.x, p.z), calls: e.renderer.info.render.calls, triangles: e.renderer.info.render.triangles, stalls: e.modules.find((m) => m.name === 'decor').stallCount }; });
const drive = async (keys, ms) => { for (const k of keys) await page.keyboard.down(k); await page.waitForTimeout(ms); for (const k of keys) await page.keyboard.up(k); };
const results = { start: await state() };
await shot('0_start');
await drive(['KeyW'], 4000); results.walked = await state(); await shot('1_walk');
for (const [digit, label] of [['Digit1', 'car'], ['Digit2', 'bicycle'], ['Digit3', 'scooter'], ['Digit4', 'fatbike'], ['Digit5', 'boat']]) {
  await page.keyboard.press(digit); await page.waitForTimeout(2500);
  const before = await state(); await drive(['KeyW'], 4000); const after = await state();
  results[label] = { before, after, moved: +Math.hypot(after.x - before.x, after.z - before.z).toFixed(1) };
  await shot(label);
  await page.keyboard.press('KeyE'); await page.waitForTimeout(1200); results[label].exit = (await state()).vehicle;
}
await page.keyboard.press('Escape'); await page.locator('input[type=checkbox]').first().check(); await page.keyboard.press('Escape');
await page.evaluate(() => { const p = window.engine.modules.find((m) => m.name === 'player'); p.vehicle = null; const s = window.engine.query.spawns('player')[0]; p.place(s.x, s.z, s.heading); });
await page.waitForTimeout(2500); await shot('carnival');
console.log(JSON.stringify({ browser: name, mobile, results, errors: [...new Set(errors)].slice(0, 10) }, null, 1));
await browser.close();
