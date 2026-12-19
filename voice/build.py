from __future__ import annotations

import argparse
import asyncio
import json
import random
import re
import subprocess
import sys
import time
from pathlib import Path

import edge_tts
import numpy as np
import soundfile as sf

from pipeline import (
    ROOT,
    PlanError,
    build_srt,
    load_plan,
    normalize_rms,
    resolve_binary,
    resolve_repo_path,
    synthetic_room_tone,
)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="按旁白计划生成逐句 TTS、限时装配与响度母带。"
    )
    parser.add_argument(
        "--plan",
        default="voice/demo.narration.json",
        help="仓库内旁白计划路径。",
    )
    parser.add_argument(
        "--out",
        default="outputs/starter/voice",
        help="输出目录，必须位于仓库内。",
    )
    parser.add_argument("--ffmpeg", help="ffmpeg 可执行文件路径。")
    parser.add_argument("--ffprobe", help="ffprobe 可执行文件路径。")
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="只校验计划与输出路径，不发起 TTS 请求。",
    )
    return parser.parse_args()


def resolve_output(value: str) -> Path:
    path = Path(value)
    if path.is_absolute() or ".." in path.parts:
        raise PlanError(f"--out 必须是仓库内相对路径：{value}")
    return (ROOT / path).resolve()


def probe_duration(path: Path, ffprobe: Path) -> float:
    completed = subprocess.run(
        [
            str(ffprobe),
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "json",
            str(path),
        ],
        capture_output=True,
        text=True,
        check=True,
        encoding="utf-8",
    )
    return float(json.loads(completed.stdout)["format"]["duration"])


