import { useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Download, FileUp, PlusCircle, Trash2, Upload } from 'lucide-react';
import {
  exportFullBackup,
  importCourseMerge,
  importFullBackup,
  resetAllProgress,
} from '../db/database';
import { parseCourseJSON } from '../lib/importer';
import type { AppSettings, StudyDirection } from '../types/vocab';

interface ManageViewProps {
  settings: AppSettings;
  totalCards: number;
  onUpdateSettings: (patch: Partial<AppSettings>) => Promise<void>;
}

export function ManageView({ settings, totalCards, onUpdateSettings }: ManageViewProps) {
  const [jsonInput, setJsonInput] = useState('');
  const [importStatus, setImportStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [backupStatus, setBackupStatus] = useState<{ ok: boolean; message: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const stageFileRef = useRef<HTMLInputElement>(null);
  const backupFileRef = useRef<HTMLInputElement>(null);

  const livePreview = useMemo(() => {
    const trimmed = jsonInput.trim();
    if (!trimmed) return null;
    try {
      const parsed = parseCourseJSON(JSON.parse(trimmed) as unknown, 'imported');
      const byStage = new Map<string, number>();
      for (const c of parsed.cards) {
        byStage.set(c.stageLabel, (byStage.get(c.stageLabel) ?? 0) + 1);
      }
      const summary = Array.from(byStage.entries())
        .map(([label, count]) => `${label}: ${count}`)
        .join(' · ');
      return { ok: true as const, summary, count: parsed.cards.length };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : 'Invalid JSON',
      };
    }
  }, [jsonInput]);

  async function handleMergeStages() {
    setImportStatus(null);
    try {
      const parsedJson: unknown = JSON.parse(jsonInput.trim());
      const res = await importCourseMerge(parsedJson);
      setImportStatus({
        ok: true,
        message: `Merged ${res.totalParsed} items (${res.added} new, ${res.updated} updated). SRS progress preserved.`,
      });
      setJsonInput('');
    } catch (err) {
      setImportStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to import JSON.',
      });
    }
  }

  async function handleStageFileUpload(file: File | undefined) {
    if (!file) return;
    const text = await file.text();
    setJsonInput(text);
    setImportStatus(null);
  }

  async function handleExportBackup() {
    setBackupStatus(null);
    const payload = await exportFullBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omnibus-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupStatus({ ok: true, message: 'Backup JSON downloaded.' });
  }

  async function handleImportBackup(file: File | undefined) {
    if (!file) return;
    setBackupStatus(null);
    try {
      const parsed: unknown = JSON.parse(await file.text());
      await importFullBackup(parsed);
      setBackupStatus({ ok: true, message: 'Full backup restored.' });
    } catch (err) {
      setBackupStatus({
        ok: false,
        message: err instanceof Error ? err.message : 'Failed to restore backup.',
      });
    }
  }

  async function handleResetProgress() {
    await resetAllProgress();
    setConfirmReset(false);
    setBackupStatus({ ok: true, message: 'Review history reset; your cards & mnemonics are intact.' });
  }

  return (
    <div className="space-y-5 pb-6">
      <header className="pt-2">
        <h1 className="text-2xl font-extrabold text-white">Manage & Add Stages</h1>
        <p className="mt-0.5 text-xs text-slate-400">
          {totalCards} cards stored offline on this device.
        </p>
      </header>

      {/* Paste / Upload New Stages */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-bold text-white">Import Stage JSON</h2>
          </div>

          <input
            ref={stageFileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              void handleStageFileUpload(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => stageFileRef.current?.click()}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 text-xs font-semibold text-slate-200 hover:bg-slate-700"
          >
            <FileUp className="h-3.5 w-3.5" />
            <span>Load .json</span>
          </button>
        </div>

        <p className="text-xs leading-relaxed text-slate-400">
          Paste JSON from future Gemini sessions (e.g. <code className="text-amber-300">stage_3</code>,{' '}
          <code className="text-amber-300">stage_4</code>). Existing review progress and custom edits are
          preserved.
        </p>

        <textarea
          rows={5}
          value={jsonInput}
          onChange={(e) => setJsonInput(e.target.value)}
          placeholder='{"stage_3": [{"id": 1, "english": "...", "vietnamese": "...", "phonetic_guide": "...", "mnemonic_hook": "..."}]}'
          className="w-full rounded-2xl border border-slate-700 bg-slate-950 p-3 font-mono text-xs text-slate-100 placeholder-slate-600 focus:border-amber-500 focus:outline-none"
        />

        {livePreview && (
          <div
            className={`rounded-xl border px-3 py-2 text-xs ${
              livePreview.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            {livePreview.ok ? `Ready to merge (${livePreview.summary})` : livePreview.error}
          </div>
        )}

        <button
          type="button"
          disabled={!livePreview?.ok}
          onClick={() => void handleMergeStages()}
          className="h-11 w-full rounded-2xl bg-amber-500 text-sm font-bold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
        >
          Merge into Omnibus
        </button>

        {importStatus && (
          <div
            className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs ${
              importStatus.ok
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
            }`}
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{importStatus.message}</span>
          </div>
        )}
      </section>

      {/* Study Preferences */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-4 space-y-4">
        <h2 className="text-base font-bold text-white">Study Settings</h2>

        <div>
          <label className="text-xs font-semibold text-slate-400">Default Flashcard Direction</label>
          <div className="mt-2 grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-950 p-1">
            {(
              [
                { value: 'en-to-vi', label: 'EN → VI' },
                { value: 'vi-to-en', label: 'VI → EN' },
                { value: 'mixed', label: 'Mixed' },
              ] as Array<{ value: StudyDirection; label: string }>
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => void onUpdateSettings({ direction: opt.value })}
                className={`rounded-xl py-2 text-xs font-semibold ${
                  settings.direction === opt.value
                    ? 'bg-slate-800 text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-3">
          <div>
            <p className="text-sm font-semibold text-white">Auto-play Hanoi audio on flip</p>
            <p className="text-xs text-slate-400">Plays pronunciation automatically when revealing a card.</p>
          </div>
          <input
            type="checkbox"
            checked={settings.autoPlayAudio}
            onChange={(e) => void onUpdateSettings({ autoPlayAudio: e.target.checked })}
            className="h-5 w-5 accent-amber-500"
          />
        </label>

        <div>
          <label className="text-xs font-semibold text-slate-400">Default Playback Speed</label>
          <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-950 p-1">
            <button
              type="button"
              onClick={() => void onUpdateSettings({ playbackRate: 1 })}
              className={`rounded-xl py-2 text-xs font-semibold ${
                settings.playbackRate === 1 ? 'bg-slate-800 text-amber-300' : 'text-slate-400'
              }`}
            >
              1× Natural Hanoi
            </button>
            <button
              type="button"
              onClick={() => void onUpdateSettings({ playbackRate: 0.75 })}
              className={`rounded-xl py-2 text-xs font-semibold ${
                settings.playbackRate === 0.75 ? 'bg-slate-800 text-amber-300' : 'text-slate-400'
              }`}
            >
              0.75× Slow & Clear
            </button>
          </div>
        </div>
      </section>

      {/* Backup & Restore */}
      <section className="rounded-3xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <h2 className="text-base font-bold text-white">Backup & Restore</h2>
        <p className="text-xs text-slate-400">
          Export your vocabulary, custom mnemonics, and spaced-repetition schedule to a JSON file.
        </p>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void handleExportBackup()}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-xs font-bold text-white hover:bg-slate-700"
          >
            <Download className="h-4 w-4 text-amber-400" />
            <span>Export Backup</span>
          </button>

          <input
            ref={backupFileRef}
            type="file"
            accept=".json,application/json"
            className="hidden"
            onChange={(e) => {
              void handleImportBackup(e.target.files?.[0]);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => backupFileRef.current?.click()}
            className="flex h-11 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-800 text-xs font-bold text-white hover:bg-slate-700"
          >
            <Upload className="h-4 w-4 text-sky-400" />
            <span>Restore Backup</span>
          </button>
        </div>

        {backupStatus && (
          <p className={`text-xs ${backupStatus.ok ? 'text-emerald-300' : 'text-rose-300'}`}>
            {backupStatus.message}
          </p>
        )}
      </section>

      {/* Reset Progress */}
      <section className="rounded-3xl border border-rose-500/20 bg-rose-950/15 p-4 space-y-3">
        <div className="flex items-center gap-2 text-rose-300">
          <AlertTriangle className="h-4 w-4" />
          <h2 className="text-sm font-bold">Reset Learning Progress</h2>
        </div>
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-300"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Reset SRS Schedule</span>
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void handleResetProgress()}
              className="h-10 rounded-xl bg-rose-600 px-4 text-xs font-bold text-white"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="h-10 rounded-xl bg-slate-800 px-4 text-xs font-semibold text-slate-300"
            >
              Cancel
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
