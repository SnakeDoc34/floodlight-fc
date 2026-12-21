import { ArrowLeft, Printer } from 'lucide-react';
import { CONCEPTS, CONCEPT_BY_ID } from '../data/scienceCup/concepts';
import { SCIENCE_QUESTIONS } from '../data/scienceCup/questions';
import { STORY_SKELETONS } from '../data/scienceCup/storySkeletons';
import { ORIGINS_DEFERRAL_NOTE } from '../data/scienceCup/schema';
import { StoryIllustration } from '../data/scienceCup/illustrations';
import { useGameStore } from '../store/useGameStore';

const DEFAULT_REVIEW_CONCEPTS = [
  'sci.8_10.cells.organelles',
  'sci.8_10.weather.pressure_clouds',
  'sci.8_10.simple_machines.lever',
  'sci.8_10.water_cycle.stages',
];

function questionsForConcepts(conceptIds) {
  return SCIENCE_QUESTIONS.filter((q) => q.concept_ids.some((id) => conceptIds.includes(id))).slice(0, 8);
}

export function CompanionPack({ onClose }) {
  const missedLog = useGameStore((s) => s.missedLog);
  const missedConceptIds = [...new Set(missedLog.map((item) => item.concept_id).filter(Boolean))];
  const reviewIds = missedConceptIds.length ? missedConceptIds : DEFAULT_REVIEW_CONCEPTS;
  const worksheet = questionsForConcepts(reviewIds);
  const pages = [
    { page: 1, kind: 'cover' },
    ...Array.from({ length: 9 }, (_, i) => ({ page: i + 2, kind: 'story' })),
  ];

  return (
    <div className="companion-root relative z-20 h-full overflow-y-auto bg-slate-950 text-slate-100 print:h-auto print:overflow-visible">
      <div className="no-print sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 p-3 bg-slate-950/95 border-b border-slate-800">
        <button type="button" onClick={onClose} className="hud-panel px-3 py-2 rounded-xl text-sm font-semibold flex items-center gap-1.5">
          <ArrowLeft className="w-4 h-4" /> Parent Report
        </button>
        <button type="button" onClick={() => window.print()} className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-sm font-bold flex items-center gap-1.5">
          <Printer className="w-4 h-4" /> Print Companion Pack
        </button>
      </div>

      <article className="print-sheet mx-auto max-w-[8.5in] bg-white text-slate-900 p-6 space-y-8">
        <header className="border-b border-slate-300 pb-3">
          <h1 className="text-2xl font-bold">Science Cup Companion Pack</h1>
          <p className="text-sm">Ages 8–10 • Targeted review worksheet and 10-page illustrated chapter book</p>
          <p className="text-xs mt-2">{ORIGINS_DEFERRAL_NOTE}</p>
        </header>

        <section className="worksheet-block">
          <h2 className="text-xl font-bold mb-2">Targeted Review Worksheet</h2>
          <p className="text-sm mb-3">
            Reviewing: {reviewIds.map((id) => CONCEPT_BY_ID[id]?.unit + ' / ' + id).join('; ')}
          </p>
          <ol className="space-y-4 list-decimal pl-5">
            {worksheet.map((q) => (
              <li key={q.question_id}>
                <p className="font-semibold">{q.stem}</p>
                <ul className="mt-1 text-sm">
                  {q.options.map((opt) => (
                    <li key={opt.id}>{opt.id.toUpperCase()}. {opt.text}</li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        </section>

        <section className="answer-key-block">
          <h2 className="text-xl font-bold mb-2">Verified Answer Key</h2>
          <ol className="space-y-2 list-decimal pl-5 text-sm">
            {worksheet.map((q) => {
              const correct = q.options.find((o) => o.id === q.answer_key);
              return (
                <li key={`key-${q.question_id}`}>
                  <strong>{q.answer_key.toUpperCase()}. {correct?.text}</strong> — {q.explanation}
                </li>
              );
            })}
          </ol>
        </section>

        {pages.map(({ page }) => {
          if (page === 1) {
            return (
              <section key={page} className="book-page">
                <p className="text-xs uppercase tracking-widest">Science Cup Field Journal • Page 1 of 10</p>
                <h2 className="text-3xl font-bold mt-4">The Science Cup Notebook</h2>
                <p className="mt-3 text-base">
                  This ten-page chapter book follows a careful young scientist through cells, weather, simple machines, and the water cycle.
                  Each scene uses a vetted fact, a callout, and a short check.
                </p>
                <StoryIllustration name="cycle" />
                <p className="mt-4 text-sm">Look closely, write what you notice, and talk through each check with a grown-up if you wish.</p>
              </section>
            );
          }
          const slots = STORY_SKELETONS.filter((slot) => slot.page === page);
          return (
            <section key={page} className="book-page">
              <p className="text-xs uppercase tracking-widest">Science Cup Field Journal • Page {page} of 10</p>
              {slots.map((slot) => (
                <div key={slot.concept_id} className="mt-3">
                  <h2 className="text-2xl font-bold">{slot.title}</h2>
                  <StoryIllustration name={slot.illustration} />
                  <p className="mt-2 text-sm leading-relaxed">{slot.scene}</p>
                  <p className="mt-2 text-sm font-semibold bg-amber-50 border border-amber-200 p-2">{slot.callout}</p>
                  <p className="mt-2 text-sm"><strong>Check:</strong> {slot.check.prompt}</p>
                  <p className="text-sm text-slate-600">Answer: {slot.check.answer}</p>
                </div>
              ))}
            </section>
          );
        })}

        <footer className="no-print text-xs text-slate-500">
          Concepts in this pack: {CONCEPTS.map((c) => c.concept_id).join(', ')}
        </footer>
      </article>
    </div>
  );
}
