import React from "react";
import {
  AbsoluteFill,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  DarkBackdrop,
  GrainOverlay,
  PaperField,
} from "../components/Backdrop";
import {EditorialChrome} from "../components/EditorialChrome";
import {RevealLine} from "../components/RevealLine";
import {SceneSweep} from "../components/SceneSweep";
import {
  activeStep,
  clamp,
  mix,
  segment,
  springAt,
} from "../lib/motion";
import {BEATS, DURATION_IN_FRAMES, FPS, STORY} from "./story";
import {COLORS, FONTS} from "../theme/tokens";
import {useFonts} from "../useFonts";

const OpeningScene: React.FC<{readonly frame: number}> = ({frame}) => {
  const {fps} = useVideoConfig();
  const out = segment(frame, 98, 116);
  const lineOne = segment(frame, 8, 40);
  const lineTwo = segment(frame, 22, 58);
  const detailIn = segment(frame, 54, 82);
  const circleIn = springAt(frame, fps, 4, {
    damping: 16,
    mass: 0.9,
    stiffness: 78,
  });

  if (frame > 116) return null;

  return (
    <AbsoluteFill
      style={{
        opacity: 1 - out,
        transform: `translateY(${-out * 30}px)`,
        zIndex: 10,
      }}
    >
      <div
        style={{
          left: 70,
          position: "absolute",
          top: 172,
          width: 940,
        }}
      >
        <div
          style={{
            alignItems: "center",
            color: COLORS.amber,
            display: "flex",
            fontFamily: FONTS.sans,
            fontSize: 18,
            fontWeight: 760,
            gap: 14,
            letterSpacing: 3.6,
            opacity: segment(frame, 0, 26),
          }}
        >
          <span
            style={{
              background: COLORS.amber,
              display: "inline-block",
              height: 1,
              width: 42,
            }}
          />
          {STORY.open.kicker}
        </div>
        <RevealLine progress={lineOne} style={{marginTop: 34}}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.sans,
              fontSize: 112,
              fontWeight: 760,
              letterSpacing: -2,
              lineHeight: 1.08,
            }}
          >
            {STORY.open.title[0]}
          </div>
        </RevealLine>
        <RevealLine progress={lineTwo} style={{marginTop: -4}}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.serif,
              fontSize: 196,
              fontWeight: 860,
              letterSpacing: -5,
              lineHeight: 1.1,
              position: "relative",
              width: "fit-content",
            }}
          >
            {STORY.open.title[1]}
            <div
              style={{
                background: COLORS.amber,
                bottom: 2,
                height: 9,
                left: 0,
                opacity: lineTwo,
                position: "absolute",
                transform: `scaleX(${segment(frame, 32, 77)})`,
                transformOrigin: "left center",
                width: "100%",
              }}
            />
          </div>
        </RevealLine>
        <div
          style={{
            color: COLORS.muted,
            fontFamily: FONTS.sans,
            fontSize: 29,
            fontWeight: 520,
            lineHeight: 1.55,
            marginTop: 36,
            opacity: detailIn,
            transform: `translateY(${(1 - detailIn) * 16}px)`,
            width: 760,
          }}
        >
          {STORY.open.detail}
        </div>
      </div>

      <div
        style={{
          height: 650,
          left: 330,
          position: "absolute",
          top: 884,
          transform: `translateY(${(1 - circleIn) * 240}px) scale(${mix(
            0.66,
            1,
            circleIn,
          )})`,
          transformOrigin: "center",
          width: 650,
        }}
      >
        <div
          style={{
            background:
              "radial-gradient(circle at 36% 30%, #F17A63 0%, #DC5B48 46%, #A9382D 100%)",
            borderRadius: "50%",
            boxShadow:
              "0 42px 100px rgba(0,0,0,.46), inset 0 0 0 1px rgba(255,255,255,.12)",
            height: 552,
            left: 49,
            overflow: "hidden",
            position: "absolute",
            top: 49,
            width: 552,
          }}
        >
          <div
            style={{
              border: "1px solid rgba(255,245,226,.34)",
              borderRadius: "50%",
              height: 350,
              inset: 100,
              position: "absolute",
            }}
          />
          <div
            style={{
              background:
                "linear-gradient(115deg, rgba(255,255,255,.28), transparent 34%)",
              height: 640,
              left: 90,
              position: "absolute",
              top: -180,
              transform: "rotate(28deg)",
              width: 122,
            }}
          />
          <div
            style={{
              bottom: 28,
              color: "rgba(255,248,236,.86)",
              fontFamily: FONTS.sans,
              fontSize: 18,
              fontWeight: 780,
              left: 0,
              letterSpacing: 3.4,
              position: "absolute",
              right: 0,
              textAlign: "center",
            }}
          >
            18s / MOTION
          </div>
        </div>
        <div
          style={{
            border: "1px solid rgba(244,211,157,.28)",
            borderRadius: "50%",
            height: 630,
            left: 10,
            position: "absolute",
            top: 10,
            width: 630,
          }}
        />
        <div
          style={{
            background: COLORS.paperBright,
            borderRadius: "50%",
            boxShadow: "0 0 18px rgba(244,211,157,.55)",
            height: 16,
            left: 306,
            position: "absolute",
            top: -2,
            width: 16,
          }}
        />
      </div>
    </AbsoluteFill>
  );
};

