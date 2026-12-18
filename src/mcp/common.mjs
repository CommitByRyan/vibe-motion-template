import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../..",
);

export const SIGNOFF_KEYS = [
  "angle",
  "claims",
  "rights",
  "title",
  "cover",
  "platformPolicy",
];

export const relPath = (file) =>
  path.relative(REPO_ROOT, file).split(path.sep).join("/");

export const resolveRepoPath = (value, label = "路径") => {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label}为空`);
  }
  const resolved = path.resolve(REPO_ROOT, value);
  if (!resolved.startsWith(`${REPO_ROOT}${path.sep}`)) {
    throw new Error(`${label}超出仓库范围：${value}`);
  }
  return resolved;
};

export const resolveExistingPath = (value, label = "路径") => {
  const resolved = resolveRepoPath(value, label);
  if (!fs.existsSync(resolved)) {
    throw new Error(`${label}不存在：${relPath(resolved)}`);
  }
  return resolved;
};

export const validateSlug = (slug) => {
  if (!/^[a-z0-9][a-z0-9._-]*$/i.test(slug) || slug.includes("..")) {
    throw new Error("slug 只能包含字母、数字、点、下划线和连字符");
  }
  return slug;
};

export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

export const sha256File = (file) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    fs.createReadStream(file)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex")));
  });

export const readSignoff = (root, slug) => {
  const file = path.join(root, "work", validateSlug(slug), "06-publish-signoff.json");
  if (!fs.existsSync(file)) {
    return {file, signed: false, data: null, missing: [...SIGNOFF_KEYS]};
  }
  try {
    const data = readJson(file);
    const confirm = data.confirm ?? {};
    const missing = SIGNOFF_KEYS.filter((key) => confirm[key] !== true);
    return {
      file,
      signed: Boolean(
        String(data.reviewer ?? "").trim() &&
          typeof data.date === "string" &&
          data.date.trim() &&
          missing.length === 0,
      ),
      data,
      missing,
    };
  } catch (error) {
    return {file, signed: false, data: null, missing: [...SIGNOFF_KEYS], error: error.message};
  }
};

export const verifyManifestFiles = async (root, manifest) => {
  const errors = [];
  const checked = [];
  for (const record of manifest.files ?? []) {
    let file;
    try {
      file = resolveRepoPath(record.path, "manifest 文件路径");
      if (!fs.existsSync(file)) {
        errors.push(`manifest 文件不存在：${record.path}`);
        continue;
      }
      const actualSha = await sha256File(file);
      const actualBytes = fs.statSync(file).size;
      if (actualSha !== record.sha256) {
        errors.push(`文件 sha256 与 manifest 不一致：${record.path}`);
      }
      if (Number(record.bytes) !== actualBytes) {
        errors.push(`文件大小与 manifest 不一致：${record.path}`);
      }
      checked.push({path: record.path, sha256: actualSha, bytes: actualBytes});
    } catch (error) {
      errors.push(error.message);
    }
  }
  return {errors, checked};
};

export const loadManifest = (slug) => {
  validateSlug(slug);
  const manifestPath = path.join(REPO_ROOT, "outputs/publish", slug, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `找不到发布包：${relPath(manifestPath)}；先运行 pnpm publish:toutiao -- pack ${slug}`,
    );
  }
  const manifest = readJson(manifestPath);
  if (!manifest.packet?.video) throw new Error("manifest 里没有视频路径");
  const video = resolveExistingPath(manifest.packet.video, "manifest 视频路径");
  const cover = manifest.packet.cover
    ? resolveExistingPath(manifest.packet.cover, "manifest 封面路径")
    : null;
  const videoRecorded = (manifest.files ?? []).find(
    (file) => path.resolve(REPO_ROOT, file.path) === video,
  );
  if (!videoRecorded) {
    throw new Error("manifest 未记录视频 sha256；重新打包后再发布");
  }
  const coverRecorded = cover
    ? (manifest.files ?? []).find((file) => path.resolve(REPO_ROOT, file.path) === cover)
    : null;
  if (cover && !coverRecorded) {
    throw new Error("manifest 未记录封面 sha256；重新打包后再发布");
  }
  return {manifest, manifestPath, video, cover};
};

export const verifyLoadedManifest = async ({manifest}) => {
  const verification = await verifyManifestFiles(REPO_ROOT, manifest);
  const expected = [manifest.packet?.video, manifest.packet?.cover].filter(Boolean);
  const recorded = new Set((manifest.files ?? []).map((file) => file.path));
  for (const file of expected) {
    if (!recorded.has(file)) {
      verification.errors.push(`manifest 未记录文件哈希：${file}`);
    }
  }
  return verification;
};

export const requireVerifiedManifest = async (manifest) => {
  const verification = await verifyLoadedManifest({manifest});
  if (verification.errors.length) {
    throw new Error(verification.errors.join("；"));
  }
  return verification;
};
