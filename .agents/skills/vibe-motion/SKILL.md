---
name: vibe-motion
description: "Use when planning, adapting, producing, or reviewing a motion-graphics video with the vibe-motion-template workflow."
---

# Vibe Motion 工作法

## 何时使用

当任务是从零设计或改写一段画面驱动的内容、调整横竖版构图、扩展
`src/starter/`，或把现有成片接入草稿发布流程时，使用本 skill。

## 核心原则

- 只做视觉动效。题材、色彩、节奏、时长和画幅都可以替换，不绑定任何既有栏目。
- 每个镜头必须承担一个信息或情绪任务；没有任务的粒子、装饰和运镜删掉。
- 横版与竖版分别设计。竖版不得由横版裁切，横版不得由竖版拉伸。
- 事实与观点分开标记。观点、虚构或示意内容必须明确身份，不能伪装成事实。
- 制作自动化，发布不由程序自行决定。默认只生成草稿或待发布包。
- 配音是可选模块。自动生成、限时、母带、回读与封装不等于声音授权或最终听感通过。

## 推进顺序

| Gate | 做什么 | 必须留下的产物 | 通过条件 |
| --- | --- | --- | --- |
| G0 Brief | 明确受众、单句主张、画幅、时长和边界 | `templates/episode/00-brief.md` 的实例 | 一句话能说清“看完记住什么” |
| G1 Research / Claims | 判断内容是事实、观点还是虚构；登记需要核验的论断 | `01-claims.csv` | 没有未处理的事实性断言 |
| G2 Script | 把主张拆成画面节奏与屏上文字 | `02-script.md` | 每句话能落到具体镜头 |
| G3 Storyboard / Rights | 写清构图、运动、转场、素材与权利 | `03-storyboard.md`、`04-rights.csv` | 每个素材有来源与授权状态 |
| G4 Production | 在独立 composition 中实现画面 | 可渲染代码与预览帧 | 横竖版均通过抽帧检查 |
| G5 Frame QA | 看画面，不只看参数 | 抽帧/联系表、技术检查输出 | 视觉、信息与安全区均合格 |
| G6 Sign-off | 人核对角度、论断、权利、标题与封面 | `06-publish-signoff.json` | 六项确认全部为 `true` |
| G7 Publish / Learn | 打包、默认草稿、人工确认后再发布 | manifest 与复盘记录 | 发布动作可追溯 |

## 修改入口

1. 先读 `AGENTS.md`、`docs/workflow.md` 和 `src/starter/` 当前实现。
2. 替换 `src/starter/story.ts` 中的文案、节奏和落版信息，并按需改
   `src/theme/tokens.ts`；不要直接改 composition id；
   如必须改名，同步更新 `package.json` 的渲染命令与文档。
3. 公共动效先放进 `src/components/` 或 `src/lib/`，不要在单集里复制一套。
4. 渲染前先抽帧看关键画面，检查遮挡、断行、安全区与节奏；结构正确不代表画面合格。
5. 运行 `pnpm check:video <file> --profile wide|vertical`、`pnpm typecheck` 和
   `pnpm test`。命令细节见 `docs/quickstart.md`。
6. 需要配音时，先写 `voice/*.narration.json`，运行 `pnpm voice:setup`、
   `pnpm voice:build`、`pnpm voice:mux`；可选运行 `pnpm voice:asr`。声线、读音、
   授权与听感按 `references/voice-qa.md` 由人确认。

## 发布边界

- 发布包只读取仓库内路径；`slug` 不得包含 `..`。
- `pack` 可以标记“未签收”，但未签收的包不能发布。
- 真实发布必须同时满足环境开关与显式确认，且保留人工最终判断。
- 不把账号登录状态、密钥、本机绝对路径或历史回执写进仓库。

## 参考资料

- `docs/workflow.md`：G0–G7 与自动化/人审分工。
- `docs/rights-and-compliance.md`：权利、事实与平台边界。
- `docs/publishing.md` 与 `integrations/`：发布包与平台入口。
- `docs/voice.md`：可选配音字段、命令、ASR 与安全边界。
