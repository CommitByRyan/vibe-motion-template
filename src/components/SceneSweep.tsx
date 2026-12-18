import React from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {COLORS} from "../theme/tokens";

export const SceneSweep: React.FC<{readonly beats: readonly number[]}> = ({
  beats,
}) => {
  const frame = useCurrentFrame();
  const boundary = beats
    .slice(1, -1)
    .find((beat) => frame >= beat - 2 && frame <= beat + 18);

  if (boundary === undefined) return null;

  const progress = (frame - (boundary - 2)) / 20;
  const opacity = Math.sin(Math.PI * Math.min(1, Math.max(0, progress)));

  return (
    <AbsoluteFill
      style={{
        mixBlendMode: "screen",
        opacity: opacity * 0.78,
        pointerEvents: "none",
        zIndex: 45,
      }}
    >
      <div
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(229,178,103,.22) 42%, rgba(244,211,157,.95) 50%, rgba(229,178,103,.22) 58%, transparent)",
          bottom: 0,
          left: `${-12 + progress * 124}%`,
          position: "absolute",
          top: 0,
          width: 170,
        }}
      />
      <div
        style={{
          background: COLORS.paperBright,
          bottom: 0,
          left: `${-12 + progress * 124}%`,
          position: "absolute",
          top: 0,
          width: 2,
        }}
      />
    </AbsoluteFill>
  );
};
