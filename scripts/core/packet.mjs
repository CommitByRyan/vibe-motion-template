import fs from "node:fs";
import path from "node:path";
import {probeVideo} from "./ffprobe.mjs";
import {evaluatePublishGate, PUBLISH_CONFIRMATION} from "./gates.mjs";
import {
  loadManifest,
  readJson,
  readSignoff,
  relativePath,
  resolveInsideRoot,
  sha256File,
  validateSlug,
  verifyManifest,
} from "./manifest.mjs";

export const PLATFORM_LIMITS = {
  toutiao: {titleMin: 1, titleMax: 30, descriptionMax: 400},
  douyin: {titleMin: 2, titleMax: 30, descriptionMax: 1000},
};

const isCleanRelativePath = (value) => {
  if (typeof value !== "string" || !value.trim()) return false;
  if (path.isAbsolute(value) || value.includes("\0")) return false;
  const parts = value.replace(/\\/g, "/").split("/");
  return !parts.includes("..") && !parts.includes("");
};

const normalizeTags = (tags) => {
  const source = Array.isArray(tags) ? tags : [];
  return [
    ...new Set(
      source
        .map((tag) => String(tag).trim().replace(/^#+/, ""))
        .filter(Boolean),
    ),
  ];
};

export const validatePacketData = (data, {platform = "toutiao"} = {}) => {
  const limits = PLATFORM_LIMITS[platform];
  if (!limits) throw new Error(`不支持的 platform：${platform}`);
  const errors = [];
  const warnings = [];
  const source = data && typeof data === "object" && !Array.isArray(data) ? data : {};
  if (source !== data) errors.push("publish.json 必须是 JSON 对象");

  const title = typeof source.title === "string" ? source.title.trim() : "";
  const titleLength = [...title].length;
  if (titleLength < limits.titleMin || titleLength > limits.titleMax) {
    errors.push(`标题需要 ${limits.titleMin}–${limits.titleMax} 字（当前 ${titleLength} 字）`);
  }

  const description = typeof source.description === "string" ? source.description.trim() : "";
  if ([...description].length > limits.descriptionMax) {
    errors.push(`简介上限 ${limits.descriptionMax} 字`);
  }

  if (source.tags !== undefined && !Array.isArray(source.tags)) {
    errors.push("tags 必须是字符串数组");
  }
  const tags = normalizeTags(source.tags);
  if (tags.length > 10) errors.push("tags 最多 10 个");

  const video = typeof source.video === "string" ? source.video.trim() : "";
  if (!isCleanRelativePath(video)) {
    errors.push("video 必须是仓库内的相对路径，且不能包含 ..");
  } else if (path.extname(video).toLowerCase() !== ".mp4") {
    errors.push("video 只接受 mp4 文件");
  }

  const cover =
    source.cover === undefined || source.cover === null || String(source.cover).trim() === ""
      ? null
      : String(source.cover).trim();
  if (cover !== null && !isCleanRelativePath(cover)) {
    errors.push("cover 必须是仓库内的相对路径，且不能包含 ..");
  } else if (cover && !/\.(jpe?g|png|webp)$/i.test(cover)) {
    errors.push("cover 只接受 jpg/jpeg/png/webp");
  }

  if (source.visibility !== undefined && !["public", "fans", "private"].includes(source.visibility)) {
    errors.push("visibility 只接受 public / fans / private");
  }
  if (source.declareGenerated !== undefined && typeof source.declareGenerated !== "boolean") {
    errors.push("declareGenerated 必须是布尔值");
  }
  if (source.declareGenerated === undefined) {
    warnings.push("未填写 declareGenerated；将保留平台默认声明状态，请在 G6 人工确认");
  }
  if (source.coverText !== undefined && typeof source.coverText !== "string") {
    errors.push("coverText 必须是字符串");
  }

  return {
    errors,
    warnings,
    normalized: {
      title,
      description,
      tags,
      video: video.replace(/\\/g, "/"),
      cover: cover ? cover.replace(/\\/g, "/") : null,
      ...(source.visibility ? {visibility: source.visibility} : {}),
      ...(typeof source.declareGenerated === "boolean"
        ? {declareGenerated: source.declareGenerated}
        : {}),
      ...(typeof source.coverText === "string" ? {coverText: source.coverText.trim()} : {}),
    },
  };
};

const buildCopy = (slug, platform, packet) => {
  const tags = packet.tags.join(",") || "（未填写）";
  const declaration =
    typeof packet.declareGenerated === "boolean"
      ? packet.declareGenerated
        ? "勾选平台「AI生成」声明"
        : "不勾选平台「AI生成」声明"
      : "未指定；由人工按平台要求确认";
  return [
    `# 发布文案：${slug}`,
    "",
    `平台：${platform}`,
    "",
    "## 标题",
    "",
    packet.title,
    "",
    "## 简介",
    "",
    packet.description || "（未填写）",
    "",
    "## 标签",
    "",
    tags,
    "",
    "## 封面",
    "",
    packet.cover || "（未指定）",
    "",
    "## 平台声明选项",
    "",
    declaration,
    "",
    "## 发布前人工确认（G6）",
    "",
    "- [ ] 角度与表达边界已复核",
    "- [ ] 事实、引用与数字已核对",
    "- [ ] 素材与字体权利已登记",
    "- [ ] 标题与页面呈现一致",
    "- [ ] 封面清晰且不含误导信息",
    "- [ ] 平台规则与声明选项已人工确认",
    "",
    "真实发布仍需环境开关、显式确认与人工签收。",
    "",
  ].join("\n");
};

export const packPackage = async ({
  repoRoot,
  slug,
  platform = "toutiao",
  probe = probeVideo,
  now = new Date(),
}) => {
  validateSlug(slug);
  const configPath = path.join(repoRoot, "work", slug, "publish.json");
  if (!fs.existsSync(configPath)) {
    throw new Error(`找不到发布配置：${relativePath(repoRoot, configPath)}`);
  }
  const raw = readJson(configPath);
  const validation = validatePacketData(raw, {platform});
  const fileErrors = [];
  let videoPath = null;
  let coverPath = null;
  let videoProbe = null;

  if (isCleanRelativePath(raw?.video)) {
    try {
      videoPath = resolveInsideRoot(repoRoot, raw.video, "video", {mustExist: true});
      const videoBytes = fs.statSync(videoPath).size;
      if (videoBytes === 0) fileErrors.push("video 是空文件");
      const result = await probe(videoPath);
      if (result.ok) {
        videoProbe = result;
        if (result.videoCodec !== "h264") {
          validation.warnings.push("视频编码不是 H.264；部分平台播放器兼容性较差");
        }
        if (result.pixelFormat !== "yuv420p") {
          validation.warnings.push(`像素格式是 ${result.pixelFormat}；发布模板默认 yuv420p`);
        }
      } else {
        fileErrors.push(`无法读取视频信息：${result.reason}`);
      }
    } catch (error) {
      fileErrors.push(error.message);
    }
  }

  if (isCleanRelativePath(raw?.cover)) {
    try {
      coverPath = resolveInsideRoot(repoRoot, raw.cover, "cover", {mustExist: true});
      if (fs.statSync(coverPath).size > 20 * 1024 * 1024) {
        fileErrors.push("封面超过 20MB");
      }
    } catch (error) {
      fileErrors.push(error.message);
    }
  }

  const errors = [...validation.errors, ...fileErrors];
  const signoff = readSignoff(repoRoot, slug);
  if (!signoff.signed) {
    validation.warnings.push(
      `尚未完成 G6 签收（${relativePath(repoRoot, signoff.file)}）；可以打包，不能真实发布`,
    );
  }
  if (errors.length) {
    return {ok: false, errors, warnings: validation.warnings, configPath};
  }

  const files = [];
  for (const file of [videoPath, coverPath].filter(Boolean)) {
    files.push({
      path: relativePath(repoRoot, file),
      bytes: fs.statSync(file).size,
      sha256: await sha256File(file),
    });
  }
  const packet = {
    ...validation.normalized,
    video: relativePath(repoRoot, videoPath),
    cover: coverPath ? relativePath(repoRoot, coverPath) : null,
  };
  const manifest = {
    schemaVersion: 1,
    generatedAt: now.toISOString(),
    platform,
    slug,
    packet,
    probe: videoProbe,
    validation: {errors: [], warnings: validation.warnings},
    signoff: signoff.signed
      ? {signed: true, reviewer: signoff.data.reviewer, date: signoff.data.date}
      : {signed: false, expectedFile: relativePath(repoRoot, signoff.file)},
    files,
  };
  const outDir = path.join(repoRoot, "outputs", "publish", slug);
  fs.mkdirSync(outDir, {recursive: true});
  const manifestPath = path.join(outDir, "manifest.json");
  const copyPath = path.join(outDir, "copy.md");
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
  fs.writeFileSync(copyPath, buildCopy(slug, platform, packet), "utf8");
  return {
    ok: true,
    manifest,
    manifestPath,
    copyPath,
    outDir,
    warnings: validation.warnings,
    signoff,
  };
};

export const dryRunPackage = async ({
  repoRoot,
  slug,
  platform = "toutiao",
  env = process.env,
  now = new Date(),
}) => {
  validateSlug(slug);
  const envName = platform === "douyin" ? "DOUYIN_ALLOW_PUBLISH" : "TOUTIAO_ALLOW_PUBLISH";
  const {manifest, manifestPath} = loadManifest(repoRoot, slug);
  const metadata = validatePacketData(manifest.packet, {platform});
  const verification = await verifyManifest(repoRoot, manifest);
  const signoff = readSignoff(repoRoot, slug);
  const envGate = evaluatePublishGate({
    mode: "publish",
    confirm: PUBLISH_CONFIRMATION,
    env,
    envName,
  });

  const blockers = [];
  if (metadata.errors.length) {
    blockers.push({code: "metadata", message: metadata.errors.join("；")});
  }
  if (!verification.ok) {
    blockers.push({code: "file_integrity", message: verification.errors.join("；")});
  }
  if (!signoff.signed) {
    blockers.push({
      code: "g6_signoff",
      message: `G6 未签收：${relativePath(repoRoot, signoff.file)}`,
    });
  }
  if (env[envName] !== "1") {
    blockers.push({
      code: "env_gate_closed",
      message: `发布开关未开启：设置 ${envName}=1`,
    });
  }
  const confirmationBlocker = {
    code: "confirmation_required",
    message: `真实发布仍需显式传 confirm="${PUBLISH_CONFIRMATION}"`,
  };

  const readyAfterConfirmation = blockers.length === 0;
  const report = {
    schemaVersion: 1,
    generatedAt: now.toISOString(),
    platform,
    slug,
    manifest: relativePath(repoRoot, manifestPath),
    published: false,
    browserLaunched: false,
    metadataValid: metadata.errors.length === 0,
    fileIntegrity: verification.ok,
    signed: signoff.signed,
    environmentGateOpen: envGate.allowed,
    readyAfterConfirmation,
    blockers: [...blockers, confirmationBlocker],
    nextStep: readyAfterConfirmation
      ? "人工复核后，由 MCP 传入 mode=publish 与 confirm=PUBLISH"
      : "修复 blockers 后重新打包并再次 dry-run",
  };
  const file = path.join(repoRoot, "outputs", "publish", slug, `dry-run-${platform}.json`);
  fs.mkdirSync(path.dirname(file), {recursive: true});
  fs.writeFileSync(file, `${JSON.stringify(report, null, 2)}\n`, "utf8");
  return {report, file};
};
