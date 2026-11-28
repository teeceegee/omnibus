import Dexie, { type Table } from 'dexie';
import type {
  AppSettings,
  CardOverride,
  CardProgress,
  CourseMeta,
  EffectiveCard,
  OmnibusBackup,
  Rating,
  StudyStats,
  VocabCard,
} from '../types/vocab';
import { parseCourseJSON, validateBackupJSON } from '../lib/importer';
import { createInitialProgress, rateCard } from '../lib/sm2';

interface MetaRecord {
  key: string;
  value: unknown;
}

class OmnibusDB extends Dexie {
  cards!: Table<VocabCard, string>;
  progress!: Table<CardProgress, string>;
  overrides!: Table<CardOverride, string>;
  meta!: Table<MetaRecord, string>;

  constructor() {
    super('OmnibusVietnameseDB');
    this.version(1).stores({
      cards: 'id, stageKey, stageNumber, isReference',
      progress: 'cardId, dueAt',
      overrides: 'cardId',
      meta: 'key',
    });
  }
}

export const db = new OmnibusDB();

export const DEFAULT_SETTINGS: AppSettings = {
  direction: 'en-to-vi',
  autoPlayAudio: true,
  playbackRate: 1,
  selectedStage: 'all',
};

export const DEFAULT_COURSE_META: CourseMeta = {
  course: 'Northern Vietnamese Travel Vocabulary & Mnemonics',
  learner: 'TCG',
  dialect: 'Northern Vietnamese (Hanoi)',
  lastUpdated: '2026-11-28T18:03:00Z',
};

function todayKey(nowMs = Date.now()): string {
  return new Date(nowMs).toISOString().slice(0, 10);
}

function yesterdayKey(nowMs = Date.now()): string {
  return new Date(nowMs - 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function createDefaultStats(nowMs = Date.now()): StudyStats {
  return {
    reviewsToday: 0,
    lastReviewDate: todayKey(nowMs),
    streakDays: 0,
    totalReviews: 0,
  };
}

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const row = await db.meta.get(key);
  return row ? (row.value as T) : fallback;
}

export async function setMeta<T>(key: string, value: T): Promise<void> {
  await db.meta.put({ key, value });
}

export async function initializeDatabase(): Promise<void> {
  const existingSettings = await db.meta.get('settings');
  if (!existingSettings) {
    await setMeta('settings', DEFAULT_SETTINGS);
  }
  const existingStats = await db.meta.get('stats');
  if (!existingStats) {
    await setMeta('stats', createDefaultStats());
  }

  try {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const response = await fetch(`${baseUrl}data/vocab.json`);
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const rawJson: unknown = await response.json();
    const parsed = parseCourseJSON(rawJson, 'seed');

    await db.transaction('rw', db.cards, db.meta, async () => {
      for (const card of parsed.cards) {
        const existing = await db.cards.get(card.id);
        if (!existing || existing.source === 'seed') {
          await db.cards.put(card);
        }
      }
      const existingCourseMeta = await db.meta.get('courseMeta');
      if (!existingCourseMeta) {
        await setMeta('courseMeta', parsed.meta);
      }
    });
  } catch (err) {
    const count = await db.cards.count();
    if (count === 0) {
      throw err;
    }
  }
}

export interface MergeResult {
  added: number;
  updated: number;
  stagesFound: string[];
  totalParsed: number;
}

export async function importCourseMerge(rawJson: unknown): Promise<MergeResult> {
  const parsed = parseCourseJSON(rawJson, 'imported');
  let added = 0;
  let updated = 0;

  await db.transaction('rw', db.cards, db.meta, async () => {
    for (const card of parsed.cards) {
      const existing = await db.cards.get(card.id);
      if (existing) {
        updated += 1;
      } else {
        added += 1;
      }
      await db.cards.put(card);
    }
    await setMeta('courseMeta', parsed.meta);
  });

  return {
    added,
    updated,
    stagesFound: parsed.stageKeys,
    totalParsed: parsed.cards.length,
  };
}

export async function recordReview(cardId: string, rating: Rating, nowMs = Date.now()): Promise<CardProgress> {
  return db.transaction('rw', db.progress, db.meta, async () => {
    const existing = await db.progress.get(cardId);
    const nextProgress = rateCard(existing ?? createInitialProgress(cardId, nowMs), cardId, rating, nowMs);
    await db.progress.put(nextProgress);

    const today = todayKey(nowMs);
    const yesterday = yesterdayKey(nowMs);
    const stats = await getMeta<StudyStats>('stats', createDefaultStats(nowMs));

    let nextStreak = stats.streakDays;
    let reviewsToday = stats.reviewsToday;

    if (stats.lastReviewDate === today) {
      reviewsToday += 1;
      if (nextStreak === 0) {
        nextStreak = 1;
      }
    } else if (stats.lastReviewDate === yesterday && stats.reviewsToday > 0) {
      reviewsToday = 1;
      nextStreak = Math.max(1, stats.streakDays + 1);
    } else {
      reviewsToday = 1;
      nextStreak = 1;
    }

    await setMeta<StudyStats>('stats', {
      reviewsToday,
      lastReviewDate: today,
      streakDays: nextStreak,
      totalReviews: stats.totalReviews + 1,
    });

    return nextProgress;
  });
}

export async function saveCardOverride(
  cardId: string,
  patch: Partial<Omit<CardOverride, 'cardId' | 'updatedAt'>>,
): Promise<void> {
  const existing = await db.overrides.get(cardId);
  const next: CardOverride = {
    cardId,
    mnemonicHook: patch.mnemonicHook !== undefined ? patch.mnemonicHook : existing?.mnemonicHook,
    phoneticGuide: patch.phoneticGuide !== undefined ? patch.phoneticGuide : existing?.phoneticGuide,
    notes: patch.notes !== undefined ? patch.notes : existing?.notes,
    promotedToActive:
      patch.promotedToActive !== undefined ? patch.promotedToActive : existing?.promotedToActive,
    updatedAt: Date.now(),
  };
  await db.overrides.put(next);
}

export async function clearCardOverride(cardId: string): Promise<void> {
  await db.overrides.delete(cardId);
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
  const current = await getMeta<AppSettings>('settings', DEFAULT_SETTINGS);
  const next = { ...current, ...patch };
  await setMeta('settings', next);
  return next;
}

export async function resetAllProgress(): Promise<void> {
  await db.transaction('rw', db.progress, db.meta, async () => {
    await db.progress.clear();
    await setMeta('stats', createDefaultStats());
  });
}

export async function exportFullBackup(): Promise<OmnibusBackup> {
  const [courseMeta, cards, progress, overrides, settings, stats] = await Promise.all([
    getMeta<CourseMeta>('courseMeta', DEFAULT_COURSE_META),
    db.cards.toArray(),
    db.progress.toArray(),
    db.overrides.toArray(),
    getMeta<AppSettings>('settings', DEFAULT_SETTINGS),
    getMeta<StudyStats>('stats', createDefaultStats()),
  ]);

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    courseMeta,
    cards,
    progress,
    overrides,
    settings,
    stats,
  };
}

