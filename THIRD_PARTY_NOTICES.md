# Third-party notices

本项目自有代码与文档采用 `LICENSE` 中的 MIT License。MIT 不覆盖下列第三方软件、字体或其名称。

## Runtime dependencies

版本以 `package.json` 与 `pnpm-lock.yaml` 为准；升级依赖时应重新核对各自许可。

| 组件 | 版本 | 许可 |
| --- | --- | --- |
| `remotion` | 4.0.550 | Remotion License — 不是 MIT |
| `@remotion/cli` | 4.0.550 | Remotion License — 不是 MIT |
| `@remotion/fonts` | 4.0.550 | MIT |
| `react` / `react-dom` | 19.3.x | MIT |
| `playwright-core` | 1.66.0 | Apache-2.0 |
| `zod` | 4.6.7 | MIT |
| `@modelcontextprotocol/sdk` | 1.32.2 | MIT |

### Remotion

Remotion 使用独立许可。按当前包内 `LICENSE.md`，个人、员工不超过 3 人的营利组织、非营利组织以及评估阶段使用者可在其免费许可范围内使用；超出范围需要公司许可。它不是 MIT 软件，也不得把 Remotion 源码本身作为自己的衍生品单独售卖、出租、再许可或转授权。

发布、商用或再分发前，请以 [Remotion License](https://www.remotion.dev/license) 和所安装版本的 `LICENSE.md` 为准。本仓库中的发布、渲染命令只说明技术流程，不替代许可判断。

## Fonts

仓库附带：

- `public/fonts/NotoSansSC-VF.ttf` — Noto Sans SC；字体元数据声明版权为 © 2014-2021 Adobe，保留字体名称为 `Source`。
- `public/fonts/NotoSerifSC-VF.ttf` — Noto Serif SC；字体元数据声明版权为 © 2017-2023 Adobe。

两者均以 SIL Open Font License 1.1 分发，完整文本见 `public/fonts/OFL.txt`。字体许可由其各自版权持有人授予，不因本仓库的 MIT License 而改变。

## Other packages

`package.json` 中其余开发依赖，以及 `pnpm-lock.yaml` 解析出的传递依赖，分别适用各自包内 LICENSE 或 COPYING 文件。使用或再分发前请检查目标版本；本仓库不复制这些依赖的源码。

## Optional Python voice dependencies

版本以 `voice/requirements*.txt` 为准；这些包未复制进仓库。

| 组件 | 版本 | 许可 |
| --- | --- | --- |
| `edge-tts` | 7.4.2 | LGPL-3.0-only AND MIT |
| `numpy` | 2.5.4 | BSD-3-Clause 等组合许可 |
| `soundfile` | 0.14.0 | BSD-3-Clause |
| `faster-whisper` | 1.2.1 | MIT |

`edge-tts` 只是调用 Microsoft Edge 在线语音服务的第三方客户端。服务可用性、语音输出用途、
商业使用与再分发条件不由本仓库授予，使用前请核对对应版本和服务条款。faster-whisper
模型权重另有各自许可，下载和商用前应单独确认。
`pip` 按 `voice/requirements*.txt` 解析出的传递依赖分别适用各自包内 LICENSE 或 COPYING
文件；本仓库不复制这些依赖的源码。

本仓库中的产品名称、项目方向与路线图由维护者决定，详见 `NOTICE.md`。第三方名称与商标归各自持有人所有。
