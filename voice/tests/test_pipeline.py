from __future__ import annotations

import copy
import json
import sys
import unittest
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from pipeline import (
    ROOT,
    build_srt,
    load_plan,
    normalize_rms,
    synthetic_room_tone,
    validate_plan,
)


PLAN_PATH = ROOT / "voice" / "demo.narration.json"


class PipelineTests(unittest.TestCase):
    def setUp(self) -> None:
        self.plan = json.loads(PLAN_PATH.read_text(encoding="utf-8"))

    def test_demo_plan_is_valid(self) -> None:
        self.assertEqual(validate_plan(self.plan), [])
        self.assertEqual(load_plan(PLAN_PATH)["lines"][0]["id"], "L01")

    def test_rejects_overlap_and_duplicate_ids(self) -> None:
        broken = copy.deepcopy(self.plan)
        broken["lines"][1]["start"] = 1.0
        broken["lines"][1]["id"] = "L01"
        errors = validate_plan(broken)
        self.assertTrue(any("重复" in error for error in errors))
        self.assertTrue(any("重叠" in error for error in errors))

    def test_rejects_paths_outside_repository(self) -> None:
        broken = copy.deepcopy(self.plan)
        broken["audio"]["roomTone"] = {
            "mode": "file",
            "path": "../private.wav",
            "rmsDb": -54,
        }
        errors = validate_plan(broken)
        self.assertTrue(any("仓库内相对路径" in error for error in errors))

    def test_rejects_unsafe_line_id(self) -> None:
        broken = copy.deepcopy(self.plan)
        broken["lines"][0]["id"] = "../../escaped"
        errors = validate_plan(broken)
        self.assertTrue(any("只能包含字母、数字、下划线和连字符" in error for error in errors))

    def test_srt_uses_plan_timing_and_text(self) -> None:
        srt = build_srt(self.plan)
        self.assertIn("00:00:00,250 --> 00:00:03,450", srt)
        self.assertIn("让想法动起来。不是装饰，是让信息有先后。", srt)
        self.assertTrue(srt.endswith("\n"))

    def test_synthetic_room_tone_is_deterministic_and_bounded(self) -> None:
        first = synthetic_room_tone(1.0, 48000, -54, 7)
        second = synthetic_room_tone(1.0, 48000, -54, 7)
        self.assertEqual(len(first), 48000)
        np.testing.assert_array_equal(first, second)
        rms_db = 20 * np.log10(float(np.sqrt(np.mean(first**2))) + 1e-18)
        self.assertAlmostEqual(rms_db, -54, places=1)

    def test_normalize_rms_matches_target(self) -> None:
        normalized = normalize_rms(np.array([0.1, -0.2, 0.3], dtype=np.float32), -30)
        rms_db = 20 * np.log10(float(np.sqrt(np.mean(normalized**2))) + 1e-18)
        self.assertAlmostEqual(rms_db, -30, places=5)


if __name__ == "__main__":
    unittest.main()
