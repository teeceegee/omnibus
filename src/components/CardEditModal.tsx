import { useState } from 'react';
import { RotateCcw, Sparkles, X } from 'lucide-react';
import { clearCardOverride, saveCardOverride } from '../db/database';
import type { EffectiveCard } from '../types/vocab';
import { AudioButton } from './AudioControls';
import { ToneBadges } from './ToneBadges';

interface CardEditModalProps {
  card: EffectiveCard;
  onClose: () => void;
}

export function CardEditModal({ card, onClose }: CardEditModalProps) {
  const [mnemonicHook, setMnemonicHook] = useState(card.mnemonicHook ?? '');
  const [phoneticGuide, setPhoneticGuide] = useState(card.phoneticGuide);
  const [notes, setNotes] = useState(card.notes);
  const [promotedToActive, setPromotedToActive] = useState(card.isPromoted);
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      await saveCardOverride(card.id, {
        mnemonicHook: mnemonicHook.trim() ? mnemonicHook.trim() : null,
        phoneticGuide: phoneticGuide.trim(),
        notes: notes.trim(),
        promotedToActive: card.isReference ? promotedToActive : undefined,
      });
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleReset() {
    setSaving(true);
    try {
      await clearCardOverride(card.id);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-t-3xl border border-slate-800 bg-slate-900 p-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-block rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] font-medium text-slate-300">
              {card.stageLabel}
            </span>
            <h2 className="mt-1 text-2xl font-bold text-white">{card.vietnamese}</h2>
            <p className="text-sm text-slate-300">{card.english}</p>
          </div>
          <div className="flex items-center gap-2">
            <AudioButton card={card} size="sm" label="Listen" />
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-800 text-slate-400 hover:text-white"
              aria-label="Close modal"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-3 flex justify-start">
          <ToneBadges phrase={card.vietnamese} />
        </div>

        <div className="mt-5 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-amber-400">
              Mnemonic Hook
            </label>
            <textarea
              rows={3}
              value={mnemonicHook}
              onChange={(e) => setMnemonicHook(e.target.value)}
              placeholder="Add your visual or sound-alike association..."
              className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 p-3 text-sm text-white placeholder-slate-500 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Phonetic Guide
            </label>
            <input
              type="text"
              value={phoneticGuide}
              onChange={(e) => setPhoneticGuide(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3 py-2.5 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Pronunciation & Usage Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-2xl border border-slate-700 bg-slate-950/80 p-3 text-sm text-white focus:border-amber-500 focus:outline-none"
            />
          </div>

          {card.isReference && (
            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <div className="flex items-center gap-2.5 pr-3">
                <Sparkles className="h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="text-sm font-semibold text-emerald-200">Include in Active Study Deck</p>
                  <p className="text-xs text-emerald-300/75">
                    Promote this reference note into Flashcards, Quiz, and Listening drills.
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={promotedToActive}
                onChange={(e) => setPromotedToActive(e.target.checked)}
                className="h-5 w-5 accent-emerald-500"
              />
            </label>
          )}
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          {card.hasOverride ? (
            <button
              type="button"
              disabled={saving}
              onClick={handleReset}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 text-xs font-semibold text-slate-300 hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Seed
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl px-4 text-sm font-semibold text-slate-300 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={handleSave}
              className="h-11 rounded-xl bg-amber-500 px-5 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
