import React, {type CSSProperties, type ReactNode} from "react";
import {clamp, smooth} from "../lib/motion";

type RevealLineProps = {
  readonly progress: number;
  readonly children: ReactNode;
  readonly style?: CSSProperties;
  readonly innerStyle?: CSSProperties;
};

export const RevealLine: React.FC<RevealLineProps> = ({
  progress,
  children,
  style,
  innerStyle,
}) => (
  <div
    style={{
      overflow: "hidden",
      paddingBottom: "0.12em",
      ...style,
    }}
  >
    <div
      style={{
        opacity: clamp(progress * 1.8),
        transform: `translateY(${(1 - smooth(progress)) * 116}%)`,
        ...innerStyle,
      }}
    >
      {children}
    </div>
  </div>
);
