// Records store/src/promo.html to a PNG frame sequence by driving headless Chrome
// over CDP. No npm packages. Needs Node 22+.
// Usage: node record.mjs <promo.html> <out-dir> [fps]
import { spawn } from 'node:child_process';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const [page, outDir, fpsArg] = process.argv.slice(2);
if (!page || !outDir) { console.error('usage: record.mjs <promo.html> <out-dir> [fps]'); process.exit(1); }
const FPS = Number(fpsArg || 30);
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files',
  '--window-size=1080,1920', '--force-device-scale-factor=1',
  '--remote-debugging-pipe', '--user-data-dir=' + join(outDir, '.chrome'),
  `file://${resolve(page)}?clean=1`,
], { stdio: ['ignore', 'ignore', 'ignore', 'pipe', 'pipe'] });

const sleep = ms => new Promise(r => setTimeout(r, ms));
// CDP over a private pipe (fd 3 = to Chrome, fd 4 = from Chrome): no TCP port that other local programs can reach.
const [toChrome, fromChrome] = [chrome.stdio[3], chrome.stdio[4]];
let nextId = 1, session, done = false; const pending = new Map(), chunks = [];
const fail = why => { if (done) return; console.error(why); process.exit(1); };
chrome.on('error', e => fail(`Chrome did not start: ${e.message}`));
chrome.on('exit', () => fail('Chrome stopped before the recording was complete'));
toChrome.on('error', () => fail('Chrome stopped before the recording was complete'));
process.on('exit', () => chrome.kill());
fromChrome.on('data', c => {
  chunks.push(c);
  if (!c.includes(0)) return;   // messages end with a NUL byte; join only when one is complete
  let buf = Buffer.concat(chunks.splice(0));
  for (let end; (end = buf.indexOf(0)) >= 0; buf = buf.subarray(end + 1)) {
    const m = JSON.parse(buf.subarray(0, end).toString());
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result ?? {}); pending.delete(m.id); }
  }
  if (buf.length) chunks.push(buf);
});
const cdp = (method, params = {}) => new Promise(ok => {
  const id = nextId++; pending.set(id, ok); toChrome.write(JSON.stringify({ id, method, params, sessionId: session }) + '\0');
});
let target;
for (let i = 0; i < 60 && !target; i++) {
  target = (await cdp('Target.getTargets')).targetInfos?.find(t => t.type === 'page');
  if (!target) await sleep(250);
}
if (!target) fail('Chrome did not open the page');
session = (await cdp('Target.attachToTarget', { targetId: target.targetId, flatten: true })).sessionId;
const evaluate = async expr => (await cdp('Runtime.evaluate', { expression: expr, returnByValue: true })).result?.value;

await cdp('Page.enable');
// The headless window is not the viewport — force exact 1080x1920 or the frames
// come out short and libx264 rejects the odd height.
await cdp('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
// wait for the page's own scenes + screenshots to be in place
for (let i = 0; i < 40; i++) { if (await evaluate('typeof window.seekTo === "function"')) break; await sleep(250); }
await evaluate('document.fonts.ready.then(()=>1)');
await sleep(1200);   // let the <img> screenshots decode before the first frame

const total = await evaluate('window.promoDuration()');
const frames = Math.round(total * FPS);
console.log(`duration ${total.toFixed(2)}s -> ${frames} frames @ ${FPS}fps`);

for (let f = 0; f < frames; f++) {
  await evaluate(`window.seekTo(${(f / FPS).toFixed(4)})`);
  const { data } = await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false });
  await writeFile(join(outDir, `f${String(f).padStart(5, '0')}.png`), Buffer.from(data, 'base64'));
  if (f % 60 === 0) process.stdout.write(`\r  frame ${f}/${frames}`);
}
console.log(`\rwrote ${frames} frames to ${outDir}`);
done = true; chrome.kill();
