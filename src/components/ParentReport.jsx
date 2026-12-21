import { useRef, useState } from 'react';
import { ArrowLeft, Award, BookOpen, CheckCircle2, ClipboardCheck, Download, Printer, Upload } from 'lucide-react';
import { CONCEPTS } from '../data/scienceCup/concepts';
import { ORIGINS_DEFERRAL_NOTE } from '../data/scienceCup/schema';
import { exportMastery } from '../data/mastery';
import { useGameStore } from '../store/useGameStore';
import { CompanionPack } from './CompanionPack';

export function ParentReport() {
  const setScreen = useGameStore((s) => s.setScreen);
  const missedLog = useGameStore((s) => s.missedLog);
  const missedQueue = useGameStore((s) => s.missedQueue);
  const masteryByConcept = useGameStore((s) => s.masteryByConcept);
  const unlockedSpecimens = useGameStore((s) => s.unlockedSpecimens);
  const exportSaveJSON = useGameStore((s) => s.exportSaveJSON);
  const importSaveJSON = useGameStore((s) => s.importSaveJSON);
  const seedSampleMissedConcepts = useGameStore((s) => s.seedSampleMissedConcepts);
  const [companionOpen, setCompanionOpen] = useState(false);
  const [saveText, setSaveText] = useState('');
  const [status, setStatus] = useState('');
  const fileRef = useRef(null);

  const missedConceptIds = [...new Set(missedLog.map((item) => item.concept_id).filter(Boolean))];
  const mastered = CONCEPTS.filter((c) => {
    const rec = masteryByConcept[c.concept_id];
    return rec && (rec.state === 'mastered' || rec.state === 'retained' || rec.unassisted_correct >= 2);
  });

  const handleExport = () => {
    const payload = exportSaveJSON();
    setSaveText(payload);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'science-cup-progress.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatus('Progress JSON exported.');
  };

  const handleImport = () => {
    const res = importSaveJSON(saveText);
    setStatus(res.ok ? 'Progress imported.' : `Import failed: ${res.error}`);
  };

  if (companionOpen) {
    return <CompanionPack onClose={() => setCompanionOpen(false)} />;
  }

  return (
    <div className="relative z-10 h-full flex flex-col max-w-6xl mx-auto p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setScreen('menu')}
            className="hud-panel px-3.5 py-2 rounded-xl text-slate-200 hover:text-white flex items-center gap-1.5 text-sm font-semibold"
          >
            <ArrowLeft className="w-4 h-4" /> Menu
          </button>
          <div>
            <h1 className="font-broadcast text-2xl sm:text-3xl font-bold text-white flex items-center gap-2">
              <Award className="w-6 h-6 text-cyan-400" /> PARENT REPORT
            </h1>
            <p className="text-xs text-slate-300">Science Cup v0.1 • ages 8–10 • local progress only</p>
          </div>
        </div>
      </header>

      <main className="flex-1 custom-scroll space-y-5 pb-6 pr-1">
        <section className="hud-panel rounded-2xl p-4 space-y-2 border border-amber-400/40">
          <h2 className="font-broadcast text-base font-bold text-amber-200">NOTE FOR PARENTS</h2>
          <p className="text-sm text-slate-200">{ORIGINS_DEFERRAL_NOTE}</p>
        </section>

        <section className="hud-panel rounded-2xl p-4 space-y-3">
          <h2 className="font-broadcast text-base font-bold text-cyan-200">CONCEPT MASTERY</h2>
          <p className="text-xs text-slate-400">
            {mastered.length} mastered • {missedConceptIds.length} missed • {unlockedSpecimens.length} specimen cards • {missedQueue.length} review cards queued
          </p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {CONCEPTS.map((concept) => {
              const rec = masteryByConcept[concept.concept_id] || {};
              const missed = missedConceptIds.includes(concept.concept_id);
              const exported = exportMastery(rec);
              return (
                <li key={concept.concept_id} className="rounded-xl bg-slate-900/85 border border-slate-700 p-3">
                  <p className="text-xs font-mono text-cyan-300">{concept.concept_id}</p>
                  <p className="text-sm font-bold text-white mt-1">{concept.objective}</p>
                  <p className="text-xs text-slate-300 mt-1">
                    State: {exported?.state || 'introduced'} • evidence {exported?.evidence_count || 0}
                    {missed ? ' • needs review' : ''}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>

        <section className="hud-panel rounded-2xl p-4 space-y-3">
          <h2 className="font-broadcast text-base font-bold text-amber-200 flex items-center gap-2">
            <ClipboardCheck className="w-4 h-4" /> MISSED CONCEPTS ({missedConceptIds.length})
          </h2>
          <p className="text-xs text-slate-400">
            A missed concept stays in the spaced-review queue until two spaced independent correct answers.
          </p>
          {missedLog.length === 0 ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-4 flex items-center gap-3 text-emerald-200 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>No missed science concepts logged yet. Play a match, or seed sample misses for review.</span>
            </div>
          ) : (
            <ul className="space-y-3">
              {missedLog.map((item) => {
                const concept = CONCEPTS.find((c) => c.concept_id === item.concept_id);
                return (
                  <li key={`${item.id}-${item.timestamp}`} className="rounded-xl bg-slate-900/85 border border-slate-700 p-3.5 space-y-2">
                    <p className="text-xs font-mono text-cyan-300">{item.concept_id}</p>
                    <p className="text-sm font-bold text-white">{item.prompt}</p>
                    <p className="text-xs text-rose-200">Answered: {item.wrongAnswer}</p>
                    <p className="text-xs text-emerald-200">Correct: {item.correctAnswer}</p>
                    <p className="text-xs text-slate-300">{concept?.parent_explanation || item.explanation}</p>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="hud-panel rounded-2xl p-4 space-y-3">
          <h2 className="font-broadcast text-base font-bold text-cyan-200">PROGRESS TOOLS</h2>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={seedSampleMissedConcepts} className="px-3.5 py-2 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold">
              Seed Sample Missed Concepts
            </button>
            <button type="button" onClick={() => setCompanionOpen(true)} className="px-3.5 py-2 rounded-lg bg-cyan-500 text-slate-950 text-xs font-bold flex items-center gap-1.5">
              <Printer className="w-3.5 h-3.5" /> Open / Print Companion Pack
            </button>
            <button type="button" onClick={handleExport} className="px-3.5 py-2 rounded-lg bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5">
              <Download className="w-3.5 h-3.5" /> Export JSON
            </button>
            <button type="button" onClick={() => fileRef.current?.click()} className="px-3.5 py-2 rounded-lg bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5">
              <Upload className="w-3.5 h-3.5" /> Choose JSON File
            </button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setSaveText(await file.text());
              }}
            />
          </div>
          <textarea
            rows={5}
            value={saveText}
            onChange={(e) => setSaveText(e.target.value)}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 font-mono text-xs text-cyan-100"
            placeholder="Paste exported progress JSON here to import"
          />
          <button type="button" onClick={handleImport} className="px-3.5 py-2 rounded-lg bg-emerald-400 text-slate-950 text-xs font-bold flex items-center gap-1.5">
            <BookOpen className="w-3.5 h-3.5" /> Import JSON
          </button>
          {status && <p className="text-xs text-emerald-300">{status}</p>}
        </section>
      </main>
    </div>
  );
}
