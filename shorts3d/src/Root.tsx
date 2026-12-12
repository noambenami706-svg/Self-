import React from "react";
import { Composition, staticFile } from "remotion";
import { makeShort, ShortProps } from "./Short";
import eiffel from "./stories/eiffel";
import antwerp from "./stories/antwerp";

const stories = [eiffel, antwerp];
const meta = async ({ props }: { props: ShortProps }) => {
  const words = await (await fetch(staticFile(`${props.story}/voice.words.json`))).json();
  const total = Math.ceil((words[words.length - 1][1] + 0.9) * 30);
  return { durationInFrames: total, props: { ...props, words, total } };
};
export const Root = () => (
  <>
    {stories.map((s) => (
      <Composition key={s.id} id={s.id} component={makeShort(s)} durationInFrames={1800} fps={30} width={1080} height={1920}
        defaultProps={{ story: s.id, words: [], total: 1800 } as ShortProps} calculateMetadata={meta as any} />
    ))}
  </>
);
