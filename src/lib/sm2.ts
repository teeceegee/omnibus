import type { CardProgress, CardStatus, EffectiveCard, Rating } from '../types/vocab';

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * MINUTE_MS;
const MIN_EASE = 1.3;
const MASTERED_INTERVAL_DAYS = 7;

export function createInitialProgress(cardId: string, nowMs = Date.now()): CardProgress {
  return {
    cardId,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: nowMs,
    lapseCount: 0,
    lastReviewedAt: null,
    lastRating: null,
  };
}

export function rateCard(
  existing: CardProgress | undefined,
  cardId: string,
  rating: Rating,
  nowMs = Date.now(),
): CardProgress {
  const prev = existing ?? createInitialProgress(cardId, nowMs);
  let easeFactor = prev.easeFactor;
  let intervalDays = prev.intervalDays;
  let repetitions = prev.repetitions;
  let lapseCount = prev.lapseCount;
  let dueAt = nowMs;

  switch (rating) {
    case 'again': {
      repetitions = 0;
      intervalDays = 0;
      lapseCount += 1;
      easeFactor = Math.max(MIN_EASE, Number((easeFactor - 0.2).toFixed(2)));
      dueAt = nowMs + 10 * MINUTE_MS;
      break;
    }
    case 'hard': {
      if (repetitions === 0) {
        intervalDays = 0.5; // 12 hours
      } else {
        intervalDays = Math.max(1, Math.round(intervalDays * 1.2));
      }
      repetitions = Math.max(1, repetitions);
      easeFactor = Math.max(MIN_EASE, Number((easeFactor - 0.15).toFixed(2)));
      dueAt = nowMs + Math.round(intervalDays * DAY_MS);
      break;
    }
    case 'good': {
      if (repetitions === 0) {
        intervalDays = 1;
      } else if (repetitions === 1) {
        intervalDays = 4;
      } else {
        intervalDays = Math.max(2, Math.round(intervalDays * easeFactor));
      }
      repetitions += 1;
      dueAt = nowMs + intervalDays * DAY_MS;
      break;
    }
    case 'easy': {
      if (repetitions === 0) {
        intervalDays = 4;
      } else if (repetitions === 1) {
        intervalDays = 7;
      } else {
        intervalDays = Math.max(4, Math.round(intervalDays * easeFactor * 1.3));
      }
      repetitions += 1;
      easeFactor = Number((easeFactor + 0.15).toFixed(2));
      dueAt = nowMs + intervalDays * DAY_MS;
      break;
    }
  }

  return {
    cardId,
    easeFactor,
    intervalDays,
    repetitions,
    dueAt,
    lapseCount,
    lastReviewedAt: nowMs,
    lastRating: rating,
  };
}

export function formatIntervalMs(deltaMs: number): string {
  const minutes = Math.max(1, Math.round(deltaMs / MINUTE_MS));
  if (minutes < 60) {
    return `${minutes}m`;
  }
  const hours = Math.round(deltaMs / (60 * MINUTE_MS));
  if (hours < 24) {
    return `${hours}h`;
  }
  const days = Math.round(deltaMs / DAY_MS);
  if (days < 30) {
    return `${days}d`;
  }
  const months = Math.round(days / 30);
  return `${months}mo`;
}

export function previewIntervals(
  progress: CardProgress | undefined,
  cardId: string,
  nowMs = Date.now(),
): Record<Rating, string> {
  const ratings: Rating[] = ['again', 'hard', 'good', 'easy'];
  return ratings.reduce(
    (acc, rating) => {
      const next = rateCard(progress, cardId, rating, nowMs);
      acc[rating] = formatIntervalMs(next.dueAt - nowMs);
      return acc;
    },
    {} as Record<Rating, string>,
  );
}

export function getCardStatus(progress: CardProgress | undefined, nowMs = Date.now()): CardStatus {
  if (!progress || progress.lastReviewedAt === null) {
    return 'new';
  }
  if (progress.dueAt <= nowMs) {
    return 'due';
  }
  if (progress.intervalDays >= MASTERED_INTERVAL_DAYS && progress.repetitions >= 2) {
    return 'mastered';
  }
  return 'learning';
}

export function sortStudyQueue(cards: EffectiveCard[], nowMs = Date.now()): EffectiveCard[] {
  const due: EffectiveCard[] = [];
  const fresh: EffectiveCard[] = [];
  const upcoming: EffectiveCard[] = [];

  for (const card of cards) {
    const status = getCardStatus(card.progress, nowMs);
    if (status === 'due') {
      due.push(card);
    } else if (status === 'new') {
      fresh.push(card);
    } else {
      upcoming.push(card);
    }
  }

  due.sort((a, b) => (a.progress?.dueAt ?? 0) - (b.progress?.dueAt ?? 0));

  const byStageThenId = (a: EffectiveCard, b: EffectiveCard) => {
    const stageA = a.stageNumber ?? 9999;
    const stageB = b.stageNumber ?? 9999;
    if (stageA !== stageB) {
      return stageA - stageB;
    }
    return String(a.localId).localeCompare(String(b.localId), undefined, { numeric: true });
  };

  fresh.sort(byStageThenId);
  upcoming.sort((a, b) => (a.progress?.dueAt ?? 0) - (b.progress?.dueAt ?? 0));

  return [...due, ...fresh, ...upcoming];
}
