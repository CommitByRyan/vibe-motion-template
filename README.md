# vibe-motion-template

一个题材无关的 Remotion 动效模板：用一套清晰的工作流，完成文案替换、分镜、
横竖版独立渲染、抽帧验收、可选配音与默认草稿优先的平台发布。

本项目只承诺**通用的 vibe motion 视觉模板与可选配音工作流能力**，不绑定任何栏目、
人物、题材或特定声线。

![横版样片抽帧](docs/preview-wide.jpg)

![竖版样片抽帧](docs/preview-vertical.jpg)

## 包含什么

- 两套原创中性 composition：
  - `VibeMotionWide`：1920×1080 / 30fps / 18s
  - `VibeMotionVertical`：1080×1920 / 30fps / 18s
  - 两者共享动效组件，但分别设计构图、字号、安全区与节奏，不是裁切关系
- 可替换的 `src/starter/story.ts`，将文案、时间点与落版信息集中管理
- 颗粒、渐变氛围、遮罩入场、版面栅格、3D 卡片与场景切换等可复用组件
- 参数化视频检查：分辨率、帧率、时长、编码、像素格式与色彩空间
- 可选配音工作流：逐句限时 TTS、底噪、响度母带、SRT、ASR 回读与音轨封装
- G0–G7 通用工作流模板：Brief、Claims、Script、Storyboard、Rights、Frame QA、
  Sign-off、Publish
- 默认草稿优先发布包：SHA-256、人工签收、dry-run、路径越界保护与双门禁
- 头条号稳定适配器与抖音 Beta 适配器；不保存账号登录态或发布历史

## 快速开始

环境要求：Node.js 20+、pnpm 10、`ffprobe` 在 `PATH` 中。

```powershell
pnpm install
pnpm studio
```

Studio 中会看到 `VibeMotionWide` 与 `VibeMotionVertical`。直接修改
`src/starter/story.ts` 即可替换为你的内容，再分别渲染：

```powershell
pnpm render:wide
pnpm render:vertical
pnpm check:video outputs/starter/wide.mp4 --profile wide
pnpm check:video outputs/starter/vertical.mp4 --profile vertical
pnpm typecheck
pnpm test
```

完整步骤见 `docs/quickstart.md`。

需要配音时，先准备 Python 3.12+、`ffmpeg` 与 `ffprobe`，再运行：

```powershell
pnpm voice:setup
pnpm voice:demo
```

首次会创建仓库内 `.venv`；示例会生成横竖版配音成片。完整字段、ASR 回读与权利边界见
`docs/voice.md`。

## 从哪里改自己的内容

| 目标 | 入口 |
| --- | --- |
| 改文案与时间点 | `src/starter/story.ts` |
| 改色板与字体族 | `src/theme/tokens.ts` |
| 改横版构图 | `src/starter/VibeMotionWide.tsx` |
| 改竖版构图 | `src/starter/VibeMotionVertical.tsx` |
| 复用入场、遮罩、背景等动效 | `src/components/`、`src/lib/motion.ts` |
| 改渲染编码参数 | `remotion.config.ts` |
| 改工作流门禁 | `docs/workflow.md`、`templates/episode/` |
| 改配音计划或音轨 | `voice/`、`docs/voice.md` |
| 接入平台发布 | `docs/publishing.md`、`integrations/`、`src/mcp/` |

## 工作流

模板沿用 G0–G7 的熟悉结构，但所有题材规则均可配置：

| Gate | 产物 |
| --- | --- |
| G0 Brief | `templates/episode/00-brief.md` |
| G1 Research / Claims | `templates/episode/01-claims.csv` |
| G2 Script | `templates/episode/02-script.md` |
| G3 Storyboard / Rights | `03-storyboard.md`、`04-rights.csv` |
| G4 Production | 独立横竖版源码与渲染 |
| G5 Frame QA | 抽帧、完整观看与 `check:video` |
| G6 Sign-off | `06-publish-signoff.json` 六项人工确认 |
| G7 Publish / Learn | 发布包、草稿/显式发布与复盘 |

自动化负责重复劳动：渲染、抽帧、编码检查、哈希校验、字段校验与草稿填充。
题材判断、措辞、画面质量、权利判断、平台规则与最终发布必须由人负责。
配音模块同样只自动执行生成、测量与封装；声线、听感、授权与平台 AI 标注由人决定。

## 发布安全边界

- 默认只保存草稿或生成待发布包。
- 真实发布必须同时满足：
  - 环境变量 `TOUTIAO_ALLOW_PUBLISH=1` / `DOUYIN_ALLOW_PUBLISH=1`
  - 调用参数 `confirm="PUBLISH"`
  - G6 人工签收全部通过
  - manifest 中的视频与封面 SHA-256 复核一致
- 不接受仓库外路径、`..` 越界路径、未签收包或被篡改文件。
- 只在 `work/.edge-*` 独立配置中登录，不读取默认浏览器资料，不保存 Cookie。

发布说明见 `docs/publishing.md`，平台接入见 `docs/toutiao-mcp.md` 与
`docs/douyin-mcp.md`。

## 目录

```text
.agents/skills/vibe-motion/   # 制作与验收方法
docs/                         # 快速开始、流程、权利与发布说明
integrations/                 # 平台 CLI 适配器
public/fonts/                 # Noto 字体与 OFL 文本
scripts/                      # 视频检查与发布包核心
voice/                        # 可选配音计划、生成、ASR 与封装
src/components/               # 可复用动效组件
src/lib/                      # 运动与时间函数
src/mcp/                      # stdio MCP 发布入口
src/starter/                  # 中性样片与可替换文案
templates/episode/            # G0–G7 表单
tests/                        # node:test 单测
```

## 许可与维护

本项目自有代码与文档采用 `LICENSE` 中的 MIT License。项目名称、品牌、编辑方向与
路线图由维护者 CommitByRyan 决定，详见 `NOTICE.md`。

Remotion、字体与 npm 依赖适用各自许可，详见 `THIRD_PARTY_NOTICES.md` 与
`public/fonts/OFL.txt`。商用或再分发前请自行核对对应版本的上游条款。
