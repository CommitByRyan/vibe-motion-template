# vibe-motion-template — 工作约定

## 定位

这是一个题材无关、画幅独立的 Remotion 动效模板。首版只承诺：

- 横向与竖向两套独立构图；
- 可替换的文案、色彩、节奏和分镜；
- 可选配音：逐句限时 TTS、母带、SRT、ASR 回读与封装；
- 技术检查与默认草稿优先的平台发布链路。

不包含账号管理或自动发布；核心做视觉动效、可选配音与草稿发布。

## 常用命令

```powershell
pnpm install
pnpm studio
pnpm render:wide
pnpm render:vertical
pnpm check:video outputs/starter/wide.mp4 --profile wide
pnpm voice:setup
pnpm voice:test
pnpm voice:demo
pnpm typecheck
pnpm test
pnpm publish:toutiao -- doctor
```

## 改动规则

- 保留现有发布安全边界：默认草稿、环境开关与显式确认双门禁、人工签收和文件哈希校验。
- 不把本机绝对路径、登录态、Cookie、账号数据或密钥写进仓库与日志。
- 不提交个人录音、克隆音色 ID、授权记录或生成音频；配音计划只引用仓库内相对路径。
- 不把旧栏目、旧成片或第三方模板原样塞进 starter。
- 画面改动后必须实际渲染并查看抽帧，不能只凭编译通过判断质量。
- 横版和竖版分别设计；竖版不能从横版裁切，横版也不能拉伸竖版。
- 公开文案、提交信息和元数据不添加生成工具署名或标记。

## 目录

- `src/starter/`：中性示例与可直接替换的文案。
- `src/components/`、`src/lib/`：可复用的排版、运动与场景组件。
- `src/mcp/`：MCP 发布入口。
- `scripts/`：视频检查、发布包校验与冒烟脚本。
- `integrations/`：平台 CLI 适配器。
- `templates/episode/`：选题、分镜、权利登记与人工签收模板。
- `voice/`：可选旁白计划、TTS、母带、ASR 与音轨封装。
- `docs/`：使用与边界说明。

## 完成标准

改动画面后至少运行 `pnpm typecheck`、`pnpm test`、两套 composition 的抽帧检查；改动发布链路后运行相关单测与 `pnpm publish:toutiao -- doctor`。
改动配音链路后运行 `pnpm voice:test` 与 `pnpm voice:demo -- --reuse-video`，并检查输出音轨与 SRT。
