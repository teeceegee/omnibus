import { useMemo } from 'react';
import { Volume2 } from 'lucide-react';
import { playCardAudio } from '../lib/audio';
import { analyzePhraseTones, NORTHERN_TONE_GUIDE, TONE_ORDER } from '../lib/tones';
import type { EffectiveCard, ToneKey } from '../types/vocab';

interface ToneGuideProps {
  cards: EffectiveCard[];
}

export function ToneGuide({ cards }: ToneGuideProps) {
  const examplesByTone = useMemo(() => {
    const map = new Map<ToneKey, EffectiveCard[]>();
    for (const key of TONE_ORDER) {
      map.set(key, []);
    }
    for (const card of cards) {
      const syllables = analyzePhraseTones(card.vietnamese);
      const seenForCard = new Set<ToneKey>();
      for (const syl of syllables) {
        if (seenForCard.has(syl.tone.key)) continue;
        seenForCard.add(syl.tone.key);
        const bucket = map.get(syl.tone.key);
        if (bucket && bucket.length < 3) {
          bucket.push(card);
        }
      }
    }
    return map;
  }, [cards]);

  return (
    <div className="space-y-4 pb-6">
      <header className="pt-2">
        <h1 className="text-2xl font-extrabold text-white">Northern 6-Tone Guide</h1>
        <p className="mt-0.5 text-xs text-slate-400">
          Hanoi keeps all 6 tones distinct — tap any example chip below to hear it.
        </p>
      </header>

      {/* Hanoi Dialect Quick Rules */}
      <section className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs leading-relaxed text-amber-100">
        <p className="font-bold uppercase tracking-wider text-amber-400">Hanoi Pronunciation Keys</p>
        <ul className="mt-2 space-y-1.5 list-disc pl-4">
          <li>
            <strong>Hỏi vs Ngã:</strong> Hanoi sharply separates dipping <em>hỏi</em> (<strong>Cảm</strong> ơn)
            from creaky-broken rising <em>ngã</em> (Xin <strong>lỗi</strong>, <strong>sữa</strong>).
          </li>
          <li>
            <strong>d / gi / r → “z”:</strong> <em>Không có <strong>gì</strong></em> sounds like{' '}
            <em>“comb co-<strong>zy</strong>”</em> in Hanoi.
          </li>
          <li>
            <strong>Đ / đ:</strong> Hard English “d” (<em><strong>Đá</strong></em>), never a “z”.
          </li>
          <li>
            <strong>Clipped endings (-c, -t, -p, -ch):</strong> Unreleased stop — close your mouth/tongue without puffing air out (<em>Nướ<strong>c</strong></em>, <em>Tạm biệ<strong>t</strong></em>).
          </li>
        </ul>
      </section>

      {/* 6 Tone Cards */}
      <div className="space-y-3">
        {TONE_ORDER.map((toneKey) => {
          const tone = NORTHERN_TONE_GUIDE[toneKey];
          const examples = examplesByTone.get(toneKey) ?? [];

          return (
            <section
              key={toneKey}
              className="rounded-3xl border border-slate-800 bg-slate-900/90 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 text-xs font-bold ${tone.badgeClass}`}>
                      {tone.name} · {tone.englishName}
                    </span>
                    <span className="text-xs font-semibold text-slate-400">{tone.exampleMark}</span>
                  </div>
                  <p className="mt-1.5 text-xs font-semibold text-slate-300">
                    {tone.pitchLabel} · <span className="text-slate-400">{tone.markName}</span>
                  </p>
                </div>

                <div className="flex h-11 w-14 shrink-0 items-center justify-center rounded-2xl border border-slate-800 bg-slate-950">
                  <svg
                    viewBox="0 0 24 22"
                    className="h-6 w-8"
                    fill="none"
                    stroke={tone.accentColor}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d={tone.contourSvgPath} />
                  </svg>
                </div>
              </div>

              <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{tone.northernTip}</p>

              {examples.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {examples.map((ex) => (
                    <button
                      key={`${toneKey}-${ex.id}`}
                      type="button"
                      onClick={() => playCardAudio(ex, 1)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/80 px-2.5 py-1.5 text-xs font-semibold text-slate-100 hover:border-amber-500/50 active:scale-95"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-amber-400" />
                      <span>{ex.vietnamese}</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
