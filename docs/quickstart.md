# 快速开始

结论：先改 `src/starter/story.ts` 的文案和节奏，再分别渲染横版与竖版；抽帧确认画面后，才进入发布包流程。

## 前置

- Node.js 20 或以上，pnpm 10（仓库锁定 `pnpm@10.34.5`）。
- 技术检查与发布包解析需要 `ffprobe` 在 `PATH` 中可用。
- 可选配音需要 Python 3.12+、`ffmpeg` 与 `ffprobe`；详见 `docs/voice.md`。
- 建议使用 Git 管理自己的分支；不要提交 `outputs/` 与 `work/`。

## 1. 安装与预览

```powershell
pnpm install
pnpm studio
```

Studio 中可看到两个独立 composition：

- `VibeMotionWide`：1920×1080，30fps。
- `VibeMotionVertical`：1080×1920，30fps。

## 2. 替换内容

- 修改 `src/starter/story.ts` 中的文案、时间点和落版信息。
- 修改 `src/theme/tokens.ts` 中的色板与字体族。
- 需要新的动效组件时，放在 `src/components/` 或 `src/lib/`，不要在单集里复制。
- 横版和竖版分别调整构图；不要把横版裁成竖版，也不要把竖版拉伸成横版。

## 3. 渲染

```powershell
pnpm render:wide
pnpm render:vertical
```

产物位于：

- `outputs/starter/wide.mp4`
- `outputs/starter/vertical.mp4`

这里的输出命名只是模板约定；替换成自己的成片时，可以使用自己的 `outputs/<slug>/` 目录。

## 4. 可选：生成配音

```powershell
pnpm voice:setup
pnpm voice:demo
```

产物为 `outputs/starter/wide-voiced.mp4`、`outputs/starter/vertical-voiced.mp4`、
`outputs/starter/voice/narration-master.wav` 与 `captions.srt`。旁白计划字段、
自定义命令、ASR 回读与权利边界见 `docs/voice.md`。

## 5. 画面与技术检查

```powershell
pnpm check:video outputs/starter/wide.mp4 --profile wide
pnpm check:video outputs/starter/vertical.mp4 --profile vertical
pnpm typecheck
pnpm test
```

`check:video` 只验证尺寸、帧率、时长、编码、像素格式和色彩空间等技术条件。还必须自己抽帧并完整观看一遍成片；无法只凭参数判断节奏、排版与语义是否正确。

## 6. 准备发布包

先检查本机发布环境：

```powershell
pnpm publish:toutiao -- doctor
```

填写 `templates/episode/` 下的 Brief、Claims、Script、Storyboard、Rights 与 Sign-off，再把自己的发布元数据复制为 `work/<slug>/publish.json`（字段示例见 `templates/episode/publish.example.json`），然后按 `docs/publishing.md` 打包并先以草稿方式处理。

## 边界

- 本模板只覆盖视觉动效、质量检查与草稿优先发布，不提供发布结果保证。
- 未完成人工签收、权利不清楚或标题/封面未核验时，不发布。
- 真实发布需要维护者在平台页面做最终确认；自动化不替代责任。
