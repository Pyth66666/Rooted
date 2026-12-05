// Captures clean frames and clips of the /pitch scene for the PowerPoint deck.
// Usage: node capture.mjs <baseUrl>   (the pitch must be served at <baseUrl>/pitch/index.html)
// Needs Playwright (from the teardown skill's node_modules) and ffmpeg on PATH.
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";

const require = createRequire(path.join(os.homedir(), ".claude/skills/teardown/x.js"));
const { chromium } = require("playwright");

const BASE = process.argv[2] || "http://127.0.0.1:8765";
const OUT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "assets");
fs.mkdirSync(OUT, { recursive: true });
const PACE = 1.4; // the film runs 1.4x: beat seconds = real seconds x 1.4
const FPS = 30, DT = 1 / FPS;
const only = process.argv.slice(3);

const browser = await chromium.launch({ channel: process.env.PW_CHANNEL || "msedge",
  args: [...(process.platform === "win32" ? ["--use-angle=d3d11"] : []), "--force_high_performance_gpu", "--ignore-gpu-blocklist", "--enable-gpu-rasterization", "--enable-webgl", "--hide-scrollbars", "--autoplay-policy=no-user-gesture-required"],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
page.on("pageerror", (e) => console.error("page error:", e.message));

async function fresh() {
  await page.goto(`${BASE}/pitch/index.html?capture`, { waitUntil: "load" });
  await page.waitForFunction(() => document.body.classList.contains("ready") && window.__pitch?.step, null, { timeout: 120000 });
  await page.evaluate(() => { window.__pitch.sound?.setMuted?.(true); window.__pitch.begin(); });
}
// Go to beat n (1-based, among the beats in the film) and run its clock up to beat-time bt.
async function runTo(n, bt, from = 0) {
  if (from === 0 && n > 1) await page.evaluate((n) => window.__pitch.goTo(n), n);
  const steps = Math.round(((bt - from) / PACE) / DT);
  for (let i = 0; i < steps; i++) await page.evaluate((dt) => window.__pitch.step(dt), DT);
}
const shot = (name) => page.screenshot({ path: path.join(OUT, `${name}.jpg`), type: "jpeg", quality: 88 });

async function clip(name, segments) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "pitchclip-"));
  let f = 0;
  for (const [n, t0, t1] of segments) {
    if (t0 === 0 && n > 1) await page.evaluate((n) => window.__pitch.goTo(n), n);
    else if (t0 > 0) await runTo(n, t0);
    const steps = Math.round(((t1 - t0) / PACE) / DT);
    for (let i = 0; i < steps; i++) {
      await page.evaluate((dt) => window.__pitch.step(dt), DT);
      await page.screenshot({ path: path.join(dir, `f${String(f++).padStart(5, "0")}.jpg`), type: "jpeg", quality: 92 });
    }
  }
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "f%05d.jpg"),
    "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-preset", "medium", "-movflags", "+faststart", path.join(OUT, `${name}.mp4`)]);
  // The last frame doubles as the poster PowerPoint shows before the clip plays.
  fs.copyFileSync(path.join(dir, `f${String(f - 1).padStart(5, "0")}.jpg`), path.join(OUT, `${name}-end.jpg`));
  fs.copyFileSync(path.join(dir, "f00000.jpg"), path.join(OUT, `${name}-poster.jpg`));
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`clip ${name}: ${f} frames`);
}

const want = (k) => !only.length || only.includes(k);
const gpu = await (async () => { await fresh(); return page.evaluate(() => { const gl = document.createElement("canvas").getContext("webgl2"); const e = gl.getExtension("WEBGL_debug_renderer_info"); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : "?"; }); })();
console.log("gpu:", gpu);

// Film beats: 1 street, 2 doors, then (beat 3 is cut) 4 shelf=index 3, 5 problem=4, 6 bottles=5,
// 7 kiosk=6, 8 profile=7, 9 ingredients=8, 10 picks=9, 11 pull back=10, 12 engine=11, 13 ask=12.
if (want("cover")) { await runTo(1, 0.05); await shot("cover"); }
if (want("arrive")) { await fresh(); await clip("arrive", [[1, 0, 13.6], [2, 0, 6.4]]); }
if (want("shelf")) { await fresh(); await runTo(3, 16); await shot("shelf"); }
if (want("problem")) { await fresh(); await runTo(4, 7); await shot("problem"); }
if (want("bottles")) {
  await fresh(); await runTo(5, 3.3); await shot("bottles-0");
  const SPOT = [3.6, 6.6, 9.6, 12.6];
  let at = 3.3;
  for (let k = 0; k < 4; k++) { await runTo(5, SPOT[k] + 1.3, at); at = SPOT[k] + 1.3; await shot(`bottles-${k + 1}`); }
  await runTo(5, 17.5, at); await shot("bottles-end");
}
if (want("kiosk")) { await fresh(); await clip("kiosk", [[6, 0, 8.3]]); }
if (want("profile")) { await fresh(); await runTo(7, 11); await shot("profile"); }
if (want("ingredients")) { await fresh(); await runTo(8, 21); await shot("ingredients"); }
if (want("picks")) { await fresh(); await runTo(9, 13); await shot("picks"); }
if (want("engine")) { await fresh(); await runTo(11, 12.6); await shot("engine"); }
if (want("close")) { await fresh(); await runTo(12, 31); await shot("close"); }

await browser.close();
