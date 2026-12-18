import React from "react";
import {AbsoluteFill, interpolate, useCurrentFrame} from "remotion";
import {COLORS} from "../theme/tokens";

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='240' height='240'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.74' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.46'/%3E%3C/svg%3E\")";

const DOTS = Array.from({length: 18}, (_, index) => ({
  x: 90 + ((index * 173) % 1680),
  y: 120 + ((index * 257) % 1280),
  size: 2 + (index % 4) * 0.8,
  phase: index * 1.73,
  speed: 0.008 + (index % 5) * 0.0014,
}));

export const GrainOverlay: React.FC<{readonly opacity?: number}> = ({
  opacity = 0.28,
}) => (
  <AbsoluteFill
    style={{
      backgroundImage: GRAIN,
      mixBlendMode: "soft-light",
      opacity,
      pointerEvents: "none",
      zIndex: 60,
    }}
  />
);

export const DarkBackdrop: React.FC<{readonly vertical: boolean}> = ({
  vertical,
}) => {
  const frame = useCurrentFrame();
  const pulse = 0.5 + Math.sin(frame / 48) * 0.5;
  const drift = Math.sin(frame / 120) * 26;
  const gridSize = vertical ? 88 : 116;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.ink,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          background: [
            `radial-gradient(ellipse at 76% 19%, rgba(229,178,103,${0.15 + pulse * 0.04}) 0%, rgba(126,86,43,0.07) 29%, transparent 58%)`,
            "radial-gradient(ellipse at 13% 78%, rgba(120,156,140,0.12) 0%, transparent 42%)",
            `radial-gradient(ellipse at 68% 92%, rgba(220,91,72,${0.08 + pulse * 0.03}) 0%, transparent 40%)`,
            `linear-gradient(155deg, ${COLORS.inkSoft} 0%, ${COLORS.ink} 52%, #070907 100%)`,
          ].join(", "),
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${COLORS.line} 1px, transparent 1px), linear-gradient(90deg, ${COLORS.line} 1px, transparent 1px)`,
          backgroundSize: `${gridSize}px ${gridSize}px`,
          maskImage:
            "radial-gradient(ellipse at center, rgba(0,0,0,.75) 0%, transparent 76%)",
          opacity: 0.28,
        }}
      />
      <div
        style={{
          border: "1px solid rgba(244,211,157,.11)",
          borderRadius: "50%",
          height: vertical ? 820 : 700,
          left: (vertical ? 620 : 1350) + drift,
          position: "absolute",
          top: vertical ? 1130 : 540,
          width: vertical ? 820 : 700,
        }}
      />
      <div
        style={{
          border: "1px solid rgba(220,91,72,.13)",
          borderRadius: "50%",
          height: vertical ? 430 : 360,
          left: (vertical ? -180 : -110) - drift * 0.6,
          position: "absolute",
          top: vertical ? 260 : 710,
          width: vertical ? 430 : 360,
        }}
      />
      <div
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(229,178,103,.3), transparent)",
          filter: "blur(32px)",
          height: 2,
          left: -40,
          position: "absolute",
          top: (vertical ? 1160 : 775) + Math.sin(frame / 100) * 28,
          transform: `rotate(-14deg)`,
          width: vertical ? 1160 : 1500,
        }}
      />
      {DOTS.map((dot, index) => {
        const y = dot.y - frame * dot.speed * 28;
        const x = dot.x + Math.sin(frame * dot.speed + dot.phase) * 14;
        const opacity =
          (0.12 + (index % 4) * 0.035) *
          (0.65 + Math.sin(frame * 0.022 + dot.phase) * 0.35);
        return (
          <div
            key={index}
            style={{
              background: index % 5 === 0 ? COLORS.red : COLORS.amberBright,
              borderRadius: "50%",
              boxShadow: "0 0 10px rgba(229,178,103,.28)",
              height: dot.size,
              left: x,
              opacity,
              position: "absolute",
              top: ((y - 80) % 1800) + 80,
              width: dot.size,
            }}
          />
        );
      })}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(ellipse at center, transparent 48%, rgba(0,0,0,.54) 100%)",
        }}
      />
    </AbsoluteFill>
  );
};

export const PaperField: React.FC = () => {
  const frame = useCurrentFrame();
  const breathe = interpolate(
    Math.sin(frame / 30),
    [-1, 1],
    [0.006, 1],
    {extrapolateLeft: "clamp", extrapolateRight: "clamp"},
  );

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.paper,
        backgroundImage: `radial-gradient(ellipse at 82% 18%, rgba(229,178,103,${0.3 * breathe}) 0%, transparent 42%), linear-gradient(115deg, ${COLORS.paperBright} 0%, ${COLORS.paper} 58%, #E9E1D3 100%)`,
        overflow: "hidden",
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${COLORS.inkLine} 1px, transparent 1px), linear-gradient(90deg, ${COLORS.inkLine} 1px, transparent 1px)`,
          backgroundSize: "116px 116px",
          maskImage:
            "linear-gradient(90deg, rgba(0,0,0,.8), transparent 64%)",
          opacity: 0.32,
        }}
      />
    </AbsoluteFill>
  );
};
