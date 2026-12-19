#!/usr/bin/env node
import {runPython} from "./runtime.mjs";

const args = process.argv.slice(2);
if (!args.length) {
  console.log("用法：node voice/run.mjs <voice/build.py|voice/asr_readback.py|-m ...> [参数]");
  process.exitCode = 1;
} else if (args[0] === "--help" || args[0] === "-h") {
  console.log("用法：node voice/run.mjs <voice/build.py|voice/asr_readback.py|-m ...> [参数]");
  process.exitCode = 0;
} else {
  try {
    runPython(args);
  } catch (error) {
    console.error(`错误：${error.message}`);
    console.error("若尚未安装配音依赖，请先运行：pnpm voice:setup");
    process.exitCode = 1;
  }
}
