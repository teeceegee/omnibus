import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { parseCourseJSON, slugifyVietnamese } from '../importer';

const vocabPath = path.resolve(__dirname, '../../../public/data/vocab.json');
const seedRaw = JSON.parse(fs.readFileSync(vocabPath, 'utf-8')) as unknown;

describe('Course JSON importer', () => {
  it('parses the seed Northern Vietnamese JSON with composite stage IDs and reference notes', () => {
    const result = parseCourseJSON(seedRaw, 'seed');

    expect(result.meta.dialect).toBe('Northern Vietnamese (Hanoi)');
    expect(result.stageKeys).toEqual(['stage_1', 'stage_2']);

    const stage1 = result.cards.filter((c) => c.stageKey === 'stage_1');
    const stage2 = result.cards.filter((c) => c.stageKey === 'stage_2');
    const notes = result.cards.filter((c) => c.isReference);

    expect(stage1).toHaveLength(8);
    expect(stage2).toHaveLength(6);
    expect(notes).toHaveLength(2);

    // Ensure id: 1 in stage_1 and id: 1 in stage_2 do not collide
    expect(stage1[0].id).toBe('stage_1:1');
    expect(stage2[0].id).toBe('stage_2:1');
    expect(stage1[0].audioPath).toBe('audio/stage_1-1.mp3');
    expect(stage2[0].audioPath).toBe('audio/stage_2-1.mp3');

    // Reference notes slugs match audio filenames
    expect(notes.map((n) => n.id)).toEqual(['note:hoa-don', 'note:ca-phe-sua-da']);
    expect(notes.map((n) => n.audioPath)).toEqual([
      'audio/note-hoa-don.mp3',
      'audio/note-ca-phe-sua-da.mp3',
    ]);
  });

  it('supports future stage_3+ payloads dynamically', () => {
    const payload = {
      course: 'Northern Vietnamese Travel Vocabulary & Mnemonics',
      stage_3: [
        {
          id: 1,
          english: 'Too expensive',
          vietnamese: 'Đắt quá',
          phonetic_guide: 'Dat gwa',
          mnemonic_hook: "That's a 'Dat' expensive guano!",
          notes: 'Useful at markets.',
        },
      ],
    };

    const parsed = parseCourseJSON(payload, 'imported');
    expect(parsed.stageKeys).toEqual(['stage_3']);
    expect(parsed.cards[0].id).toBe('stage_3:1');
    expect(parsed.cards[0].stageLabel).toBe('Stage 3');
  });

  it('slugifies Vietnamese consistently with Python audio script', () => {
    expect(slugifyVietnamese('Hóa đơn')).toBe('hoa-don');
    expect(slugifyVietnamese('Cà phê sữa đá')).toBe('ca-phe-sua-da');
  });
});
