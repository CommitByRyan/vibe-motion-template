import {spawn, spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {findMediaBinary} from "./ffprobe.mjs";
import {loadManifest, readSignoff, relativePath, verifyManifest} from "./manifest.mjs";
import {dryRunPackage, packPackage} from "./packet.mjs";

export const parseArgs = (argv) => {
  const out = {_: []};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      out._.push(token);
      continue;
    }
    const at = token.indexOf("=");
    if (at !== -1) {
      out[token.slice(2, at)] = token.slice(at + 1);
      continue;
    }
    const key = token.slice(2);
    const next = argv[index + 1];
    if (next === undefined || next.startsWith("--")) {
      out[key] = true;
    } else {
      out[key] = next;
      index += 1;
    }
  }
  return out;
};

export const findEdge = () => {
  const roots = [
    process.env["ProgramFiles(x86)"],
    process.env.ProgramFiles,
    process.env.LOCALAPPDATA,
  ].filter(Boolean);
  const candidates = [
    ...roots.map((root) => path.join(root, "Microsoft/Edge/Application/msedge.exe")),
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
    "/usr/bin/microsoft-edge",
    "/usr/bin/microsoft-edge-stable",
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) ?? null;
};

const readPackageVersion = (repoRoot, name) => {
  const file = path.join(repoRoot, "node_modules", name, "package.json");
  if (!fs.existsSync(file)) return "未安装";
  try {
    return JSON.parse(fs.readFileSync(file, "utf8")).version ?? "已安装";
  } catch {
    return "已安装";
  }
};

export const probeCdp = async (port) => {
  try {
    const response = await fetch(`http://127.0.0.1:${port}/json/list`, {
      signal: AbortSignal.timeout(1500),
    });
    if (!response.ok) return null;
    const targets = await response.json();
    return targets.filter((target) => target.type === "page").slice(0, 3);
  } catch {
    return null;
  }
};

export const copyToClipboard = (text) => {
  if (process.platform === "win32") {
    const pwsh = path.join(
      process.env.ProgramFiles ?? "",
      "PowerShell",
      "7",
      "pwsh.exe",
    );
    if (fs.existsSync(pwsh)) {
      const result = spawnSync(pwsh, ["-NoProfile", "-Command", "$input | Set-Clipboard"], {
        input: text,
        encoding: "utf8",
        stdio: ["pipe", "ignore", "ignore"],
        windowsHide: true,
      });
      if (result.status === 0) return true;
    }
    const fallback = spawnSync("clip.exe", [], {
      input: text,
      encoding: "utf8",
      stdio: ["pipe", "ignore", "ignore"],
      windowsHide: true,
    });
    return fallback.status === 0;
  }
  if (process.platform === "darwin") {
    return (
      spawnSync("pbcopy", [], {
        input: text,
        encoding: "utf8",
        stdio: ["pipe", "ignore", "ignore"],
      }).status === 0
    );
  }
  return false;
};

export const runDoctor = async ({
  repoRoot,
  platform,
  envName,
  profileEnv,
  defaultProfile,
  cdpPortEnv,
  defaultPort,
}) => {
  const profile = path.resolve(repoRoot, process.env[profileEnv] ?? defaultProfile);
  const port = Number(process.env[cdpPortEnv] ?? defaultPort);
  const rows = [
    ["node", process.version],
    ["remotion", readPackageVersion(repoRoot, "remotion")],
    ["ffprobe", findMediaBinary("ffprobe") ?? "未找到"],
    ["Edge", findEdge() ?? "未找到"],
    ["profile", relativePath(repoRoot, profile)],
    ["CDP", (await probeCdp(port)) ? "运行中" : "未启动"],
    ["发布开关", process.env[envName] === "1" ? "开启" : "关闭（默认）"],
    ["platform", platform],
  ];
  for (const [key, value] of rows) console.log(`${key.padEnd(10)} ${value}`);
  console.log("");
  console.log("CLI 只打包、检查与打开后台；真实发布由 MCP 在双门禁下执行。");
};

