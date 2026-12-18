#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {formatDuration, probeVideo} from "./core/ffprobe.mjs";

export const VIDEO_PROFILES = {
  wide: {width:1920, height:1080, fps:30, duration:18},
  vertical: {width:1080, height:1920, fps:30, duration:18},
};

const parseArgs = (argv) => {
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

const numberOrNull = (value) => {
  if (value === undefined || value === null || value === true) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : NaN;
};

export const expectedFromArgs = (args) => {
  const profile = args.profile ?? "wide";
  const base = VIDEO_PROFILES[profile];
  if (!base) throw new Error(`未知 profile：${profile}；可用：wide, vertical`);
  const expected = {...base};
  for (const key of ["width", "height", "fps", "duration"]) {
    if (args[key] !== undefined) expected[key] = numberOrNull(args[key]);
  }
  for (const key of ["width", "height", "fps", "duration"]) {
    if (!Number.isFinite(expected[key]) || expected[key] <= 0) {
      throw new Error(`--${key} 必须是正数`);
    }
  }
  const tolerance = Number(args["duration-tolerance"] ?? 0.5);
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new Error("--duration-tolerance 必须是非负数");
  }
  return {
    profile,
    width: expected.width,
    height: expected.height,
    fps: expected.fps,
    duration: expected.duration,
    durationTolerance: tolerance,
    codec: String(args.codec ?? "h264"),
    pixelFormat: String(args["pixel-format"] ?? "yuv420p"),
    colorSpace: String(args["color-space"] ?? "bt709"),
  };
};

export const checkVideo = (file, expected, {probe = probeVideo} = {}) => {
  const errors = [];
  if (!fs.existsSync(file)) {
    return {ok: false, errors: [`文件不存在：${file}`], probe: null, expected};
  }
  const media = probe(file);
  if (!media.ok) {
    return {ok: false, errors: [media.reason], probe: media, expected};
  }
  if (media.width !== expected.width || media.height !== expected.height) {
    errors.push(`分辨率 ${media.width}×${media.height}，期望 ${expected.width}×${expected.height}`);
  }
  if (Math.abs((media.fps ?? 0) - expected.fps) > 0.02) {
    errors.push(`帧率 ${media.fps}，期望 ${expected.fps}`);
  }
  if (Math.abs((media.duration ?? 0) - expected.duration) > expected.durationTolerance) {
    errors.push(
      `时长 ${formatDuration(media.duration)}，期望 ${formatDuration(expected.duration)} ±${expected.durationTolerance}s`,
    );
  }
  if (media.videoCodec !== expected.codec) {
    errors.push(`编码 ${media.videoCodec}，期望 ${expected.codec}`);
  }
  if (media.pixelFormat !== expected.pixelFormat) {
    errors.push(`像素格式 ${media.pixelFormat}，期望 ${expected.pixelFormat}`);
  }
  if (media.colorSpace !== expected.colorSpace) {
    errors.push(`色彩空间 ${media.colorSpace}，期望 ${expected.colorSpace}`);
  }
  return {ok: errors.length === 0, errors, probe: media, expected};
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  const fileArg = args.video ?? args._[0];
  if (args.help || args.h) {
    console.log(
      "用法：node scripts/check-video.mjs <file> [--profile wide|vertical] [--width 1920] [--height 1080] [--fps 30] [--duration 18] [--json]",
    );
    process.exitCode = 0;
    return;
  }
  if (!fileArg) {
    console.log(
      "用法：node scripts/check-video.mjs <file> [--profile wide|vertical] [--width 1920] [--height 1080] [--fps 30] [--duration 18] [--json]",
    );
    process.exitCode = 1;
    return;
  }
  const file = path.resolve(process.cwd(), fileArg);
  const expected = expectedFromArgs(args);
  const result = checkVideo(file, expected);
  if (args.json) {
    console.log(JSON.stringify({file, ...result}, null, 2));
  } else {
    console.log(`文件：${file}`);
    if (result.probe?.ok) {
      console.log(
        `画面：${result.probe.width}×${result.probe.height} / ${result.probe.fps}fps / ${formatDuration(result.probe.duration)}`,
      );
      console.log(
        `编码：${result.probe.videoCodec} / ${result.probe.pixelFormat} / ${result.probe.colorSpace}`,
      );
    }
    for (const error of result.errors) console.log(`错误：${error}`);
    console.log(`结论：${result.ok ? "PASS" : "FAIL"}`);
  }
  if (!result.ok) process.exitCode = 1;
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
