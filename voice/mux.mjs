#!/usr/bin/env node
import {spawnSync} from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {findMediaBinary} from "../scripts/core/ffprobe.mjs";

const parseArgs = (argv) => {
  const out = {};
  for (let index = 0; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) continue;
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

const probeDuration = (ffprobe, file) => {
  const result = spawnSync(
    ffprobe,
    [
      "-v",
      "error",
      "-show_entries",
      "format=duration",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      file,
    ],
    {encoding: "utf8"},
  );
  if (result.status !== 0) {
    throw new Error(String(result.stderr || `ffprobe 退出码 ${result.status}`).trim());
  }
  const duration = Number(result.stdout.trim());
  if (!Number.isFinite(duration)) throw new Error(`无法读取时长：${file}`);
  return duration;
};

const probeAudio = (ffprobe, file) => {
  const result = spawnSync(
    ffprobe,
    [
      "-v",
      "error",
      "-select_streams",
      "a:0",
      "-show_entries",
      "stream=codec_name,sample_rate,channels,bit_rate",
      "-of",
      "json",
      file,
    ],
    {encoding: "utf8"},
  );
  if (result.status !== 0) {
    throw new Error(String(result.stderr || `ffprobe 退出码 ${result.status}`).trim());
  }
  const stream = JSON.parse(result.stdout).streams?.[0];
  if (!stream) throw new Error(`没有找到音轨：${file}`);
  return {
    codec: stream.codec_name,
    sampleRate: Number(stream.sample_rate),
    channels: Number(stream.channels),
    bitRate: Number(stream.bit_rate),
  };
};

export const muxVoice = ({
  video,
  audio,
  out,
  ffmpeg = findMediaBinary("ffmpeg"),
  ffprobe = findMediaBinary("ffprobe"),
  tolerance = 0.12,
}) => {
  if (!ffmpeg || !ffprobe) throw new Error("找不到 ffmpeg/ffprobe；请安装或设置 FFMPEG_PATH/FFPROBE_PATH");
  if (!fs.existsSync(video)) throw new Error(`视频不存在：${video}`);
  if (!fs.existsSync(audio)) throw new Error(`音频不存在：${audio}`);
  const videoDuration = probeDuration(ffprobe, video);
  const audioDuration = probeDuration(ffprobe, audio);
  if (Math.abs(videoDuration - audioDuration) > tolerance) {
    throw new Error(
      `音视频时长不一致：video=${videoDuration.toFixed(3)}s audio=${audioDuration.toFixed(3)}s`,
    );
  }
  fs.mkdirSync(path.dirname(out), {recursive: true});
  const result = spawnSync(
    ffmpeg,
    [
      "-y",
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      video,
      "-i",
      audio,
      "-map",
      "0:v:0",
      "-map",
      "1:a:0",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-b:a",
      "192k",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-movflags",
      "+faststart",
      out,
    ],
    {encoding: "utf8"},
  );
  if (result.status !== 0) {
    throw new Error(String(result.stderr || `ffmpeg 退出码 ${result.status}`).trim());
  }
  const outputDuration = probeDuration(ffprobe, out);
  if (Math.abs(outputDuration - videoDuration) > tolerance) {
    throw new Error(
      `输出时长不一致：output=${outputDuration.toFixed(3)}s video=${videoDuration.toFixed(3)}s`,
    );
  }
  const audioProbe = probeAudio(ffprobe, out);
  if (audioProbe.codec !== "aac") {
    throw new Error(`输出音频编码 ${audioProbe.codec}，期望 aac`);
  }
  if (audioProbe.sampleRate !== 48000) {
    throw new Error(`输出采样率 ${audioProbe.sampleRate}，期望 48000`);
  }
  if (audioProbe.channels !== 2) {
    throw new Error(`输出声道数 ${audioProbe.channels}，期望 2`);
  }
  if (audioProbe.bitRate && Math.abs(audioProbe.bitRate - 192000) > 24000) {
    throw new Error(`输出码率 ${audioProbe.bitRate}，期望约 192000`);
  }
  return {out, videoDuration, audioDuration, outputDuration, audioProbe};
};

const main = () => {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || !args.video || !args.audio || !args.out) {
    console.log(
      "用法：node voice/mux.mjs --video <mp4> --audio <wav> --out <mp4> [--ffmpeg <path>] [--ffprobe <path>]",
    );
    process.exitCode = args.help ? 0 : 1;
    return;
  }
  const video = path.resolve(process.cwd(), args.video);
  const audio = path.resolve(process.cwd(), args.audio);
  const out = path.resolve(process.cwd(), args.out);
  const result = muxVoice({
    video,
    audio,
    out,
    ffmpeg: args.ffmpeg ? path.resolve(args.ffmpeg) : findMediaBinary("ffmpeg"),
    ffprobe: args.ffprobe ? path.resolve(args.ffprobe) : findMediaBinary("ffprobe"),
  });
  console.log(
    `PASS 音轨已封装：${path.relative(process.cwd(), result.out)} (${result.videoDuration.toFixed(3)}s)`,
  );
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    main();
  } catch (error) {
    console.error(`错误：${error.message}`);
    process.exitCode = 1;
  }
}
