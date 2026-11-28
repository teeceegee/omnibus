# Agent Workspace Guide: Omnibus (Northern Vietnamese PWA)

This document serves as the operational reference and codebase guide for AI agents working on the **Omnibus** repository.

---

## 1. Project Overview

**Omnibus** is an offline-first Progressive Web App (PWA) designed for quick, one-handed mobile practice of **Northern Vietnamese (Hanoi)** travel vocabulary and mnemonic associations.

* **Live Production URL**: https://teeceegee.github.io/omnibus/
* **GitHub Repository**: https://github.com/teeceegee/omnibus
* **Zero Backend / Offline-First**: All vocabulary, spaced-repetition schedules (SM-2), custom mnemonic overrides, and pre-generated Hanoi MP3 audio clips are persisted locally via IndexedDB (Dexie.js) and precached by a Workbox Service Worker.
* **Native Schema Compatibility**: Directly consumes the course JSON format (`stage_1`, `stage_2`, … `stage_N`, and `additional_notes`) so new stages from future study sessions can be pasted straight into the phone app without losing review progress.

---

## 2. Technical Details & Developer Commands

### Tech Stack
* **Frontend**: React 19, TypeScript (~6.0), Vite 8, Tailwind CSS v4, `lucide-react`
* **Local Database**: Dexie.js (`dexie`, `dexie-react-hooks`)
* **PWA & Caching**: `vite-plugin-pwa` (Workbox `generateSW`, precaching `.js`, `.css`, `.html`, `.png`, `.json`, `.mp3`)
* **Audio Pipeline**: `scripts/generate_audio.py` using `edge-tts` (`vi-VN-HoaiMyNeural`, Northern Hanoi voice) + iOS Safari-safe single HTML5 `<audio>` player with `speechSynthesis` (`vi-VN`) fallback
* **Testing & Linting**: Vitest (`vitest run`) & Oxlint (`oxlint`)

### Directory Structure
* `public/data/vocab.json` — Seed vocabulary dataset (`stage_1`, `stage_2`, `additional_notes`).
* `public/audio/` — Pre-generated Northern Vietnamese MP3 pronunciation clips (`stage_1-1.mp3`, `note-hoa-don.mp3`, etc.).
* `scripts/` — Python helpers for Hanoi TTS audio generation (`generate_audio.py`) and PNG icon generation (`generate_icons.py`).
* `src/types/vocab.ts` — Domain types for raw course JSON, cards, SM-2 progress, overrides, and backups.
* `src/lib/` — Vietnamese tone/diacritic analyzer (`tones.ts`), SM-2 scheduler (`sm2.ts`), JSON importer/validator (`importer.ts`), iOS-safe audio player (`audio.ts`), and Vitest unit tests (`__tests__/`).
* `src/db/database.ts` — Dexie database schema, non-destructive seed/stage merge, review recording, and backup export/import.
* `src/components/` — Mobile-first UI views (`StudyHome`, `FlashcardSession`, `QuizSession`, `ListeningSession`, `DeckBrowser`, `CardEditModal`, `ToneGuide`, `ManageView`, `ToneBadges`, `AudioControls`).
* `llm_vocab_instructions.md` — Schema reference for generating future `stage_N` JSON payloads.

### Developer Verification Commands
* **Run Unit Tests**:
  ```sh
  npm test
  ```
* **Lint**:
  ```sh
  npm run lint
  ```
* **Type-check & Build**:
  ```sh
  npm run build
  ```
* **Regenerate Hanoi Audio Clips** (after updating `public/data/vocab.json`):
  ```sh
  npm run audio
  ```

---

## 3. Confluence & Jira Cross-References

* **Atlassian Site**: `https://echopost.atlassian.net`
* **Confluence (`TCG` Space)**:
  * **[Omnibus — Northern Vietnamese Vocabulary & Mnemonics PWA Guide](https://echopost.atlassian.net/wiki/spaces/~71202051b19675b2e64a71ac2b1d79eb01b1f7/pages/41844738/Omnibus+Northern+Vietnamese+Vocabulary+Mnemonics+PWA+Guide)** (Page ID: `41844738`, Live Document)
* **Jira (`EVD` Project — see [JIRA_TICKETS.md](JIRA_TICKETS.md))**:
  * **[EVD-351](https://echopost.atlassian.net/browse/EVD-351)** (`Done`): Build and deploy Omnibus Northern Vietnamese vocabulary and mnemonics PWA.

---

## 4. Activity & Discovery Log

* **2026-11-28**:
  * Scaffolded **Omnibus** PWA in `Languages/Vietnamese` using React 19, TypeScript, Vite 8, Tailwind CSS v4, Dexie.js, and `vite-plugin-pwa`.
  * Seeded `public/data/vocab.json` with Stage 1 (8 phrases), Stage 2 (6 phrases), and `additional_notes` (2 reference entries) in Northern Vietnamese (Hanoi).
  * Generated 16 offline Hanoi pronunciation MP3 clips via `edge-tts` (`vi-VN-HoaiMyNeural`) and generated PWA PNG icons (`192x192`, `512x512`, `180x180` Apple touch icon, `64x64` favicon).
  * Implemented Vietnamese diacritic & 6-tone parser, SM-2 spaced-repetition engine, non-destructive stage JSON importer, Flashcards (with progressive Peek Mnemonic / Peek Phonetic hints), Mnemonic Quiz, Listening Drill (with `0.75×` slow mode), Deck Browser/Editor, Northern 6-Tone Guide, and full JSON Backup/Restore.
  * Verified all 10 Vitest unit tests, `oxlint` (0 errors), `tsc -b && vite build` (29 precache entries), and local `vite preview`.
  * Deployed to GitHub Pages (`https://teeceegee.github.io/omnibus/`) via GitHub Actions and verified HTTP 200 on app shell, manifest, `vocab.json`, and MP3 audio.
  * Created Jira ticket [EVD-351](https://echopost.atlassian.net/browse/EVD-351) (`Done`) and Confluence Live Document (`41844738`).
