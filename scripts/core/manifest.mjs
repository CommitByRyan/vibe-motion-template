import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {fileURLToPath} from "node:url";

export const SIGNOFF_KEYS = [
  "angle",
  "claims",
  "rights",
  "title",
  "cover",
  "platformPolicy",
];

export const getRepoRoot = (url) => path.resolve(path.dirname(fileURLToPath(url)), "../..");

export const relativePath = (root, file) =>
  path.relative(root, file).split(path.sep).join("/");

export const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

export const sha256File = (file) =>
  new Promise((resolve, reject) => {
    const hash = crypto.createHash("sha256");
    fs.createReadStream(file)
      .on("data", (chunk) => hash.update(chunk))
      .on("error", reject)
      .on("end", () => resolve(hash.digest("hex")));
  });

export const validateSlug = (slug) => {
  if (typeof slug !== "string" || !/^[a-z0-9][a-z0-9._-]*$/i.test(slug) || slug.includes("..")) {
    throw new Error("slug 只能包含字母、数字、点、下划线和连字符");
  }
  return slug;
};

export const resolveInsideRoot = (root, candidate, label = "路径", {mustExist = false} = {}) => {
  if (typeof candidate !== "string" || !candidate.trim()) {
    throw new Error(`${label}为空`);
  }
  if (path.isAbsolute(candidate) || candidate.includes("\0")) {
    throw new Error(`${label}必须使用仓库相对路径：${candidate}`);
  }
  const rootAbs = path.resolve(root);
  const target = path.resolve(rootAbs, candidate);
  if (target === rootAbs || !target.startsWith(`${rootAbs}${path.sep}`)) {
    throw new Error(`${label}超出仓库范围：${candidate}`);
  }
  if (mustExist) {
    if (!fs.existsSync(target)) throw new Error(`${label}不存在：${candidate}`);
    const realRoot = fs.realpathSync(rootAbs);
    const realTarget = fs.realpathSync(target);
    if (realTarget === realRoot || !realTarget.startsWith(`${realRoot}${path.sep}`)) {
      throw new Error(`${label}经符号链接后超出仓库范围：${candidate}`);
    }
  }
  return target;
};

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

export const verifyManifest = async (root, manifest) => {
  const errors = [];
  const checked = [];
  for (const record of manifest.files ?? []) {
    try {
      const file = resolveInsideRoot(root, record.path, "manifest 文件路径", {mustExist: true});
      const sha256 = await sha256File(file);
      const bytes = fs.statSync(file).size;
      if (sha256 !== record.sha256) {
        errors.push(`文件 sha256 与 manifest 不一致：${record.path}`);
      }
      if (Number(record.bytes) !== bytes) {
        errors.push(`文件大小与 manifest 不一致：${record.path}`);
      }
      checked.push({path: record.path, sha256, bytes});
    } catch (error) {
      errors.push(error.message);
    }
  }
  const expected = [manifest.packet?.video, manifest.packet?.cover].filter(Boolean);
  const recorded = new Set((manifest.files ?? []).map((file) => file.path));
  for (const file of expected) {
    if (!recorded.has(file)) errors.push(`manifest 未记录文件哈希：${file}`);
  }
  return {ok: errors.length === 0, errors, checked};
};

export const loadManifest = (root, slug) => {
  validateSlug(slug);
  const manifestPath = path.join(root, "outputs", "publish", slug, "manifest.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`找不到发布包：${relativePath(root, manifestPath)}；先运行 pack`);
  }
  const manifest = readJson(manifestPath);
  if (!manifest.packet?.video) throw new Error("manifest 缺少视频路径");
  for (const key of ["video", "cover"]) {
    if (manifest.packet[key]) {
      resolveInsideRoot(root, manifest.packet[key], `manifest ${key}`, {mustExist: true});
    }
  }
  return {manifest, manifestPath};
};
