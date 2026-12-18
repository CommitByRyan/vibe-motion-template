import React from "react";
import {Composition} from "remotion";
import {
  VibeMotionWide,
  WIDE_STARTER_SPEC,
} from "./starter/VibeMotionWide";
import {
  VibeMotionVertical,
  VERTICAL_STARTER_SPEC,
} from "./starter/VibeMotionVertical";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id={WIDE_STARTER_SPEC.id}
      component={VibeMotionWide}
      durationInFrames={WIDE_STARTER_SPEC.durationInFrames}
      fps={WIDE_STARTER_SPEC.fps}
      width={WIDE_STARTER_SPEC.width}
      height={WIDE_STARTER_SPEC.height}
    />
    <Composition
      id={VERTICAL_STARTER_SPEC.id}
      component={VibeMotionVertical}
      durationInFrames={VERTICAL_STARTER_SPEC.durationInFrames}
      fps={VERTICAL_STARTER_SPEC.fps}
      width={VERTICAL_STARTER_SPEC.width}
      height={VERTICAL_STARTER_SPEC.height}
    />
  </>
);
