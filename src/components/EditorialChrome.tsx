import React from "react";
import {AbsoluteFill, useCurrentFrame} from "remotion";
import {clamp} from "../lib/motion";
import {COLORS, FONTS} from "../theme/tokens";

type EditorialChromeProps = {
  readonly brand: string;
  readonly issue: string;
  readonly scenes: readonly string[];
  readonly beats: readonly number[];
  readonly durationInFrames: number;
  readonly vertical: boolean;
  readonly inverse?: boolean;
};

const activeScene = (
  frame: number,
  beats: readonly number[],
  count: number,
) => {
  let index = 0;
  for (let cursor = 1; cursor < beats.length; cursor += 1) {
    if (frame >= beats[cursor]) index = cursor;
  }
  return Math.min(count - 1, index);
};

export const EditorialChrome: React.FC<EditorialChromeProps> = ({
  brand,
  issue,
  scenes,
  beats,
  durationInFrames,
  vertical,
  inverse = false,
}) => {
  const frame = useCurrentFrame();
  const progress = clamp(frame / (durationInFrames - 1));
  const index = activeScene(frame, beats, scenes.length);
  const pad = vertical ? 48 : 72;
  const strong = inverse ? COLORS.ink : COLORS.paper;
  const soft = inverse ? COLORS.inkMuted : COLORS.muted;
  const line = inverse ? COLORS.inkLine : COLORS.line;

  return (
    <AbsoluteFill style={{pointerEvents: "none", zIndex: 50}}>
      <div
        style={{
          alignItems: "center",
          color: soft,
          display: "flex",
          fontFamily: FONTS.sans,
          fontSize: vertical ? 18 : 20,
          fontWeight: 680,
          justifyContent: "space-between",
          left: pad,
          letterSpacing: vertical ? 2.4 : 3,
          position: "absolute",
          right: pad,
          top: vertical ? 62 : 58,
        }}
      >
        <span style={{alignItems: "center", color: strong, display: "flex", gap: 14}}>
          <span
            style={{
              background: COLORS.red,
              borderRadius: "50%",
              display: "inline-block",
              height: 9,
              width: 9,
            }}
          />
          <span>{brand}</span>
          <span style={{color: soft}}>{issue}</span>
        </span>
        <span>
          {String(index + 1).padStart(2, "0")} / {String(scenes.length).padStart(2, "0")}{" "}
          · {scenes[index]}
        </span>
      </div>
      <div
        style={{
          background: line,
          height: 1,
          left: pad,
          position: "absolute",
          right: pad,
          top: vertical ? 106 : 104,
        }}
      />
      <div
        style={{
          background: line,
          bottom: vertical ? 70 : 64,
          height: 2,
          left: pad,
          position: "absolute",
          right: pad,
        }}
      >
        <div
          style={{
            background: inverse ? COLORS.red : COLORS.amber,
            boxShadow: inverse ? "none" : "0 0 16px rgba(229,178,103,.48)",
            height: 2,
            width: `${progress * 100}%`,
          }}
        />
      </div>
      <div
        style={{
          bottom: vertical ? 28 : 24,
          color: soft,
          fontFamily: FONTS.sans,
          fontSize: vertical ? 15 : 16,
          fontWeight: 620,
          left: pad,
          letterSpacing: 2.1,
          position: "absolute",
        }}
      >
        GENERIC VIBE MOTION TEMPLATE
      </div>
      <div
        style={{
          bottom: vertical ? 28 : 24,
          color: soft,
          fontFamily: FONTS.sans,
          fontSize: vertical ? 15 : 16,
          fontWeight: 620,
          letterSpacing: 2.1,
          position: "absolute",
          right: pad,
        }}
      >
        {String(Math.floor(frame / 30)).padStart(2, "0")}s /{" "}
        {Math.floor(durationInFrames / 30)}s
      </div>
    </AbsoluteFill>
  );
};
