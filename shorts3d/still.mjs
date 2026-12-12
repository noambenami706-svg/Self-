// node still.mjs <id> <out.png> [title] [tagline]
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
const [id, out, title, tagline] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: "./src/index.ts" });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const inputProps = { ...(title ? { title } : {}), ...(tagline ? { tagline } : {}) };
const opts = { serveUrl, browserExecutable, chromiumOptions: { gl: "swangle" }, inputProps };
const composition = await selectComposition({ ...opts, id });
await renderStill({ ...opts, composition, output: out, frame: 0, timeoutInMilliseconds: 120000 });
console.log("done", out);
