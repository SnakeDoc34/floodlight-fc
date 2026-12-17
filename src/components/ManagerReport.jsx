import { ArrowLeft, Award, CheckCircle2, ClipboardCheck, Flag, GraduationCap, Star, Trash2 } from 'lucide-react';
import { computeSubjectMastery, computeXpRank, useGameStore } from '../store/useGameStore';
import { ALL_QUESTIONS, FINALS_QUESTIONS, SUBJECTS, getQuestionById } from '../data/questionBank';
import { summarizeSkills } from '../data/studyProgress';

const HUMANITIES_ORAL_CHECKS = [
  ['Aslan’s Four Signs', 'Recite all 4 signs from The Silver Chair in exact order: (1) greet old/dear friend at once, (2) north to ruined city of ancient giants, (3) obey stone writing "UNDER ME", (4) first person asking in Aslan’s name.'],
  ['Blank World Map & Coordinates', 'Point out all 7 continents (largest to smallest) and 5 oceans on a blank map, then read and write Latitude (N/S) first, Longitude (E/W) second.'],
  ['History Timeline & Figures', 'Walk through 1453 Constantinople, 1492 Columbus, 1517 Ninety-Five Theses, 1519 Magellan, and 1521 Diet of Worms, plus High Renaissance artists & Las Casas.'],
  ['Romans, Poetry & Writing', 'Explain Justification vs. Sanctification (Romans 3–8), recite Romans 8:1, 12:2 & Proverbs 1:10, and contrast Longfellow’s poems & Revising vs. Editing.'],
];

