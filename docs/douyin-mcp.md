# 抖音适配器（Beta）

本适配器通过独立 Edge 配置驱动抖音创作者后台，不依赖官方发布 API。页面结构与控件
可能变化，因此标记为 Beta；首次使用必须先扫码登录并校准选择器。

默认只保存草稿。真实发布必须同时具备 `DOUYIN_ALLOW_PUBLISH=1`、`confirm="PUBLISH"`，
并在走发布包时通过 G6 签收与文件哈希校验。

## CLI

```powershell
pnpm publish:douyin -- doctor
pnpm publish:douyin -- pack my-video
pnpm publish:douyin -- dry-run my-video
pnpm publish:douyin -- open my-video
pnpm publish:douyin -- check --video outputs/starter/vertical.mp4 --profile vertical
```

`open` 只启动 `work/.edge-douyin/` 专用配置，不读取默认浏览器资料，不点上传或发布。

## MCP 接入

参考 `mcp.example.json`，把 `<REPO_ROOT>` 替换为本仓库绝对路径，并保持发布开关默认关闭：

```json
{
  "mcpServers": {
    "douyin": {
      "command": "node",
      "args": ["<REPO_ROOT>/src/mcp/douyin-mcp.mjs"],
      "env": {
        "DOUYIN_ALLOW_PUBLISH": "0"
      }
    }
  }
}
```

## 工具

- `douyin_status`：检查连接、配置目录与登录状态。
- `douyin_open_login`：打开专用配置并返回登录截图。
- `douyin_probe_publish_page`：探测上传、标题、简介、草稿与发布控件。
- `douyin_publish_video`：上传单个视频，默认草稿。
- `douyin_publish_package`：校验发布包并上传，默认草稿；真实发布需 G6 签收。
- `douyin_list_works`：读取作品管理页。
- `douyin_open_page`：打开首页、发布页或管理页供人工接管。
- `douyin_close_browser`：关闭专用 Edge 实例。

## 首次校准

1. 调用 `douyin_open_login`，在独立 Edge 配置中扫码；
2. 调用 `douyin_probe_publish_page`；
3. 将 `scripts/mcp/douyin-selectors.example.json` 复制到
   `work/mcp/douyin-selectors.json`；
4. 根据探测结果调整选择器；
5. 先用 `mode="draft"` 验证，再决定是否显式真实发布。

适配器不处理验证码，不绕过风控，不导出 Cookie，不保存账号历史数据。
