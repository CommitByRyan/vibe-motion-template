from __future__ import annotations

import json
import math
import os
import re
import shutil
from pathlib import Path

import numpy as np


ROOT = Path(__file__).resolve().parents[1]


class PlanError(ValueError):
    pass


def resolve_binary(name: str, explicit: str | None = None) -> Path:
    env_name = f"{name.upper()}_PATH"
    candidates = [
        explicit,
        os.environ.get(env_name),
        shutil.which(name),
    ]
    local_app_data = os.environ.get("LOCALAPPDATA")
    if local_app_data:
        suffix = ".exe" if os.name == "nt" else ""
        candidates.append(
            str(Path(local_app_data) / "ffmpeg" / "bin" / f"{name}{suffix}")
        )
    program_files = os.environ.get("ProgramFiles")
    if program_files:
        suffix = ".exe" if os.name == "nt" else ""
        candidates.append(
            str(Path(program_files) / "ffmpeg" / "bin" / f"{name}{suffix}")
        )
    for candidate in candidates:
        if candidate and Path(candidate).exists():
            return Path(candidate).resolve()
    raise FileNotFoundError(
        f"找不到 {name}。请安装 FFmpeg，或设置 {env_name}。"
    )


def load_plan(path: Path) -> dict:
    if not path.exists():
        raise PlanError(f"旁白计划不存在：{path}")
    try:
        plan = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as error:
        raise PlanError(f"旁白计划不是合法 JSON：{error}") from error
    errors = validate_plan(plan)
    if errors:
        raise PlanError("旁白计划校验失败：\n- " + "\n- ".join(errors))
    return plan


def validate_plan(plan: dict) -> list[str]:
    errors: list[str] = []
    if not isinstance(plan, dict):
        return ["根节点必须是对象"]
    if plan.get("schemaVersion") != 1:
        errors.append("schemaVersion 必须为 1")
    if plan.get("provider") != "edge-tts":
        errors.append("provider 当前只支持 edge-tts")
    for key in ("voiceId", "language"):
        if not isinstance(plan.get(key), str) or not plan[key].strip():
            errors.append(f"{key} 必须是非空字符串")

    base_rate = plan.get("baseRate")
    max_rate = plan.get("maxRate")
    if not _is_positive_number(base_rate):
        errors.append("baseRate 必须是正数")
    if not _is_positive_number(max_rate):
        errors.append("maxRate 必须是正数")
    elif _is_positive_number(base_rate) and max_rate < base_rate:
        errors.append("maxRate 不能小于 baseRate")

    if not _is_number(plan.get("pitchHz")):
        errors.append("pitchHz 必须是数字")
    if not isinstance(plan.get("volume"), str):
        errors.append("volume 必须是字符串，例如 +0%")

    total = plan.get("totalSeconds")
    if not _is_positive_number(total):
        errors.append("totalSeconds 必须是正数")

    audio = plan.get("audio")
    if not isinstance(audio, dict):
        errors.append("audio 必须是对象")
    else:
        sample_rate = audio.get("sampleRate")
        if not isinstance(sample_rate, int) or sample_rate < 16000:
            errors.append("audio.sampleRate 必须是不小于 16000 的整数")
        for key in ("targetLufs", "truePeakDb"):
            if not _is_number(audio.get(key)):
                errors.append(f"audio.{key} 必须是数字")
        room = audio.get("roomTone")
        if not isinstance(room, dict):
            errors.append("audio.roomTone 必须是对象")
        else:
            mode = room.get("mode")
            if mode not in {"none", "synthetic", "file"}:
                errors.append(
                    "audio.roomTone.mode 只能是 none、synthetic 或 file"
                )
            if mode in {"synthetic", "file"}:
                if not _is_number(room.get("rmsDb")):
                    errors.append("audio.roomTone.rmsDb 必须是数字")
                elif room["rmsDb"] >= 0:
                    errors.append("audio.roomTone.rmsDb 必须小于 0")
            if mode == "file":
                if not isinstance(room.get("path"), str) or not room["path"].strip():
                    errors.append("audio.roomTone.path 必须是非空字符串")
                else:
                    candidate = Path(room["path"])
                    if candidate.is_absolute() or ".." in candidate.parts:
                        errors.append(
                            "audio.roomTone.path 必须是仓库内相对路径，且不能包含 .."
                        )
            if mode == "synthetic" and not isinstance(room.get("seed"), int):
                errors.append("audio.roomTone.seed 必须是整数")

    lines = plan.get("lines")
    if not isinstance(lines, list) or not lines:
        errors.append("lines 必须是非空数组")
        return errors

    seen_ids: set[str] = set()
    previous_end = -math.inf
    for index, line in enumerate(lines):
        prefix = f"lines[{index}]"
        if not isinstance(line, dict):
            errors.append(f"{prefix} 必须是对象")
            continue
        line_id = line.get("id")
        if not isinstance(line_id, str) or not line_id.strip():
            errors.append(f"{prefix}.id 必须是非空字符串")
        elif not re.fullmatch(r"[A-Za-z0-9_-]+", line_id):
            errors.append(
                f"{prefix}.id 只能包含字母、数字、下划线和连字符"
            )
        elif line_id in seen_ids:
            errors.append(f"{prefix}.id 重复：{line_id}")
        else:
            seen_ids.add(line_id)
        text = line.get("text")
        if not isinstance(text, str) or not text.strip():
            errors.append(f"{prefix}.text 必须是非空字符串")
        start = line.get("start")
        end = line.get("end")
        if not _is_number(start) or not _is_number(end):
            errors.append(f"{prefix} 的 start/end 必须是数字")
            continue
        if start < 0:
            errors.append(f"{prefix}.start 不能小于 0")
        if end <= start:
            errors.append(f"{prefix}.end 必须大于 start")
        if _is_positive_number(total) and end > total:
            errors.append(f"{prefix}.end 不能超过 totalSeconds")
        if start < previous_end:
            errors.append(f"{prefix} 与上一句时间窗重叠")
        if end - start < 0.8:
            errors.append(f"{prefix} 的时间窗不能短于 0.8 秒")
        previous_end = max(previous_end, end)

    keywords = plan.get("keywords", [])
    if not isinstance(keywords, list):
        errors.append("keywords 必须是数组")
    else:
        for index, group in enumerate(keywords):
            prefix = f"keywords[{index}]"
            if not isinstance(group, dict):
                errors.append(f"{prefix} 必须是对象")
                continue
            if not isinstance(group.get("label"), str) or not group["label"].strip():
                errors.append(f"{prefix}.label 必须是非空字符串")
            terms = group.get("terms")
            if not isinstance(terms, list) or not terms or not all(
                isinstance(term, str) and term.strip() for term in terms
            ):
                errors.append(f"{prefix}.terms 必须是非空字符串数组")
    return errors


