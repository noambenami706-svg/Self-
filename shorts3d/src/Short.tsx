import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { preloadSprites } from "./kit";
import { useAssetsReady } from "./assets";

export type Word = [number, number, string];
export type StoryShot = { cue: string; render: (dur: number) => React.ReactNode; flash?: boolean; capTop?: boolean; grade?: string };
export type Story = { id: string; shots: StoryShot[] };
export type ShortProps = { story: string; words: Word[]; total: number };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
export const resolveStarts = (shots: StoryShot[], words: Word[], fps: number, total: number) => {
  const starts: number[] = []; let wi = 0;
  for (const sh of shots) {
    const cue = sh.cue.split(/\s+/).map(norm);
    while (wi < words.length && !cue.every((c, k) => words[wi + k] && norm(words[wi + k][2]) === c)) wi++;
    if (wi >= words.length) throw new Error("cue not found: " + sh.cue);
    starts.push(starts.length === 0 ? 0 : Math.round(words[wi][0] * fps)); wi++;
  }
  starts.push(total); return starts;
};

let fontLoaded = false;
export const useFont = () => {
  if (fontLoaded) return;
  const h = delayRender("font");
  const ff = new FontFace("InterBlack", `url(${staticFile("fonts/Inter-Black.otf")})`);
  ff.load().then((f) => { (document as any).fonts.add(f); fontLoaded = true; continueRender(h); }).catch(() => continueRender(h));
};

const Caption: React.FC<{ words: Word[]; top: boolean }> = ({ words, top }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  let cur: Word | null = null;
  for (const w of words) { if (w[0] <= t + 0.02) cur = w; else break; }
  if (!cur || t > cur[1] + 0.35) return null;
  const age = t - cur[0]; const k = 1 + 0.3 * Math.max(0, 1 - age / 0.09);
  const txt = cur[2].replace(/["“”]/g, "");
  const hl = /\d/.test(txt) || /^(NOBODY|PERFECT|TWICE|SANDWICH|BRIBE)/i.test(txt);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{ position: "absolute", top: top ? "13%" : "64%", transform: `translateY(-50%) scale(${k})`, fontFamily: "InterBlack", fontSize: 112,
        color: hl ? "#ffe23a" : "#ffffff", WebkitTextStroke: "14px #14141a", paintOrder: "stroke fill", textShadow: "0 10px 0 rgba(0,0,0,0.35)", letterSpacing: -1 }}>{txt}</div>
    </AbsoluteFill>
  );
};

export const useSpritesReady = () => {
  const [ready, setReady] = React.useState(false);
  const [handle] = React.useState(() => delayRender("sprites"));
  React.useEffect(() => { preloadSprites().then(() => { setReady(true); continueRender(handle); }); }, [handle]);
  return ready;
};

export const makeShort = (story: Story): React.FC<ShortProps> => ({ words, total }) => {
  useFont();
  const ready0 = useSpritesReady(); const ready1 = useAssetsReady(); const ready = ready0 && ready1;
  const { fps, width, height } = useVideoConfig(); const f = useCurrentFrame();
  const starts = resolveStarts(story.shots, words, fps, total);
  const si = Math.max(0, starts.findIndex((s, i) => f >= s && f < starts[i + 1]));
  const shot = story.shots[si] ?? story.shots[0];
  if (!ready) return <AbsoluteFill style={{ background: "#000" }} />;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {story.shots.map((sh, i) => {
        const dur = starts[i + 1] - starts[i];
        return (
          <Sequence key={i} from={starts[i]} durationInFrames={dur} layout="none">
            <Cut index={i} flash={!!sh.flash} grade={sh.grade}>
              <ThreeCanvas width={width} height={height} shadows camera={{ fov: 42, position: [0, 2, 10] }}
                gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.15 }}>
                {sh.render(dur)}
              </ThreeCanvas>
            </Cut>
          </Sequence>
        );
      })}
      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at center, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)" }} />
      <Caption words={words} top={!!shot.capTop} />
      <Audio src={staticFile(`${story.id}/voice.mp3`)} />
      <Audio src={staticFile(`${story.id}/music.wav`)} volume={0.18} />
      {starts.slice(1, -1).map((st, i) => (
        <Sequence key={"sfx" + i} from={Math.max(0, st - 4)} durationInFrames={20} layout="none">
          <Audio src={staticFile(story.shots[i + 1].flash ? "impact.wav" : "whoosh.wav")} volume={story.shots[i + 1].flash ? 0.55 : 0.3} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

const Cut: React.FC<{ index: number; flash: boolean; grade?: string; children: React.ReactNode }> = ({ index, flash, grade, children }) => {
  const f = useCurrentFrame();
  const s = index === 0 ? 1 : interpolate(f, [0, 5], [1.14, 1], { extrapolateRight: "clamp" });
  const blur = index === 0 ? 0 : interpolate(f, [0, 4], [6, 0], { extrapolateRight: "clamp" });
  const fl = flash ? interpolate(f, [0, 4], [0.8, 0], { extrapolateRight: "clamp" }) : 0;
  return (
    <AbsoluteFill style={{ transform: `scale(${s})`, filter: `blur(${blur}px) saturate(1.18) contrast(1.06) ${grade ?? ""}` }}>
      {children}
      {fl > 0 && <AbsoluteFill style={{ background: "#fff", opacity: fl }} />}
    </AbsoluteFill>
  );
};
