import { useMemo, useState } from 'react';
import { BookOpen, Lightbulb, Pencil, Search, Sparkles } from 'lucide-react';
import { saveCardOverride } from '../db/database';
import { getCardStatus } from '../lib/sm2';
import { stripDiacritics } from '../lib/tones';
import type { EffectiveCard } from '../types/vocab';
import { AudioButton } from './AudioControls';
import { CardStatusPill, ToneBadges } from './ToneBadges';

interface DeckBrowserProps {
  cards: EffectiveCard[];
  onEditCard: (card: EffectiveCard) => void;
}

export function DeckBrowser({ cards, onEditCard }: DeckBrowserProps) {
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<'active' | 'reference'>('active');

  const now = Date.now();
  const normQuery = stripDiacritics(query.trim().toLowerCase());

  const activeList = useMemo(() => {
    return cards
      .filter((c) => !c.isReference || c.isPromoted)
      .filter((c) => {
        if (!normQuery) return true;
        const haystack = stripDiacritics(
          `${c.english} ${c.vietnamese} ${c.phoneticGuide} ${c.mnemonicHook ?? ''} ${c.notes}`.toLowerCase(),
        );
        return haystack.includes(normQuery);
      })
      .sort((a, b) => {
        const sA = a.stageNumber ?? 9999;
        const sB = b.stageNumber ?? 9999;
        if (sA !== sB) return sA - sB;
        return String(a.localId).localeCompare(String(b.localId), undefined, { numeric: true });
      });
  }, [cards, normQuery]);

  const referenceList = useMemo(() => {
    return cards
      .filter((c) => c.isReference)
      .filter((c) => {
        if (!normQuery) return true;
        const haystack = stripDiacritics(
          `${c.english} ${c.vietnamese} ${c.phoneticGuide} ${c.notes}`.toLowerCase(),
        );
        return haystack.includes(normQuery);
      });
  }, [cards, normQuery]);

  const groupedActive = useMemo(() => {
    const groups = new Map<string, EffectiveCard[]>();
    for (const card of activeList) {
      const label = card.isReference ? 'Promoted Reference Notes' : card.stageLabel;
      const list = groups.get(label) ?? [];
      list.push(card);
      groups.set(label, list);
    }
    return Array.from(groups.entries());
  }, [activeList]);

  return (
    <div className="space-y-4 pb-6">
      <header className="pt-2">
        <h1 className="text-2xl font-extrabold text-white">Deck & Mnemonics</h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Tap any card to edit its mnemonic hook or hear Hanoi audio.
        </p>
      </header>

      {/* Search */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search English, Vietnamese (accent-free), or hook..."
          className="h-11 w-full rounded-2xl border border-slate-800 bg-slate-900 pl-10 pr-4 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
        />
      </div>

      {/* Active vs Reference Tabs */}
      <div className="flex items-center gap-1.5 rounded-2xl border border-slate-800 bg-slate-900 p-1">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`flex-1 rounded-xl py-2 text-xs font-semibold transition-colors ${
            tab === 'active' ? 'bg-slate-800 text-amber-300' : 'text-slate-400 hover:text-white'
          }`}
        >
          Active Stages ({cards.filter((c) => !c.isReference || c.isPromoted).length})
        </button>
        <button
          type="button"
          onClick={() => setTab('reference')}
          className={`flex-1 rounded-xl py-2 text-xs font-semibold transition-colors ${
            tab === 'reference' ? 'bg-slate-800 text-emerald-300' : 'text-slate-400 hover:text-white'
          }`}
        >
          Reference Notes ({cards.filter((c) => c.isReference).length})
        </button>
      </div>

      {tab === 'active' ? (
        groupedActive.length === 0 ? (
          <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-8 text-center text-sm text-slate-400">
            No matching cards found.
          </div>
        ) : (
          <div className="space-y-6">
            {groupedActive.map(([stageLabel, items]) => (
              <section key={stageLabel} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    {stageLabel}
                  </h2>
                  <span className="text-xs text-slate-500">{items.length} cards</span>
                </div>

                {items.map((card) => (
                  <div
                    key={card.id}
                    onClick={() => onEditCard(card)}
                    className="cursor-pointer rounded-3xl border border-slate-800 bg-slate-900/90 p-4 transition-colors hover:border-slate-700"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-lg font-extrabold text-amber-300">{card.vietnamese}</h3>
                          <CardStatusPill status={getCardStatus(card.progress, now)} />
                        </div>
                        <p className="text-sm font-semibold text-white">{card.english}</p>
                        {card.phoneticGuide && (
                          <p className="mt-0.5 text-xs text-sky-300">“{card.phoneticGuide}”</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <AudioButton card={card} size="sm" />
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditCard(card);
                          }}
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/80 text-slate-400 hover:text-white"
                          aria-label={`Edit ${card.vietnamese}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 flex justify-start">
                      <ToneBadges phrase={card.vietnamese} compact />
                    </div>

                    {card.mnemonicHook && (
                      <div className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-500/10 px-3 py-2 text-xs leading-relaxed text-amber-100">
                        <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                        <span>{card.mnemonicHook}</span>
                      </div>
                    )}
                  </div>
                ))}
              </section>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-3">
          <div className="flex items-start gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs text-slate-300">
            <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <p>
              Reference & distinction entries from <code className="text-emerald-300">additional_notes</code>{' '}
              live here so they don&apos;t clutter drills—unless you promote one with your own mnemonic.
            </p>
          </div>

          {referenceList.map((card) => (
            <div
              key={card.id}
              className="rounded-3xl border border-slate-800 bg-slate-900/90 p-4 space-y-3"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-lg font-extrabold text-emerald-300">{card.vietnamese}</h3>
                  <p className="text-sm font-semibold text-white">{card.english}</p>
                  {card.phoneticGuide && (
                    <p className="mt-0.5 text-xs text-sky-300">“{card.phoneticGuide}”</p>
                  )}
                </div>
                <AudioButton card={card} size="sm" />
              </div>

              <div className="flex justify-start">
                <ToneBadges phrase={card.vietnamese} compact />
              </div>

              {card.notes && <p className="text-xs leading-relaxed text-slate-300">{card.notes}</p>}

              <div className="flex items-center justify-between gap-2 pt-1">
                {card.isPromoted ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-300">
                    <Sparkles className="h-3.5 w-3.5" />
                    In Active Deck
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      await saveCardOverride(card.id, { promotedToActive: true });
                      onEditCard({ ...card, isPromoted: true });
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-500/20 px-3 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>Add Mnemonic & Promote</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => onEditCard(card)}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-700 px-3 text-xs font-semibold text-slate-300 hover:bg-slate-800"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>Edit</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
