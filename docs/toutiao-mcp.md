# 头条号适配器

## 事实与边界

2026-12 核验：普通个人号没有可用的官方视频发布 API；本仓库通过独立的 Edge 配置操作
网页后台。仓库不承诺接口稳定，也不负责平台审核结果。

默认行为是保存草稿。真实发布必须同时具备环境开关、显式确认和（走发布包时）人工
签收。首次使用需在独立 Edge 配置内扫码登录；凭证只留在 `work/.edge-toutiao/`，
该目录已被 `.gitignore` 排除。

## CLI

```powershell
pnpm publish:toutiao -- doctor
pnpm publish:toutiao -- pack my-video
pnpm publish:toutiao -- dry-run my-video
pnpm publish:toutiao -- open my-video
pnpm publish:toutiao -- check --video outputs/starter/wide.mp4 --profile wide
```

`open` 只启动专用配置、打开后台、复制标题/简介/标签；不会上传或发布。账号内容源和
账号资料修改不在本适配器范围内。

## MCP 接入

先安装依赖，再把 `src/mcp/toutiao-mcp.mjs` 注册为 stdio MCP。示例见
`mcp.example.json`，把 `<REPO_ROOT>` 替换为本仓库绝对路径：

```json
{
  "mcpServers": {
    "toutiao": {
      "command": "node",
      "args": ["<REPO_ROOT>/src/mcp/toutiao-mcp.mjs"],
      "env": {
        "TOUTIAO_ALLOW_PUBLISH": "0"
      }
    }
  }
}
```

## 工具

| 工具 | 用途 | 是否改动账号 |
| --- | --- | --- |
| `toutiao_status` | 检查 Edge、配置目录与登录状态 | 否 |
| `toutiao_open_login` | 打开专用配置并返回登录截图 | 否 |
| `toutiao_probe_publish_page` | 探测发布页控件与截图 | 否 |
| `toutiao_list_works` | 读取作品管理页列表 | 否 |
| `toutiao_open_page` | 打开首页、发布页或管理页供人工接管 | 否 |
| `toutiao_publish_video` | 上传单个视频；默认保存草稿 | 是 |
| `toutiao_publish_package` | 校验发布包后上传；默认保存草稿 | 是 |
| `toutiao_close_browser` | 关闭专用 Edge 实例 | 否 |

账号简介、账号资料、内容源适配器等工具已移除。

## 发布包与门禁

推荐流程先执行 `pnpm publish:toutiao -- pack <slug>`，再在 MCP 中调用
`toutiao_publish_package`：

```json
{
  "slug": "my-video",
  "mode": "draft"
}
```

真实发布：

```json
{
  "slug": "my-video",
  "mode": "publish",
  "confirm": "PUBLISH"
}
```

同时必须设置 `TOUTIAO_ALLOW_PUBLISH=1` 并重启 MCP 进程。发布包路径会先校验：

- `outputs/publish/<slug>/manifest.json` 存在；
- 视频和封面都在仓库内；
- 文件大小与 sha256 与 manifest 一致；
- `work/<slug>/06-publish-signoff.json` 六个确认项全部为 `true`。

`toutiao_publish_video` 用于单个视频的快速草稿/显式发布同样受环境开关与 `confirm`
双门禁约束，但不读取发布包签收。需要审计链时优先使用
`toutiao_publish_package`。

## 页面改版排查

出现“找不到上传控件 / 标题输入框 / 草稿按钮”时：

1. 调用 `toutiao_probe_publish_page` 查看控件与截图；
2. 将 `scripts/mcp/selectors.example.json` 复制到 `work/mcp/selectors.json`；
3. 只调整失效的选择器，不扩大为模糊匹配所有输入框；
4. 重新运行探测与草稿流程。

`toutiao_status` 返回 `logged_out` 时，先调用 `toutiao_open_login`，扫码后再次检查。
不导出 Cookie，不修改系统浏览器配置，不尝试绕过验证码或风控。
