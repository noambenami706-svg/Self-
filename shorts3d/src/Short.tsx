import React from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { preloadSprites } from "./kit";
import { useAssetsReady } from "./assets";

export type Word = [number, number, string];
/** sfx: [frame offset inside the shot, file in public/sfx (no .wav) or story folder (with extension), volume] */
export type Sfx = [number, string, number];
export type StoryShot = { cue: string; render: (dur: number) => React.ReactNode; flash?: boolean; capTop?: boolean; grade?: string; sfx?: Sfx[]; amb?: [string, number]; noWhoosh?: boolean };
export type Story = { id: string; shots: StoryShot[]; tail?: number; music?: number; hl?: RegExp };
const sfxSrc = (story: string, f: string) => staticFile(f.includes(".") ? `${story}/${f}` : `sfx/${f}.wav`);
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

/** group words into 1-3 word caption chunks (break on punctuation / length), like the reference channel */
const chunk = (words: Word[]) => {
  const out: { s: number; e: number; ws: Word[] }[] = []; let cur: Word[] = [];
  const flush = () => { if (cur.length) out.push({ s: cur[0][0], e: cur[cur.length - 1][1], ws: cur }); cur = []; };
  for (const w of words) {
    const len = cur.map((x) => x[2]).join(" ").length + w[2].length;
    if (cur.length && (cur.length >= 3 || len > 15 || w[0] - cur[cur.length - 1][1] > 0.35)) flush();
    cur.push(w); if (/[.,?!…"”]$/.test(w[2])) flush();
  }
  flush(); return out;
};
const Caption: React.FC<{ words: Word[]; top: boolean; hl?: RegExp }> = ({ words, top, hl }) => {
  const f = useCurrentFrame(); const { fps } = useVideoConfig(); const t = f / fps;
  const chunks = React.useMemo(() => chunk(words), [words]);
  let cur: (typeof chunks)[number] | null = null;
  for (const c of chunks) { if (c.s <= t + 0.02) cur = c; else break; }
  if (!cur || t > cur.e + 0.3) return null;
  const age = t - cur.s; const k = 1 + 0.18 * Math.max(0, 1 - age / 0.1);
  return (
    <AbsoluteFill style={{ justifyContent: "flex-start", alignItems: "center" }}>
      <div style={{ position: "absolute", top: top ? "14%" : "66%", width: "86%", textAlign: "center", transform: `translateY(-50%) scale(${k})`, fontFamily: "InterBlack", fontSize: 92, lineHeight: 1.05,
        WebkitTextStroke: "13px #14141a", paintOrder: "stroke fill", textShadow: "0 8px 0 rgba(0,0,0,0.35)", letterSpacing: -1 }}>
        {cur.ws.map((w, i) => {
          const txt = w[2].replace(/["“”]/g, ""); const on = w[0] <= t + 0.02;
          const yellow = /\d/.test(txt) || (hl ? hl.test(txt) : false);
          return <span key={i} style={{ color: yellow ? "#ffd21f" : "#ffffff", opacity: on ? 1 : 0.0 }}>{txt}{i < cur!.ws.length - 1 ? " " : ""}</span>;
        })}
      </div>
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
      <Caption words={words} top={!!shot.capTop} hl={story.hl} />
      <Audio src={staticFile(`${story.id}/voice.mp3`)} />
      <Audio src={staticFile(`${story.id}/music.wav`)} volume={story.music ?? 0.16} loop />
      {starts.slice(1, -1).map((st, i) => story.shots[i + 1].noWhoosh ? null : (
        <Sequence key={"sfx" + i} from={Math.max(0, st - 4)} durationInFrames={20} layout="none">
          <Audio src={staticFile(story.shots[i + 1].flash ? "impact.wav" : "whoosh.wav")} volume={story.shots[i + 1].flash ? 0.5 : 0.25} />
        </Sequence>
      ))}
      {story.shots.map((sh, i) => (
        <React.Fragment key={"fx" + i}>
          {(sh.sfx ?? []).map(([off, file, vol], k) => (
            <Sequence key={k} from={starts[i] + off} durationInFrames={Math.max(1, total - starts[i] - off)} layout="none">
              <Audio src={sfxSrc(story.id, file)} volume={vol} />
            </Sequence>
          ))}
          {sh.amb && <Sequence from={starts[i]} durationInFrames={starts[i + 1] - starts[i]} layout="none"><Audio src={sfxSrc(story.id, sh.amb[0])} volume={sh.amb[1]} loop /></Sequence>}
        </React.Fragment>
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
