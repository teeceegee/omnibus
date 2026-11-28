import { Flame, Headphones, HelpCircle, Layers, Play } from 'lucide-react';
import { getCardStatus } from '../lib/sm2';
import type {
  AppSettings,
  CourseMeta,
  EffectiveCard,
  QuizDirection,
  StudyDirection,
  StudyStats,
} from '../types/vocab';

interface StudyHomeProps {
  courseMeta: CourseMeta;
  activeCards: EffectiveCard[];
  stageOptions: Array<{ key: string; label: string; count: number }>;
  settings: AppSettings;
  stats: StudyStats;
  quizDirection: QuizDirection;
  onChangeStage: (stageKey: string) => void;
  onChangeDirection: (direction: StudyDirection) => void;
  onChangeQuizDirection: (direction: QuizDirection) => void;
  onStartFlashcards: () => void;
  onStartQuiz: () => void;
  onStartListening: () => void;
}

export function StudyHome({
  courseMeta,
  activeCards,
  stageOptions,
  settings,
  stats,
  quizDirection,
  onChangeStage,
  onChangeDirection,
  onChangeQuizDirection,
  onStartFlashcards,
  onStartQuiz,
  onStartListening,
}: StudyHomeProps) {
  const now = Date.now();
  const filteredCards =
    settings.selectedStage === 'all'
      ? activeCards
      : activeCards.filter((c) => c.stageKey === settings.selectedStage);

  let dueCount = 0;
  let newCount = 0;
  let learningCount = 0;
  let masteredCount = 0;

  for (const card of filteredCards) {
    const status = getCardStatus(card.progress, now);
    if (status === 'due') dueCount += 1;
    else if (status === 'new') newCount += 1;
    else if (status === 'learning') learningCount += 1;
    else masteredCount += 1;
  }

  const readyToReview = dueCount + newCount;
  const totalCount = filteredCards.length || 1;
  const masteredPct = Math.round((masteredCount / totalCount) * 100);
  const learningPct = Math.round(((learningCount + dueCount) / totalCount) * 100);

  return (
    <div className="space-y-5 pb-6">
      {/* Header */}
      <header className="flex items-start justify-between gap-3 pt-2">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-amber-500/20 text-sm font-black text-amber-400">
              O
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-white">Omnibus</h1>
          </div>
          <p className="mt-1 text-xs font-medium text-slate-400">{courseMeta.dialect}</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1.5 text-xs font-bold text-amber-300">
            <Flame className="h-3.5 w-3.5" />
            <span>{stats.streakDays}d</span>
          </div>
          <div className="inline-flex items-center rounded-full border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-semibold text-slate-200">
            {stats.reviewsToday} today
          </div>
        </div>
      </header>

      {/* Stage Filter Chips */}
      <div className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 py-0.5">
        <button
          type="button"
          onClick={() => onChangeStage('all')}
          className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
            settings.selectedStage === 'all'
              ? 'border-amber-400 bg-amber-500 text-slate-950'
              : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
          }`}
        >
          All Active ({activeCards.length})
        </button>
        {stageOptions.map((st) => (
          <button
            key={st.key}
            type="button"
            onClick={() => onChangeStage(st.key)}
            className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
              settings.selectedStage === st.key
                ? 'border-amber-400 bg-amber-500 text-slate-950'
                : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
            }`}
          >
            {st.label} ({st.count})
          </button>
        ))}
      </div>

      {/* Mastery Bar */}
      <section className="rounded-3xl border border-slate-800/90 bg-slate-900/90 p-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold text-slate-300">Deck Readiness</span>
          <span className="font-bold text-emerald-400">
            {masteredCount}/{filteredCards.length} mastered
          </span>
        </div>
        <div className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="bg-emerald-500 transition-all duration-300"
            style={{ width: `${masteredPct}%` }}
          />
          <div
            className="bg-indigo-500 transition-all duration-300"
            style={{ width: `${learningPct}%` }}
          />
        </div>
        <div className="mt-3 grid grid-cols-4 gap-2 text-center">
          <div className="rounded-xl bg-slate-950/60 py-2">
            <div className="text-base font-bold text-amber-400">{dueCount}</div>
            <div className="text-[11px] text-slate-400">Due</div>
          </div>
          <div className="rounded-xl bg-slate-950/60 py-2">
            <div className="text-base font-bold text-sky-400">{newCount}</div>
            <div className="text-[11px] text-slate-400">New</div>
          </div>
          <div className="rounded-xl bg-slate-950/60 py-2">
            <div className="text-base font-bold text-indigo-400">{learningCount}</div>
            <div className="text-[11px] text-slate-400">Learning</div>
          </div>
          <div className="rounded-xl bg-slate-950/60 py-2">
            <div className="text-base font-bold text-emerald-400">{masteredCount}</div>
            <div className="text-[11px] text-slate-400">Mastered</div>
          </div>
        </div>
      </section>

      {/* Mode 1: Flashcards SRS */}
      <section className="rounded-3xl border border-amber-500/30 bg-gradient-to-br from-slate-900 via-slate-900 to-amber-950/30 p-5 shadow-lg">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400">
              <Layers className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Flashcards (SRS)</h2>
              <p className="text-xs text-slate-400">
                {readyToReview > 0
                  ? `${readyToReview} ready (${dueCount} due · ${newCount} new)`
                  : `All caught up · practice all ${filteredCards.length} cards`}
              </p>
            </div>
          </div>
        </div>

        <div className="mt-4 flex items-center gap-1.5 rounded-2xl bg-slate-950/70 p-1">
          {(
            [
              { value: 'en-to-vi', label: 'EN → VI' },
              { value: 'vi-to-en', label: 'VI → EN' },
              { value: 'mixed', label: 'Mixed' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChangeDirection(opt.value)}
              className={`flex-1 rounded-xl py-2 text-xs font-semibold transition-colors ${
                settings.direction === opt.value
                  ? 'bg-slate-800 text-amber-300 shadow-xs'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={filteredCards.length === 0}
          onClick={onStartFlashcards}
          className="mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-[0.99] disabled:opacity-40"
        >
          <Play className="h-4 w-4 fill-current" />
          <span>{readyToReview > 0 ? `Start Session (${readyToReview})` : `Practice Deck (${filteredCards.length})`}</span>
        </button>
      </section>

      {/* Mode 2: Mnemonic Match Quiz */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-500/15 text-sky-400">
              <HelpCircle className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Mnemonic Quiz</h2>
              <p className="text-xs text-slate-400">Rapid 4-choice association & recall</p>
            </div>
          </div>
          <button
            type="button"
            disabled={filteredCards.length === 0}
            onClick={onStartQuiz}
            className="h-10 rounded-xl bg-sky-500/20 px-4 text-xs font-bold text-sky-300 hover:bg-sky-500/30 active:scale-95 disabled:opacity-40"
          >
            Go
          </button>
        </div>

        <div className="mt-3.5 flex items-center gap-1.5 rounded-2xl bg-slate-950/70 p-1">
          {(
            [
              { value: 'hook-to-vi', label: 'Hook → VI' },
              { value: 'en-to-vi', label: 'EN → VI' },
              { value: 'vi-to-en', label: 'VI → EN' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChangeQuizDirection(opt.value)}
              className={`flex-1 rounded-xl py-1.5 text-xs font-semibold transition-colors ${
                quizDirection === opt.value
                  ? 'bg-slate-800 text-sky-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      {/* Mode 3: Listening Drill */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
              <Headphones className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Hanoi Listening Drill</h2>
              <p className="text-xs text-slate-400">Ear-first recognition with 0.75× slow mode</p>
            </div>
          </div>
          <button
            type="button"
            disabled={filteredCards.length === 0}
            onClick={onStartListening}
            className="h-10 rounded-xl bg-emerald-500/20 px-4 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 active:scale-95 disabled:opacity-40"
          >
            Listen
          </button>
        </div>
      </section>
    </div>
  );
}
