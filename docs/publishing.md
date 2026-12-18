# 发布链路

发布层只负责把已经渲染和检查完成的视频包装成可审计的本地发布包，并在人工
签收后驱动浏览器保存草稿或显式发布。它不会自动上传，也不会绕过登录、验证码或
平台风控。

## 结构

- `scripts/core/`：平台无关的元数据校验、文件哈希、manifest、dry-run 与双门禁。
- `scripts/check-video.mjs`：按横版或竖版参数检查成片。
- `integrations/toutiao/`：头条号 CLI 适配器。
- `integrations/douyin/`：抖音创作者后台 CLI 适配器（Beta）。
- `src/mcp/`：两个平台的 stdio MCP 服务。

账号登录只在 `work/.edge-*` 专用配置目录内进行；不读取默认浏览器资料。仓库中不保存
Cookie、密码、发布回执或账号资料。

## 本地发布包

先准备一期配置 `work/<slug>/publish.json`：

```json
{
  "title": "一个可替换的动效模板",
  "description": "这段文字用于说明视频主题与看点。",
  "tags": ["动效设计", "模板"],
  "video": "outputs/starter/wide.mp4",
  "cover": "outputs/starter/wide-cover.jpg",
  "declareGenerated": false,
  "visibility": "public"
}
```

字段限制：

- `title`：头条 1–30 字，抖音 2–30 字。
- `description`：头条最多 400 字，抖音最多 1000 字。
- `tags`：最多 10 个，字符串数组。
- `video` / `cover`：必须是仓库内相对路径，不能包含 `..` 或绝对路径。
- `video` 只接受 `.mp4`；`cover` 可选，接受 jpg / jpeg / png / webp，最大 20MB。
- `visibility`：`public` / `fans` / `private`，不填时由平台默认值决定。
- `declareGenerated`：可选布尔值；表示是否勾选平台页面中的「AI生成」声明。不填时
  不改动页面默认状态，G6 必须人工确认。

执行打包：

```powershell
pnpm publish:toutiao -- pack my-video
pnpm publish:douyin -- pack my-video
```

产物：

```text
outputs/publish/<slug>/
  manifest.json       # 元数据、视频检查结果、文件 sha256 与签收状态
  copy.md             # 标题、简介、标签、封面与 G6 清单
```

`manifest.json` 会记录视频和封面的路径、字节数、sha256。MCP 上传发布包前会重新计算
哈希；任何文件被改动后都必须重新打包。

## G6 人工签收

真实发布前，在 `work/<slug>/06-publish-signoff.json` 填写：

```json
{
  "reviewer": "负责人姓名",
  "date": "2026-12-18",
  "confirm": {
    "angle": true,
    "claims": true,
    "rights": true,
    "title": true,
    "cover": true,
    "platformPolicy": true
  },
  "notes": ""
}
```

六个确认键必须全部为 `true`。`pack` 允许未签收并记录警告；`dry-run` 与真实发布都会
报告缺口。

## dry-run

```powershell
pnpm publish:toutiao -- dry-run my-video
```

`dry-run` 不启动浏览器、不写 Cookie、不上传，只生成
`outputs/publish/<slug>/dry-run-toutiao.json`。报告包含：

- 元数据是否合法；
- 文件哈希是否与 manifest 一致；
- G6 是否签收；
- 发布环境开关是否开启；
- 仍缺少的阻塞项；
- 固定的 `published: false` 与 `browserLaunched: false`。

即使其它条件全部满足，`dry-run` 仍会保留 `confirmation_required`，提醒真实发布必须显式
传入 `confirm="PUBLISH"`。

## 双门禁

真实发布必须同时满足：

1. 进程环境变量 `TOUTIAO_ALLOW_PUBLISH=1` 或 `DOUYIN_ALLOW_PUBLISH=1`；
2. MCP 调用参数 `confirm="PUBLISH"`；
3. 对发布包路径，还必须通过 G6 签收与文件哈希校验。

缺少任一条件时不会点击发布。默认模式始终是草稿。CLI 的 `open` 只打开后台并复制
文案，不点上传、不点发布。

## 选择器维护

默认选择器放在 `scripts/mcp/selectors.example.json` 与
`scripts/mcp/douyin-selectors.example.json`。首次登录或页面改版时：

1. 通过 MCP 调用 `toutiao_probe_publish_page` 或 `douyin_probe_publish_page`；
2. 查看返回的控件属性与截图；
3. 复制示例文件到 `work/mcp/selectors.json` 或
   `work/mcp/douyin-selectors.json` 后调整；
4. 重新探测，确认能定位上传、标题、简介、草稿与发布控件。

选择器只做精确匹配和有限回退，不包含验证码识别、请求签名逆向或隐藏自动化标志。

## 检查

```powershell
pnpm typecheck
pnpm test
pnpm smoke:mcp
pnpm publish:toutiao -- doctor
```

单元测试不启动浏览器，覆盖元数据限制、路径越界、哈希不一致、未签收、环境开关与
确认参数。真实上传结果、平台审核与当前账号页面状态需要在人工登录后验证。