export async function importFullBackup(raw: unknown): Promise<void> {
  const backup = validateBackupJSON(raw);
  await db.transaction('rw', db.cards, db.progress, db.overrides, db.meta, async () => {
    await db.cards.clear();
    await db.progress.clear();
    await db.overrides.clear();
    if (backup.cards.length > 0) await db.cards.bulkPut(backup.cards);
    if (backup.progress.length > 0) await db.progress.bulkPut(backup.progress);
    if (Array.isArray(backup.overrides) && backup.overrides.length > 0) {
      await db.overrides.bulkPut(backup.overrides);
    }
    if (backup.courseMeta) await setMeta('courseMeta', backup.courseMeta);
    if (backup.settings) await setMeta('settings', backup.settings);
    if (backup.stats) await setMeta('stats', backup.stats);
  });
}

export function buildEffectiveCards(
  cards: VocabCard[],
  progressRows: CardProgress[],
  overrideRows: CardOverride[],
): EffectiveCard[] {
  const progressMap = new Map(progressRows.map((p) => [p.cardId, p]));
  const overrideMap = new Map(overrideRows.map((o) => [o.cardId, o]));

  return cards.map((card) => {
    const override = overrideMap.get(card.id);
    const progress = progressMap.get(card.id);
    const isPromoted = Boolean(override?.promotedToActive);

    return {
      ...card,
      mnemonicHook: override && override.mnemonicHook !== undefined ? override.mnemonicHook : card.mnemonicHook,
      phoneticGuide: override && override.phoneticGuide !== undefined ? override.phoneticGuide : card.phoneticGuide,
      notes: override && override.notes !== undefined ? override.notes : card.notes,
      progress,
      override,
      isPromoted,
      hasOverride: Boolean(override),
    };
  });
}
