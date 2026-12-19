#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import {
  assertPython312,
  findSystemPython,
  repoRoot,
  run,
  venvPython,
} from "./runtime.mjs";

const main = () => {
  if (process.argv.includes("--help") || process.argv.includes("-h")) {
    console.log(
      "用法：node voice/setup.mjs [--with-asr]\n" +
        "在仓库内创建 .venv 并安装 voice/requirements.txt；--with-asr 同时安装 faster-whisper。",
    );
    return;
  }
  const withAsr = process.argv.includes("--with-asr");
  if (fs.existsSync(venvPython)) {
    assertPython312(venvPython);
  }
  if (!fs.existsSync(venvPython)) {
    const system = findSystemPython();
    try {
      run(system.command, [
        ...system.prefix,
        "-m",
        "venv",
        path.join(repoRoot, ".venv"),
      ]);
    } catch (error) {
      throw new Error(
        `${error.message}\nLinux 如缺少 ensurepip，请先安装 python3-venv。`,
      );
    }
  }
  const indexFlag = process.argv.indexOf("--index-url");
  let explicitIndexUrl = null;
  if (indexFlag !== -1) {
    explicitIndexUrl = process.argv[indexFlag + 1] || null;
    if (!explicitIndexUrl) {
      throw new Error("--index-url 后必须提供镜像地址。");
    }
  }
  const baseInstallArgs = [
    "-m",
    "pip",
    "install",
    "-r",
    withAsr ? "voice/requirements-asr.txt" : "voice/requirements.txt",
    "--timeout",
    "15",
    "--retries",
    "1",
  ];
  const candidates = explicitIndexUrl
    ? [explicitIndexUrl]
    : [
        process.env.PIP_INDEX_URL || null,
        "https://pypi.org/simple",
        "https://mirrors.cloud.tencent.com/pypi/simple/",
      ].filter(
        (value, index, all) =>
          (value === null || value) && all.indexOf(value) === index,
      );
  let installed = false;
  for (const candidate of candidates) {
    if (installed) break;
    const installArgs = [...baseInstallArgs];
    if (candidate) installArgs.push("--index-url", candidate);
    const result = run(venvPython, installArgs, {allowFailure: true});
    installed = result.status === 0;
    if (!installed) {
      console.warn(
        `\n安装源失败：${candidate || "当前默认配置"}，尝试下一个源。`,
      );
    }
  }
  if (!installed) {
    throw new Error(
      "所有安装源均失败；请检查网络，或用 --index-url 指定可用镜像。",
    );
  }
  console.log(
    `\nPASS Python 配音环境已就绪：${path.relative(repoRoot, venvPython)}${withAsr ? "（含 ASR）" : ""}`,
  );
  console.log("下一步：pnpm voice:demo");
};

try {
  main();
} catch (error) {
  console.error(`错误：${error.message}`);
  process.exitCode = 1;
}
