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
  fadeWindow,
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
        transform: `translateY(${-out * 36}px)`,
        zIndex: 10,
      }}
    >
      <div
        style={{
          left: 110,
          position: "absolute",
          top: 180,
        }}
      >
        <div
          style={{
            alignItems: "center",
            color: COLORS.amber,
            display: "flex",
            fontFamily: FONTS.sans,
            fontSize: 20,
            fontWeight: 760,
            gap: 16,
            letterSpacing: 4.2,
            opacity: segment(frame, 0, 26),
          }}
        >
          <span
            style={{
              background: COLORS.amber,
              display: "inline-block",
              height: 1,
              width: 48,
            }}
          />
          {STORY.open.kicker}
        </div>
        <RevealLine progress={lineOne} style={{marginTop: 42}}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.sans,
              fontSize: 116,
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
              fontSize: 182,
              fontWeight: 860,
              letterSpacing: -4,
              lineHeight: 1.12,
              position: "relative",
            }}
          >
            {STORY.open.title[1]}
            <div
              style={{
                background: COLORS.amber,
                bottom: 8,
                height: 8,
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
            fontSize: 32,
            fontWeight: 520,
            letterSpacing: 1.2,
            marginTop: 38,
            opacity: detailIn,
            transform: `translateY(${(1 - detailIn) * 18}px)`,
          }}
        >
          {STORY.open.detail}
        </div>
      </div>

      <div
        style={{
          height: 620,
          left: 1120,
          position: "absolute",
          top: 218,
          transform: `translateX(${(1 - circleIn) * 460}px) scale(${
            mix(0.72, 1, circleIn)
          })`,
          transformOrigin: "center",
          width: 620,
        }}
      >
        <div
          style={{
            background:
              "radial-gradient(circle at 36% 30%, #F17A63 0%, #DC5B48 46%, #A9382D 100%)",
            borderRadius: "50%",
            boxShadow:
              "0 36px 90px rgba(0,0,0,.42), inset 0 0 0 1px rgba(255,255,255,.12)",
            height: 520,
            left: 50,
            overflow: "hidden",
            position: "absolute",
            top: 50,
            width: 520,
          }}
        >
          <div
            style={{
              border: "1px solid rgba(255,245,226,.34)",
              borderRadius: "50%",
              height: 334,
              left: 92,
              position: "absolute",
              top: 92,
              width: 334,
            }}
          />
          <div
            style={{
              background:
                "linear-gradient(115deg, rgba(255,255,255,.28), transparent 34%)",
              height: 620,
              left: 90,
              position: "absolute",
              top: -180,
              transform: "rotate(28deg)",
              width: 120,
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
            height: 600,
            left: 10,
            position: "absolute",
            top: 10,
            width: 600,
          }}
        />
        <div
          style={{
            background: COLORS.paperBright,
            borderRadius: "50%",
            boxShadow: "0 0 18px rgba(244,211,157,.55)",
            height: 16,
            left: 292,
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
  const active = activeStep(frame, 108, 38, STORY.rhythm.steps.length);
  const timeline = segment(frame, 94, 228);

  if (frame < 82 || frame > 240) return null;

  return (
    <AbsoluteFill
      style={{
        opacity: enter * (1 - out),
        transform: `translateY(${(1 - enter) * 34}px)`,
        zIndex: 12,
      }}
    >
      <div
        style={{
          color: "transparent",
          fontFamily: FONTS.sans,
          fontSize: 256,
          fontWeight: 860,
          letterSpacing: -16,
          opacity: 0.1,
          position: "absolute",
          right: 64,
          top: 708,
          WebkitTextStroke: "1px rgba(244,211,157,.9)",
        }}
      >
        RHYTHM
      </div>

      <div
        style={{
          color: COLORS.amber,
          fontFamily: FONTS.sans,
          fontSize: 20,
          fontWeight: 760,
          left: 112,
          letterSpacing: 4.2,
          position: "absolute",
          top: 166,
        }}
      >
        {STORY.rhythm.kicker}
      </div>
      <div
        style={{
          left: 108,
          position: "absolute",
          top: 204,
        }}
      >
        <RevealLine progress={segment(frame, 86, 116)}>
          <div
            style={{
              color: COLORS.paper,
              fontFamily: FONTS.serif,
              fontSize: 86,
              fontWeight: 840,
              letterSpacing: 1,
              lineHeight: 1.18,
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
              fontSize: 86,
              fontWeight: 840,
              letterSpacing: 1,
              lineHeight: 1.18,
            }}
          >
            {STORY.rhythm.title[1]}
          </div>
        </RevealLine>
        <div
          style={{
            color: COLORS.muted,
            fontFamily: FONTS.sans,
            fontSize: 28,
            fontWeight: 520,
            marginTop: 20,
            opacity: segment(frame, 112, 142),
          }}
        >
          {STORY.rhythm.detail}
        </div>
      </div>

      <div
        style={{
          background: COLORS.line,
          height: 1,
          left: 112,
          position: "absolute",
          top: 554,
          width: 1696,
        }}
      >
        <div
          style={{
            background: COLORS.amber,
            boxShadow: "0 0 14px rgba(229,178,103,.55)",
            height: 2,
            transform: `scaleX(${timeline})`,
            transformOrigin: "left center",
            width: "100%",
          }}
        />
      </div>

      {STORY.rhythm.steps.map((step, index) => {
        const start = 104 + index * 34;
        const appear = springAt(frame, fps, start, {
          damping: 19,
          mass: 0.75,
          stiffness: 105,
        });
        const isActive = index === active;
        const stepProgress = segment(
          frame,
          112 + index * 38,
          112 + (index + 1) * 38,
        );

        return (
          <div
            key={step.code}
            style={{
              left: 112 + index * 582,
              opacity: clamp(appear * 1.4),
              position: "absolute",
              top: 594,
              transform: `translateY(${(1 - appear) * 82}px)`,
              width: 510,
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
                  color: isActive ? COLORS.amberBright : COLORS.muted,
                  fontFamily: FONTS.sans,
                  fontSize: 22,
                  fontWeight: 760,
                  letterSpacing: 3.2,
                }}
              >
                {step.code} / {step.en}
              </span>
              <span
                style={{
                  background: isActive ? COLORS.red : COLORS.line,
                  borderRadius: "50%",
                  height: 14,
                  width: 14,
                }}
              />
            </div>
            <div
              style={{
                background: COLORS.line,
                height: 1,
                marginTop: 24,
                width: "100%",
              }}
            >
              <div
                style={{
                  background: isActive ? COLORS.amber : "rgba(242,238,228,.28)",
                  height: 2,
                  transform: `scaleX(${
                    isActive ? Math.max(0.12, stepProgress) : 0.12
                  })`,
                  transformOrigin: "left center",
                  width: "100%",
                }}
              />
            </div>
            <div
              style={{
                color: COLORS.paper,
                fontFamily: FONTS.serif,
                fontSize: 88,
                fontWeight: 840,
                letterSpacing: 2,
                lineHeight: 1.1,
                marginTop: 32,
              }}
            >
              {step.label}
            </div>
            <div
              style={{
                color: isActive ? COLORS.paperBright : COLORS.muted,
                fontFamily: FONTS.sans,
                fontSize: 28,
                fontWeight: 560,
                marginTop: 20,
              }}
            >
              {step.note}
            </div>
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
  const active = activeStep(frame, 234, 45, STORY.rules.cards.length);
  const within = (frame - (234 + active * 45)) / 45;
  const activeCopy = STORY.rules.cards[active];

  if (frame < 202 || frame > 386) return null;

  return (
    <AbsoluteFill
      style={{
        opacity: enter * (1 - out),
        transform: `translateY(${(1 - enter) * 32}px)`,
        zIndex: 14,
      }}
    >
      <div
        style={{
          height: 760,
          left: 900,
          overflow: "hidden",
          perspective: 1500,
          position: "absolute",
          top: 294,
          width: 1040,
        }}
      >
        <div
          style={{
            backgroundImage:
              "linear-gradient(rgba(229,178,103,.14) 1px, transparent 1px), linear-gradient(90deg, rgba(229,178,103,.14) 1px, transparent 1px)",
            backgroundSize: "86px 86px",
            bottom: -220,
            height: 700,
            left: 0,
            maskImage: "linear-gradient(to top, black, transparent 82%)",
            opacity: 0.55,
            position: "absolute",
            right: 0,
            transform: "rotateX(64deg)",
            transformOrigin: "center bottom",
          }}
        />
      </div>

      <div
        style={{
          color: COLORS.amber,
          fontFamily: FONTS.sans,
          fontSize: 20,
          fontWeight: 760,
          left: 112,
          letterSpacing: 4.2,
          position: "absolute",
          top: 168,
        }}
      >
        {STORY.rules.kicker}
      </div>
      <RevealLine
        progress={segment(frame, 206, 236)}
        style={{left: 108, position: "absolute", top: 206, width: 760}}
      >
        <div
          style={{
            color: COLORS.paper,
            fontFamily: FONTS.serif,
            fontSize: 94,
            fontWeight: 840,
            letterSpacing: 0.5,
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
          fontSize: 29,
          lineHeight: 1.65,
          opacity: segment(frame, 224, 252),
          position: "absolute",
          top: 350,
          width: 530,
          left: 112,
        }}
      >
        {STORY.rules.detail}
      </div>

      <div
        style={{
          color: "rgba(229,178,103,.13)",
          fontFamily: FONTS.sans,
          fontSize: 310,
          fontWeight: 860,
          left: 80,
          letterSpacing: -18,
          lineHeight: 1,
          position: "absolute",
          top: 464,
        }}
      >
        0{active + 1}
      </div>
      <div
        style={{
          left: 114,
          position: "absolute",
          top: 792,
        }}
      >
        <div
          style={{
            color: COLORS.amber,
            fontFamily: FONTS.sans,
            fontSize: 18,
            fontWeight: 740,
            letterSpacing: 3.4,
          }}
        >
          CURRENT RULE
        </div>
        <div
          style={{
            color: COLORS.paper,
            fontFamily: FONTS.serif,
            fontSize: 72,
            fontWeight: 820,
            marginTop: 14,
            opacity: clamp(0.35 + within * 1.8) * clamp((1 - within) * 5 + 0.4),
          }}
        >
          {activeCopy.title}
        </div>
        <div
          style={{
            background: COLORS.red,
            height: 5,
            marginTop: 16,
            width: 38 + within * 68,
          }}
        />
      </div>

      <div
        style={{
          height: 710,
          left: 844,
          perspective: 1500,
          position: "absolute",
          top: 194,
          transform: `rotateY(${mix(-9, 0, segment(frame, 200, 250))}deg)`,
          transformStyle: "preserve-3d",
          width: 900,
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
                  "linear-gradient(135deg, rgba(31,37,31,.96) 0%, rgba(14,17,15,.98) 100%)",
                border: `1px solid ${
                  isActive
                    ? "rgba(244,211,157,.72)"
                    : "rgba(229,178,103,.2)"
                }`,
                borderRadius: 3,
                boxShadow: isActive
                  ? "0 34px 76px rgba(0,0,0,.46), 0 0 34px rgba(229,178,103,.12)"
                  : "0 24px 58px rgba(0,0,0,.36)",
                boxSizing: "border-box",
                height: 214,
                left: 0,
                opacity: clamp(appear * 1.5),
                padding: "30px 34px",
                position: "absolute",
                top: index * 218,
                transform: `translateX(${(1 - appear) * 170}px) translateZ(${
                  isActive ? 40 : 0
                }px) rotateY(${(1 - appear) * -34}deg)`,
                transformOrigin: "right center",
                transformStyle: "preserve-3d",
                width: 840,
              }}
            >
              <div
                style={{
                  alignItems: "center",
                  color: isActive ? COLORS.amberBright : COLORS.amber,
                  display: "flex",
                  fontFamily: FONTS.sans,
                  fontSize: 20,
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
                  alignItems: "center",
                  display: "flex",
                  gap: 34,
                  marginTop: 18,
                }}
              >
                <div
                  style={{
                    color: COLORS.paper,
                    fontFamily: FONTS.serif,
                    fontSize: 64,
                    fontWeight: 840,
                    lineHeight: 1,
                    minWidth: 142,
                  }}
                >
                  {card.title}
                </div>
                <div
                  style={{
                    background: isActive ? COLORS.amber : COLORS.line,
                    height: 1,
                    width: 86,
                  }}
                />
                <div
                  style={{
                    color: isActive ? COLORS.paperBright : COLORS.muted,
                    fontFamily: FONTS.sans,
                    fontSize: 27,
                    lineHeight: 1.5,
                  }}
                >
                  {card.body}
                </div>
              </div>
            </div>
          );
        })}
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
  const speed = clamp((frame - 360) / 70);
  const calm = 0.5 + Math.sin((frame - 360) / 26) * 0.5;

  if (frame < 352 || frame > 480) return null;

  return (
    <AbsoluteFill
      style={{
        opacity: enter * (1 - out),
        transform: `translateY(${(1 - enter) * 28}px)`,
        zIndex: 16,
      }}
    >
      <div
        style={{
          color: COLORS.amber,
          fontFamily: FONTS.sans,
          fontSize: 20,
          fontWeight: 760,
          left: 112,
          letterSpacing: 4.2,
          position: "absolute",
          top: 158,
        }}
      >
        {STORY.contrast.kicker}
      </div>
      <RevealLine
        progress={segment(frame, 356, 388)}
        style={{left: 108, position: "absolute", top: 190, width: 1660}}
      >
        <div
          style={{
            color: COLORS.paper,
            fontFamily: FONTS.serif,
            fontSize: 86,
            fontWeight: 840,
            letterSpacing: 0.4,
            lineHeight: 1.2,
          }}
        >
          {STORY.contrast.title}
        </div>
      </RevealLine>

      <div
        style={{
          background: COLORS.paper,
          border: `1px solid rgba(18,19,16,.2)`,
          boxSizing: "border-box",
          height: 472,
          left: 112,
          overflow: "hidden",
          position: "absolute",
          top: 358,
          width: 826,
        }}
      >
        <div
          style={{
            alignItems: "center",
            color: COLORS.paper,
            display: "flex",
            fontFamily: FONTS.sans,
            fontSize: 19,
            fontWeight: 780,
            justifyContent: "space-between",
            left: 30,
            letterSpacing: 3.2,
            position: "absolute",
            right: 30,
            top: 26,
          }}
        >
          <span>{STORY.contrast.left}</span>
          <span style={{color: COLORS.inkMuted}}>{STORY.contrast.leftNote}</span>
        </div>
        <div
          style={{
            background: COLORS.ink,
            height: 292,
            left: 112 + jitterX,
            position: "absolute",
            top: 92,
            transform: `rotate(${jitterRotate}deg) scaleY(${0.68 + speed * 0.24})`,
            width: 256,
          }}
        />
        <div
          style={{
            background: COLORS.red,
            height: 68,
            left: 500 - jitterX * 0.8,
            position: "absolute",
            top: 270,
            transform: `rotate(${-jitterRotate * 1.4}deg)`,
            width: 176 + cutIndex * 28,
          }}
        />
        <div
          style={{
            fontFamily: FONTS.sans,
            fontSize: 158,
            fontWeight: 860,
            left: 58 + jitterX * 1.8,
            letterSpacing: -10,
            lineHeight: 1,
            mixBlendMode: "difference",
            position: "absolute",
            top: 170,
            color: COLORS.paper,
          }}
        >
          CUT
        </div>
        <div
          style={{
            border: "1px solid rgba(18,19,16,.42)",
            height: 58,
            left: 30,
            position: "absolute",
            top: 30,
            width: 58,
          }}
        />
      </div>

      <div
        style={{
          background: COLORS.inkSoft,
          border: "1px solid rgba(229,178,103,.36)",
          boxSizing: "border-box",
          height: 472,
          left: 978,
          overflow: "hidden",
          position: "absolute",
          top: 358,
          width: 830,
        }}
      >
        <div
          style={{
            alignItems: "center",
            color: COLORS.paper,
            display: "flex",
            fontFamily: FONTS.sans,
            fontSize: 19,
            fontWeight: 780,
            justifyContent: "space-between",
            left: 30,
            letterSpacing: 3.2,
            position: "absolute",
            right: 30,
            top: 26,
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
            left: 200 - calm * 24,
            position: "absolute",
            top: 108 - calm * 24,
            width: 390 + calm * 48,
          }}
        />
        <div
          style={{
            background:
              "radial-gradient(circle at 38% 32%, #F7D8A8 0%, #E5B267 56%, #B27A35 100%)",
            borderRadius: "50%",
            height: 248,
            left: 272,
            position: "absolute",
            top: 164,
            width: 248,
          }}
        />
        <div
          style={{
            background: COLORS.sage,
            height: 2,
            left: 58,
            opacity: 0.8,
            position: "absolute",
            top: 290,
            transform: `scaleX(${0.34 + calm * 0.12})`,
            transformOrigin: "left center",
            width: 700,
          }}
        />
        <div
          style={{
            bottom: 28,
            color: COLORS.muted,
            fontFamily: FONTS.serif,
            fontSize: 48,
            fontWeight: 760,
            left: 30,
            position: "absolute",
          }}
        >
          HOLD
        </div>
      </div>

      <div
        style={{
          bottom: 96,
          color: COLORS.muted,
          fontFamily: FONTS.sans,
          fontSize: 28,
          left: 112,
          opacity: segment(frame, 386, 418),
          position: "absolute",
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
  const paperIn = segment(frame, start, start + 22);
  const contentIn = segment(frame, start + 18, start + 42);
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
          clipPath: `inset(0 ${(1 - paperIn) * 100}% 0 0)`,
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
            fontSize: 19,
            fontWeight: 760,
            left: 112,
            letterSpacing: 4,
            position: "absolute",
            top: 146,
          }}
        >
          {STORY.close.kicker}
        </div>

        <RevealLine
          progress={clamp(wordOne)}
          style={{left: 96, position: "absolute", top: 186}}
        >
          <div
            style={{
              color: COLORS.ink,
              fontFamily: FONTS.sans,
              fontSize: 232,
              fontWeight: 880,
              letterSpacing: -14,
              lineHeight: 0.9,
            }}
          >
            VIBE
          </div>
        </RevealLine>
        <RevealLine
          progress={clamp(wordTwo)}
          style={{left: 100, position: "absolute", top: 404}}
        >
          <div
            style={{
              color: COLORS.ink,
              fontFamily: FONTS.serif,
              fontSize: 206,
              fontWeight: 880,
              letterSpacing: -5,
              lineHeight: 1,
            }}
          >
            MOTION
          </div>
        </RevealLine>

        <div
          style={{
            background: COLORS.amber,
            height: 18,
            left: 930,
            opacity: wordTwo,
            position: "absolute",
            top: 582,
            transform: `scaleX(${wordTwo})`,
            transformOrigin: "left center",
            width: 304,
          }}
        />

        <div
          style={{
            background:
              "radial-gradient(circle at 38% 32%, #F17A63 0%, #DC5B48 48%, #A9382D 100%)",
            borderRadius: "50%",
            boxShadow: "0 32px 70px rgba(0,0,0,.24)",
            height: 344,
            left: 1376,
            position: "absolute",
            top: 174,
            transform: `scale(${mix(0.45, 1, diskIn)}) rotate(${
              (1 - diskIn) * -18
            }deg)`,
            width: 344,
          }}
        >
          <div
            style={{
              border: "1px solid rgba(255,245,226,.44)",
              borderRadius: "50%",
              inset: 28,
              position: "absolute",
            }}
          />
          <div
            style={{
              color: COLORS.paperBright,
              fontFamily: FONTS.sans,
              fontSize: 28,
              fontWeight: 800,
              left: 0,
              letterSpacing: 4,
              position: "absolute",
              right: 0,
              textAlign: "center",
              top: 148,
            }}
          >
            18s / 30fps
          </div>
        </div>

        <div
          style={{
            bottom: 122,
            left: 112,
            position: "absolute",
          }}
        >
          <RevealLine progress={segment(frame, start + 34, start + 58)}>
            <div
              style={{
                color: COLORS.ink,
                fontFamily: FONTS.serif,
                fontSize: 64,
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
              fontSize: 23,
              fontWeight: 620,
              letterSpacing: 1.2,
              marginTop: 15,
              opacity: segment(frame, start + 50, start + 68),
            }}
          >
            {STORY.close.path}
          </div>
        </div>

        <div
          style={{
            bottom: 122,
            color: COLORS.inkMuted,
            fontFamily: FONTS.sans,
            fontSize: 17,
            fontWeight: 680,
            letterSpacing: 2.6,
            position: "absolute",
            right: 112,
            textAlign: "right",
          }}
        >
          {STORY.close.meta}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const VibeMotionWide: React.FC = () => {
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
      <DarkBackdrop vertical={false} />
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
        vertical={false}
        inverse={frame >= BEATS.close - 2}
      />
      <GrainOverlay />
    </AbsoluteFill>
  );
};

export const WIDE_STARTER_SPEC = {
  id: "VibeMotionWide",
  fps: FPS,
  durationInFrames: DURATION_IN_FRAMES,
  width: 1920,
  height: 1080,
} as const;
