import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookOpen, GraduationCap, Music2, Settings } from 'lucide-react';
import {
  buildEffectiveCards,
  createDefaultStats,
  db,
  DEFAULT_COURSE_META,
  DEFAULT_SETTINGS,
  initializeDatabase,
  updateSettings,
} from './db/database';
import { playCardAudio } from './lib/audio';
import { getCardStatus, sortStudyQueue } from './lib/sm2';
import type {
  AppSettings,
  CourseMeta,
  EffectiveCard,
  QuizDirection,
  StudyDirection,
  StudyStats,
} from './types/vocab';
import { CardEditModal } from './components/CardEditModal';
import { DeckBrowser } from './components/DeckBrowser';
import { FlashcardSession } from './components/FlashcardSession';
import { ListeningSession } from './components/ListeningSession';
import { ManageView } from './components/ManageView';
import { QuizSession } from './components/QuizSession';
import { StudyHome } from './components/StudyHome';
import { ToneGuide } from './components/ToneGuide';

type MainTab = 'study' | 'deck' | 'tones' | 'manage';
type ActiveSession =
  | { type: 'flashcards'; queue: EffectiveCard[] }
  | { type: 'quiz'; cards: EffectiveCard[] }
  | { type: 'listening'; cards: EffectiveCard[] }
  | null;

