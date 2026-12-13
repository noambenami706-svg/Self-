import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
const serveUrl = await bundle({ entryPoint: "./src/index.ts" });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const opts = { serveUrl, browserExecutable, chromiumOptions: { gl: "swangle" } };
const composition = await selectComposition({ ...opts, id: "test" });
const t = Date.now();
await renderMedia({ ...opts, composition, codec: "h264", outputLocation: "/tmp/claude-0/s/455306046276/scratchpad/test3d.mp4", concurrency: 4 });
console.log("rendered in", (Date.now() - t) / 1000, "s");
