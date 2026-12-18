export const FPS = 30;
export const DURATION_IN_FRAMES = 18 * FPS;

export const BEATS = {
  open: 0,
  rhythm: 90,
  rules: 210,
  contrast: 360,
  close: 450,
  end: DURATION_IN_FRAMES,
} as const;

export const STORY = {
  brand: "VIBE MOTION",
  issue: "TEMPLATE 01",
  scenes: ["OPEN", "RHYTHM", "RULES", "CONTRAST", "END"],
  open: {
    kicker: "MOTION STARTER / 00",
    title: ["让想法", "动起来"],
    detail: "不是装饰，是让信息拥有先后。",
  },
  rhythm: {
    kicker: "01 / RHYTHM",
    title: ["先有节奏，", "再有动作。"],
    detail: "每个拍点只做一件事。",
    steps: [
      {code: "01", label: "进入", en: "ENTER", note: "建立方向"},
      {code: "02", label: "停顿", en: "HOLD", note: "让眼睛读完"},
      {
        code: "03",
        label: "转折",
        en: "TURN",
        note: "把注意力交给下一镜",
      },
    ],
  },
  rules: {
    kicker: "02 / MOTION",
    title: "三条动效纪律",
    detail: "同一帧只留一个主角，动作才有意义。",
    cards: [
      {code: "01", title: "入场", body: "从被遮住的位置开始。"},
      {code: "02", title: "层级", body: "让视线知道先看哪里。"},
      {code: "03", title: "余韵", body: "在切镜之前先停一拍。"},
    ],
  },
  contrast: {
    kicker: "03 / CONTRAST",
    title: "动得越少，越像刻意",
    left: "HARD CUT",
    right: "INTENTIONAL HOLD",
    leftNote: "一直在动",
    rightNote: "知道何时不动",
    detail: "节奏不是一直快，而是知道什么时候不动。",
  },
  close: {
    kicker: "REPLACE THIS STORY",
    title: "把这里换成你的故事",
    path: "src/starter/story.ts",
    meta: "H.264 / 30 FPS / BT.709",
    steps: ["CHANGE THE COPY", "RENDER BOTH FORMATS", "CHECK THE FRAMES"],
  },
} as const;

export type StepCopy = (typeof STORY.rhythm.steps)[number];
export type RuleCopy = (typeof STORY.rules.cards)[number];
