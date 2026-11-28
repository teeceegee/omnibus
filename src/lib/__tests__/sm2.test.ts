import { describe, expect, it } from 'vitest';
import { createInitialProgress, getCardStatus, previewIntervals, rateCard, sortStudyQueue } from '../sm2';
import type { EffectiveCard } from '../../types/vocab';

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = Date.UTC(2026, 10, 28, 12, 0, 0);

describe('SM-2 spaced repetition engine', () => {
  it('handles initial rating transitions cleanly', () => {
    const init = createInitialProgress('stage_1:1', NOW);

    const good1 = rateCard(init, 'stage_1:1', 'good', NOW);
    expect(good1.repetitions).toBe(1);
    expect(good1.intervalDays).toBe(1);
    expect(good1.dueAt).toBe(NOW + DAY_MS);

    const good2 = rateCard(good1, 'stage_1:1', 'good', NOW + DAY_MS);
    expect(good2.repetitions).toBe(2);
    expect(good2.intervalDays).toBe(4);

    const easy = rateCard(init, 'stage_1:1', 'easy', NOW);
    expect(easy.intervalDays).toBe(4);
    expect(easy.easeFactor).toBe(2.65);
  });

  it('resets repetitions on Again and enforces easeFactor floor of 1.3', () => {
    let progress = createInitialProgress('stage_1:2', NOW);
    progress = rateCard(progress, 'stage_1:2', 'good', NOW);
    progress = rateCard(progress, 'stage_1:2', 'good', NOW);

    for (let i = 0; i < 10; i++) {
      progress = rateCard(progress, 'stage_1:2', 'again', NOW);
    }

    expect(progress.repetitions).toBe(0);
    expect(progress.intervalDays).toBe(0);
    expect(progress.lapseCount).toBe(10);
    expect(progress.easeFactor).toBe(1.3);
    expect(progress.dueAt).toBe(NOW + 10 * 60 * 1000);
  });

  it('produces readable interval previews', () => {
    const previews = previewIntervals(undefined, 'stage_1:1', NOW);
    expect(previews).toEqual({
      again: '10m',
      hard: '12h',
      good: '1d',
      easy: '4d',
    });
  });

  it('computes card status and prioritizes due cards ahead of new cards', () => {
    const makeCard = (id: string, stageNumber: number, localId: number, progress?: ReturnType<typeof createInitialProgress>): EffectiveCard => ({
      id,
      stageKey: `stage_${stageNumber}`,
      stageNumber,
      stageLabel: `Stage ${stageNumber}`,
      localId,
      english: id,
      vietnamese: id,
      phoneticGuide: '',
      mnemonicHook: null,
      notes: '',
      audioPath: `audio/stage_${stageNumber}-${localId}.mp3`,
      isReference: false,
      source: 'seed',
      progress,
      isPromoted: false,
      hasOverride: false,
    });

    const dueProgress = rateCard(undefined, 'stage_2:1', 'good', NOW - 2 * DAY_MS);
    expect(getCardStatus(dueProgress, NOW)).toBe('due');

    const masteredProgress = {
      ...rateCard(rateCard(undefined, 'stage_1:2', 'easy', NOW - 10 * DAY_MS), 'stage_1:2', 'easy', NOW - 6 * DAY_MS),
      dueAt: NOW + 10 * DAY_MS,
    };
    expect(getCardStatus(masteredProgress, NOW)).toBe('mastered');

    const queue = sortStudyQueue(
      [
        makeCard('stage_1:2', 1, 2, masteredProgress),
        makeCard('stage_1:1', 1, 1, undefined),
        makeCard('stage_2:1', 2, 1, dueProgress),
      ],
      NOW,
    );

    expect(queue.map((c) => c.id)).toEqual(['stage_2:1', 'stage_1:1', 'stage_1:2']);
  });
});
