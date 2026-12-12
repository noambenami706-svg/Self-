// node render.mjs <id> <out.mp4>
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
const [id, out] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: "./src/index.ts" });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const opts = { serveUrl, browserExecutable, chromiumOptions: { gl: "swangle" }, inputProps: { story: id, mute: true } };
const composition = await selectComposition({ ...opts, id });
const t = Date.now(); let last = 0;
await renderMedia({ ...opts, composition, codec: "h264", crf: 18, outputLocation: out.replace(/\.mp4$/, ".video.mp4"), muted: true, concurrency: 4, timeoutInMilliseconds: 120000,
  onProgress: ({ progress }) => { if (progress - last > 0.1) { last = progress; console.log(Math.round(progress * 100) + "%"); } } });
console.log("done", out, (Date.now() - t) / 1000, "s");

// audio is mixed offline (ducking, EQ, loudness) and muxed in
const { execFileSync } = await import("node:child_process");
execFileSync("node", ["mix.mjs", id, out.replace(/\.mp4$/, ".video.mp4"), out], { stdio: "inherit" });
