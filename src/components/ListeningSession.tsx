import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, Headphones, RotateCcw, X, XCircle } from 'lucide-react';
import { playCardAudio, stopAudio } from '../lib/audio';
import type { EffectiveCard } from '../types/vocab';
import { AudioButton, SpeedToggle } from './AudioControls';
import { ToneBadges } from './ToneBadges';

interface ListeningSessionProps {
  cards: EffectiveCard[];
  distractorPool: EffectiveCard[];
  playbackRate: 1 | 0.75;
  onChangePlaybackRate: (rate: 1 | 0.75) => void;
  onClose: () => void;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function ListeningSession({
  cards,
  distractorPool,
  playbackRate,
  onChangePlaybackRate,
  onClose,
}: ListeningSessionProps) {
  const [mode, setMode] = useState<'choices' | 'recall'>('choices');
  const [runKey, setRunKey] = useState(0);

  const rounds = useMemo(() => {
    return shuffle(cards).map((target) => {
      const others = shuffle(distractorPool.filter((c) => c.id !== target.id)).slice(0, 3);
      return {
        target,
        choices: shuffle([target, ...others]),
      };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cards, distractorPool, runKey]);

  const [index, setIndex] = useState(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [recallRevealed, setRecallRevealed] = useState(false);
  const [score, setScore] = useState(0);

  const current = rounds[index];

  function handleNext(gotIt?: boolean) {
    stopAudio();
    if (gotIt) {
      setScore((s) => s + 1);
    }
    setSelectedId(null);
    setRecallRevealed(false);
    const nextIdx = index + 1;
    setIndex(nextIdx);
    const nextCard = rounds[nextIdx]?.target;
    if (nextCard) {
      playCardAudio(nextCard, playbackRate);
    }
  }

  if (!current) {
    return (
      <div className="flex min-h-[75dvh] flex-col items-center justify-center text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-emerald-500/20 text-emerald-400">
          <Headphones className="h-8 w-8" />
        </div>
        <h2 className="mt-4 text-2xl font-extrabold text-white">Listening Complete!</h2>
        <p className="mt-2 text-lg font-bold text-emerald-400">
          {score} / {rounds.length} recognised
        </p>

        <div className="mt-7 flex w-full max-w-xs flex-col gap-3">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setSelectedId(null);
              setRecallRevealed(false);
              setScore(0);
              setRunKey((k) => k + 1);
            }}
            className="flex h-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-sm font-bold text-white"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Drill Again</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stopAudio();
              onClose();
            }}
            className="h-12 rounded-2xl bg-amber-500 text-sm font-bold text-slate-950"
          >
            Back to Home
          </button>
        </div>
      </div>
    );
  }

  const { target, choices } = current;
  const answered = mode === 'choices' ? selectedId !== null : recallRevealed;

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
          aria-label="Exit listening drill"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-300">
            {index + 1} / {rounds.length}
          </span>
          <SpeedToggle rate={playbackRate} onToggle={onChangePlaybackRate} />
        </div>
      </div>

      <div className="mt-2 flex items-center gap-1.5 rounded-2xl bg-slate-900 p-1 border border-slate-800">
        <button
          type="button"
          onClick={() => {
            setMode('choices');
            setRecallRevealed(false);
            setSelectedId(null);
          }}
          className={`flex-1 rounded-xl py-1.5 text-xs font-semibold ${
            mode === 'choices' ? 'bg-slate-800 text-emerald-300' : 'text-slate-400'
          }`}
        >
          4-Choice Tap
        </button>
        <button
          type="button"
          onClick={() => {
            setMode('recall');
            setSelectedId(null);
            setRecallRevealed(false);
          }}
          className={`flex-1 rounded-xl py-1.5 text-xs font-semibold ${
            mode === 'recall' ? 'bg-slate-800 text-emerald-300' : 'text-slate-400'
          }`}
        >
          Recall & Flip
        </button>
      </div>

      <div className="mt-4 flex flex-1 flex-col justify-between rounded-3xl border border-slate-800 bg-slate-900/95 p-5">
        <div>
          <div className="flex flex-col items-center py-4 text-center">
            <span className="rounded-full border border-slate-700 bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-300">
              {target.stageLabel} · Tap to listen
            </span>

            <div className="mt-5 flex items-center gap-3">
              <AudioButton card={target} rate={playbackRate} size="lg" variant="primary" />
            </div>

            <div className="mt-3 flex items-center gap-2">
              <AudioButton card={target} rate={1} size="sm" label="1× Hanoi" />
              <AudioButton card={target} rate={0.75} size="sm" label="0.75× Slow" />
            </div>
          </div>

          {mode === 'choices' && (
            <div className="mt-3 space-y-2.5">
              {choices.map((choice) => {
                const isTarget = choice.id === target.id;
                const isPicked = choice.id === selectedId;
                let cls = 'border-slate-800 bg-slate-950/70 text-slate-100';
                if (answered) {
                  if (isTarget) cls = 'border-emerald-500 bg-emerald-500/15 text-emerald-200';
                  else if (isPicked) cls = 'border-rose-500 bg-rose-500/15 text-rose-200';
                  else cls = 'border-slate-800/50 bg-slate-950/30 text-slate-500';
                }
                return (
                  <button
                    key={choice.id}
                    type="button"
                    disabled={answered}
                    onClick={() => {
                      setSelectedId(choice.id);
                      if (isTarget) setScore((s) => s + 1);
                    }}
                    className={`flex min-h-13 w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left ${cls}`}
                  >
                    <div>
                      <div className="text-sm font-bold">{choice.english}</div>
                      {answered && <div className="text-xs opacity-80">{choice.vietnamese}</div>}
                    </div>
                    {answered && isTarget && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-400" />}
                    {answered && isPicked && !isTarget && <XCircle className="h-5 w-5 shrink-0 text-rose-400" />}
                  </button>
                );
              })}
            </div>
          )}

          {answered && (
            <div className="mt-4 space-y-2.5 rounded-2xl border border-slate-800 bg-slate-950/80 p-4 text-center">
              <p className="text-2xl font-extrabold text-amber-300">{target.vietnamese}</p>
              <p className="text-sm font-semibold text-white">{target.english}</p>
              {target.phoneticGuide && (
                <p className="text-xs text-sky-300">“{target.phoneticGuide}”</p>
              )}
              <div className="pt-1">
                <ToneBadges phrase={target.vietnamese} />
              </div>
              {target.mnemonicHook && (
                <p className="pt-1 text-xs leading-relaxed text-amber-100/90">{target.mnemonicHook}</p>
              )}
            </div>
          )}
        </div>

        <div className="mt-5">
          {mode === 'recall' && !recallRevealed && (
            <button
              type="button"
              onClick={() => setRecallRevealed(true)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-bold text-slate-950"
            >
              <Eye className="h-4 w-4" />
              <span>Reveal Phrase</span>
            </button>
          )}

          {mode === 'recall' && recallRevealed && (
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => handleNext(false)}
                className="h-12 rounded-2xl border border-rose-500/40 bg-rose-500/15 text-sm font-bold text-rose-300"
              >
                Missed It
              </button>
              <button
                type="button"
                onClick={() => handleNext(true)}
                className="h-12 rounded-2xl border border-emerald-500/40 bg-emerald-500/20 text-sm font-bold text-emerald-300"
              >
                Got It
              </button>
            </div>
          )}

          {mode === 'choices' && answered && (
            <button
              type="button"
              onClick={() => handleNext(false)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-emerald-500 text-sm font-bold text-slate-950"
            >
              <span>{index + 1 >= rounds.length ? 'Finish' : 'Next Audio'}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
