#!/usr/bin/env node
import {McpServer} from "@modelcontextprotocol/sdk/server/mcp.js";
import {StdioServerTransport} from "@modelcontextprotocol/sdk/server/stdio.js";
import {z} from "zod";
import {
  HOME_URL,
  MANAGE_URL,
  NeedsLoginError,
  PUBLISH_URL,
  bodyText,
  browserInfo,
  closeBrowser,
  cdpAlive,
  getPage,
  goto,
  launchEdge,
  loginState,
  readImage,
  relPath,
  screenshot,
} from "./toutiao-session.mjs";
import {
  REPO_ROOT,
  loadManifest,
  requireVerifiedManifest,
  readSignoff,
} from "./common.mjs";
import {
  listWorks,
  probePublishPage,
  publishVideo,
} from "./toutiao-publish.mjs";

const HEADLESS = process.env.TOUTIAO_HEADLESS === "1";
const json = (value) => JSON.stringify(value, null, 2);
const textResult = (value) => ({
  content: [{type: "text", text: typeof value === "string" ? value : json(value)}],
});
const errorResult = (message, details = null) => ({
  content: [
    {
      type: "text",
      text: details ? `${message}\n\n${json(details)}` : message,
    },
  ],
  isError: true,
});

const server = new McpServer(
  {name: "toutiao-mcp", version: "0.1.0"},
  {
    instructions:
      "今日头条个人号发布工具。没有官方发布 API，操作通过独立 Edge 配置驱动网页。" +
      "默认只保存草稿；真实发布需要 TOUTIAO_ALLOW_PUBLISH=1 且 confirm=PUBLISH。" +
      "优先使用 toutiao_publish_package 发布经人工签收的本地发布包。" +
      "首次使用先调用 toutiao_open_login 扫码登录。",
  },
);

server.registerTool(
  "toutiao_status",
  {
    title: "头条号连接状态",
    description:
      "检查 MCP 是否连上 Edge、专用配置目录、当前登录状态。launch=true 时会在必要时启动 Edge。",
    inputSchema: {
      launch: z.boolean().optional().default(false).describe("必要时启动 Edge"),
    },
    annotations: {readOnlyHint: true, openWorldHint: true},
  },
  async ({launch}) => {
    const version = await cdpAlive();
    if (!version && !launch) {
      return textResult({
        结论: "未连接 Edge（CDP 未启动）",
        ...browserInfo(),
        下一步: "调用 toutiao_open_login 启动并扫码，或 status 传 launch=true",
      });
    }
    try {
      const page = await getPage({headless: HEADLESS});
      await goto(page, HOME_URL);
      let state = await loginState(page);
      if (state === "unknown") {
        await page.waitForTimeout(2500);
        state = await loginState(page);
      }
      const shot = await screenshot(page, "status");
      const liveVersion = version ?? (await cdpAlive());
      return textResult({
        结论:
          state === "logged_in"
            ? "已连接，头条号已登录"
            : state === "logged_out"
              ? "已连接，但未登录"
              : "已连接，登录状态未知",
        login: state,
        url: page.url(),
        browser: liveVersion?.Browser ?? liveVersion?.["User-Agent"] ?? null,
        ...browserInfo(),
        screenshot: shot.relative,
      });
    } catch (error) {
      return errorResult(`状态检查失败：${error.message}`, browserInfo());
    }
  },
);

