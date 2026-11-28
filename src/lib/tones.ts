import type { ToneKey } from '../types/vocab';

export interface ToneInfo {
  key: ToneKey;
  name: string;
  englishName: string;
  pitchLabel: string;
  markName: string;
  contourSvgPath: string;
  badgeClass: string;
  accentColor: string;
  northernTip: string;
  exampleMark: string;
}

export interface AnalyzedSyllable {
  text: string;
  cleanText: string;
  tone: ToneInfo;
}

export const NORTHERN_TONE_GUIDE: Record<ToneKey, ToneInfo> = {
  ngang: {
    key: 'ngang',
    name: 'Ngang',
    englishName: 'Level',
    pitchLabel: 'Mid-high flat',
    markName: 'Unmarked',
    contourSvgPath: 'M 2 10 L 22 10',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
    accentColor: '#38bdf8',
    northernTip: 'Steady mid-high pitch, relaxed and level from start to finish (e.g. không, đen, ngon).',
    exampleMark: 'ma',
  },
  huyen: {
    key: 'huyen',
    name: 'Huyền',
    englishName: 'Falling',
    pitchLabel: 'Low gentle fall',
    markName: 'Grave (`)',
    contourSvgPath: 'M 2 9 Q 12 13 22 17',
    badgeClass: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
    accentColor: '#818cf8',
    northernTip: 'Starts low and drops softly with a slightly breathy voice (e.g. chào, cà, tiền).',
    exampleMark: 'mà',
  },
  sac: {
    key: 'sac',
    name: 'Sắc',
    englishName: 'Rising',
    pitchLabel: 'Sharp high rise',
    markName: 'Acute (´)',
    contourSvgPath: 'M 2 14 Q 12 10 22 3',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
    accentColor: '#fbbf24',
    northernTip: 'Rises briskly from mid to high pitch; clipped short on final -c/-t/-p/-ch (e.g. nước, đá, tính).',
    exampleMark: 'má',
  },
  hoi: {
    key: 'hoi',
    name: 'Hỏi',
    englishName: 'Dipping',
    pitchLabel: 'Low dip',
    markName: 'Hook ( ̉ )',
    contourSvgPath: 'M 2 10 Q 11 19 22 12',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
    accentColor: '#34d399',
    northernTip: 'In Hanoi, drops low and relaxes (often without rising much at the end) — distinct from ngã (e.g. cảm).',
    exampleMark: 'mả',
  },
  nga: {
    key: 'nga',
    name: 'Ngã',
    englishName: 'Creaky rising',
    pitchLabel: 'Break + sharp rise',
    markName: 'Tilde (~)',
    contourSvgPath: 'M 2 11 Q 8 15 11 12 L 13 15 Q 17 8 22 3',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
    accentColor: '#fb7185',
    northernTip: 'Signature Hanoi tone: brief glottal catch (tiny throat stop) mid-vowel, then jumps high (e.g. lỗi, sữa).',
    exampleMark: 'mã',
  },
  nang: {
    key: 'nang',
    name: 'Nặng',
    englishName: 'Heavy',
    pitchLabel: 'Short low drop',
    markName: 'Dot below ( ̣ )',
    contourSvgPath: 'M 2 13 Q 10 17 16 19',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
    accentColor: '#c084fc',
    northernTip: 'Very short, low, abrupt stop at the bottom of your voice (e.g. tạm, biệt, bạn).',
    exampleMark: 'mạ',
  },
};

export const TONE_ORDER: ToneKey[] = ['ngang', 'huyen', 'sac', 'hoi', 'nga', 'nang'];

const COMBINING_TONE_MARKS: Array<{ mark: string; tone: ToneKey }> = [
  { mark: '\u0300', tone: 'huyen' },
  { mark: '\u0301', tone: 'sac' },
  { mark: '\u0309', tone: 'hoi' },
  { mark: '\u0303', tone: 'nga' },
  { mark: '\u0323', tone: 'nang' },
];

export function stripDiacritics(input: string): string {
  return input
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function detectSyllableTone(syllable: string): ToneKey {
  const nfd = syllable.normalize('NFD');
  for (const { mark, tone } of COMBINING_TONE_MARKS) {
    if (nfd.includes(mark)) {
      return tone;
    }
  }
  return 'ngang';
}

export function analyzePhraseTones(phrase: string): AnalyzedSyllable[] {
  const tokens = phrase
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  return tokens.map((rawToken) => {
    const cleanText = rawToken.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');
    const toneKey = detectSyllableTone(cleanText || rawToken);
    return {
      text: rawToken,
      cleanText: cleanText || rawToken,
      tone: NORTHERN_TONE_GUIDE[toneKey],
    };
  });
}
