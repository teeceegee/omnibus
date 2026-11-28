# Omnibus — LLM Vocabulary & Mnemonic JSON Schema Guide

Use this prompt/schema at the end of a Vietnamese study session in Gemini (or any LLM) so new stages can be pasted directly into **Omnibus → Manage → Import Stage JSON** without losing existing SRS progress.

## JSON Schema

```json
{
  "course": "Northern Vietnamese Travel Vocabulary & Mnemonics",
  "learner": "TCG",
  "dialect": "Northern Vietnamese (Hanoi)",
  "last_updated": "2026-11-28T18:03:00Z",
  "stage_3": [
    {
      "id": 1,
      "english": "Too expensive",
      "vietnamese": "Đắt quá",
      "phonetic_guide": "Dat gwa",
      "mnemonic_hook": "Your visual/sound-alike association here.",
      "notes": "Usage or pronunciation note."
    }
  ],
  "additional_notes": [
    {
      "english": "Optional reference distinction",
      "vietnamese": "Example phrase",
      "phonetic_guide": "phonetic",
      "mnemonic_hook": null,
      "notes": "Reference note."
    }
  ]
}
```

## Rules
1. Use `stage_3`, `stage_4`, etc. (starting `id` at `1` inside each stage array — Omnibus keys items internally as `stage_3:1`).
2. Keep `vietnamese` in **Northern Vietnamese (Hanoi)** orthography and tone marks.
3. Put reference distinctions (without active mnemonic drills) under `additional_notes` with `"mnemonic_hook": null`.
4. To also bundle offline MP3 clips for newly added stages into the repository:
   - Update `public/data/vocab.json`
   - Run `npm run audio` (uses `edge-tts` with `vi-VN-HoaiMyNeural`)
   - Commit and push to `main` (GitHub Actions automatically rebuilds and updates the PWA).