server.registerTool(
  "toutiao_open_login",
  {
    title: "打开头条号登录",
    description:
      "用独立 Edge 配置打开头条号后台并截图。未登录时返回二维码截图，扫码后凭证只存在该配置目录。",
    inputSchema: {},
    annotations: {readOnlyHint: true, openWorldHint: true},
  },
  async () => {
    try {
      await launchEdge({headless: HEADLESS});
      const page = await getPage({headless: HEADLESS});
      await page.bringToFront().catch(() => {});
      await goto(page, HOME_URL);
      let state = await loginState(page);
      if (state === "unknown") {
        await page.waitForTimeout(2500);
        state = await loginState(page);
      }
      const shot = await screenshot(page, "login");
      const content = [
        {
          type: "text",
          text: json({
            结论:
              state === "logged_in"
                ? "已登录，无需扫码"
                : "浏览器已打开；如显示二维码，用头条 App 扫码",
            login: state,
            url: page.url(),
            profile: browserInfo().profile,
            screenshot: shot.relative,
          }),
        },
      ];
      if (state !== "logged_in") {
        const image = readImage(shot.file);
        if (image) content.push({type: "image", ...image});
      }
      return {content};
    } catch (error) {
      return errorResult(`打开登录页失败：${error.message}`, browserInfo());
    }
  },
);

server.registerTool(
  "toutiao_probe_publish_page",
  {
    title: "探测发布页控件",
    description:
      "打开视频发布页，返回输入框/按钮的属性与截图。用于页面改版后更新 work/mcp/selectors.json。",
    inputSchema: {},
    annotations: {readOnlyHint: true, openWorldHint: true},
  },
  async () => {
    try {
      return textResult(await probePublishPage({headless: HEADLESS}));
    } catch (error) {
      return errorResult(`探测失败：${error.message}`, {
        screenshot: error.screenshotPath ? relPath(error.screenshotPath) : null,
      });
    }
  },
);

server.registerTool(
  "toutiao_publish_video",
  {
    title: "上传单个视频到头条号",
    description:
      "上传 mp4、填写标题/简介/话题、上传封面并设置可见性。默认保存草稿；" +
      "mode=publish 时必须同时满足 TOUTIAO_ALLOW_PUBLISH=1 和 confirm=PUBLISH。",
    inputSchema: {
      videoPath: z.string().describe("mp4 路径，位于仓库内"),
      title: z.string().min(1).max(30).describe("标题，1–30 字"),
      description: z.string().max(400).optional().default("").describe("视频简介，≤400 字"),
      tags: z.array(z.string()).max(10).optional(),
      coverPath: z.string().optional().describe("封面图片路径；不填用平台默认帧"),
      mode: z.enum(["draft", "publish"]).optional().default("draft"),
      declareGenerated: z
        .boolean()
        .optional()
        .describe("是否勾选平台「AI生成」声明；不填则不改动页面默认状态"),
      visibility: z
        .enum(["public", "fans", "private"])
        .optional()
        .default("public")
        .describe("谁可以看：public=公开，fans=粉丝可见，private=仅我可见"),
      confirm: z
        .string()
        .optional()
        .describe('真实发布时必须精确填写 "PUBLISH"'),
    },
    annotations: {destructiveHint: true, openWorldHint: true},
  },
  async (args) => {
    try {
      const result = await publishVideo({
        ...args,
        description: args.description ?? "",
        tags: args.tags ?? [],
        declareGenerated:
          typeof args.declareGenerated === "boolean" ? args.declareGenerated : null,
        headless: HEADLESS,
      });
      return textResult(result);
    } catch (error) {
      if (error instanceof NeedsLoginError) {
        return errorResult(error.message, {
          screenshot: error.screenshotPath ? relPath(error.screenshotPath) : null,
          下一步: "调用 toutiao_open_login 扫码登录",
        });
      }
      return errorResult(`发布流程失败：${error.message}`);
    }
  },
);

