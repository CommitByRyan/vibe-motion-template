#!/usr/bin/env node
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {findPython, repoRoot} from "./runtime.mjs";

const run = (command, args, {shell = false} = {}) => {
  console.log(`\n> ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    encoding: "utf8",
    shell,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    throw new Error(`命令失败（${result.status}）：${command} ${args.join(" ")}`);
  }
};

const runPnpm = (args) => {
  if (process.platform !== "win32") {
    run("pnpm", args);
    return;
  }
  const command = [process.env.ComSpec || "cmd.exe", "/d", "/s", "/c"];
  run(command[0], [...command.slice(1), ["pnpm", ...args].join(" ")]);
};

const main = () => {
  const reuseVideo = process.argv.includes("--reuse-video");
  const wide = path.join("outputs", "starter", "wide.mp4");
  const vertical = path.join("outputs", "starter", "vertical.mp4");
  if (!reuseVideo || !fs.existsSync(path.join(repoRoot, wide))) {
    runPnpm(["render:wide"]);
  }
  if (!reuseVideo || !fs.existsSync(path.join(repoRoot, vertical))) {
    runPnpm(["render:vertical"]);
  }
  const python = findPython();
  run(python.command, [
    ...python.prefix,
    "voice/build.py",
    "--plan",
    "voice/demo.narration.json",
    "--out",
    "outputs/starter/voice",
  ]);
  run(process.execPath, [
    "voice/mux.mjs",
    "--video",
    wide,
    "--audio",
    "outputs/starter/voice/narration-master.wav",
    "--out",
    "outputs/starter/wide-voiced.mp4",
  ]);
  run(process.execPath, [
    "voice/mux.mjs",
    "--video",
    vertical,
    "--audio",
    "outputs/starter/voice/narration-master.wav",
    "--out",
    "outputs/starter/vertical-voiced.mp4",
  ]);
  run(process.execPath, [
    "scripts/check-video.mjs",
    "outputs/starter/wide-voiced.mp4",
    "--profile",
    "wide",
    "--duration",
    "18",
  ]);
  run(process.execPath, [
    "scripts/check-video.mjs",
    "outputs/starter/vertical-voiced.mp4",
    "--profile",
    "vertical",
    "--duration",
    "18",
  ]);
  console.log("\nPASS 配音演示已跑通：outputs/starter/wide-voiced.mp4 与 vertical-voiced.mp4");
};

try {
  main();
} catch (error) {
  console.error(`\n错误：${error.message}`);
  console.error("若尚未安装配音依赖，请先运行：pnpm voice:setup");
  process.exitCode = 1;
}
