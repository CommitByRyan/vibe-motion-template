import {spring} from "remotion";

export const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));

export const smooth = (value: number) => {
  const x = clamp(value);
  return x * x * (3 - 2 * x);
};

export const mix = (from: number, to: number, progress: number) =>
  from + (to - from) * progress;

export const segment = (
  frame: number,
  start: number,
  end: number,
  easing: (value: number) => number = smooth,
) => easing(clamp((frame - start) / Math.max(1, end - start)));

export const fadeWindow = (
  frame: number,
  start: number,
  end: number,
  fade = 14,
) =>
  clamp((frame - start) / fade) * clamp((end - frame) / fade);

export const springAt = (
  frame: number,
  fps: number,
  start: number,
  config: {
    damping?: number;
    mass?: number;
    stiffness?: number;
  } = {},
) =>
  spring({
    frame: Math.max(0, frame - start),
    fps,
    config: {
      damping: 18,
      mass: 0.72,
      stiffness: 110,
      ...config,
    },
  });

export const activeStep = (
  frame: number,
  start: number,
  step: number,
  count: number,
) =>
  Math.min(count - 1, Math.max(0, Math.floor((frame - start) / step)));
