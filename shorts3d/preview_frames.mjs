// node preview.mjs <id> <outdir> [everySeconds]: stills for QA
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import fs from "node:fs";
const [id, out, every = "2"] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const serveUrl = await bundle({ entryPoint: "./src/index.ts" });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const opts = { serveUrl, browserExecutable, chromiumOptions: { gl: "swangle" }, inputProps: { story: id } };
const composition = await selectComposition({ ...opts, id });
for (const f of (process.env.FRAMES || "").split(",").map(Number)) {
  await renderStill({ ...opts, composition, frame: f, output: `${out}/${String(f).padStart(5, "0")}.png`, scale: Number(process.env.SCALE || 0.25) });
}
console.log("stills done");
