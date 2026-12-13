import { ArrowLeft, Award, CheckCircle2, ClipboardCheck, Star, Trash2 } from 'lucide-react';
import { computeSubjectMastery, useGameStore } from '../store/useGameStore';
import { ALL_QUESTIONS } from '../data/questionBank';

export function ManagerReport() {
  const setScreen = useGameStore((s) => s.setScreen);
  const questionStats = useGameStore((s) => s.questionStats);
  const missedLog = useGameStore((s) => s.missedLog);
  const missedQueue = useGameStore((s) => s.missedQueue);
  const matchHistory = useGameStore((s) => s.matchHistory);
  const clearMissedEntry = useGameStore((s) => s.clearMissedEntry);
  const startMatch = useGameStore((s) => s.startMatch);

  const mastery = computeSubjectMastery(questionStats);
  const subjectsList = Object.values(mastery);

  const totalAttempts = subjectsList.reduce((sum, s) => sum + s.attempts, 0);
  const totalCorrect = subjectsList.reduce((sum, s) => sum + s.correct, 0);
  const overallAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;
  const totalStars = subjectsList.reduce((sum, s) => sum + s.stars, 0);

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
              <Award className="w-6 h-6 text-cyan-400" /> MANAGER&apos;S REPORT (PARENT VIEW)
            </h1>
            <p className="text-xs text-slate-300">
              Non-math finals mastery across {ALL_QUESTIONS.length} curriculum questions • Oral review queue
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hud-panel px-3.5 py-2 rounded-xl text-center">
            <p className="text-[10px] uppercase text-slate-400">Overall Accuracy</p>
            <p className="font-mono font-bold text-lg text-cyan-300">{overallAccuracy}%</p>
          </div>
          <div className="hud-panel px-3.5 py-2 rounded-xl text-center">
            <p className="text-[10px] uppercase text-slate-400">Mastery Stars</p>
            <p className="font-mono font-bold text-lg text-amber-300">{totalStars}/35</p>
          </div>
        </div>
      </header>

      <main className="flex-1 custom-scroll space-y-5 pb-6 pr-1">
        {/* Subject Mastery Table */}
        <section className="hud-panel rounded-2xl p-4 overflow-x-auto">
          <h2 className="font-broadcast text-base font-bold text-cyan-200 mb-3">
            SUBJECT MASTERY BREAKDOWN
          </h2>
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <caption className="sr-only">
              Accuracy, mastered questions, and mastery stars per non-math subject
            </caption>
            <thead>
              <tr className="border-b border-slate-700 text-slate-400 text-xs uppercase">
                <th scope="col" className="py-2 pr-4">Subject</th>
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

        {/* Exact Missed Questions for Parent Oral Review */}
        <section className="hud-panel rounded-2xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-broadcast text-base font-bold text-amber-200 flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4" /> EXACT MISSED QUESTIONS FOR ORAL REVIEW ({missedLog.length})
              </h2>
              <p className="text-xs text-slate-400">
                Also queued in Ryder&apos;s spaced-repetition deck ({missedQueue.length} active) until answered right twice.
              </p>
            </div>
          </div>

          {missedLog.length === 0 ? (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-400/30 p-4 flex items-center gap-3 text-emerald-200 text-sm">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <span>No missed questions logged yet! Play a fixture to track any tricky spots for oral review.</span>
            </div>
          ) : (
            <ul className="space-y-3">
              {missedLog.map((item) => (
                <li
                  key={item.id}
                  className="rounded-xl bg-slate-900/85 border border-slate-700/80 p-3.5 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[11px] font-bold uppercase">
                        {item.subject}
                      </span>
                      <span className="text-xs text-slate-400">{item.topic}</span>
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

        {/* Recent Match Log */}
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
                  <span className="text-slate-300">{m.accuracy}% accuracy</span>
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
