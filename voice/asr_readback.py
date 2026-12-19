from __future__ import annotations

import argparse
import difflib
import json
import re
import subprocess
import sys
from pathlib import Path

import soundfile as sf

from pipeline import (
    ROOT,
    PlanError,
    load_plan,
    resolve_binary,
    resolve_repo_path,
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="对成片或旁白母带做可选 ASR 回读检查。"
    )
    parser.add_argument(
        "--plan",
        default="voice/demo.narration.json",
        help="仓库内旁白计划路径。",
    )
    parser.add_argument(
        "--audio",
        default="outputs/starter/voice/narration-master.wav",
        help="仓库内待检查音频路径。",
    )
    parser.add_argument(
        "--out",
        default="outputs/starter/voice/asr-readback.json",
        help="仓库内报告输出路径。",
    )
    parser.add_argument(
        "--model",
        default="small",
        help="faster-whisper 模型名或本地模型目录。",
    )
    parser.add_argument("--device", default="cpu")
    parser.add_argument("--compute-type", default="int8")
    parser.add_argument("--threads", type=int, default=4)
    parser.add_argument("--ffmpeg", help="ffmpeg 可执行文件路径。")
    return parser.parse_args()


def normalize(text: str) -> str:
    text = text.translate(str.maketrans("0123456789", "零一二三四五六七八九"))
    return re.sub(r"[^\u4e00-\u9fffA-Za-z]", "", text).lower()


def lcs_length(left: str, right: str) -> int:
    previous = [0] * (len(right) + 1)
    for left_char in left:
        current = [0]
        for index, right_char in enumerate(right, start=1):
            current.append(
                previous[index - 1] + 1
                if left_char == right_char
                else max(previous[index], current[index - 1])
            )
        previous = current
    return previous[-1]


def resolve_repo_file(value: str) -> Path:
    path = Path(value)
    if path.is_absolute() or ".." in path.parts:
        raise PlanError(f"路径必须是仓库内相对路径：{value}")
    return (ROOT / path).resolve()


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    args = parse_args()
    plan = load_plan(resolve_repo_file(args.plan))
    audio_path = resolve_repo_file(args.audio)
    output_path = resolve_repo_file(args.out)
    if not audio_path.exists():
        raise FileNotFoundError(f"音频不存在：{args.audio}")

    try:
        from faster_whisper import WhisperModel
    except ImportError as error:
        raise RuntimeError(
            "未安装 faster-whisper。运行 "
            "`pnpm voice:setup -- --with-asr` 或安装 voice/requirements-asr.txt。"
        ) from error

    ffmpeg = resolve_binary("ffmpeg", args.ffmpeg)
    decoded_path = output_path.parent / "asr-input-16k.wav"
    output_path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            str(ffmpeg),
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(audio_path),
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "pcm_s16le",
            str(decoded_path),
        ],
        check=True,
    )
    audio, sample_rate = sf.read(decoded_path, dtype="float32")
    if sample_rate != 16000:
        raise RuntimeError("ASR 解码采样率不是 16000Hz")

    model = WhisperModel(
        args.model,
        device=args.device,
        compute_type=args.compute_type,
        cpu_threads=args.threads,
    )
    segments, info = model.transcribe(
        audio,
        language=str(plan["language"]).split("-")[0],
        beam_size=2,
        vad_filter=True,
        vad_parameters={"min_silence_duration_ms": 400},
        condition_on_previous_text=False,
    )
    rows = []
    for segment in segments:
        rows.append(
            {
                "start": round(segment.start, 3),
                "end": round(segment.end, 3),
                "text": segment.text.strip(),
            }
        )
        print(
            f"[{segment.start:6.2f}-{segment.end:6.2f}] {segment.text}",
            flush=True,
        )

    reference = "".join(str(line["text"]) for line in plan["lines"])
    hypothesis = "".join(row["text"] for row in rows)
    ref_norm = normalize(reference)
    hyp_norm = normalize(hypothesis)
    norm_ratio = difflib.SequenceMatcher(
        None, ref_norm, hyp_norm, autojunk=False
    ).ratio()
    lcs = lcs_length(ref_norm, hyp_norm)

    line_coverage = []
    for line in plan["lines"]:
        line_ref = normalize(str(line["text"]))
        window_hyp = normalize(
            "".join(
                row["text"]
                for row in rows
                if row["end"] > float(line["start"]) - 0.3
                and row["start"] < float(line["end"]) + 0.6
            )
        )
        matched = lcs_length(line_ref, window_hyp)
        line_coverage.append(
            {
                "id": line["id"],
                "coverage": round(matched / max(1, len(line_ref)), 3),
                "text": line["text"],
            }
        )

    keyword_results = {}
    for group in plan.get("keywords", []):
        keyword_results[group["label"]] = {
            term: normalize(term) in hyp_norm for term in group["terms"]
        }

    payload = {
        "ok": True,
        "model": args.model,
        "audio": args.audio,
        "language": info.language,
        "duration": round(float(info.duration), 3),
        "segments": rows,
        "referenceChars": len(ref_norm),
        "heardChars": len(hyp_norm),
        "normalizedRatio": round(norm_ratio, 6),
        "lcsAccuracy": round(lcs / max(1, len(ref_norm)), 6),
        "lineCoverage": line_coverage,
        "keywords": keyword_results,
    }
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(payload, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(
        json.dumps(
            {
                "normalizedRatio": payload["normalizedRatio"],
                "lcsAccuracy": payload["lcsAccuracy"],
                "lineCoverage": line_coverage,
                "keywords": keyword_results,
            },
            ensure_ascii=False,
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (PlanError, FileNotFoundError, RuntimeError) as error:
        print(f"错误：{error}", file=sys.stderr)
        raise SystemExit(1)
