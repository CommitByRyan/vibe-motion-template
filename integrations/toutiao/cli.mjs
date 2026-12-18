#!/usr/bin/env node
import {spawnSync} from "node:child_process";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {
  parseArgs,
  runDoctor,
  runDryRun,
  runOpen,
  runPack,
} from "../../scripts/core/cli.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const rawArgs = process.argv.slice(2);
const args = parseArgs(rawArgs);
const command = args._[0] ?? "pack";
const common = {
  repoRoot,
  platform: "toutiao",
  envName: "TOUTIAO_ALLOW_PUBLISH",
  profileEnv: "TOUTIAO_EDGE_PROFILE",
  defaultProfile: "work/.edge-toutiao",
  cdpPortEnv: "TOUTIAO_CDP_PORT",
  defaultPort: 9333,
  homeUrl: "https://mp.toutiao.com/profile_v4/",
};

const usage = () => {
  console.log(`头条号本地发布链路（不自动发布）

  pnpm publish:toutiao -- doctor
  pnpm publish:toutiao -- pack <slug>
  pnpm publish:toutiao -- dry-run <slug>
  pnpm publish:toutiao -- open <slug> [--dry-run] [--no-copy]
  pnpm publish:toutiao -- check --video <file> --profile wide|vertical

配置位于 work/<slug>/publish.json；详细说明见 docs/toutiao-mcp.md。
真实发布由 MCP 在 TOUTIAO_ALLOW_PUBLISH=1 与 confirm=PUBLISH 双门禁下执行。`);
};

if (args.help || args.h) {
  usage();
  process.exit(0);
}

try {
  switch (command) {
    case "doctor":
      await runDoctor(common);
      break;
    case "pack":
      await runPack({...common, slug: args._[1] ?? args.slug});
      break;
    case "dry-run":
      await runDryRun({...common, slug: args._[1] ?? args.slug});
      break;
    case "open":
      await runOpen({
        ...common,
        slug: args._[1] ?? args.slug,
        args,
      });
      break;
    case "check": {
      const result = spawnSync(
        process.execPath,
        [path.join(repoRoot, "scripts/check-video.mjs"), ...rawArgs.slice(1)],
        {stdio: "inherit"},
      );
      process.exitCode = result.status ?? 1;
      break;
    }
    default:
      throw new Error(`未知命令：${command}`);
  }
} catch (error) {
  console.error(`错误：${error.message}`);
  process.exitCode = 1;
}