export const runPack = async ({repoRoot, platform, slug}) => {
  if (!slug) throw new Error("缺少 slug：pnpm publish -- pack <slug>");
  const result = await packPackage({repoRoot, slug, platform});
  if (!result.ok) {
    for (const error of result.errors) console.error(`错误：${error}`);
    for (const warning of result.warnings) console.warn(`警告：${warning}`);
    process.exitCode = 1;
    return result;
  }
  console.log(`发布包：${relativePath(repoRoot, result.outDir)}/`);
  console.log(`清单：${relativePath(repoRoot, result.manifestPath)}`);
  console.log(`文案：${relativePath(repoRoot, result.copyPath)}`);
  for (const warning of result.warnings) console.warn(`警告：${warning}`);
  console.log(
    `结论：校验通过${result.warnings.length ? `（${result.warnings.length} 条警告）` : ""}`,
  );
  return result;
};

export const runDryRun = async ({repoRoot, slug, platform}) => {
  if (!slug) throw new Error("缺少 slug：pnpm publish -- dry-run <slug>");
  const {report, file} = await dryRunPackage({repoRoot, slug, platform});
  console.log(`dry-run：${relativePath(repoRoot, file)}`);
  console.log(`文件哈希：${report.fileIntegrity ? "通过" : "失败"}`);
  console.log(`G6 签收：${report.signed ? "通过" : "未完成"}`);
  console.log(`环境开关：${report.environmentGateOpen ? "已开启" : "关闭"}`);
  for (const blocker of report.blockers) console.log(`阻塞：${blocker.message}`);
  console.log(`结论：未发布、未启动浏览器；${report.nextStep}`);
  return report;
};

export const runOpen = async ({
  repoRoot,
  platform,
  slug,
  args,
  homeUrl,
  profileEnv,
  defaultProfile,
  cdpPortEnv,
  defaultPort,
}) => {
  if (!slug) throw new Error("缺少 slug：pnpm publish -- open <slug>");
  const {manifest} = loadManifest(repoRoot, slug);
  const verification = await verifyManifest(repoRoot, manifest);
  if (!verification.ok) throw new Error(verification.errors.join("；"));
  const edge = findEdge();
  if (!edge) throw new Error("找不到 Microsoft Edge");
  const workRoot = path.resolve(repoRoot, "work");
  const profile = path.resolve(repoRoot, process.env[profileEnv] ?? defaultProfile);
  if (profile !== workRoot && !profile.startsWith(`${workRoot}${path.sep}`)) {
    throw new Error(`${profileEnv} 必须位于仓库 work/ 目录内`);
  }
  const port = String(process.env[cdpPortEnv] ?? defaultPort);
  const launchArgs = [
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${port}`,
    "--no-first-run",
    "--no-default-browser-check",
    homeUrl,
  ];
  if (args["dry-run"]) {
    console.log(`[dry-run] ${edge} ${launchArgs.join(" ")}`);
    console.log("未启动浏览器、未写剪贴板。");
    return;
  }
  fs.mkdirSync(profile, {recursive: true});
  const child = spawn(edge, launchArgs, {
    detached: true,
    stdio: "ignore",
    windowsHide: false,
  });
  child.unref();

  const {packet} = manifest;
  const documentText = [
    `标题：${packet.title}`,
    `简介：${packet.description ?? ""}`,
    `标签：${(packet.tags ?? []).join(",")}`,
  ].join("\n");
  const copied = args["no-copy"] ? false : copyToClipboard(documentText);
  console.log(`已启动独立 Edge 配置：${relativePath(repoRoot, profile)}（${platform}）`);
  console.log("登录态只存在该目录，不读取默认浏览器资料。");
  console.log(copied ? "标题/简介/标签已复制到剪贴板。" : "未写入剪贴板，请从 copy.md 复制。");

  const signoff = readSignoff(repoRoot, slug);
  if (!signoff.signed) console.log("警告：尚未签收；只能查看后台，不能真实发布。");
  await new Promise((resolve) => setTimeout(resolve, 2500));
  const pages = await probeCdp(port);
  if (pages) {
    for (const page of pages) console.log(`CDP 页面：${page.title} ${page.url}`);
  } else {
    console.log(`CDP 未就绪；稍后检查 http://127.0.0.1:${port}/json/list`);
  }
  console.log("本命令不点上传、不点发布。上传与发布由人完成。");
};
