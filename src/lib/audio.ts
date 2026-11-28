import type { EffectiveCard } from '../types/vocab';

type PlaybackListener = (playingCardId: string | null) => void;

let sharedAudio: HTMLAudioElement | null = null;
let currentCardId: string | null = null;
const listeners = new Set<PlaybackListener>();

function notify(cardId: string | null): void {
  currentCardId = cardId;
  for (const listener of listeners) {
    listener(cardId);
  }
}

export function subscribeAudioState(listener: PlaybackListener): () => void {
  listeners.add(listener);
  listener(currentCardId);
  return () => {
    listeners.delete(listener);
  };
}

function getSharedAudio(): HTMLAudioElement {
  if (!sharedAudio) {
    sharedAudio = new Audio();
    sharedAudio.preload = 'auto';
  }
  return sharedAudio;
}

export function stopAudio(): void {
  if (sharedAudio) {
    sharedAudio.pause();
    sharedAudio.currentTime = 0;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  notify(null);
}

function speakFallback(text: string, cardId: string, rate: 1 | 0.75): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    notify(null);
    return;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'vi-VN';
    utterance.rate = rate === 0.75 ? 0.72 : 0.95;
    const voices = window.speechSynthesis.getVoices();
    const viVoice = voices.find((v) => v.lang.toLowerCase().startsWith('vi'));
    if (viVoice) {
      utterance.voice = viVoice;
    }
    utterance.onend = () => notify(null);
    utterance.onerror = () => notify(null);
    notify(cardId);
    window.speechSynthesis.speak(utterance);
  } catch {
    notify(null);
  }
}

/**
 * Play Vietnamese pronunciation synchronously from a user tap gesture.
 * Reuses a single native HTML5 <audio> element (iOS Safari safe) and falls back
 * to Web Speech (vi-VN) if an imported card has no pre-generated MP3 clip yet.
 */
export function playCardAudio(
  card: Pick<EffectiveCard, 'id' | 'vietnamese' | 'audioPath'>,
  rate: 1 | 0.75 = 1,
): void {
  if (typeof window === 'undefined') {
    return;
  }

  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  const audio = getSharedAudio();
  const baseUrl = import.meta.env.BASE_URL || '/';
  const normalizedPath = card.audioPath.replace(/^\/+/, '');
  const srcUrl = `${baseUrl}${normalizedPath}`;

  let fellBack = false;
  const triggerFallback = () => {
    if (fellBack) return;
    fellBack = true;
    speakFallback(card.vietnamese, card.id, rate);
  };

  audio.pause();
  audio.onended = () => notify(null);
  audio.onerror = () => triggerFallback();
  audio.src = srcUrl;
  audio.playbackRate = rate;
  audio.currentTime = 0;

  notify(card.id);
  const playPromise = audio.play();
  if (playPromise && typeof playPromise.catch === 'function') {
    playPromise.catch(() => {
      triggerFallback();
    });
  }
}
