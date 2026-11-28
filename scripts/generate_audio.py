#!/usr/bin/env python3
"""Generate offline Northern Vietnamese (Hanoi) MP3 clips for Omnibus."""

import argparse
import asyncio
import json
import re
import unicodedata
from pathlib import Path

import edge_tts

VOICE = "vi-VN-HoaiMyNeural"
ROOT = Path(__file__).resolve().parent.parent
VOCAB_PATH = ROOT / "public" / "data" / "vocab.json"
AUDIO_DIR = ROOT / "public" / "audio"


def slugify_vietnamese(text: str) -> str:
    """Deterministic ASCII slug matching src/lib/importer.ts."""
    replaced = text.replace("Đ", "D").replace("đ", "d")
    normalized = unicodedata.normalize("NFD", replaced)
    stripped = "".join(ch for ch in normalized if unicodedata.category(ch) != "Mn")
    lowered = stripped.lower()
    slug = re.sub(r"[^a-z0-9]+", "-", lowered).strip("-")
    return slug or "item"


def collect_entries(data: dict) -> list[tuple[str, str]]:
    """Return list of (output_filename, vietnamese_text) pairs."""
    entries: list[tuple[str, str]] = []
    stage_keys = sorted(
        (k for k in data.keys() if re.fullmatch(r"stage_\d+", k)),
        key=lambda k: int(k.split("_")[1]),
    )
    for stage_key in stage_keys:
        stage_num = int(stage_key.split("_")[1])
        for item in data.get(stage_key, []):
            filename = f"stage_{stage_num}-{item['id']}.mp3"
            entries.append((filename, item["vietnamese"]))

    for note in data.get("additional_notes", []):
        filename = f"note-{slugify_vietnamese(note['vietnamese'])}.mp3"
        entries.append((filename, note["vietnamese"]))

    return entries


async def synthesize_all(entries: list[tuple[str, str]], force: bool) -> None:
    AUDIO_DIR.mkdir(parents=True, exist_ok=True)
    generated = 0
    skipped = 0

    for filename, text in entries:
        out_path = AUDIO_DIR / filename
        if not force and out_path.exists() and out_path.stat().st_size > 0:
            skipped += 1
            continue

        communicate = edge_tts.Communicate(text=text, voice=VOICE)
        await communicate.save(str(out_path))
        size = out_path.stat().st_size if out_path.exists() else 0
        if size == 0:
            raise RuntimeError(f"Generated empty audio file for {filename} ({text})")
        print(f"Generated {filename} ({size} bytes) <- {text}")
        generated += 1

    print(f"Done. Generated: {generated}, Skipped: {skipped}, Total: {len(entries)}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate Hanoi Vietnamese MP3s via edge-tts")
    parser.add_argument("--force", action="store_true", help="Regenerate existing MP3 files")
    args = parser.parse_args()

    with VOCAB_PATH.open("r", encoding="utf-8") as f:
        data = json.load(f)

    entries = collect_entries(data)
    asyncio.run(synthesize_all(entries, force=args.force))


if __name__ == "__main__":
    main()
