// Touch, controller, F9, market and tunnel checks: node test/extras.spec.mjs <url>
import { devices } from 'playwright-core';
import { launch } from '../tools/lib/browser.mjs';
const url = process.argv[2] + '?debug', browser = await launch('chromium'), errors = [], out = {};
const open = async (opts, init) => {
  const page = await (await browser.newContext(opts)).newPage();
  page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  if (init) await page.addInitScript(init);
  await page.goto(url); await page.waitForSelector('#ui', { timeout: 90000 }); await page.waitForTimeout(3000); return page;
};
const get = (page) => page.evaluate(() => { const p = window.engine.modules.find((m) => m.name === 'player'); return { x: p.x, z: p.z, v: p.vehicle?.type ?? 'walk', speed: p.speed }; });
const moved = (a, b) => +Math.hypot(a.x - b.x, a.z - b.z).toFixed(1);

// controller: a fake standard gamepad
let page = await open({ viewport: { width: 1280, height: 720 } }, () => {
  window.pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  navigator.getGamepads = () => [window.pad];
});
await page.screenshot({ path: 'shots/extra_market.png' });
const button = async (i, ms = 150) => { await page.evaluate((i) => { window.pad.buttons[i] = { pressed: true, value: 1 }; }, i); await page.waitForTimeout(ms); await page.evaluate((i) => { window.pad.buttons[i] = { pressed: false, value: 0 }; }, i); await page.waitForTimeout(250); };
let a = await get(page); await page.evaluate(() => { window.pad.axes[1] = -1; }); await page.waitForTimeout(2000); await page.evaluate(() => { window.pad.axes[1] = 0; });
out.padWalk = moved(a, await get(page));
await button(15); out.padNextVehicle = (await get(page)).v;
a = await get(page); await button(7, 2000); out.padThrottle = moved(a, await get(page));
await page.waitForTimeout(2500); await button(3); out.padExit = (await get(page)).v;
await button(9); out.padMenuOpens = await page.locator('.panel.open').count();
await button(13); await button(0); out.padTogglesSetting = await page.evaluate(() => [...document.querySelectorAll('.panel.open input')].map((i) => i.checked));
await button(1); out.padMenuCloses = await page.locator('.panel.open').count() === 0;
await page.keyboard.press('F9'); await page.waitForTimeout(200); out.f9Hides = !(await page.locator('#ui').isVisible());
await page.keyboard.press('F9'); await page.waitForTimeout(200); out.f9Restores = await page.locator('#ui').isVisible();
// covered stretch of the Binnendieze
await page.keyboard.press('Digit5'); await page.waitForTimeout(1500);
out.tunnel = await page.evaluate(() => {
  const e = window.engine, p = e.modules.find((m) => m.name === 'player'), R = e.query.boatRoutes;
  let r = null, k = 0, best = 0; // middle of the longest covered stretch
  for (const o of R) { let run = 0; o.pts.forEach((t, i) => { run = t[2] ? run + 1 : 0; if (run > best) { best = run; r = o; k = i - (run >> 1); } }); }
  const [x, z] = r.pts[k], n = r.pts[k + 1], h = Math.atan2(n[0] - x, z - n[1]), v = p.vehicle;
  v.x = x; v.z = z; v.h = h; p.enter(v); p.y = p.py = e.query.waterLevel(x, z);
  return { x, z };
});
await page.waitForTimeout(3500); // the chunk has to load first: until then isCovered is false
out.tunnel.covered = await page.evaluate(([x, z]) => window.engine.query.isCovered(x, z), [out.tunnel.x, out.tunnel.z]); await page.screenshot({ path: 'shots/extra_tunnel.png' });
a = await get(page); await page.keyboard.down('KeyW'); await page.waitForTimeout(3000); await page.keyboard.up('KeyW'); out.tunnelMoved = moved(a, await get(page));

// touch: drag the stick, tap the buttons
page = await open({ ...devices['Pixel 7 landscape'] });
const cdp = await page.context().newCDPSession(page);
const centre = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const s = await centre('#stick'), t = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
a = await get(page); await t('touchStart', [s]); await t('touchMove', [{ x: s.x, y: s.y - 50 }]); await page.waitForTimeout(2000); await t('touchEnd', []); out.touchStick = moved(a, await get(page));
await page.getByRole('button', { name: 'Fiets' }).tap(); await page.waitForTimeout(500); out.touchVehicle = (await get(page)).v;
await page.screenshot({ path: 'shots/extra_touch.png' });
await page.locator('#acts button').first().tap(); await page.waitForTimeout(500); out.touchExit = (await get(page)).v;
console.log(JSON.stringify({ out, errors: [...new Set(errors)].slice(0, 8) }));
await browser.close();
