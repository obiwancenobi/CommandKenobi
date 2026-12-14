// Record promo.html frame by frame with headless Chrome over the DevTools protocol.
// Needs Node 22+, Chrome or Chromium, and ffmpeg. No npm packages.
//   node capture.mjs <promo.html>                      -> <dir of promo.html>/promo-1080x1920.mp4
//   node capture.mjs <promo.html> --out file.mp4       -> custom output path
//   node capture.mjs <promo.html> --stills 0.5,2,7.3   -> PNG stills at those seconds (for checks)
//   node capture.mjs <promo.html> --max 60             -> duration limit in seconds (default 30)
// Set CHROME=/path/to/chrome if the browser is not in a standard location.
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { once } from "node:events";

const args = process.argv.slice(2);
const opt = (name, def) => { const i = args.indexOf(name); return i < 0 ? def : args.splice(i, 2)[1]; };
const outArg = opt("--out"), MAX = +opt("--max", 30);
const stills = (opt("--stills", "") || "").split(",").filter(Boolean).map(Number);
if (!args[0]) { console.error("usage: node capture.mjs <promo.html> [--out file.mp4] [--stills t1,t2] [--max 30]"); process.exit(1); }
const HTML = resolve(args[0]), HERE = dirname(HTML);
const OUT = resolve(outArg ?? join(HERE, "promo-1080x1920.mp4"));
const FPS = 30, W = 1080, H = 1920;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const CHROME = [process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
].find(p => p && existsSync(p));
if (!CHROME) { console.error("Chrome not found. Set CHROME=/path/to/chrome"); process.exit(1); }

const chrome = spawn(CHROME, [
  "--headless=new", "--remote-debugging-pipe", `--user-data-dir=${mkdtempSync(join(tmpdir(), "promo-"))}`,
  "--hide-scrollbars", "--allow-file-access-from-files", "--force-device-scale-factor=1",
  `--window-size=${W},${H}`, "about:blank",
], { stdio: ["ignore", "ignore", "ignore", "pipe", "pipe"] });

try {
  // CDP over a private pipe (fd 3 = to Chrome, fd 4 = from Chrome): no TCP port that other local programs can reach.
  const [toChrome, fromChrome] = [chrome.stdio[3], chrome.stdio[4]];
  let id = 0, buf = Buffer.alloc(0), session; const pending = new Map();
  const fail = why => { for (const p of pending.values()) p.rej(new Error(why)); pending.clear(); };
  chrome.on("error", e => fail("Chrome did not start: " + e.message));
  chrome.on("exit", () => fail("Chrome stopped"));
  toChrome.on("error", () => fail("Chrome stopped"));
  const chunks = [];
  fromChrome.on("data", c => {
    chunks.push(c);
    if (!c.includes(0)) return;   // messages end with a NUL byte; join only when one is complete
    buf = Buffer.concat(chunks.splice(0));
    for (let end; (end = buf.indexOf(0)) >= 0; buf = buf.subarray(end + 1)) {
      const d = JSON.parse(buf.subarray(0, end).toString()), p = pending.get(d.id);
      if (p) { pending.delete(d.id); d.error ? p.rej(new Error(d.error.message)) : p.res(d.result); }
    }
    if (buf.length) chunks.push(buf);
  });
  const send = (method, params = {}) => new Promise((res, rej) => {
    pending.set(++id, { res, rej });
    toChrome.write(JSON.stringify({ id, method, params, sessionId: session }) + "\0");
  });
  const { targetInfos } = await send("Target.getTargets");
  const page = targetInfos.find(t => t.type === "page")?.targetId ?? (await send("Target.createTarget", { url: "about:blank" })).targetId;
  session = (await send("Target.attachToTarget", { targetId: page, flatten: true })).sessionId;
  const evaluate = async expression => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };

  await send("Emulation.setDeviceMetricsOverride", { width: W, height: H, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url: pathToFileURL(HTML).href + "?t=0" });
  for (let i = 0; !(await evaluate("window.READY === true").catch(() => false)); i++) {
    const err = await evaluate("window.ERROR").catch(() => null);
    if (err || i > 100) throw new Error("page did not become ready: " + (err ?? "check the image and font paths in config.js"));
    await sleep(100);
  }
  const total = await evaluate("TOTAL");
  const frame = async t => {
    await evaluate(`render(${t})`);
    return Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64");
  };

  if (stills.length) {
    for (const t of stills) { const f = join(HERE, `still-${t.toFixed(2)}.png`); writeFileSync(f, await frame(t)); console.log(f); }
    console.log(`total ${total.toFixed(1)}s`);
  } else {
    if (total >= MAX) throw new Error(`video is ${total.toFixed(1)}s, the limit is ${MAX}s (remove a scene or shorten timing in config.js)`);
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error",
      "-f", "image2pipe", "-framerate", String(FPS), "-c:v", "png", "-i", "-",
      "-f", "lavfi", "-i", "anullsrc=r=44100:cl=stereo",   // silent track: some apps reject a video without audio
      "-c:v", "libx264", "-preset", "slow", "-crf", "17", "-pix_fmt", "yuv420p",
      "-c:a", "aac", "-b:a", "96k", "-shortest", "-movflags", "+faststart", OUT,
    ], { stdio: ["pipe", "inherit", "inherit"] });
    const n = Math.round(total * FPS);
    for (let i = 0; i < n; i++) {
      if (!ff.stdin.write(await frame(i / FPS))) await once(ff.stdin, "drain");
      if (i % 90 === 0) console.log(`frame ${i}/${n}`);
    }
    ff.stdin.end();
    const [code] = await once(ff, "close");
    if (code) throw new Error("ffmpeg failed");
    console.log(OUT, `${total.toFixed(1)}s`);
  }
} finally {
  chrome.kill();
}
