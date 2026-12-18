import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {checkVideo, expectedFromArgs} from "../scripts/check-video.mjs";
import {
  readSignoff,
  SIGNOFF_KEYS as CORE_SIGNOFF_KEYS,
} from "../scripts/core/manifest.mjs";
import {evaluatePublishGate} from "../scripts/core/gates.mjs";
import {SIGNOFF_KEYS as MCP_SIGNOFF_KEYS} from "../src/mcp/common.mjs";

test("publish gate requires draft mode or both environment switch and confirmation", () => {
  assert.deepEqual(evaluatePublishGate({mode: "draft", envName: "TOUTIAO_ALLOW_PUBLISH"}), {
    allowed: true,
    draftOnly: true,
    blockers: [],
  });

  const closed = evaluatePublishGate({
    mode: "publish",
    confirm: undefined,
    env: {},
    envName: "TOUTIAO_ALLOW_PUBLISH",
  });
  assert.equal(closed.allowed, false);
  assert.deepEqual(
    closed.blockers.map((item) => item.code),
    ["env_gate_closed", "confirm_required"],
  );

  const envOnly = evaluatePublishGate({
    mode: "publish",
    confirm: undefined,
    env: {TOUTIAO_ALLOW_PUBLISH: "1"},
    envName: "TOUTIAO_ALLOW_PUBLISH",
  });
  assert.equal(envOnly.allowed, false);
  assert.deepEqual(envOnly.blockers.map((item) => item.code), ["confirm_required"]);

  const open = evaluatePublishGate({
    mode: "publish",
    confirm: "PUBLISH",
    env: {TOUTIAO_ALLOW_PUBLISH: "1"},
    envName: "TOUTIAO_ALLOW_PUBLISH",
  });
  assert.equal(open.allowed, true);
});

test("signoff schema is shared and contains exactly the six human checks", () => {
  assert.deepEqual(CORE_SIGNOFF_KEYS, [
    "angle",
    "claims",
    "rights",
    "title",
    "cover",
    "platformPolicy",
  ]);
  assert.deepEqual(MCP_SIGNOFF_KEYS, CORE_SIGNOFF_KEYS);
});

test("signoff rejects a missing human check", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vibe-motion-signoff-"));
  try {
    fs.mkdirSync(path.join(root, "work", "demo"), {recursive: true});
    fs.writeFileSync(
      path.join(root, "work", "demo", "06-publish-signoff.json"),
      JSON.stringify({
        reviewer: "Reviewer",
        date: "2026-12-18",
        confirm: {
          angle: true,
          claims: true,
          rights: true,
          title: true,
          cover: true,
          platformPolicy: false,
        },
      }),
      "utf8",
    );
    const result = readSignoff(root, "demo");
    assert.equal(result.signed, false);
    assert.deepEqual(result.missing, ["platformPolicy"]);
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});

test("video check validates dimensions, timing and encoding from probe data", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "vibe-motion-check-"));
  const file = path.join(root, "video.mp4");
  fs.writeFileSync(file, "fake");
  try {
    const expected = expectedFromArgs({profile: "wide"});
    const probe = () => ({
      ok: true,
      width: 1920,
      height: 1080,
      fps: 30,
      duration: 18,
      videoCodec: "h264",
      pixelFormat: "yuv420p",
      colorSpace: "bt709",
    });
    assert.equal(checkVideo(file, expected, {probe}).ok, true);
    const wrong = probe();
    wrong.width = 1080;
    wrong.duration = 25;
    const failed = checkVideo(file, expected, {probe: () => wrong});
    assert.equal(failed.ok, false);
    assert.ok(failed.errors.some((message) => message.includes("分辨率")));
    assert.ok(failed.errors.some((message) => message.includes("时长")));
  } finally {
    fs.rmSync(root, {recursive: true, force: true});
  }
});
