import assert from "node:assert/strict";
import crypto from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {dryRunPackage, packPackage, validatePacketData} from "../scripts/core/packet.mjs";
import {loadManifest, verifyManifest} from "../scripts/core/manifest.mjs";

const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

const makeFixture = (overrides = {}) => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vibe-motion-packet-"));
  const slug = "demo";
  fs.mkdirSync(path.join(root, "work", slug), {recursive: true});
  fs.mkdirSync(path.join(root, "outputs", "source"), {recursive: true});
  fs.writeFileSync(path.join(root, "outputs", "source", "video.mp4"), "fake-video-bytes");
  fs.writeFileSync(path.join(root, "outputs", "source", "cover.jpg"), "fake-cover-bytes");
  const config = {
    title: "一个可替换的动效模板",
    description: "这是一段用于验证发布包校验的简介。",
    tags: ["#动效", "模板", "动效"],
    video: "outputs/source/video.mp4",
    cover: "outputs/source/cover.jpg",
    declareGenerated: false,
    visibility: "public",
    ...overrides,
  };
  fs.writeFileSync(
    path.join(root, "work", slug, "publish.json"),
    `${JSON.stringify(config, null, 2)}\n`,
    "utf8",
  );
  const probe = () => ({
    ok: true,
    reason: null,
    videoCodec: "h264",
    width: 1920,
    height: 1080,
    fps: 30,
    pixelFormat: "yuv420p",
    colorSpace: "bt709",
    duration: 18,
    sizeBytes: 16,
  });
  return {root, slug, probe};
};

test("validatePacketData normalizes metadata and rejects unsafe paths", () => {
  const ok = validatePacketData({
    title: "测试标题",
    description: "说明",
    tags: ["#动效", "模板", "动效"],
    video: "outputs/example.mp4",
    cover: "outputs/example.jpg",
    declareGenerated: true,
  });
  assert.deepEqual(ok.errors, []);
  assert.deepEqual(ok.normalized.tags, ["动效", "模板"]);
  assert.equal(ok.normalized.declareGenerated, true);

  const bad = validatePacketData({
    title: "",
    description: "x".repeat(401),
    tags: "not-array",
    video: "../outside.mp4",
    cover: "/outside.jpg",
  });
  assert.ok(bad.errors.some((message) => message.includes("标题")));
  assert.ok(bad.errors.some((message) => message.includes("简介")));
  assert.ok(bad.errors.some((message) => message.includes("tags")));
  assert.ok(bad.errors.some((message) => message.includes("video")));
  assert.ok(bad.errors.some((message) => message.includes("cover")));
});

test("packPackage writes hashes and dry-run enforces signoff and gates", async () => {
  const {root, slug, probe} = makeFixture();
  try {
    const packed = await packPackage({repoRoot: root, slug, platform: "toutiao", probe});
    assert.equal(packed.ok, true);
    assert.equal(packed.manifest.files.length, 2);
    assert.equal(
      packed.manifest.files.find((file) => file.path.endsWith(".mp4")).sha256,
      sha256(path.join(root, "outputs", "source", "video.mp4")),
    );
    const {manifest} = loadManifest(root, slug);
    assert.equal((await verifyManifest(root, manifest)).ok, true);

    let result = await dryRunPackage({repoRoot: root, slug, platform: "toutiao", env: {}});
    assert.equal(result.report.published, false);
    assert.equal(result.report.browserLaunched, false);
    assert.equal(result.report.signed, false);
    assert.ok(result.report.blockers.some((item) => item.code === "g6_signoff"));
    assert.ok(result.report.blockers.some((item) => item.code === "env_gate_closed"));
    assert.ok(result.report.blockers.some((item) => item.code === "confirmation_required"));

    fs.writeFileSync(
      path.join(root, "work", slug, "06-publish-signoff.json"),
      JSON.stringify({
        reviewer: "Template Maintainer",
        date: "2026-12-18",
        confirm: {
          angle: true,
          claims: true,
          rights: true,
          title: true,
          cover: true,
          platformPolicy: true,
        },
      }),
      "utf8",
    );
    result = await dryRunPackage({
      repoRoot: root,
      slug,
      platform: "toutiao",
      env: {TOUTIAO_ALLOW_PUBLISH: "1"},
    });
    assert.equal(result.report.readyAfterConfirmation, true);
    assert.equal(result.report.published, false);
    assert.equal(result.report.browserLaunched, false);
    assert.ok(result.report.blockers.some((item) => item.code === "confirmation_required"));
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test("tampering after packing is detected by manifest hashes", async () => {
  const {root, slug, probe} = makeFixture();
  try {
    await packPackage({repoRoot: root, slug, platform: "toutiao", probe});
    fs.appendFileSync(path.join(root, "outputs", "source", "video.mp4"), "-changed");
    const {manifest} = loadManifest(root, slug);
    const verification = await verifyManifest(root, manifest);
    assert.equal(verification.ok, false);
    assert.ok(verification.errors.some((message) => message.includes("sha256")));
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test("packPackage refuses absolute and escaping paths", async () => {
  const {root, probe} = makeFixture({
    video: path.join(os.tmpdir(), "outside.mp4"),
    cover: "../outside.jpg",
  });
  try {
    const result = await packPackage({
      repoRoot: root,
      slug: "demo",
      platform: "toutiao",
      probe,
    });
    assert.equal(result.ok, false);
    assert.ok(result.errors.some((message) => message.includes("相对路径")));
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
