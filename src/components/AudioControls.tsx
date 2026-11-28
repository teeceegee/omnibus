import { useEffect, useState } from 'react';
import { Volume2 } from 'lucide-react';
import { playCardAudio, subscribeAudioState } from '../lib/audio';
import type { EffectiveCard } from '../types/vocab';

interface AudioButtonProps {
  card: Pick<EffectiveCard, 'id' | 'vietnamese' | 'audioPath'>;
  rate?: 1 | 0.75;
  label?: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'primary' | 'subtle';
}

export function AudioButton({
  card,
  rate = 1,
  label,
  size = 'md',
  variant = 'subtle',
}: AudioButtonProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);

  useEffect(() => {
    return subscribeAudioState(setPlayingId);
  }, []);

  const isPlaying = playingId === card.id;

  const sizeClass =
    size === 'lg'
      ? 'h-16 w-16 rounded-2xl'
      : size === 'sm'
        ? 'h-9 px-2.5 rounded-xl text-xs'
        : 'h-11 px-3.5 rounded-xl text-sm';

  const variantClass =
    variant === 'primary'
      ? isPlaying
        ? 'bg-amber-400 text-slate-950 shadow-lg shadow-amber-500/30'
        : 'bg-amber-500 text-slate-950 hover:bg-amber-400 active:scale-95'
      : isPlaying
        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/50'
        : 'bg-slate-800/90 text-slate-100 border border-slate-700/80 hover:bg-slate-700/80 active:scale-95';

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        playCardAudio(card, rate);
      }}
      className={`inline-flex items-center justify-center gap-1.5 font-semibold transition-all ${sizeClass} ${variantClass}`}
      aria-label={`Play Hanoi audio for ${card.vietnamese}${rate === 0.75 ? ' slowly' : ''}`}
    >
      <Volume2 className={`${size === 'lg' ? 'h-7 w-7' : 'h-4 w-4'} ${isPlaying ? 'animate-pulse' : ''}`} />
      {label && <span>{label}</span>}
    </button>
  );
}

export function SpeedToggle({
  rate,
  onToggle,
}: {
  rate: 1 | 0.75;
  onToggle: (next: 1 | 0.75) => void;
}) {
  return (
    <button
      type="button"
      onClick={() => onToggle(rate === 1 ? 0.75 : 1)}
      className={`inline-flex h-9 items-center rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
        rate === 0.75
          ? 'border-amber-500/50 bg-amber-500/15 text-amber-300'
          : 'border-slate-700 bg-slate-800/80 text-slate-300 hover:text-white'
      }`}
      title="Toggle playback speed"
    >
      {rate === 0.75 ? '0.75× Slow' : '1× Normal'}
    </button>
  );
}
