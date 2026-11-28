import { useMemo, useState } from 'react';
import { CheckCircle2, Eye, Lightbulb, MessageSquareText, Pencil, RotateCcw, X } from 'lucide-react';
import { recordReview } from '../db/database';
import { playCardAudio, stopAudio } from '../lib/audio';
import { previewIntervals } from '../lib/sm2';
import type { EffectiveCard, Rating, StudyDirection } from '../types/vocab';
import { AudioButton, SpeedToggle } from './AudioControls';
import { ToneBadges } from './ToneBadges';

interface FlashcardSessionProps {
  initialQueue: EffectiveCard[];
  allCardsById: Map<string, EffectiveCard>;
  direction: StudyDirection;
  autoPlayAudio: boolean;
  playbackRate: 1 | 0.75;
  onChangePlaybackRate: (rate: 1 | 0.75) => void;
  onEditCard: (card: EffectiveCard) => void;
  onClose: () => void;
}

interface SessionItem {
  cardId: string;
  promptMode: 'en-to-vi' | 'vi-to-en';
}

function resolvePromptMode(direction: StudyDirection, idx: number): 'en-to-vi' | 'vi-to-en' {
  if (direction === 'mixed') {
    return idx % 2 === 0 ? 'en-to-vi' : 'vi-to-en';
  }
  return direction;
}

