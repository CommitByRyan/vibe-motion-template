import {spawn} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import {fileURLToPath} from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const profile = path.join(root, "work/.edge-mcp-smoke");
const child = spawn(process.execPath, ["src/mcp/toutiao-mcp.mjs"], {
  cwd: root,
  env: {
    ...process.env,
    TOUTIAO_CDP_PORT: "9444",
    TOUTIAO_EDGE_PROFILE: "work/.edge-mcp-smoke",
    TOUTIAO_HEADLESS: "1",
    TOUTIAO_ALLOW_PUBLISH: "0",
  },
  stdio: ["pipe", "pipe", "pipe"],
});

child.stderr.on("data", (chunk) => process.stderr.write(chunk));
const lines = readline.createInterface({input: child.stdout});
const pending = new Map();
let nextId = 1;

lines.on("line", (line) => {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    console.error("非 JSON 输出:", line);
    return;
  }
  const resolver = pending.get(message.id);
  if (resolver) {
    pending.delete(message.id);
    resolver(message);
  }
});

const call = (method, params = {}) => {
  const id = nextId++;
  child.stdin.write(`${JSON.stringify({jsonrpc: "2.0", id, method, params})}\n`);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error(`${method} 超时`));
    }, 20000);
    pending.set(id, (message) => {
      clearTimeout(timer);
      resolve(message);
    });
  });
};

const notify = (method, params = {}) => {
  child.stdin.write(`${JSON.stringify({jsonrpc: "2.0", method, params})}\n`);
};

try {
  const init = await call("initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: {name: "vibe-motion-smoke", version: "0.1.0"},
  });
  if (init.error) throw new Error(JSON.stringify(init.error));
  console.log("initialize:", init.result.serverInfo.name, init.result.serverInfo.version);
  notify("notifications/initialized");

  const tools = await call("tools/list");
  if (tools.error) throw new Error(JSON.stringify(tools.error));
  const names = tools.result.tools.map((tool) => tool.name);
  console.log("tools:", names.join(", "));
  for (const required of [
    "toutiao_status",
    "toutiao_open_login",
    "toutiao_publish_video",
    "toutiao_publish_package",
  ]) {
    if (!names.includes(required)) throw new Error(`MCP 工具列表缺少 ${required}`);
  }
  for (const removed of ["toutiao_get_profile", "toutiao_update_bio"]) {
    if (names.includes(removed)) throw new Error(`MCP 不应再暴露 ${removed}`);
  }

  const status = await call("tools/call", {
    name: "toutiao_status",
    arguments: {launch: false},
  });
  if (status.error) throw new Error(JSON.stringify(status.error));
  const statusText = status.result?.content?.[0]?.text ?? "";
  if (!/未连接/.test(statusText)) throw new Error("status 未按预期报告未连接状态");
  console.log("status: ok");

  const missing = await call("tools/call", {
    name: "toutiao_publish_package",
    arguments: {slug: "missing-test-slug"},
  });
  const missingText = missing.result?.content?.[0]?.text ?? "";
  if (!missing.result?.isError || !/找不到发布包/.test(missingText)) {
    throw new Error("缺失发布包未按预期被拒绝");
  }
  console.log("package-missing: ok");

  await call("tools/call", {
    name: "toutiao_close_browser",
    arguments: {confirm: "CLOSE"},
  });
  console.log("smoke: PASS");
} finally {
  child.kill();
  await new Promise((resolve) => setTimeout(resolve, 1000));
  if (process.argv.includes("--clean")) {
    const resolved = path.resolve(profile);
    if (resolved.startsWith(`${root}${path.sep}`) && fs.existsSync(resolved)) {
      fs.rmSync(resolved, {recursive: true, force: true, maxRetries: 5, retryDelay: 500});
      console.log("cleaned:", path.relative(root, resolved));
    }
  }
}
