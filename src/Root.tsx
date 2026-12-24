import React from "react";
import { Composition } from "remotion";
import { Ley36, LEY36_DURATION } from "./Ley36";
import { Ley37, LEY37_DURATION } from "./Ley37";
import { Ley38, LEY38_DURATION } from "./Ley38";
import { Ley39, LEY39_DURATION } from "./Ley39";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Ley36"
        component={Ley36}
        durationInFrames={LEY36_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ley37"
        component={Ley37}
        durationInFrames={LEY37_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ley38"
        component={Ley38}
        durationInFrames={LEY38_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="Ley39"
        component={Ley39}
        durationInFrames={LEY39_DURATION}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};