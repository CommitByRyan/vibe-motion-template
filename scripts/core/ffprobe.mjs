import {execFileSync, spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const executable = (name) => (process.platform === "win32" ? `${name}.exe` : name);

export const findMediaBinary = (name) => {
  const binary = executable(name);
  const candidates = [
    process.env[`${name.toUpperCase()}_PATH`],
    process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "ffmpeg", "bin", binary) : null,
    process.env.ProgramFiles ? path.join(process.env.ProgramFiles, "ffmpeg", "bin", binary) : null,
  ].filter(Boolean);
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  try {
    const command = process.platform === "win32" ? "where.exe" : "which";
    const output = execFileSync(command, [binary], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    return output
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find(Boolean) ?? null;
  } catch {
    return null;
  }
};

export const parseFrameRate = (value) => {
  if (!value) return null;
  if (String(value).includes("/")) {
    const [numerator, denominator] = String(value).split("/").map(Number);
    return denominator ? Number((numerator / denominator).toFixed(3)) : null;
  }
  const parsed = Number(value);
  return Number.isFinite(parsed) ? Number(parsed.toFixed(3)) : null;
};

export const formatDuration = (seconds) => {
  const value = Number(seconds);
  return `${value.toFixed(2)}s (${Math.floor(value / 60)}:${String(
    Math.round(value % 60),
  ).padStart(2, "0")})`;
};

export const probeVideo = (file, {binary = findMediaBinary("ffprobe")} = {}) => {
  if (!binary) {
    return {ok: false, reason: "找不到 ffprobe；安装 FFmpeg 或设置 FFPROBE_PATH"};
  }
  const result = spawnSync(
    binary,
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=codec_name,width,height,r_frame_rate,avg_frame_rate,pix_fmt,color_space:format=duration,size",
      "-of",
      "json",
      file,
    ],
    {encoding: "utf8", maxBuffer: 4 * 1024 * 1024},
  );
  if (result.status !== 0) {
    const detail = String(result.stderr ?? "").trim();
    return {ok: false, reason: detail || `ffprobe 退出码 ${result.status}`};
  }
  try {
    const data = JSON.parse(result.stdout);
    const stream = data.streams?.[0];
    if (!stream) return {ok: false, reason: "文件里没有视频流"};
    return {
      ok: true,
      reason: null,
      videoCodec: stream.codec_name ?? null,
      width: Number(stream.width),
      height: Number(stream.height),
      fps: parseFrameRate(stream.avg_frame_rate ?? stream.r_frame_rate),
      pixelFormat: stream.pix_fmt ?? null,
      colorSpace: stream.color_space ?? null,
      duration: Number(data.format?.duration),
      sizeBytes: Number(data.format?.size),
    };
  } catch (error) {
    return {ok: false, reason: `无法解析 ffprobe 输出：${error.message}`};
  }
};
