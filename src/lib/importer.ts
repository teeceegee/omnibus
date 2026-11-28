import type {
  CourseMeta,
  OmnibusBackup,
  RawAdditionalNote,
  RawCourseJSON,
  RawStageItem,
  VocabCard,
} from '../types/vocab';
import { stripDiacritics } from './tones';

export interface ParsedCourseResult {
  meta: CourseMeta;
  cards: VocabCard[];
  stageKeys: string[];
}

export function slugifyVietnamese(text: string): string {
  const ascii = stripDiacritics(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return ascii || 'item';
}

function assertStageItem(item: unknown, stageKey: string, idx: number): asserts item is RawStageItem {
  if (!item || typeof item !== 'object') {
    throw new Error(`${stageKey}[${idx}] must be an object.`);
  }
  const obj = item as Record<string, unknown>;
  if (typeof obj.id !== 'number' && typeof obj.id !== 'string') {
    throw new Error(`${stageKey}[${idx}] is missing a valid "id".`);
  }
  if (typeof obj.english !== 'string' || !obj.english.trim()) {
    throw new Error(`${stageKey}[${idx}] is missing "english".`);
  }
  if (typeof obj.vietnamese !== 'string' || !obj.vietnamese.trim()) {
    throw new Error(`${stageKey}[${idx}] is missing "vietnamese".`);
  }
}

function assertAdditionalNote(item: unknown, idx: number): asserts item is RawAdditionalNote {
  if (!item || typeof item !== 'object') {
    throw new Error(`additional_notes[${idx}] must be an object.`);
  }
  const obj = item as Record<string, unknown>;
  if (typeof obj.english !== 'string' || !obj.english.trim()) {
    throw new Error(`additional_notes[${idx}] is missing "english".`);
  }
  if (typeof obj.vietnamese !== 'string' || !obj.vietnamese.trim()) {
    throw new Error(`additional_notes[${idx}] is missing "vietnamese".`);
  }
}

export function parseCourseJSON(
  raw: unknown,
  source: 'seed' | 'imported' | 'custom' = 'imported',
): ParsedCourseResult {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('Course payload must be a JSON object.');
  }

  const data = raw as RawCourseJSON;

  const stageKeys = Object.keys(data)
    .filter((key) => /^stage_\d+$/.test(key))
    .sort((a, b) => Number(a.split('_')[1]) - Number(b.split('_')[1]));

  const hasNotes = Array.isArray(data.additional_notes) && data.additional_notes.length > 0;
  if (stageKeys.length === 0 && !hasNotes) {
    throw new Error('No stage_N arrays (e.g. "stage_1", "stage_2") or "additional_notes" found in JSON.');
  }

  const meta: CourseMeta = {
    course: typeof data.course === 'string' && data.course.trim()
      ? data.course.trim()
      : 'Northern Vietnamese Travel Vocabulary & Mnemonics',
    learner: typeof data.learner === 'string' && data.learner.trim() ? data.learner.trim() : 'TCG',
    dialect: typeof data.dialect === 'string' && data.dialect.trim()
      ? data.dialect.trim()
      : 'Northern Vietnamese (Hanoi)',
    lastUpdated: typeof data.last_updated === 'string' && data.last_updated.trim()
      ? data.last_updated.trim()
      : new Date().toISOString(),
  };

  const cards: VocabCard[] = [];
  const seenIds = new Set<string>();

  for (const stageKey of stageKeys) {
    const stageNumber = Number(stageKey.split('_')[1]);
    const list = data[stageKey];
    if (!Array.isArray(list)) {
      throw new Error(`"${stageKey}" must be an array.`);
    }

    list.forEach((rawItem, idx) => {
      assertStageItem(rawItem, stageKey, idx);
      const id = `${stageKey}:${rawItem.id}`;
      if (seenIds.has(id)) {
        throw new Error(`Duplicate card ID "${id}" in ${stageKey}.`);
      }
      seenIds.add(id);

      cards.push({
        id,
        stageKey,
        stageNumber,
        stageLabel: `Stage ${stageNumber}`,
        localId: rawItem.id,
        english: rawItem.english.trim(),
        vietnamese: rawItem.vietnamese.trim(),
        phoneticGuide: typeof rawItem.phonetic_guide === 'string' ? rawItem.phonetic_guide.trim() : '',
        mnemonicHook: typeof rawItem.mnemonic_hook === 'string' ? rawItem.mnemonic_hook.trim() : null,
        notes: typeof rawItem.notes === 'string' ? rawItem.notes.trim() : '',
        audioPath: `audio/stage_${stageNumber}-${rawItem.id}.mp3`,
        isReference: false,
        source,
      });
    });
  }

  if (Array.isArray(data.additional_notes)) {
    data.additional_notes.forEach((rawNote, idx) => {
      assertAdditionalNote(rawNote, idx);
      const slug = slugifyVietnamese(rawNote.vietnamese);
      const id = `note:${slug}`;
      if (seenIds.has(id)) {
        return;
      }
      seenIds.add(id);

      cards.push({
        id,
        stageKey: 'additional_notes',
        stageNumber: null,
        stageLabel: 'Reference',
        localId: slug,
        english: rawNote.english.trim(),
        vietnamese: rawNote.vietnamese.trim(),
        phoneticGuide: typeof rawNote.phonetic_guide === 'string' ? rawNote.phonetic_guide.trim() : '',
        mnemonicHook: typeof rawNote.mnemonic_hook === 'string' ? rawNote.mnemonic_hook.trim() : null,
        notes: typeof rawNote.notes === 'string' ? rawNote.notes.trim() : '',
        audioPath: `audio/note-${slug}.mp3`,
        isReference: true,
        source,
      });
    });
  }

  return { meta, cards, stageKeys };
}

export function validateBackupJSON(raw: unknown): OmnibusBackup {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Backup file must be a JSON object.');
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.version !== 'number' || !Array.isArray(obj.cards) || !Array.isArray(obj.progress)) {
    throw new Error('Invalid Omnibus backup format.');
  }
  return raw as OmnibusBackup;
}
