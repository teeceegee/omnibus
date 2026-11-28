import { analyzePhraseTones } from '../lib/tones';
import type { CardStatus } from '../types/vocab';

interface ToneBadgesProps {
  phrase: string;
  compact?: boolean;
}

export function ToneBadges({ phrase, compact = false }: ToneBadgesProps) {
  const syllables = analyzePhraseTones(phrase);

  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {syllables.map((s, idx) => (
        <span
          key={`${s.text}-${idx}`}
          className={`inline-flex items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-medium ${s.tone.badgeClass}`}
          title={`${s.tone.name} (${s.tone.englishName}) — ${s.tone.pitchLabel}`}
        >
          <svg
            viewBox="0 0 24 22"
            className="h-3.5 w-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d={s.tone.contourSvgPath} />
          </svg>
          <span className="font-semibold">{s.text}</span>
          {!compact && <span className="opacity-75 text-[11px]">{s.tone.name}</span>}
        </span>
      ))}
    </div>
  );
}

const STATUS_STYLE: Record<CardStatus, { label: string; cls: string }> = {
  new: { label: 'New', cls: 'bg-sky-500/15 text-sky-300 border-sky-500/30' },
  due: { label: 'Due', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30' },
  learning: { label: 'Learning', cls: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30' },
  mastered: { label: 'Mastered', cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30' },
};

export function CardStatusPill({ status }: { status: CardStatus }) {
  const info = STATUS_STYLE[status];
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${info.cls}`}>
      {info.label}
    </span>
  );
}