server.registerTool(
  "toutiao_publish_package",
  {
    title: "发布本地发布包到头条号",
    description:
      "读取 outputs/publish/<slug>/manifest.json，校验视频和封面的 sha256 后上传。" +
      "真实发布要求 G6 人工签收，并同时满足 TOUTIAO_ALLOW_PUBLISH=1 与 confirm=PUBLISH。",
    inputSchema: {
      slug: z.string().min(1),
      mode: z.enum(["draft", "publish"]).optional().default("draft"),
      confirm: z.string().optional(),
    },
    annotations: {destructiveHint: true, openWorldHint: true},
  },
  async ({slug, mode, confirm}) => {
    try {
      const {manifest, video, cover} = loadManifest(slug);
      await requireVerifiedManifest(manifest);
      const {packet} = manifest;
      const signoff = readSignoff(REPO_ROOT, slug);
      if (mode === "publish" && !signoff.signed) {
        return errorResult(
          `G6 未签收（${relPath(signoff.file)}）；先完成人工签字，再发布。`,
          {
            signed: false,
            missing: signoff.missing,
            file: relPath(signoff.file),
          },
        );
      }
      const result = await publishVideo({
        videoPath: video,
        title: packet.title,
        description: packet.description ?? "",
        tags: packet.tags ?? [],
        coverPath: cover,
        mode,
        confirm,
        declareGenerated:
          typeof packet.declareGenerated === "boolean" ? packet.declareGenerated : null,
        visibility: packet.visibility ?? "public",
        headless: HEADLESS,
      });
      return textResult({
        ...result,
        slug,
        signoff: {
          signed: signoff.signed,
          reviewer: signoff.data?.reviewer ?? null,
          date: signoff.data?.date ?? null,
        },
      });
    } catch (error) {
      if (error instanceof NeedsLoginError) {
        return errorResult(error.message, {
          screenshot: error.screenshotPath ? relPath(error.screenshotPath) : null,
        });
      }
      return errorResult(`发布包流程失败：${error.message}`);
    }
  },
);

server.registerTool(
  "toutiao_list_works",
  {
    title: "列出头条号作品",
    description: "打开作品管理页，按页面文本抓取作品列表，并返回截图。",
    inputSchema: {
      limit: z.number().int().min(1).max(50).optional().default(20),
    },
    annotations: {readOnlyHint: true, openWorldHint: true},
  },
  async ({limit}) => {
    try {
      return textResult(await listWorks({limit, headless: HEADLESS}));
    } catch (error) {
      if (error instanceof NeedsLoginError) {
        return errorResult(error.message, {
          screenshot: error.screenshotPath ? relPath(error.screenshotPath) : null,
        });
      }
      return errorResult(`读取作品列表失败：${error.message}`);
    }
  },
);

server.registerTool(
  "toutiao_open_page",
  {
    title: "打开头条页面",
    description: "打开首页/视频发布页/作品管理页，返回 URL 与截图，便于人工接管。",
    inputSchema: {
      target: z
        .enum(["home", "publish", "manage"])
        .optional()
        .default("publish"),
    },
    annotations: {readOnlyHint: true, openWorldHint: true},
  },
  async ({target}) => {
    const urls = {
      home: HOME_URL,
      publish: PUBLISH_URL,
      manage: MANAGE_URL,
    };
    try {
      const page = await getPage({headless: HEADLESS});
      await goto(page, urls[target]);
      const shot = await screenshot(page, `open-${target}`);
      return textResult({
        target,
        url: page.url(),
        login: await loginState(page),
        screenshot: shot.relative,
        pageText: (await bodyText(page, 400)).slice(0, 400),
      });
    } catch (error) {
      return errorResult(`打开页面失败：${error.message}`);
    }
  },
);

server.registerTool(
  "toutiao_close_browser",
  {
    title: "关闭专用浏览器",
    description:
      "关闭 MCP 连接的 Edge（仅 work/.edge-toutiao 专用配置）。正在编辑的内容会丢失；仅在没有上传任务时使用。",
    inputSchema: {
      confirm: z.literal("CLOSE").describe('必须填写 "CLOSE"'),
    },
    annotations: {destructiveHint: true},
  },
  async ({confirm}) => {
    if (confirm !== "CLOSE") return errorResult('需要 confirm="CLOSE"');
    await closeBrowser();
    return textResult({closed: true, ...browserInfo()});
  },
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error(
  `toutiao-mcp ready (profile=${browserInfo().profile}, cdp=${browserInfo().cdpPort}, ` +
    `publish=${process.env.TOUTIAO_ALLOW_PUBLISH === "1" ? "on" : "off"})`,
);