const RhythmScene: React.FC<{readonly frame: number}> = ({frame}) => {
  const {fps} = useVideoConfig();
  const enter = segment(frame, 84, 108);
  const out = segment(frame, 222, 240);
  const active = activeStep(frame, 110, 38, STORY.rhythm.steps.length);
  const railFloat = clamp((frame - 108) / 38, 0, 2.96);
  const railY = 532 + railFloat * 342;

  if (frame < 82 || frame > 240) return null;

  return (
    <AbsoluteFill
      style={{
        opacity: enter * (1 - out),
        transform: `translateY(${(1 - enter) * 30}px)`,
        zIndex: 12,
      }}
    >
      <div
        style={{
          color: "transparent",
          fontFamily: FONTS.sans,
          fontSize: 210,
          fontWeight: 860,
          letterSpacing: -12,
          opacity: 0.08,
          position: "absolute",
          right: -330,
          top: 980,
          transform: "rotate(90deg)",
          WebkitTextStroke: "1px rgba(244,211,157,.9)",
        }}
      >
        RHYTHM
      </div>
      <div
        style={{
          color: COLORS.amber,
          fontFamily: FONTS.sans,
          fontSize: 18,
          fontWeight: 760,
          left: 70,
          letterSpacing: 3.8,
          position: "absolute",
          top: 166,
        }}
      >
        {STORY.rhythm.kicker}
      </div>
      <div
        style={{
          left: 64,
          position: "absolute",
          top: 204,
          width: 900,
        }}
      >
        <RevealLine progress={segment(frame, 86, 116)}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.serif,
              fontSize: 88,
              fontWeight: 840,
              letterSpacing: 0.5,
              lineHeight: 1.2,
            }}
          >
            {STORY.rhythm.title[0]}
          </div>
        </RevealLine>
        <RevealLine progress={segment(frame, 98, 128)}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.serif,
              fontSize: 88,
              fontWeight: 840,
              letterSpacing: 0.5,
              lineHeight: 1.2,
            }}
          >
            {STORY.rhythm.title[1]}
          </div>
        </RevealLine>
        <div
          style={{
            color: COLORS.muted,
            fontFamily: FONTS.sans,
            fontSize: 27,
            marginTop: 22,
            opacity: segment(frame, 112, 142),
          }}
        >
          {STORY.rhythm.detail}
        </div>
      </div>

      <div
        style={{
          background: COLORS.line,
          bottom: 292,
          left: 82,
          position: "absolute",
          top: 510,
          width: 2,
        }}
      />
      <div
        style={{
          background: COLORS.amber,
          boxShadow: "0 0 16px rgba(229,178,103,.52)",
          height: 90,
          left: 78,
          position: "absolute",
          top: railY,
          width: 10,
        }}
      />
      <div
        style={{
          background: COLORS.red,
          borderRadius: "50%",
          height: 28,
          left: 69,
          position: "absolute",
          top: railY + 30,
          width: 28,
        }}
      />

      {STORY.rhythm.steps.map((step, index) => {
        const start = 104 + index * 34;
        const appear = springAt(frame, fps, start, {
          damping: 19,
          mass: 0.75,
          stiffness: 105,
        });
        const isActive = index === active;

        return (
          <div
            key={step.code}
            style={{
              borderTop: `1px solid ${
                isActive ? "rgba(244,211,157,.62)" : COLORS.line
              }`,
              boxSizing: "border-box",
              height: 280,
              left: 142,
              opacity: clamp(appear * 1.4),
              padding: "30px 18px 0 12px",
              position: "absolute",
              top: 506 + index * 342,
              transform: `translateY(${(1 - appear) * 56}px) translateX(${
                (1 - appear) * 44
              }px)`,
              width: 870,
            }}
          >
            <div
              style={{
                alignItems: "center",
                display: "flex",
                justifyContent: "space-between",
              }}
            >
              <span
                style={{
                  color: isActive ? COLORS.amberBright : COLORS.amber,
                  fontFamily: FONTS.sans,
                  fontSize: 20,
                  fontWeight: 760,
                  letterSpacing: 3.2,
                }}
              >
                {step.code} / {step.en}
              </span>
              <span
                style={{
                  color: COLORS.muted,
                  fontFamily: FONTS.sans,
                  fontSize: 17,
                  fontWeight: 650,
                  letterSpacing: 2.4,
                }}
              >
                {String(index + 1).padStart(2, "0")} — 03
              </span>
            </div>
            <div
              style={{
                alignItems: "baseline",
                display: "flex",
                gap: 28,
                marginTop: 24,
              }}
            >
              <span
                style={{
                  color: COLORS.paper,
                  fontFamily: FONTS.serif,
                  fontSize: 88,
                  fontWeight: 840,
                  letterSpacing: 2,
                  lineHeight: 1,
                }}
              >
                {step.label}
              </span>
              <span
                style={{
                  color: isActive ? COLORS.paperBright : COLORS.muted,
                  fontFamily: FONTS.sans,
                  fontSize: 27,
                  fontWeight: 540,
                }}
              >
                {step.note}
              </span>
            </div>
            <div
              style={{
                background: isActive ? COLORS.red : COLORS.line,
                height: 3,
                marginTop: 28,
                width: isActive ? 152 : 46,
              }}
            />
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const RulesScene: React.FC<{readonly frame: number}> = ({frame}) => {
  const {fps} = useVideoConfig();
  const enter = segment(frame, 204, 228);
  const out = segment(frame, 368, 386);
  const active = activeStep(frame, 236, 46, STORY.rules.cards.length);
  const activeCopy = STORY.rules.cards[active];

  if (frame < 202 || frame > 386) return null;

  return (
    <AbsoluteFill
      style={{
        opacity: enter * (1 - out),
        transform: `translateY(${(1 - enter) * 28}px)`,
        zIndex: 14,
      }}
    >
      <div
        style={{
          backgroundImage:
            "linear-gradient(rgba(229,178,103,.11) 1px, transparent 1px), linear-gradient(90deg, rgba(229,178,103,.11) 1px, transparent 1px)",
          backgroundSize: "92px 92px",
          height: 1080,
          left: 50,
          maskImage:
            "linear-gradient(to top, black, transparent 74%), linear-gradient(to right, transparent, black 20%, black 80%, transparent)",
          maskComposite: "intersect",
          opacity: 0.48,
          position: "absolute",
          top: 620,
          transform: "rotateX(60deg)",
          transformOrigin: "center bottom",
          width: 980,
        }}
      />
      <div
        style={{
          color: COLORS.amber,
          fontFamily: FONTS.sans,
          fontSize: 18,
          fontWeight: 760,
          left: 70,
          letterSpacing: 3.8,
          position: "absolute",
          top: 166,
        }}
      >
        {STORY.rules.kicker}
      </div>
      <RevealLine
        progress={segment(frame, 206, 236)}
        style={{left: 64, position: "absolute", top: 202, width: 920}}
      >
        <div
          style={{
            color: COLORS.paper,
            fontFamily: FONTS.serif,
            fontSize: 90,
            fontWeight: 840,
            lineHeight: 1.2,
          }}
        >
          {STORY.rules.title}
        </div>
      </RevealLine>
      <div
        style={{
          color: COLORS.muted,
          fontFamily: FONTS.sans,
          fontSize: 27,
          lineHeight: 1.55,
          left: 70,
          opacity: segment(frame, 224, 252),
          position: "absolute",
          top: 326,
          width: 830,
        }}
      >
        {STORY.rules.detail}
      </div>

      <div
        style={{
          height: 960,
          left: 66,
          perspective: 1300,
          position: "absolute",
          top: 430,
          transformStyle: "preserve-3d",
          width: 948,
        }}
      >
        {STORY.rules.cards.map((card, index) => {
          const start = 216 + index * 28;
          const appear = springAt(frame, fps, start, {
            damping: 17,
            mass: 0.8,
            stiffness: 92,
          });
          const isActive = index === active;

          return (
            <div
              key={card.code}
              style={{
                background:
                  "linear-gradient(135deg, rgba(31,37,31,.97) 0%, rgba(14,17,15,.99) 100%)",
                border: `1px solid ${
                  isActive
                    ? "rgba(244,211,157,.72)"
                    : "rgba(229,178,103,.2)"
                }`,
                boxShadow: isActive
                  ? "0 34px 76px rgba(0,0,0,.46), 0 0 38px rgba(229,178,103,.12)"
                  : "0 24px 58px rgba(0,0,0,.36)",
                boxSizing: "border-box",
                height: 270,
                left: 0,
                opacity: clamp(appear * 1.5),
                padding: "32px 36px",
                position: "absolute",
                top: index * 314,
                transform: `translateY(${(1 - appear) * 80}px) translateZ(${
                  isActive ? 44 : 0
                }px) rotateX(${(1 - appear) * 18}deg)`,
                transformOrigin: "center top",
                width: 920,
              }}
            >
              <div
                style={{
                  alignItems: "center",
                  color: isActive ? COLORS.amberBright : COLORS.amber,
                  display: "flex",
                  fontFamily: FONTS.sans,
                  fontSize: 19,
                  fontWeight: 760,
                  justifyContent: "space-between",
                  letterSpacing: 3.2,
                }}
              >
                <span>RULE {card.code}</span>
                <span
                  style={{
                    background: isActive ? COLORS.red : "rgba(242,238,228,.22)",
                    borderRadius: "50%",
                    height: 12,
                    width: 12,
                  }}
                />
              </div>
              <div
                style={{
                  alignItems: "baseline",
                  display: "flex",
                  gap: 30,
                  marginTop: 22,
                }}
              >
                <div
                  style={{
                    color: COLORS.paper,
                    fontFamily: FONTS.serif,
                    fontSize: 76,
                    fontWeight: 840,
                    lineHeight: 1,
                    minWidth: 172,
                  }}
                >
                  {card.title}
                </div>
                <div
                  style={{
                    background: isActive ? COLORS.amber : COLORS.line,
                    height: 1,
                    width: 64,
                  }}
                />
                <div
                  style={{
                    color: isActive ? COLORS.paperBright : COLORS.muted,
                    fontFamily: FONTS.sans,
                    fontSize: 28,
                    lineHeight: 1.52,
                  }}
                >
                  {card.body}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div
        style={{
          bottom: 150,
          left: 70,
          position: "absolute",
        }}
      >
        <div
          style={{
            color: COLORS.amber,
            fontFamily: FONTS.sans,
            fontSize: 17,
            fontWeight: 740,
            letterSpacing: 3.2,
          }}
        >
          CURRENT RULE
        </div>
        <div
          style={{
            color: COLORS.paper,
            fontFamily: FONTS.serif,
            fontSize: 66,
            fontWeight: 820,
            marginTop: 10,
          }}
        >
          {activeCopy.title} — {activeCopy.body}
        </div>
      </div>
    </AbsoluteFill>
  );
};

const ContrastScene: React.FC<{readonly frame: number}> = ({frame}) => {
  const enter = segment(frame, 354, 376);
  const out = segment(frame, 462, 480);
  const cutIndex = Math.floor(Math.max(0, frame - 360) / 8) % 4;
  const jitterX = [0, 92, 26, 138][cutIndex];
  const jitterRotate = [-5, 8, -10, 3][cutIndex];
  const calm = 0.5 + Math.sin((frame - 360) / 26) * 0.5;

  if (frame < 352 || frame > 480) return null;

  return (
    <AbsoluteFill
      style={{
        opacity: enter * (1 - out),
        transform: `translateY(${(1 - enter) * 26}px)`,
        zIndex: 16,
      }}
    >
      <div
        style={{
          color: COLORS.amber,
          fontFamily: FONTS.sans,
          fontSize: 18,
          fontWeight: 760,
          left: 70,
          letterSpacing: 3.8,
          position: "absolute",
          top: 160,
        }}
      >
        {STORY.contrast.kicker}
      </div>
      <div
        style={{
          left: 64,
          position: "absolute",
          top: 198,
        }}
      >
        <RevealLine progress={segment(frame, 356, 388)}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.serif,
              fontSize: 86,
              fontWeight: 840,
              lineHeight: 1.18,
            }}
          >
            动得越少，
          </div>
        </RevealLine>
        <RevealLine progress={segment(frame, 366, 400)}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.serif,
              fontSize: 86,
              fontWeight: 840,
              lineHeight: 1.18,
            }}
          >
            越像刻意
          </div>
        </RevealLine>
      </div>

      <div
        style={{
          background: COLORS.paper,
          border: `1px solid rgba(18,19,16,.2)`,
          boxSizing: "border-box",
          height: 480,
          left: 70,
          overflow: "hidden",
          position: "absolute",
          top: 480,
          width: 940,
        }}
      >
        <div
          style={{
            alignItems: "center",
            color: COLORS.paper,
            display: "flex",
            fontFamily: FONTS.sans,
            fontSize: 18,
            fontWeight: 780,
            justifyContent: "space-between",
            left: 28,
            letterSpacing: 3.2,
            position: "absolute",
            right: 28,
            top: 24,
          }}
        >
          <span>{STORY.contrast.left}</span>
          <span style={{color: COLORS.inkMuted}}>{STORY.contrast.leftNote}</span>
        </div>
        <div
          style={{
            background: COLORS.ink,
            height: 290,
            left: 138 + jitterX,
            position: "absolute",
            top: 106,
            transform: `rotate(${jitterRotate}deg)`,
            width: 264,
          }}
        />
        <div
          style={{
            background: COLORS.red,
            height: 68,
            left: 596 - jitterX * 0.8,
            position: "absolute",
            top: 304,
            transform: `rotate(${-jitterRotate * 1.4}deg)`,
            width: 180 + cutIndex * 28,
          }}
        />
        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 178,
            fontWeight: 860,
            left: 66 + jitterX * 1.7,
            letterSpacing: -10,
            lineHeight: 1,
            mixBlendMode: "difference",
            position: "absolute",
            top: 178,
            color: COLORS.paper,
          }}
        >
          CUT
        </div>
        <div
          style={{
            border: "1px solid rgba(18,19,16,.42)",
            bottom: 28,
            height: 54,
            position: "absolute",
            right: 28,
            width: 54,
          }}
        />
      </div>

      <div
        style={{
          background: COLORS.inkSoft,
          border: "1px solid rgba(229,178,103,.36)",
          boxSizing: "border-box",
          height: 480,
          left: 70,
          overflow: "hidden",
          position: "absolute",
          top: 1012,
          width: 940,
        }}
      >
        <div
          style={{
            alignItems: "center",
            color: COLORS.paper,
            display: "flex",
            fontFamily: FONTS.sans,
            fontSize: 18,
            fontWeight: 780,
            justifyContent: "space-between",
            left: 28,
            letterSpacing: 3.2,
            position: "absolute",
            right: 28,
            top: 24,
          }}
        >
          <span>{STORY.contrast.right}</span>
          <span style={{color: COLORS.muted}}>{STORY.contrast.rightNote}</span>
        </div>
        <div
          style={{
            border: "1px solid rgba(229,178,103,.22)",
            borderRadius: "50%",
            height: 390 + calm * 48,
            left: 274 - calm * 24,
            position: "absolute",
            top: 106 - calm * 24,
            width: 390 + calm * 48,
          }}
        />
        <div
          style={{
            background:
              "radial-gradient(circle at 38% 32%, #F7D8A8 0%, #E5B267 56%, #B27A35 100%)",
            borderRadius: "50%",
            height: 250,
            left: 346,
            position: "absolute",
            top: 160,
            width: 250,
          }}
        />
        <div
          style={{
            bottom: 26,
            color: COLORS.muted,
            fontFamily: FONTS.serif,
            fontSize: 50,
            fontWeight: 760,
            left: 28,
            position: "absolute",
          }}
        >
          HOLD
        </div>
      </div>
      <div
        style={{
          bottom: 130,
          color: COLORS.muted,
          fontFamily: FONTS.sans,
          fontSize: 27,
          left: 70,
          opacity: segment(frame, 386, 418),
          position: "absolute",
          width: 890,
        }}
      >
        {STORY.contrast.detail}
      </div>
    </AbsoluteFill>
  );
};

const ClosingScene: React.FC<{readonly frame: number}> = ({frame}) => {
  const {fps} = useVideoConfig();
  const start = BEATS.close - 12;
  const paperIn = segment(frame, start, start + 24);
  const contentIn = segment(frame, start + 20, start + 44);
  const wordOne = springAt(frame, fps, start + 20, {
    damping: 18,
    mass: 0.8,
    stiffness: 96,
  });
  const wordTwo = springAt(frame, fps, start + 30, {
    damping: 18,
    mass: 0.8,
    stiffness: 96,
  });
  const diskIn = springAt(frame, fps, start + 18, {
    damping: 16,
    mass: 0.9,
    stiffness: 82,
  });

  if (frame < start) return null;

  return (
    <AbsoluteFill style={{zIndex: 20}}>
      <div
        style={{
          clipPath: `inset(${(1 - paperIn) * 100}% 0 0 0)`,
          position: "absolute",
          inset: 0,
        }}
      >
        <PaperField />
      </div>
      <div
        style={{
          opacity: contentIn,
          position: "absolute",
          inset: 0,
        }}
      >
        <div
          style={{
            color: COLORS.inkMuted,
            fontFamily: FONTS.sans,
            fontSize: 18,
            fontWeight: 760,
            left: 70,
            letterSpacing: 3.8,
            position: "absolute",
            top: 146,
          }}
        >
          {STORY.close.kicker}
        </div>

        <RevealLine
          progress={clamp(wordOne)}
          style={{left: 58, position: "absolute", top: 194, width: 940}}
        >
          <div
            style={{
              color: COLORS.ink,
              fontFamily: FONTS.sans,
              fontSize: 242,
              fontWeight: 880,
              letterSpacing: -16,
              lineHeight: 0.9,
            }}
          >
            VIBE
          </div>
        </RevealLine>
        <RevealLine
          progress={clamp(wordTwo)}
          style={{left: 62, position: "absolute", top: 424, width: 956}}
        >
          <div
            style={{
              color: COLORS.ink,
              fontFamily: FONTS.serif,
              fontSize: 212,
              fontWeight: 880,
              letterSpacing: -9,
              lineHeight: 1,
            }}
          >
            MOTION
          </div>
        </RevealLine>

        <div
          style={{
            background: COLORS.amber,
            height: 16,
            left: 72,
            opacity: wordTwo,
            position: "absolute",
            top: 646,
            transform: `scaleX(${wordTwo})`,
            transformOrigin: "left center",
            width: 312,
          }}
        />

        <div
          style={{
            background:
              "radial-gradient(circle at 38% 32%, #F17A63 0%, #DC5B48 48%, #A9382D 100%)",
            borderRadius: "50%",
            boxShadow: "0 32px 70px rgba(0,0,0,.24)",
            height: 360,
            left: 360,
            position: "absolute",
            top: 760,
            transform: `scale(${mix(0.45, 1, diskIn)}) rotate(${
              (1 - diskIn) * -18
            }deg)`,
            width: 360,
          }}
        >
          <div
            style={{
              border: "1px solid rgba(255,245,226,.44)",
              borderRadius: "50%",
              inset: 30,
              position: "absolute",
            }}
          />
          <div
            style={{
              color: COLORS.paperBright,
              fontFamily: FONTS.sans,
              fontSize: 26,
              fontWeight: 800,
              left: 0,
              letterSpacing: 3.4,
              position: "absolute",
              right: 0,
              textAlign: "center",
              top: 156,
            }}
          >
            18s / 30fps
          </div>
        </div>

        <div
          style={{
            left: 70,
            position: "absolute",
            top: 1232,
            width: 910,
          }}
        >
          <RevealLine progress={segment(frame, start + 34, start + 58)}>
            <div
              style={{
                color: COLORS.ink,
                fontFamily: FONTS.serif,
                fontSize: 70,
                fontWeight: 840,
                letterSpacing: 0.5,
              }}
            >
              {STORY.close.title}
            </div>
          </RevealLine>
          <div
            style={{
              color: COLORS.inkMuted,
              fontFamily: FONTS.sans,
              fontSize: 22,
              fontWeight: 620,
              letterSpacing: 1.2,
              marginTop: 16,
              opacity: segment(frame, start + 50, start + 68),
            }}
          >
            {STORY.close.path}
          </div>
          <div
            style={{
              background: COLORS.ink,
              height: 2,
              marginTop: 34,
              opacity: segment(frame, start + 44, start + 66),
              width: "100%",
            }}
          />
          <div
            style={{
              color: COLORS.inkMuted,
              fontFamily: FONTS.sans,
              fontSize: 17,
              fontWeight: 680,
              letterSpacing: 2.4,
              marginTop: 20,
            }}
          >
            {STORY.close.meta}
          </div>
        </div>

        <div
          style={{
            bottom: 188,
            display: "grid",
            gap: 18,
            gridTemplateColumns: "repeat(3, 1fr)",
            left: 70,
            opacity: segment(frame, start + 48, start + 68),
            position: "absolute",
            width: 940,
          }}
        >
          {STORY.close.steps.map((step, index) => (
            <div
              key={step}
              style={{
                borderTop: `2px solid ${
                  index === 0 ? COLORS.red : COLORS.inkLine
                }`,
                paddingTop: 16,
              }}
            >
              <div
                style={{
                  color: index === 0 ? COLORS.red : COLORS.inkMuted,
                  fontFamily: FONTS.sans,
                  fontSize: 16,
                  fontWeight: 780,
                  letterSpacing: 2.4,
                }}
              >
                0{index + 1}
              </div>
              <div
                style={{
                  color: COLORS.ink,
                  fontFamily: FONTS.sans,
                  fontSize: 19,
                  fontWeight: 720,
                  letterSpacing: 0.6,
                  marginTop: 8,
                }}
              >
                {step}
              </div>
            </div>
          ))}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const VibeMotionVertical: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const beats = [
    BEATS.open,
    BEATS.rhythm,
    BEATS.rules,
    BEATS.contrast,
    BEATS.close,
    BEATS.end,
  ];

  return (
    <AbsoluteFill style={{backgroundColor: COLORS.ink}}>
      <DarkBackdrop vertical />
      <OpeningScene frame={frame} />
      <RhythmScene frame={frame} />
      <RulesScene frame={frame} />
      <ContrastScene frame={frame} />
      <ClosingScene frame={frame} />
      <SceneSweep beats={beats} />
      <EditorialChrome
        brand={STORY.brand}
        issue={STORY.issue}
        scenes={STORY.scenes}
        beats={beats}
        durationInFrames={DURATION_IN_FRAMES}
        vertical
        inverse={frame >= BEATS.close - 2}
      />
      <GrainOverlay />
    </AbsoluteFill>
  );
};

export const VERTICAL_STARTER_SPEC = {
  id: "VibeMotionVertical",
  fps: FPS,
  durationInFrames: DURATION_IN_FRAMES,
  width: 1080,
  height: 1920,
} as const;
