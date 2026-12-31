#!/usr/bin/env node
// Headless Chrome driver. Starts its own Vite server on a free port, so agents never clash.
// node tools/shot.mjs --q "planet=mossara&seed=1" --run "g.advance(3)" --out shots/a.png [--run ... --out ...] [--size 1280x720] [--scale 2] [--touch 1] [--pads 4] [--realtime 5]
// --pads 4 plugs in four fake Xbox pads: `pads[0].hold(0)`, `.let(0)`, `.stick(x, y, x2, y2)` (y down), `.plug(false)`; `tap(i, button)` presses for one frame.
// --run gets `g` (window.__game) and `ctx`; it may be async; its return value is printed as JSON.
// Steps run in the order given. The clock is stopped (manual=1) unless --realtime is used.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';

const args = process.argv.slice(2), steps = [];
let q = '', size = [1280, 720], realtime = 0, scale = 1, touch = false, pads = 0;
for (let i = 0; i < args.length; i += 2) {
  const [k, v] = [args[i], args[i + 1]];
  if (k === '--q') q = v; else if (k === '--size') size = v.split('x').map(Number); else if (k === '--scale') scale = Number(v); else if (k === '--touch') touch = v === '1';
  else if (k === '--pads') pads = Number(v); else if (k === '--realtime') realtime = Number(v);
  else if (k === '--run' || k === '--out') steps.push([k, v]); else throw new Error(`unknown flag ${k}`);
}
const server = await createServer({ logLevel: 'error', server: { port: 0, strictPort: false, hmr: false, watch: null } });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] });
let failed = false;
try {
  const page = await browser.newPage({ viewport: { width: size[0], height: size[1] }, deviceScaleFactor: scale, hasTouch: touch, isMobile: touch });
  if (pads) await page.addInitScript((n) => {
    window.pads = Array.from({ length: n }, (_, index) => ({
      index, id: `Fake pad ${index}`, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), rumbles: 0,
      vibrationActuator: { playEffect: async () => { window.pads[index].rumbles++; } },
      hold(b) { this.buttons[b] = { pressed: true, value: 1 }; }, let(b) { this.buttons[b] = { pressed: false, value: 0 }; }, stick(...a) { this.axes = [...a, 0, 0, 0, 0].slice(0, 4); }, plug(on) { this.connected = on; },
    }));
    navigator.getGamepads = () => window.pads.map((p) => (p.connected ? p : null));
    window.tap = (i, b) => { window.pads[i].hold(b); window.__game.advance(1 / 60); window.pads[i].let(b); window.__game.advance(1 / 60); };
  }, pads);
  page.on('pageerror', (e) => { failed = true; console.log('PAGE ERROR', e.stack ?? e.message); });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log(m.type().toUpperCase(), m.text()); });
  await page.goto(`${server.resolvedUrls.local[0]}?${q}${realtime ? '' : '&manual=1'}`);
  await page.waitForFunction(() => window.__game?.ready, null, { timeout: 60000 });
  if (realtime) {
    const fps = await page.evaluate((s) => new Promise((res) => { let n = 0; const t0 = performance.now(); const f = () => { n++; const t = performance.now() - t0; if (t < s * 1000) requestAnimationFrame(f); else res(n / t * 1000); }; f(); }), realtime);
    console.log('fps', fps.toFixed(1));
  }
  for (const [k, v] of steps) {
    if (k === '--run') {
      const out = await page.evaluate((code) => { const g = window.__game; return new Function('g', 'ctx', `return (async()=>{${/\breturn\b|;/.test(code) ? code : 'return ' + code}})()`)(g, g.ctx); }, v);
      if (out !== undefined) console.log(JSON.stringify(out));
    } else { mkdirSync(dirname(v), { recursive: true }); await page.screenshot({ path: v }); console.log('saved', v); }
  }
} finally { await browser.close(); await server.close(); }
process.exit(failed ? 1 : 0);
