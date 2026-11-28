export type Rating = 'again' | 'hard' | 'good' | 'easy';

export type StudyDirection = 'en-to-vi' | 'vi-to-en' | 'mixed';

export type QuizDirection = 'hook-to-vi' | 'en-to-vi' | 'vi-to-en';

export type CardStatus = 'new' | 'due' | 'learning' | 'mastered';

export type ToneKey = 'ngang' | 'huyen' | 'sac' | 'hoi' | 'nga' | 'nang';

export interface RawStageItem {
  id: number;
  english: string;
  vietnamese: string;
  phonetic_guide: string;
  mnemonic_hook: string | null;
  notes?: string;
}

export interface RawAdditionalNote {
  english: string;
  vietnamese: string;
  phonetic_guide: string;
  mnemonic_hook: string | null;
  notes?: string;
}

export interface RawCourseJSON {
  course?: string;
  learner?: string;
  dialect?: string;
  last_updated?: string;
  additional_notes?: RawAdditionalNote[];
  [key: string]: unknown;
}

export interface CourseMeta {
  course: string;
  learner: string;
  dialect: string;
  lastUpdated: string;
}

export interface VocabCard {
  id: string;
  stageKey: string;
  stageNumber: number | null;
  stageLabel: string;
  localId: number | string;
  english: string;
  vietnamese: string;
  phoneticGuide: string;
  mnemonicHook: string | null;
  notes: string;
  audioPath: string;
  isReference: boolean;
  source: 'seed' | 'imported' | 'custom';
}

export interface CardProgress {
  cardId: string;
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  dueAt: number;
  lapseCount: number;
  lastReviewedAt: number | null;
  lastRating: Rating | null;
}

export interface CardOverride {
  cardId: string;
  mnemonicHook?: string | null;
  phoneticGuide?: string;
  notes?: string;
  promotedToActive?: boolean;
  updatedAt: number;
}

export interface EffectiveCard extends VocabCard {
  progress?: CardProgress;
  override?: CardOverride;
  isPromoted: boolean;
  hasOverride: boolean;
}

export interface AppSettings {
  direction: StudyDirection;
  autoPlayAudio: boolean;
  playbackRate: 1 | 0.75;
  selectedStage: string;
}

export interface StudyStats {
  reviewsToday: number;
  lastReviewDate: string;
  streakDays: number;
  totalReviews: number;
}

export interface OmnibusBackup {
  version: number;
  exportedAt: string;
  courseMeta: CourseMeta;
  cards: VocabCard[];
  progress: CardProgress[];
  overrides: CardOverride[];
  settings: AppSettings;
  stats: StudyStats;
}