export default function App() {
  const [bootError, setBootError] = useState<string | null>(null);
  const [bootReady, setBootReady] = useState(false);
  const [tab, setTab] = useState<MainTab>('study');
  const [quizDirection, setQuizDirection] = useState<QuizDirection>('hook-to-vi');
  const [session, setSession] = useState<ActiveSession>(null);
  const [editingCardId, setEditingCardId] = useState<string | null>(null);

  useEffect(() => {
    initializeDatabase()
      .then(() => setBootReady(true))
      .catch((err) => {
        setBootError(err instanceof Error ? err.message : 'Failed to initialize database.');
      });
  }, []);

  const rawCards = useLiveQuery(() => db.cards.toArray(), [], []);
  const progressRows = useLiveQuery(() => db.progress.toArray(), [], []);
  const overrideRows = useLiveQuery(() => db.overrides.toArray(), [], []);
  const metaRows = useLiveQuery(() => db.meta.toArray(), [], []);

  const settings = useMemo<AppSettings>(() => {
    const rec = metaRows.find((m) => m.key === 'settings');
    return rec ? { ...DEFAULT_SETTINGS, ...(rec.value as Partial<AppSettings>) } : DEFAULT_SETTINGS;
  }, [metaRows]);

  const stats = useMemo<StudyStats>(() => {
    const rec = metaRows.find((m) => m.key === 'stats');
    return rec ? (rec.value as StudyStats) : createDefaultStats();
  }, [metaRows]);

  const courseMeta = useMemo<CourseMeta>(() => {
    const rec = metaRows.find((m) => m.key === 'courseMeta');
    return rec ? (rec.value as CourseMeta) : DEFAULT_COURSE_META;
  }, [metaRows]);

  const effectiveCards = useMemo(
    () => buildEffectiveCards(rawCards, progressRows, overrideRows),
    [rawCards, progressRows, overrideRows],
  );

  const cardsById = useMemo(
    () => new Map(effectiveCards.map((c) => [c.id, c])),
    [effectiveCards],
  );

  const activeCards = useMemo(
    () => effectiveCards.filter((c) => !c.isReference || c.isPromoted),
    [effectiveCards],
  );

  const stageOptions = useMemo(() => {
    const map = new Map<string, { key: string; label: string; order: number; count: number }>();
    for (const card of activeCards) {
      const key = card.isReference ? 'additional_notes' : card.stageKey;
      const label = card.isReference ? 'Promoted' : card.stageLabel;
      const order = card.stageNumber ?? 9999;
      const existing = map.get(key);
      if (existing) {
        existing.count += 1;
      } else {
        map.set(key, { key, label, order, count: 1 });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [activeCards]);

  const selectedActiveCards = useMemo(() => {
    if (settings.selectedStage === 'all') {
      return activeCards;
    }
    const matched = activeCards.filter((c) => c.stageKey === settings.selectedStage);
    return matched.length > 0 ? matched : activeCards;
  }, [activeCards, settings.selectedStage]);

  const editingCard = editingCardId ? cardsById.get(editingCardId) ?? null : null;

  function handleStartFlashcards() {
    const now = Date.now();
    const sorted = sortStudyQueue(selectedActiveCards, now);
    const dueOrNew = sorted.filter((c) => {
      const status = getCardStatus(c.progress, now);
      return status === 'due' || status === 'new';
    });
    const queue = dueOrNew.length > 0 ? dueOrNew : sorted;
    if (queue.length === 0) return;

    if (settings.direction === 'vi-to-en' && settings.autoPlayAudio) {
      playCardAudio(queue[0], settings.playbackRate);
    }
    setSession({ type: 'flashcards', queue });
  }

  function handleStartQuiz() {
    if (selectedActiveCards.length === 0) return;
    setSession({ type: 'quiz', cards: selectedActiveCards });
  }

  function handleStartListening() {
    if (selectedActiveCards.length === 0) return;
    const shuffled = [...selectedActiveCards].sort(() => Math.random() - 0.5);
    playCardAudio(shuffled[0], settings.playbackRate);
    setSession({ type: 'listening', cards: shuffled });
  }

  if (bootError) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center p-6 text-center">
        <p className="text-lg font-bold text-rose-400">Could not load vocabulary</p>
        <p className="mt-2 text-xs text-slate-400">{bootError}</p>
      </div>
    );
  }

  if (!bootReady) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center p-6 text-center">
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-slate-800 border-t-amber-500" />
        <p className="mt-3 text-xs font-medium text-slate-400">Loading Omnibus...</p>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-lg flex-col px-4">
      <main className="flex-1">
        {session?.type === 'flashcards' && (
          <FlashcardSession
            initialQueue={session.queue}
            allCardsById={cardsById}
            direction={settings.direction}
            autoPlayAudio={settings.autoPlayAudio}
            playbackRate={settings.playbackRate}
            onChangePlaybackRate={(rate) => void updateSettings({ playbackRate: rate })}
            onEditCard={(card) => setEditingCardId(card.id)}
            onClose={() => setSession(null)}
          />
        )}

        {session?.type === 'quiz' && (
          <QuizSession
            cards={session.cards}
            distractorPool={activeCards}
            direction={quizDirection}
            autoPlayAudio={settings.autoPlayAudio}
            playbackRate={settings.playbackRate}
            onChangePlaybackRate={(rate) => void updateSettings({ playbackRate: rate })}
            onClose={() => setSession(null)}
          />
        )}

        {session?.type === 'listening' && (
          <ListeningSession
            cards={session.cards}
            distractorPool={activeCards}
            playbackRate={settings.playbackRate}
            onChangePlaybackRate={(rate) => void updateSettings({ playbackRate: rate })}
            onClose={() => setSession(null)}
          />
        )}

        {!session && tab === 'study' && (
          <StudyHome
            courseMeta={courseMeta}
            activeCards={activeCards}
            stageOptions={stageOptions}
            settings={settings}
            stats={stats}
            quizDirection={quizDirection}
            onChangeStage={(selectedStage) => void updateSettings({ selectedStage })}
            onChangeDirection={(direction: StudyDirection) => void updateSettings({ direction })}
            onChangeQuizDirection={setQuizDirection}
            onStartFlashcards={handleStartFlashcards}
            onStartQuiz={handleStartQuiz}
            onStartListening={handleStartListening}
          />
        )}

        {!session && tab === 'deck' && (
          <DeckBrowser cards={effectiveCards} onEditCard={(card) => setEditingCardId(card.id)} />
        )}

        {!session && tab === 'tones' && <ToneGuide cards={activeCards} />}

        {!session && tab === 'manage' && (
          <ManageView
            settings={settings}
            totalCards={effectiveCards.length}
            onUpdateSettings={async (patch) => {
              await updateSettings(patch);
            }}
          />
        )}
      </main>

      {!session && (
        <nav
          className="sticky bottom-0 z-30 -mx-4 border-t border-slate-800/90 bg-slate-950/90 px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md"
          aria-label="Primary navigation"
        >
          <div className="grid grid-cols-4 gap-1">
            {(
              [
                { id: 'study', label: 'Study', icon: GraduationCap },
                { id: 'deck', label: 'Deck', icon: BookOpen },
                { id: 'tones', label: 'Tones', icon: Music2 },
                { id: 'manage', label: 'Manage', icon: Settings },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center rounded-2xl py-2 text-[11px] font-semibold transition-colors ${
                    active ? 'text-amber-400' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className={`h-5 w-5 ${active ? 'stroke-[2.4]' : ''}`} />
                  <span className="mt-1">{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {editingCard && <CardEditModal card={editingCard} onClose={() => setEditingCardId(null)} />}
    </div>
  );
}