def measure_loudness(path: Path, ffmpeg: Path) -> dict[str, float]:
    completed = subprocess.run(
        [
            str(ffmpeg),
            "-hide_banner",
            "-nostats",
            "-i",
            str(path),
            "-af",
            "loudnorm=I=-18:TP=-1.5:LRA=11:print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
        check=True,
        encoding="utf-8",
    )
    matches = re.findall(r"\{[\s\S]*?\}", completed.stderr)
    if not matches:
        raise RuntimeError("loudnorm 没有输出测量结果")
    payload = json.loads(matches[-1])
    return {
        "input_i": float(payload["input_i"]),
        "input_tp": float(payload["input_tp"]),
        "input_lra": float(payload["input_lra"]),
    }


async def _edge_save(
    text: str,
    voice_id: str,
    rate_percent: int,
    pitch_hz: float,
    volume: str,
    destination: Path,
) -> None:
    pitch = f"{pitch_hz:+g}Hz"
    communicate = edge_tts.Communicate(
        text,
        voice_id,
        rate=f"{rate_percent:+d}%",
        pitch=pitch,
        volume=volume,
    )
    await communicate.save(str(destination))


def request_line(
    text: str,
    voice_id: str,
    rate: float,
    pitch_hz: float,
    volume: str,
    destination: Path,
    ffmpeg: Path,
    sample_rate: int,
) -> None:
    rate_percent = round((rate - 1.0) * 100)
    mp3_path = destination.with_suffix(".mp3")
    last_error = ""
    for attempt in range(1, 7):
        try:
            if destination.exists():
                destination.unlink()
            if mp3_path.exists():
                mp3_path.unlink()
            asyncio.run(
                _edge_save(
                    text,
                    voice_id,
                    rate_percent,
                    pitch_hz,
                    volume,
                    mp3_path,
                )
            )
            if not mp3_path.exists() or mp3_path.stat().st_size < 2000:
                raise RuntimeError("Edge TTS 返回了空音频")
            subprocess.run(
                [
                    str(ffmpeg),
                    "-y",
                    "-hide_banner",
                    "-loglevel",
                    "error",
                    "-i",
                    str(mp3_path),
                    "-ac",
                    "1",
                    "-ar",
                    str(sample_rate),
                    "-c:a",
                    "pcm_s16le",
                    str(destination),
                ],
                check=True,
            )
            return
        except Exception as error:
            last_error = f"{type(error).__name__}: {error}"
        if attempt < 6:
            time.sleep(min(30.0, 2.0 * attempt + random.random() * 1.2))
    raise RuntimeError(
        f"Edge TTS 失败（rate={rate:.3f}）：{last_error}"
    )


def trim_silence(samples: np.ndarray, sample_rate: int) -> np.ndarray:
    threshold = 10 ** (-48 / 20.0)
    window_samples = int(0.01 * sample_rate)
    active = [
        block
        for block in range(0, (len(samples) - window_samples) // window_samples)
        if float(
            np.sqrt(
                np.mean(
                    samples[
                        block * window_samples : (block + 1) * window_samples
                    ]
                    ** 2
                )
                + 1e-12
            )
        )
        > threshold
    ]
    if not active:
        return samples
    start = max(0, active[0] * window_samples - int(0.03 * sample_rate))
    end = min(
        len(samples),
        (active[-1] + 1) * window_samples + int(0.06 * sample_rate),
    )
    return samples[start:end]


def prepare_room_tone(
    plan: dict,
    output_dir: Path,
    sample_rate: int,
) -> tuple[Path, float, float]:
    total_seconds = float(plan["totalSeconds"])
    room = plan["audio"]["roomTone"]
    mode = room["mode"]
    if mode == "none":
        path = output_dir / "room-tone.wav"
        sf.write(
            path,
            np.zeros(round(total_seconds * sample_rate), dtype=np.float32),
            sample_rate,
            subtype="PCM_16",
        )
        return path, 0.0, 0.0
    if mode == "synthetic":
        path = output_dir / "room-tone.wav"
        target_db = float(room["rmsDb"])
        tone = synthetic_room_tone(
            total_seconds,
            sample_rate,
            target_db,
            int(room["seed"]),
        )
        sf.write(path, tone, sample_rate, subtype="PCM_16")
        return path, target_db, target_db
    source = resolve_repo_path(str(room["path"]))
    if not source.exists():
        raise PlanError(f"房间底噪文件不存在：{room['path']}")
    samples, source_rate = sf.read(source, dtype="float32")
    if source_rate != sample_rate:
        raise PlanError(
            f"房间底噪采样率 {source_rate} 与计划采样率 {sample_rate} 不一致"
        )
    rms = float(np.sqrt(np.mean(samples**2) + 1e-18))
    source_db = 20 * np.log10(rms + 1e-18)
    target_db = float(room["rmsDb"])
    normalized = normalize_rms(samples, target_db)
    normalized_path = output_dir / "room-tone.wav"
    sf.write(normalized_path, normalized, sample_rate, subtype="PCM_16")
    return normalized_path, target_db, source_db


def main() -> int:
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        sys.stderr.reconfigure(encoding="utf-8", errors="replace")
    args = parse_args()
    plan_path = resolve_repo_path(args.plan)
    output_dir = resolve_output(args.out)
    plan = load_plan(plan_path)
    if args.dry_run:
        print(
            json.dumps(
                {
                    "ok": True,
                    "plan": args.plan,
                    "output": args.out,
                    "lines": len(plan["lines"]),
                },
                ensure_ascii=False,
                indent=2,
            )
        )
        return 0

    output_dir.mkdir(parents=True, exist_ok=True)
    ffmpeg = resolve_binary("ffmpeg", args.ffmpeg)
    ffprobe = resolve_binary("ffprobe", args.ffprobe)
    lines_dir = output_dir / "lines"
    lines_dir.mkdir(parents=True, exist_ok=True)
    sample_rate = int(plan["audio"]["sampleRate"])
    total_seconds = float(plan["totalSeconds"])
    base_rate = float(plan["baseRate"])
    max_rate = float(plan["maxRate"])
    speech = np.zeros(round(total_seconds * sample_rate), dtype=np.float32)
    timeline: list[dict] = []

    for line in plan["lines"]:
        window = float(line["end"]) - float(line["start"])
        destination = lines_dir / f"{line['id']}.wav"
        rate = base_rate
        while True:
            request_line(
                str(line["text"]),
                str(plan["voiceId"]),
                rate,
                float(plan["pitchHz"]),
                str(plan["volume"]),
                destination,
                ffmpeg,
                sample_rate,
            )
            samples, source_rate = sf.read(destination, dtype="float32")
            if source_rate != sample_rate:
                raise RuntimeError("TTS 音频采样率与计划不一致")
            samples = trim_silence(samples, sample_rate)
            duration = len(samples) / sample_rate
            if duration <= window - 0.08 or rate >= max_rate:
                break
            rate = min(max_rate, round(rate + 0.06, 2))
        if duration > window:
            raise RuntimeError(
                f"{line['id']} 在最大语速下仍超窗："
                f"{duration:.2f}s > {window:.2f}s"
            )
        sf.write(destination, samples, sample_rate, subtype="PCM_16")
        offset = round(float(line["start"]) * sample_rate)
        end = offset + len(samples)
        if end > len(speech):
            raise RuntimeError(f"{line['id']} 超出总时长")
        speech[offset:end] += samples
        timeline.append(
            {
                "id": line["id"],
                "scene": line.get("scene"),
                "start": float(line["start"]),
                "end": float(line["end"]),
                "windowSeconds": round(window, 3),
                "rate": rate,
                "spokenSeconds": round(duration, 3),
                "text": line["text"],
            }
        )
        print(
            f"{line['id']} rate={rate:.2f} "
            f"spoken={duration:.2f}s window={window:.2f}s",
            flush=True,
        )

    timeline_path = output_dir / "timeline.json"
    timeline_path.write_text(
        json.dumps(timeline, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    captions_path = output_dir / "captions.srt"
    captions_path.write_text(build_srt(plan), encoding="utf-8")

    raw_mix = output_dir / "raw-mix.wav"
    sf.write(raw_mix, speech, sample_rate, subtype="PCM_16")
    speech_mastered = output_dir / "speech-mastered.wav"
    subprocess.run(
        [
            str(ffmpeg),
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(raw_mix),
            "-af",
            "highpass=f=60,volume=6.0dB,"
            "alimiter=limit=0.82:attack=5:release=80:level=false",
            "-c:a",
            "pcm_s16le",
            "-ar",
            str(sample_rate),
            "-ac",
            "1",
            str(speech_mastered),
        ],
        check=True,
    )
    measurements = measure_loudness(speech_mastered, ffmpeg)
    gain_db = min(
        float(plan["audio"]["targetLufs"]) - measurements["input_i"],
        float(plan["audio"]["truePeakDb"]) - measurements["input_tp"],
    )

    room_path, room_db, room_source_db = prepare_room_tone(
        plan, output_dir, sample_rate
    )
    master_path = output_dir / "narration-master.wav"
    filter_complex = (
        f"[0:a]volume={gain_db:.3f}dB[speech];"
        f"[1:a]atrim=0:{total_seconds:.3f},asetpts=PTS-STARTPTS[room];"
        "[speech][room]amix=inputs=2:normalize=0:duration=first,"
        f"aresample={sample_rate},aformat=channel_layouts=stereo[out]"
    )
    subprocess.run(
        [
            str(ffmpeg),
            "-y",
            "-hide_banner",
            "-loglevel",
            "error",
            "-i",
            str(speech_mastered),
            "-stream_loop",
            "-1",
            "-i",
            str(room_path),
            "-filter_complex",
            filter_complex,
            "-map",
            "[out]",
            "-t",
            f"{total_seconds:.3f}",
            "-c:a",
            "pcm_s16le",
            str(master_path),
        ],
        check=True,
    )
    final_measurements = measure_loudness(master_path, ffmpeg)
    trim_db = 0.0
    if final_measurements["input_i"] < float(plan["audio"]["targetLufs"]) - 0.3:
        trim_db = (
            float(plan["audio"]["targetLufs"]) - final_measurements["input_i"]
        )
        if (
            final_measurements["input_tp"] + trim_db
            > float(plan["audio"]["truePeakDb"])
        ):
            raise RuntimeError("无法在不超出真峰值的前提下达到目标响度")
        trimmed_path = output_dir / "narration-master-trim.wav"
        subprocess.run(
            [
                str(ffmpeg),
                "-y",
                "-hide_banner",
                "-loglevel",
                "error",
                "-i",
                str(master_path),
                "-af",
                f"volume={trim_db:.3f}dB",
                "-c:a",
                "pcm_s16le",
                "-ar",
                str(sample_rate),
                str(trimmed_path),
            ],
            check=True,
        )
        trimmed_path.replace(master_path)
        final_measurements = measure_loudness(master_path, ffmpeg)
    if (
        final_measurements["input_tp"]
        > float(plan["audio"]["truePeakDb"])
    ):
        raise RuntimeError(
            "母带真峰值 "
            f"{final_measurements['input_tp']:.2f} dBTP 超过上限 "
            f"{float(plan['audio']['truePeakDb']):.2f} dBTP"
        )

    report = {
        "ok": True,
        "plan": args.plan,
        "provider": plan["provider"],
        "voiceId": plan["voiceId"],
        "pitchHz": plan["pitchHz"],
        "baseRate": base_rate,
        "maxRate": max_rate,
        "speechChain": "highpass 60Hz, +6.0dB, alimiter limit=0.82",
        "speechGainDb": round(gain_db, 3),
        "roomToneMode": plan["audio"]["roomTone"]["mode"],
        "roomToneRmsDb": round(room_db, 2),
        "roomToneSourceRmsDb": round(room_source_db, 2),
        "preGainMeasurements": measurements,
        "masterMeasurements": final_measurements,
        "masterDuration": probe_duration(master_path, ffprobe),
        "finalTrimDb": round(trim_db, 3),
        "master": "narration-master.wav",
        "captions": "captions.srt",
    }
    report_path = output_dir / "report.json"
    report_path.write_text(
        json.dumps(report, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(json.dumps(report, ensure_ascii=False, indent=2))
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (PlanError, FileNotFoundError, RuntimeError) as error:
        print(f"错误：{error}", file=sys.stderr)
        raise SystemExit(1)