export function FlashcardSession({
  initialQueue,
  allCardsById,
  direction,
  autoPlayAudio,
  playbackRate,
  onChangePlaybackRate,
  onEditCard,
  onClose,
}: FlashcardSessionProps) {
  const [queue, setQueue] = useState<SessionItem[]>(() =>
    initialQueue.map((c, idx) => ({
      cardId: c.id,
      promptMode: resolvePromptMode(direction, idx),
    })),
  );
  const [index, setIndex] = useState(0);
  const [showMnemonicHint, setShowMnemonicHint] = useState(false);
  const [showPhoneticHint, setShowPhoneticHint] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [completedCount, setCompletedCount] = useState(0);
  const [againCount, setAgainCount] = useState(0);

  const currentItem = queue[index];
  const card = currentItem ? allCardsById.get(currentItem.cardId) : undefined;

  const intervals = useMemo(() => {
    if (!card) return null;
    return previewIntervals(card.progress, card.id);
  }, [card]);

  function resetCardUi() {
    setShowMnemonicHint(false);
    setShowPhoneticHint(false);
    setRevealed(false);
  }

  function handleReveal() {
    setRevealed(true);
    if (card && autoPlayAudio) {
      playCardAudio(card, playbackRate);
    }
  }

  async function handleRate(rating: Rating) {
    if (!card || !currentItem) return;
    stopAudio();
    await recordReview(card.id, rating);

    if (rating === 'again') {
      setAgainCount((c) => c + 1);
      // Re-insert 2 slots ahead (or at end) for immediate reinforcement
      setQueue((prev) => {
        const next = [...prev];
        const insertAt = Math.min(next.length, index + 3);
        next.splice(insertAt, 0, currentItem);
        return next;
      });
    } else {
      setCompletedCount((c) => c + 1);
    }

    resetCardUi();
    setIndex((i) => i + 1);
  }

  if (!card) {
    return (
      <div className="flex min-h-[75dvh] flex-col items-center justify-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/20 text-emerald-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-white">Session Complete!</h2>
        <p className="mt-2 max-w-xs text-sm text-slate-400">
          Cleared {completedCount} card{completedCount === 1 ? '' : 's'}
          {againCount > 0 ? ` (${againCount} re-queued for reinforcement)` : ' cleanly'}.
        </p>

        <div className="mt-7 flex w-full max-w-xs flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setQueue(
                initialQueue.map((c, idx) => ({
                  cardId: c.id,
                  promptMode: resolvePromptMode(direction, idx),
                })),
              );
              setIndex(0);
              setCompletedCount(0);
              setAgainCount(0);
              resetCardUi();
            }}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-sm font-bold text-white hover:bg-slate-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Study Same Queue Again</span>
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

  const progressPct = Math.round(((index + (revealed ? 0.5 : 0)) / queue.length) * 100);
  const isEnToVi = currentItem.promptMode === 'en-to-vi';

  return (
    <div className="flex min-h-[calc(100dvh-2rem)] flex-col pb-4">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 py-2">
        <button
          type="button"
          onClick={() => {
            stopAudio();
            onClose();
          }}
          className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800/80 text-slate-300 hover:text-white"
          aria-label="Exit session"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
            {index + 1} / {queue.length}
          </span>
          <SpeedToggle rate={playbackRate} onToggle={onChangePlaybackRate} />
        </div>
      </div>

      {/* Progress Bar */}
      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full bg-amber-500 transition-all duration-300"
          style={{ width: `${Math.min(100, progressPct)}%` }}
        />
      </div>

      {/* Main Card Surface */}
      <div className="mt-4 flex flex-1 flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/95 p-5 shadow-xl">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              {card.stageLabel} · {isEnToVi ? 'EN → VI' : 'VI → EN'}
            </span>
            <button
              type="button"
              onClick={() => onEditCard(card)}
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-xs font-medium text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>Edit</span>
            </button>
          </div>

          {/* Prompt */}
          <div className="mt-6 text-center">
            {isEnToVi ? (
              <>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Translate to Northern Vietnamese
                </p>
                <h2 className="mt-3 text-3xl font-extrabold leading-tight text-white">
                  {card.english}
                </h2>
              </>
            ) : (
              <>
                <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
                  Recall meaning & hook
                </p>
                <h2 className="mt-3 text-3xl font-extrabold leading-tight text-amber-300">
                  {card.vietnamese}
                </h2>
                <div className="mt-4 flex justify-center">
                  <AudioButton card={card} rate={playbackRate} label="Play Hanoi" variant="subtle" />
                </div>
              </>
            )}
          </div>

          {/* Progressive Hints (before reveal) */}
          {!revealed && (
            <div className="mt-7 space-y-3">
              {showMnemonicHint && (
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>Mnemonic Hook</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-amber-100">
                    {card.mnemonicHook ?? 'No mnemonic hook set yet — tap Edit to add one.'}
                  </p>
                </div>
              )}

              {showPhoneticHint && (
                <div className="rounded-2xl border border-sky-500/35 bg-sky-500/10 p-3.5 text-left">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-400">
                    <MessageSquareText className="h-3.5 w-3.5" />
                    <span>Phonetic Guide</span>
                  </div>
                  <p className="mt-1 text-sm font-semibold text-sky-100">{card.phoneticGuide}</p>
                </div>
              )}
            </div>
          )}

          {/* Answer Back */}
          {revealed && (
            <div className="mt-6 space-y-4 border-t border-slate-800 pt-5">
              <div className="text-center">
                {isEnToVi ? (
                  <p className="text-3xl font-extrabold text-amber-300">{card.vietnamese}</p>
                ) : (
                  <p className="text-2xl font-bold text-white">{card.english}</p>
                )}

                {card.phoneticGuide && (
                  <p className="mt-1.5 text-sm font-medium text-sky-300">“{card.phoneticGuide}”</p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                  <AudioButton card={card} rate={1} label="Play 1×" variant="primary" />
                  <AudioButton card={card} rate={0.75} label="0.75× Slow" variant="subtle" />
                </div>

                <div className="mt-4">
                  <ToneBadges phrase={card.vietnamese} />
                </div>
              </div>

              {card.mnemonicHook && (
                <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3.5">
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400">
                    <Lightbulb className="h-3.5 w-3.5" />
                    <span>Mnemonic Hook</span>
                  </div>
                  <p className="mt-1 text-sm leading-relaxed text-amber-50">{card.mnemonicHook}</p>
                </div>
              )}

              {card.notes && (
                <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-3.5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">Notes</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-300">{card.notes}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Thumb Controls */}
        <div className="mt-6 pt-2">
          {!revealed ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowMnemonicHint((v) => !v)}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-2xl border text-xs font-semibold transition-colors ${
                    showMnemonicHint
                      ? 'border-amber-500/60 bg-amber-500/20 text-amber-300'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <Lightbulb className="h-4 w-4 text-amber-400" />
                  <span>{showMnemonicHint ? 'Hide Hook' : 'Peek Mnemonic'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowPhoneticHint((v) => !v)}
                  className={`flex h-11 items-center justify-center gap-1.5 rounded-2xl border text-xs font-semibold transition-colors ${
                    showPhoneticHint
                      ? 'border-sky-500/60 bg-sky-500/20 text-sky-300'
                      : 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  <MessageSquareText className="h-4 w-4 text-sky-400" />
                  <span>{showPhoneticHint ? 'Hide Phonetic' : 'Peek Phonetic'}</span>
                </button>
              </div>
              <button
                type="button"
                onClick={handleReveal}
                className="flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 text-base font-bold text-slate-950 shadow-lg shadow-amber-500/20 hover:bg-amber-400 active:scale-[0.99]"
              >
                <Eye className="h-5 w-5" />
                <span>Reveal Answer</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              {(
                [
                  { rating: 'again', label: 'Again', cls: 'border-rose-500/40 bg-rose-500/15 text-rose-300' },
                  { rating: 'hard', label: 'Hard', cls: 'border-orange-500/40 bg-orange-500/15 text-orange-300' },
                  { rating: 'good', label: 'Good', cls: 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300' },
                  { rating: 'easy', label: 'Easy', cls: 'border-sky-500/40 bg-sky-500/15 text-sky-300' },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.rating}
                  type="button"
                  onClick={() => handleRate(btn.rating)}
                  className={`flex h-14 flex-col items-center justify-center rounded-2xl border font-bold active:scale-95 ${btn.cls}`}
                >
                  <span className="text-xs">{btn.label}</span>
                  <span className="mt-0.5 text-[10px] opacity-80">
                    {intervals ? intervals[btn.rating] : ''}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
