# 可选配音工作流

结论：配音是视觉模板的可选增强模块。仓库提供一条已验证的 Edge TTS 路径，
把逐句生成、限时适配、底噪、响度母带、SRT、可选 ASR 回读和封装串成可复现命令；
声音选择、授权、听感和平台标注仍由人负责。

## 包含什么

- `voice/demo.narration.json`：与 18 秒 starter 对齐的示例旁白计划。
- `voice/build.py`：逐句 TTS、超窗自动调速、静音裁切、底噪混合、响度母带与 SRT。
- `voice/mux.mjs`：保持视频流不变，封装 AAC 48kHz 立体声音轨。
- `voice/asr_readback.py`：可选的 faster-whisper 回读检查。
- `voice/setup.mjs` 与 `voice/demo.mjs`：首次环境准备和端到端演示入口。

仓库不包含任何账号密钥、个人录音、克隆音色 ID、授权记录或生成音频。

## 前置

- Node.js 20+、pnpm 10。
- Python 3.12+。
- Linux Debian/Ubuntu 还需确保 `python3-venv` 可用
  （例如 `sudo apt install python3-venv`）。
- `ffmpeg` 与 `ffprobe` 在 `PATH` 中，或通过 `FFMPEG_PATH` / `FFPROBE_PATH` 指定。
- 联网：默认的 `edge-tts` 会调用微软 Edge 在线神经网络语音。

## 首次运行

Windows PowerShell 与 macOS/Linux 通用：

```powershell
pnpm install
pnpm voice:setup
pnpm voice:demo
```

`voice:setup` 只在仓库内创建 `.venv`，不会安装全局 Python 包。`voice:demo` 会：

1. 渲染 `VibeMotionWide` 与 `VibeMotionVertical`；
2. 按 `voice/demo.narration.json` 生成 18 秒旁白母带与 `captions.srt`；
3. 生成 `outputs/starter/wide-voiced.mp4` 与 `vertical-voiced.mp4`；
4. 运行 `check-video.mjs` 检查两版规格。

首次渲染会自动下载 Remotion Headless Chrome（约 130MB）；后续复用本机缓存。
`voice:asr` 首次使用云端模型名时也会下载对应 Whisper 权重。

如果当前 pip 源缺少所需版本或网络失败，`voice:setup` 会依次回退到官方 PyPI 与腾讯云
镜像；也可以显式固定镜像：

```powershell
pnpm voice:setup -- --index-url https://pypi.org/simple
```

已有静音视频时可跳过重渲染：

```powershell
pnpm voice:demo -- --reuse-video
```

## 用自己的旁白计划

复制 `voice/demo.narration.json`，修改 `voiceId`、时间窗和 `lines`。核心字段：

| 字段 | 含义 |
| --- | --- |
| `provider` | 当前支持 `edge-tts` |
| `voiceId` | 公开的音色名称 |
| `baseRate` / `maxRate` | 基础语速与限时适配上限 |
| `pitchHz` / `volume` | 音高与音量参数 |
| `audio.targetLufs` | 母带综合响度目标 |
| `audio.truePeakDb` | 真峰值上限 |
| `audio.roomTone` | `none`、`synthetic` 或仓库内相对路径 `file` |
| `totalSeconds` | 与目标视频一致的成片时长 |
| `lines` | 每句的 `id`、`start`、`end`、`text` 与可选 `scene` |
| `keywords` | 可选，供 ASR 回读检查重点词 |

先做计划校验：

```powershell
pnpm voice:build -- --dry-run --plan voice/demo.narration.json
```

再生成与封装：

```powershell
pnpm voice:build -- --plan voice/my-episode.narration.json --out outputs/my-episode/voice
pnpm voice:mux -- --video outputs/my-episode/wide.mp4 --audio outputs/my-episode/voice/narration-master.wav --out outputs/my-episode/wide-voiced.mp4
```

`voice:mux` 要求音视频时长差不超过 `0.12s`，保持视频流 `copy`，音频统一为 AAC
48kHz 立体声 192kbps，并添加 `faststart`。

## ASR 回读

ASR 是辅助验收，不替代真人听感。安装与运行：

```powershell
pnpm voice:setup -- --with-asr
pnpm voice:asr -- --plan voice/demo.narration.json --audio outputs/starter/voice/narration-master.wav --model small
```

`--model` 可填 faster-whisper 模型名，也可填本机模型目录。首次使用云端模型名会下载权重；
离线环境请预先准备模型目录。`small` 只适合快速回读，关键词与专有名词仍需人工核对。

## 自动化与人工分工

| 环节 | 自动完成 | 必须由人确认 |
| --- | --- | --- |
| 计划 | 校验时间窗、重叠、越界与字段 | 文案、节奏、停顿与账号人格 |
| TTS | 逐句生成、超窗调速、静音裁切 | 声线选择、语气、重音与专名读音 |
| 母带 | 高通、限幅、响度、真峰值与底噪 | 是否自然、是否过度压缩、整片听感 |
| 封装 | 视频流复制、AAC 参数、时长核对 | 最终播放器与手机端复听 |
| ASR | 转写、字符覆盖与关键词命中 | 同音字、专有名词和语境是否成立 |
| 发布 | 生成 SRT 与发布包字段 | 声音授权、平台 AI 标注与最终发布 |

## 权利与安全边界

- 不提交 API Key、Token、Cookie、个人录音、声纹样本、克隆音色 ID 或授权书。
- 克隆任何人的声音前，必须取得可核验授权；公开上传参考音前先确认授权范围。
- `edge-tts` 是第三方在线服务客户端，不是本仓库的离线模型。商用、批量或再分发前，
  自行核对所安装版本与服务条款；需要稳定商业 SLA 时，替换成自有授权的 TTS 提供方。
- 平台要求标注 AI 生成内容时按规则标注，不把“自动化”当作免于披露的理由。
- 发布前至少完整听一遍，检查爆音、吞字、语速、断句、底噪和音画同步。
