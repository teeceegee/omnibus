import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Lightbulb, RotateCcw, X, XCircle } from 'lucide-react';
import { playCardAudio, stopAudio } from '../lib/audio';
import type { EffectiveCard, QuizDirection } from '../types/vocab';
import { AudioButton, SpeedToggle } from './AudioControls';
import { ToneBadges } from './ToneBadges';

interface QuizSessionProps {
  cards: EffectiveCard[];
  distractorPool: EffectiveCard[];
  direction: QuizDirection;
  autoPlayAudio: boolean;
  playbackRate: 1 | 0.75;
  onChangePlaybackRate: (rate: 1 | 0.75) => void;
  onClose: () => void;
}

interface QuizQuestion {
  target: EffectiveCard;
  choices: EffectiveCard[];
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildQuestions(
  cards: EffectiveCard[],
  distractorPool: EffectiveCard[],
  direction: QuizDirection,
): QuizQuestion[] {
  const eligible =
    direction === 'hook-to-vi'
      ? cards.filter((c) => Boolean(c.mnemonicHook))
      : cards;
  const source = eligible.length > 0 ? eligible : cards;

  return shuffle(source).map((target) => {
    const others = shuffle(distractorPool.filter((c) => c.id !== target.id)).slice(0, 3);
    const choices = shuffle([target, ...others]);
    return { target, choices };
  });
}

export function QuizSession({
  cards,
  distractorPool,
  direction,
  autoPlayAudio,
  playbackRate,
  onChangePlaybackRate,
  onClose,
}: QuizSessionProps) {
  const [runKey, setRunKey] = useState(0);
  const questions = useMemo(
    () => buildQuestions(cards, distractorPool, direction),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cards, distractorPool, direction, runKey],
  );
  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [score, setScore] = useState(0);

  const current = questions[index];

  function handlePick(choice: EffectiveCard) {
    if (!current || selectedId !== null) return;
    setSelectedId(choice.id);
    if (choice.id === current.target.id) {
      setScore((s) => s + 1);
    }
    if (autoPlayAudio) {
      playCardAudio(current.target, playbackRate);
    }
  }

  function handleNext() {
    stopAudio();
    setSelectedId(null);
    setIndex((i) => i + 1);
  }