def srt_timestamp(seconds: float) -> str:
    total_ms = max(0, round(seconds * 1000))
    hours, remainder = divmod(total_ms, 3_600_000)
    minutes, remainder = divmod(remainder, 60_000)
    secs, millis = divmod(remainder, 1000)
    return f"{hours:02d}:{minutes:02d}:{secs:02d},{millis:03d}"


def build_srt(plan: dict) -> str:
    blocks = []
    for index, line in enumerate(plan["lines"], start=1):
        blocks.append(
            "\n".join(
                [
                    str(index),
                    f"{srt_timestamp(float(line['start']))} --> "
                    f"{srt_timestamp(float(line['end']))}",
                    str(line["text"]).strip(),
                ]
            )
        )
    return "\n\n".join(blocks) + "\n"


def synthetic_room_tone(
    total_seconds: float,
    sample_rate: int,
    rms_db: float,
    seed: int,
) -> np.ndarray:
    sample_count = round(total_seconds * sample_rate)
    rng = np.random.default_rng(seed)
    base_count = min(sample_count, round(8.0 * sample_rate))
    noise = rng.standard_normal(base_count).astype(np.float64)
    spectrum = np.fft.rfft(noise)
    frequencies = np.fft.rfftfreq(base_count, d=1.0 / sample_rate)
    shape = np.ones_like(frequencies)
    shape[frequencies < 50] = 0
    shape[frequencies > 7000] = 0
    rolloff = 1.0 / np.maximum(1.0, frequencies / 900.0)
    spectrum *= shape * rolloff
    base = np.fft.irfft(spectrum, n=base_count).astype(np.float32)
    if base_count < sample_count:
        seamless = np.concatenate([base, base[::-1]])
        repeats = math.ceil(sample_count / len(seamless))
        filtered = np.tile(seamless, repeats)[:sample_count].astype(np.float64)
    else:
        filtered = base.astype(np.float64)
    return normalize_rms(filtered, rms_db)


def normalize_rms(samples: np.ndarray, rms_db: float) -> np.ndarray:
    values = np.asarray(samples, dtype=np.float32)
    rms = float(np.sqrt(np.mean(values.astype(np.float64) ** 2) + 1e-18))
    target = 10 ** (rms_db / 20.0)
    return (values * (target / rms)).astype(np.float32)


def resolve_repo_path(value: str) -> Path:
    path = Path(value)
    if path.is_absolute() or ".." in path.parts:
        raise PlanError(f"路径必须是仓库内相对路径：{value}")
    return (ROOT / path).resolve()


def _is_number(value: object) -> bool:
    return isinstance(value, (int, float)) and not isinstance(value, bool) and math.isfinite(
        float(value)
    )


def _is_positive_number(value: object) -> bool:
    return _is_number(value) and float(value) > 0