export function ManagerReport() {
  const setScreen = useGameStore((s) => s.setScreen);
  const xp = useGameStore((s) => s.xp);
  const bestMasteryPct = useGameStore((s) => s.bestMasteryPct);
  const masteryExamHistory = useGameStore((s) => s.masteryExamHistory);
  const questionStats = useGameStore((s) => s.questionStats);
  const flaggedIds = useGameStore((s) => s.flaggedIds);
  const missedLog = useGameStore((s) => s.missedLog);
  const missedQueue = useGameStore((s) => s.missedQueue);
  const matchHistory = useGameStore((s) => s.matchHistory);
  const clearMissedEntry = useGameStore((s) => s.clearMissedEntry);
  const restoreFlaggedQuestion = useGameStore((s) => s.restoreFlaggedQuestion);
  const startMatch = useGameStore((s) => s.startMatch);
  const startMasteryExam = useGameStore((s) => s.startMasteryExam);

  const mastery = computeSubjectMastery(questionStats);
  const subjectsList = Object.values(mastery);
  const xpRank = computeXpRank(xp);

  const totalAttempts = subjectsList.reduce((sum, s) => sum + s.attempts, 0);
  const totalCorrect = subjectsList.reduce((sum, s) => sum + s.correct, 0);
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  const totalStars = subjectsList.reduce((sum, s) => sum + s.stars, 0);

  const visibleMisses = missedLog.filter((item) => SUBJECTS.includes(item.subject));
  const finalsIds = new Set(FINALS_QUESTIONS.map((q) => q.id));
  const reviewCount = missedQueue.filter((e) => finalsIds.has(e.id) && e.reason !== 'pace').length;

  const skills = summarizeSkills(FINALS_QUESTIONS, questionStats, missedQueue, flaggedIds);
  const recommended = skills.filter((s) => s.priority > 0);
  const timedSkills = skills.filter((s) => s.timed > 0);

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
              <Award className="w-6 h-6 text-cyan-400" /> HUMANITIES MANAGER&apos;S REPORT
            </h1>
            <p className="text-xs text-slate-300">
              Tomorrow&apos;s Humanities Final prep across {ALL_QUESTIONS.length} comprehension questions
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hud-panel px-3 py-1.5 rounded-xl text-center border border-purple-400/40">
            <p className="text-[10px] uppercase text-purple-300">{xpRank.title}</p>
            <p className="font-mono font-bold text-base text-purple-200">{xp} XP</p>
          </div>
          <div className="hud-panel px-3 py-1.5 rounded-xl text-center">
            <p className="text-[10px] uppercase text-slate-400">Best Exam</p>
            <p className="font-mono font-bold text-base text-emerald-300">{bestMasteryPct}%</p>
          </div>
          <div className="hud-panel px-3 py-1.5 rounded-xl text-center">
            <p className="text-[10px] uppercase text-slate-400">Accuracy</p>
            <p className="font-mono font-bold text-base text-cyan-300">{overallAccuracy}%</p>
          </div>
          <div className="hud-panel px-3 py-1.5 rounded-xl text-center">
            <p className="text-[10px] uppercase text-slate-400">Stars</p>
            <p className="font-mono font-bold text-base text-amber-300">{totalStars}/25</p>
          </div>
        </div>
      </header>

      <main className="flex-1 custom-scroll space-y-5 pb-6 pr-1">
        {/* Adaptive Recommended Topics */}
        <section className="hud-panel rounded-2xl p-4 space-y-3">
          <h2 className="font-broadcast text-base font-bold text-cyan-200">
            RECOMMENDED NEXT TOPICS
          </h2>
          {recommended.length > 0 ? (
            <ul className="space-y-2">
              {recommended.slice(0, 5).map((skill) => (
                <li
                  key={skill.key}
                  className="rounded-xl bg-slate-900/85 border border-slate-700 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="text-sm font-bold text-white">
                      {skill.label}{' '}
                      <span className="text-xs font-normal text-slate-400">· {skill.subject}</span>
                    </p>
                    <p className="text-xs text-slate-300 mt-1">
                      {skill.pending
                        ? `${skill.pending} ${skill.pending === 1 ? 'card needs' : 'cards need'} an independent retry`
                        : 'Repeated correct answers took longer'}
                      {skill.timed > 0 && ` · Median ${skill.medianSeconds}s (${skill.timed} timed)`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => startMatch('local_derby', skill.subject, skill.key)}
                    className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 text-xs font-semibold"
                  >
                    Practice {skill.label}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-slate-300">
              No topics are flagged for extra practice yet. Play a fixture or Mastery Exam to build the report.
            </p>
          )}

          {timedSkills.length > 0 && (
            <details className="text-xs text-slate-300">
              <summary className="cursor-pointer py-1 text-cyan-200">
                Recent answer times by topic
              </summary>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-slate-700">
                      <th scope="col" className="p-2">Topic</th>
                      <th scope="col" className="p-2">Median time</th>
                      <th scope="col" className="p-2">Timed answers</th>
                      <th scope="col" className="p-2">Recent misses</th>
                      <th scope="col" className="p-2">With help</th>
                    </tr>
                  </thead>
                  <tbody>
                    {timedSkills.map((s) => (
                      <tr key={s.key} className="border-b border-slate-800">
                        <th scope="row" className="p-2 font-medium">{s.label}</th>
                        <td className="p-2">{s.medianSeconds}s</td>
                        <td className="p-2">{s.timed}</td>
                        <td className="p-2">{s.misses}</td>
                        <td className="p-2">{s.helped}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </details>
          )}
        </section>

        {/* Humanities Subject Mastery Table */}
        <section className="hud-panel rounded-2xl p-4 overflow-x-auto">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h2 className="font-broadcast text-base font-bold text-cyan-200">
              HUMANITIES PILLAR MASTERY
            </h2>
            <button
              type="button"
              onClick={startMasteryExam}
              className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-purple-400 to-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5"
            >
              <GraduationCap className="w-3.5 h-3.5" /> Open Fresh 20Q Mastery Quiz
            </button>
          </div>
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <caption className="sr-only">
              Accuracy, mastered questions, and mastery stars per Humanities subject
            </caption>
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 text-xs uppercase">
                <th scope="col" className="py-2 pr-4">Humanities Pillar</th>
                <th scope="col" className="py-2 px-3">Accuracy</th>
                <th scope="col" className="py-2 px-3">Mastered</th>
                <th scope="col" className="py-2 px-3">Mastery Stars</th>
                <th scope="col" className="py-2 pl-3 text-right">Targeted Drill</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {subjectsList.map((row) => (
                <tr key={row.subject} className="hover:bg-slate-800/35">
                  <th scope="row" className="py-2.5 pr-4 font-bold text-white">
                    {row.subject}
                  </th>
                  <td className="py-2.5 px-3 font-mono text-cyan-300">
                    {row.attempts > 0 ? `${row.accuracy}% (${row.correct}/${row.attempts})` : '—'}
                  </td>
                  <td className="py-2.5 px-3 font-mono text-slate-200">
                    {row.masteredCount}/{row.totalQuestions}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-0.5" aria-label={`${row.stars} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((starNum) => (
                        <Star
                          key={starNum}
                          className={`w-4 h-4 ${
                            starNum <= row.stars
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="py-2.5 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => startMatch('local_derby', row.subject)}
                      className="px-3 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/40 text-cyan-200 text-xs font-semibold transition"
                    >
                      Drill {row.subject}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        {/* Mastery Exam History */}
        {masteryExamHistory && masteryExamHistory.length > 0 && (
          <section className="hud-panel rounded-2xl p-4">
            <h2 className="font-broadcast text-base font-bold text-purple-200 mb-2.5 flex items-center gap-2">
              <GraduationCap className="w-4 h-4" /> MASTERY EXAM ATTEMPTS
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm">
              {masteryExamHistory.slice(0, 6).map((ex) => (
                <li
                  key={ex.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/75 border border-purple-500/30 rounded-xl px-3.5 py-2"
                >
                  <span className="font-bold text-white">15Q Humanities Mastery Exam</span>
                  <span className="font-mono text-cyan-300">
                    {ex.correctCount}/{ex.totalQuestions} ({ex.scorePct}%)
                  </span>
                  <span className="font-mono font-bold text-purple-300">+{ex.xpAwarded} XP</span>
                  <span className="font-mono text-amber-300">+{ex.coinsEarned}c</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Exact Missed Questions for Oral Review */}
        <section className="hud-panel rounded-2xl p-4 space-y-3">
          <div>
            <h2 className="font-broadcast text-base font-bold text-amber-200 flex items-center gap-2">
              <ClipboardCheck className="w-4 h-4" /> EXACT MISSED HUMANITIES ITEMS FOR ORAL REVIEW ({visibleMisses.length})
            </h2>
            <p className="text-xs text-slate-400">
              {reviewCount} Humanities cards queued. Missed cards clear after two spaced, unassisted correct answers.
            </p>
          </div>

          {visibleMisses.length === 0 ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-4 flex items-center gap-3 text-emerald-200 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>No missed Humanities questions logged yet! Take the 15Q Mastery Exam or play a fixture to track tricky concepts.</span>
            </div>
          ) : (
            <ul className="space-y-3">
              {visibleMisses.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl bg-slate-900/85 border border-slate-700/80 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[11px] font-bold uppercase">
                        {item.subject}
                      </span>
                      <span className="text-xs text-slate-400">
                        {item.topic}
                        {Number.isFinite(item.elapsedMs) ? ` · ${Math.round(item.elapsedMs / 1000)}s` : ''}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => clearMissedEntry(item.id)}
                      className="text-xs text-slate-400 hover:text-emerald-300 flex items-center gap-1"
                      title="Mark reviewed orally"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Reviewed
                    </button>
                  </div>
                  <p className="text-sm font-bold text-white">{item.prompt}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg bg-rose-500/10 border border-rose-400/30 px-2.5 py-1.5 text-rose-200">
                      <strong>Ryder answered:</strong> {item.wrongAnswer}
                    </div>
                    <div className="rounded-lg bg-emerald-500/10 border border-emerald-400/30 px-2.5 py-1.5 text-emerald-200">
                      <strong>Correct answer:</strong> {item.correctAnswer}
                    </div>
                  </div>
                  <p className="text-xs text-slate-300">
                    <strong>Oral Cue:</strong> {item.explanation}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Tonight's Oral Handout Checks */}
        <section className="hud-panel rounded-2xl p-4 space-y-3">
          <h2 className="font-broadcast text-base font-bold text-cyan-200">
            TONIGHT&apos;S HUMANITIES ORAL &amp; PAPER CHECKLIST
          </h2>
          <ul className="grid gap-3 sm:grid-cols-2">
            {HUMANITIES_ORAL_CHECKS.map(([label, prompt]) => (
              <li key={label} className="rounded-xl bg-slate-900/85 border border-slate-700 p-3 text-sm text-slate-300">
                <h3 className="mb-1 font-bold text-white">{label}</h3>
                <p>{prompt}</p>
              </li>
            ))}
          </ul>
        </section>

        {flaggedIds.length > 0 && (
          <section className="hud-panel rounded-2xl p-4 space-y-3">
            <h2 className="font-broadcast text-base font-bold text-amber-200 flex items-center gap-2">
              <Flag className="w-4 h-4" /> FLAGGED QUESTIONS ({flaggedIds.length})
            </h2>
            <p className="text-xs text-slate-300">Check these against the class guide before returning them to play.</p>
            <ul className="space-y-2">
              {flaggedIds.map(getQuestionById).filter(Boolean).map((q) => (
                <li
                  key={q.id}
                  className="rounded-xl bg-slate-900/85 border border-slate-700 p-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <span className="text-sm text-white">{q.subject} · {q.prompt}</span>
                  <button
                    type="button"
                    onClick={() => restoreFlaggedQuestion(q.id)}
                    className="px-3 py-1.5 rounded-lg border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 text-xs"
                  >
                    Return to practice
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {matchHistory.length > 0 && (
          <section className="hud-panel rounded-2xl p-4">
            <h2 className="font-broadcast text-base font-bold text-slate-200 mb-2">
              RECENT FIXTURES
            </h2>
            <ul className="space-y-2 text-xs sm:text-sm">
              {matchHistory.slice(0, 6).map((m) => (
                <li
                  key={m.id}
                  className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/75 border border-slate-800 rounded-xl px-3.5 py-2"
                >
                  <span className="font-semibold text-white">{m.tournamentName}</span>
                  <span className="font-mono text-cyan-300">
                    FFC {m.homeScore} - {m.awayScore}
                  </span>
                  <span className="text-slate-300">
                    {m.accuracy == null ? 'No first-try answers' : `${m.accuracy}% accuracy`}
                  </span>
                  <span className="font-mono text-amber-300">+{m.coinsEarned}c</span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}
