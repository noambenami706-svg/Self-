// node mix.mjs <id> <video_in.mp4> <out.mp4>
// Offline mix of a story's audio plan: voice + character dialog on top; sfx, ambience and music are EQ'd away
// from the voice band and sidechain-ducked whenever someone speaks; then limiter + loudness normalisation (-14 LUFS).
import { bundle } from "@remotion/bundler";
import { selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
const [id, vin, out] = process.argv.slice(2);
const serveUrl = await bundle({ entryPoint: "./src/index.ts" });
const browserExecutable = "/opt/pw-browsers/chromium_headless_shell-1243/chrome-headless-shell-linux64/chrome-headless-shell";
const comp = await selectComposition({ serveUrl, browserExecutable, id, inputProps: { story: id } });
const plan = comp.props.plan; const T = comp.durationInFrames / comp.fps;
const args = ["-v", "error", "-y"]; const f = []; const bus = { voice: [], dialog: [], sfx: [], amb: [], music: [] };
plan.forEach((it, i) => {
  args.push("-i", `public/${it.file}`);
  const ms = Math.round(it.t * 1000);
  let ch = `[${i}:a]aresample=48000,aformat=channel_layouts=stereo`;
  if (it.loop) ch += `,aloop=loop=-1:size=2147483647,atrim=0:${it.dur.toFixed(3)},afade=t=in:d=0.3,afade=t=out:st=${Math.max(0, it.dur - 0.4).toFixed(3)}:d=0.4`;
  ch += `,volume=${it.vol},adelay=${ms}|${ms},apad=whole_dur=${T.toFixed(3)}[a${i}]`;
  f.push(ch); bus[it.bus].push(`[a${i}]`);
});
const mixOf = (name, list) => list.length === 0 ? f.push(`anullsrc=r=48000:cl=stereo,atrim=0:${T.toFixed(3)}[${name}]`) : list.length === 1 ? f.push(`${list[0]}anull[${name}]`) : f.push(`${list.join("")}amix=inputs=${list.length}:normalize=0:duration=longest[${name}]`);
mixOf("v0", bus.voice); mixOf("d0", bus.dialog); mixOf("s0", bus.sfx); mixOf("b0", bus.amb); mixOf("m0", bus.music);
// voice chain: clean low end, gentle compression, presence
f.push(`[v0]highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2,equalizer=f=3200:t=o:w=1.2:g=2.5,equalizer=f=250:t=o:w=1:g=-2[v1]`);
f.push(`[d0]highpass=f=90,acompressor=threshold=-20dB:ratio=3:attack=5:release=120:makeup=2[d1]`);
f.push(`[v1][d1]amix=inputs=2:normalize=0[talk]`, `[talk]asplit=4[talkout][k1][k2][k3]`);
// sfx: cut a pocket at the voice band, then duck hard under speech
f.push(`[s0]highpass=f=35,equalizer=f=2500:t=o:w=1.4:g=-5,equalizer=f=1000:t=o:w=1:g=-2[s1]`, `[s1][k1]sidechaincompress=threshold=0.008:ratio=12:attack=4:release=250:makeup=1[s2]`);
f.push(`[b0]lowpass=f=7000,equalizer=f=2500:t=o:w=1.4:g=-6[b1]`, `[b1][k2]sidechaincompress=threshold=0.01:ratio=10:attack=20:release=600[b2]`);
f.push(`[m0]lowpass=f=9000,equalizer=f=2500:t=o:w=1.4:g=-6[m1]`, `[m1][k3]sidechaincompress=threshold=0.01:ratio=12:attack=20:release=700[m2]`);
const talkIn = process.env.STEM === "bed" ? (f.push("[talkout]volume=0[tz]"), "[tz]") : "[talkout]";
f.push(`${talkIn}[s2][b2][m2]amix=inputs=4:normalize=0:duration=longest,atrim=0:${T.toFixed(3)},alimiter=limit=0.9:attack=3:release=60${process.env.STEM ? "" : ",loudnorm=I=-14:TP=-1.5:LRA=9"}[out]`);
const mixPath = out.replace(/\.mp4$/, ".mix.wav");
execFileSync("ffmpeg", [...args, "-filter_complex", f.join(";"), "-map", "[out]", "-ar", "48000", mixPath], { stdio: "inherit" });
execFileSync("ffmpeg", ["-v", "error", "-y", "-i", vin, "-i", mixPath, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-shortest", out], { stdio: "inherit" });
console.log("mixed", out, plan.length, "sounds");
