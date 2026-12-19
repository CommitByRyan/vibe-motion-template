import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));

export const repoRoot = path.resolve(here, "..");
export const venvPython =
  process.platform === "win32"
    ? path.join(repoRoot, ".venv", "Scripts", "python.exe")
    : path.join(repoRoot, ".venv", "bin", "python");

export const run = (command, args, options = {}) => {
  const {quiet = false, allowFailure = false, ...spawnOptions} = options;
  if (!quiet) console.log(`> ${command} ${args.join(" ")}`);
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    stdio: "inherit",
    ...spawnOptions,
  });
  if (result.status !== 0 && !allowFailure) {
    throw new Error(
      `命令失败（${result.status}）：${command} ${args.join(" ")}`,
    );
  }
  return result;
};

export const findSystemPython = () => {
  const candidates = [
    process.env.PYTHON,
    process.platform === "win32" ? "python" : "python3",
    process.platform === "win32" ? "py" : "python",
  ].filter(Boolean);
  for (const candidate of candidates) {
    const prefix = candidate === "py" ? ["-3"] : [];
    if (pythonCommandSupports312(candidate, prefix)) {
      return {command: candidate, prefix};
    }
  }
  throw new Error(
    "找不到 Python 3.12+。请安装 Python 3.12 或以上，或设置 PYTHON 环境变量。",
  );
};

const pythonCommandSupports312 = (command, prefix = []) =>
  spawnSync(
    command,
    [
      ...prefix,
      "-c",
      "import sys; raise SystemExit(0 if sys.version_info >= (3, 12) else 1)",
    ],
    {encoding: "utf8"},
  ).status === 0;

export const assertPython312 = (command, prefix = []) => {
  if (!pythonCommandSupports312(command, prefix)) {
    throw new Error(
      "现有 Python 低于 3.12；请安装 Python 3.12+，或删除仓库内 .venv 后重新运行 pnpm voice:setup。",
    );
  }
};

export const findPython = () => {
  if (fs.existsSync(venvPython)) {
    assertPython312(venvPython);
    return {command: venvPython, prefix: []};
  }
  return findSystemPython();
};

export const runPython = (args, options = {}) => {
  const python = findPython();
  run(python.command, [...python.prefix, ...args], {
    env: {...process.env, PYTHONUTF8: "1", PYTHONIOENCODING: "utf-8"},
    ...options,
  });
};
