import React from "react";
import { Composition, staticFile } from "remotion";
import { audioPlan, makeShort, ShortProps } from "./Short";
import eiffel from "./stories/eiffel";
import antwerp from "./stories/antwerp";
import forger from "./stories/forger";
import forgerFull from "./stories/forger_full";
import forgerV3 from "./stories/forger_v3";
import mincemeat from "./stories/mincemeat";
import { Banner, Profile } from "./ChannelArt";

const stories = [eiffel, antwerp, forger, forgerFull, forgerV3, mincemeat];
const meta = async ({ props }: { props: ShortProps }) => {
  const words = await (await fetch(staticFile(`${props.story}/voice.words.json`))).json();
  const st = stories.find((x) => x.id === props.story);
  const total = Math.ceil((words[words.length - 1][1] + (st?.tail ?? 0.9)) * 30);
  const plan = st ? audioPlan(st, words, 30, total) : [];
  return { durationInFrames: total, props: { ...props, words, total, plan } };
};
export const Root = () => (
  <>
    {stories.map((s) => (
      <Composition key={s.id} id={s.id} component={makeShort(s)} durationInFrames={1800} fps={30} width={1080} height={1920}
        defaultProps={{ story: s.id, words: [], total: 1800 } as ShortProps} calculateMetadata={meta as any} />
    ))}
    <Composition id="profile" component={Profile as any} durationInFrames={1} fps={30} width={800} height={800} defaultProps={{ title: "Clean Getaway", tagline: "" }} />
    <Composition id="banner" component={Banner as any} durationInFrames={1} fps={30} width={2560} height={1440} defaultProps={{ title: "Clean Getaway", tagline: "true heists. genius tricks. one minute." }} />
  </>
);