  if (!current) {
    const pct = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;
    return (
      <div className="flex min-h-[75dvh] flex-col items-center justify-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-sky-500/20 text-sky-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-white">Quiz Complete!</h2>
        <p className="mt-2 text-lg font-bold text-amber-400">
          {score} / {questions.length} ({pct}%)
        </p>
        <p className="mt-1 text-xs text-slate-400">
          {direction === 'hook-to-vi'
            ? 'Mnemonic Hook → Vietnamese'
            : direction === 'en-to-vi'
              ? 'English → Vietnamese'
              : 'Vietnamese → English'}
        </p>

        <div className="mt-7 flex w-full max-w-xs flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setSelectedId(null);
              setScore(0);
              setRunKey((k) => k + 1);
            }}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-sm font-bold text-white hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Quiz Again</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopAudio();
              onClose();
            }}
            className="h-12 rounded-2xl bg-amber-500 text-sm font-bold text-slate-950 hover:bg-amber-400"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const { target, choices } = current;
  const answered = selectedId !== null;
  const isCorrect = selectedId === target.id;

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col pb-4">
      <div className="flex items-center justify-between gap-2 py-2">
        <button
          type="button"
          onClick={() => {
            stopAudio();
            onClose();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-300 hover:text-white"
          aria-label="Exit quiz"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
            {index + 1} / {questions.length} · Score {score}
          </span>
          <SpeedToggle rate={playbackRate} onToggle={onChangePlaybackRate} />
        </div>
      </div>

      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-sky-500 transition-all duration-300"
          style={{ width: `${Math.round(((index + (answered ? 1 : 0)) / questions.length) * 100)}%` }}
        />
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/95 p-5">
        <div>
          <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
            {target.stageLabel} ·{' '}
            {direction === 'hook-to-vi'
              ? 'Hook → Vietnamese'
              : direction === 'en-to-vi'
                ? 'EN → VI'
                : 'VI → EN'}
          </span>

          <div className="mt-5">
            {direction === 'hook-to-vi' && (
              <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                  <Lightbulb className="h-3.5 w-3.5" />
                  <span>Which phrase matches this hook?</span>
                </div>
                <p className="mt-2 text-lg font-semibold leading-snug text-amber-50">
                  {target.mnemonicHook ?? target.english}
                </p>
              </div>
            )}

            {direction === 'en-to-vi' && (
              <div className="py-3 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Choose the Vietnamese phrase
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-white">{target.english}</h2>
              </div>
            )}

            {direction === 'vi-to-en' && (
              <div className="py-3 text-center">
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Choose the English meaning
                </p>
                <h2 className="mt-2 text-2xl font-extrabold text-amber-300">{target.vietnamese}</h2>
                <div className="mt-3 flex justify-center">
                  <AudioButton card={target} rate={playbackRate} label="Play Hanoi" size="sm" />
                </div>
              </div>
            )}
          </div>

          {/* 4 Choices */}
          <div className="mt-5 space-y-2.5">
            {choices.map((choice) => {
              const isTargetChoice = choice.id === target.id;
              const isPicked = choice.id === selectedId;

              let btnStyle = 'border-slate-800 bg-slate-950/70 text-slate-100 hover:border-slate-700';
              if (answered) {
                if (isTargetChoice) {
                  btnStyle = 'border-emerald-500 bg-emerald-500/15 text-emerald-200';
                } else if (isPicked) {
                  btnStyle = 'border-rose-500 bg-rose-500/15 text-rose-200';
                } else {
                  btnStyle = 'border-slate-800/60 bg-slate-950/30 text-slate-500';
                }
              }

              return (
                <button
                  key={choice.id}
                  type="button"
                  disabled={answered}
                  onClick={() => handlePick(choice)}
                  className={`flex min-h-14 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all ${btnStyle}`}
                >
                  <div>
                    <div className="text-base font-bold">
                      {direction === 'vi-to-en' ? choice.english : choice.vietnamese}
                    </div>
                    {answered && (
                      <div className="mt-0.5 text-xs opacity-80">
                        {direction === 'vi-to-en' ? choice.vietnamese : choice.english}
                        {choice.phoneticGuide ? ` · “${choice.phoneticGuide}”` : ''}
                      </div>
                    )}
                  </div>

                  {answered && isTargetChoice && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
                  {answered && isPicked && !isTargetChoice && (
                    <XCircle className="h-5 w-5 shrink-0 text-rose-400" />
                  )}
                </button>
              );
            })}
          </div>

          {answered && (
            <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/80 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className={`text-xs font-bold ${isCorrect ? 'text-emerald-400' : 'text-rose-400'}`}>
                  {isCorrect ? 'Spot on!' : `Answer: ${target.vietnamese} — ${target.english}`}
                </span>
                <AudioButton card={target} rate={playbackRate} size="sm" label="Replay" />
              </div>
              <ToneBadges phrase={target.vietnamese} compact />
              {target.mnemonicHook && direction !== 'hook-to-vi' && (
                <p className="text-xs leading-relaxed text-amber-200/90">
                  <strong className="text-amber-400">Hook:</strong> {target.mnemonicHook}
                </p>
              )}
              {target.notes && <p className="text-xs text-slate-400">{target.notes}</p>}
            </div>
          )}
        </div>

        {answered && (
          <button
            type="button"
            onClick={handleNext}
            className="mt-5 flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-sky-500 text-sm font-bold text-slate-950 hover:bg-sky-400 active:scale-[0.99]"
          >
            <span>{index + 1 >= questions.length ? 'Finish Quiz' : 'Next Question'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
