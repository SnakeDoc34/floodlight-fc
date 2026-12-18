import { useState } from 'react';
import {
  Award,
  BookOpen,
  Coins,
  Dumbbell,
  GraduationCap,
  Lock,
  PackageOpen,
  Play,
  Settings,
  Shirt,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  computeClubOvr,
  computeSubjectMastery,
  computeXpRank,
  useGameStore,
} from '../store/useGameStore';
import { TOURNAMENTS } from '../data/catalog';
import { SUBJECTS } from '../data/questionBank';
import { WeeklyPlanModal } from './WeeklyPlanModal';

export function MainMenu({ onOpenSettings }) {
  const xp = useGameStore((s) => s.xp);
  const finalChanceQuiz = useGameStore((s) => s.finalChanceQuiz);
  const coins = useGameStore((s) => s.coins);
  const bootLevel = useGameStore((s) => s.bootLevel);
  const unlockedSquad = useGameStore((s) => s.unlockedSquad);
  const questionStats = useGameStore((s) => s.questionStats);
  const missedQueue = useGameStore((s) => s.missedQueue);
  const startMatch = useGameStore((s) => s.startMatch);
  const startMasteryExam = useGameStore((s) => s.startMasteryExam);
  const setScreen = useGameStore((s) => s.setScreen);

  const [selectedTournament, setSelectedTournament] = useState('local_derby');
  const [focusSubject, setFocusSubject] = useState('');

  const clubOvr = computeClubOvr({ unlockedSquad, bootLevel, questionStats, xp });
  const mastery = computeSubjectMastery(questionStats);
  const totalStars = Object.values(mastery).reduce((sum, m) => sum + m.stars, 0);
  const xpRank = computeXpRank(xp);

  const quizStatus = finalChanceQuiz?.status || 'not_started';
  const quizAnswered = finalChanceQuiz?.answers?.length || 0;
  const quizTotal = finalChanceQuiz?.deck?.length || 20;

  const currentTournament =
    TOURNAMENTS.find((t) => t.id === selectedTournament) || TOURNAMENTS[0];
  const isLocked = clubOvr < currentTournament.requiredOvr;

  return (
    <div className="relative z-10 flex flex-col justify-between h-full p-3 sm:p-5 max-w-6xl mx-auto">
      {/* Top Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center shadow-[0_0_25px_rgba(34,211,238,0.5)]">
            <Zap className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h1 className="font-broadcast text-2xl sm:text-3xl font-bold tracking-wider text-white leading-none">
              FLOODLIGHT <span className="text-cyan-400">FC</span>
            </h1>
            <p className="text-xs text-cyan-200 mt-0.5 font-medium">
              Ryder&apos;s Humanities Finals Pitch • Thursday Exam Prep
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hud-panel px-3 py-1.5 rounded-xl flex items-center gap-2 border border-purple-400/40">
            <span className="text-[11px] uppercase tracking-wider text-purple-300 font-bold">
              {xpRank.title}
            </span>
            <span className="font-mono text-sm font-bold text-white bg-purple-500/30 px-2 py-0.5 rounded-md">
              {xp} XP
            </span>
          </div>
          <div className="hud-panel px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <span className="text-[11px] uppercase tracking-widest text-slate-400">OVR</span>
            <span className="font-broadcast text-lg font-bold text-cyan-300">{clubOvr}</span>
          </div>
          <div className="hud-panel px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-amber-300 font-mono font-bold text-sm">
            <Coins className="w-4 h-4" />
            <span>{coins}</span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="hud-panel p-2 rounded-xl text-slate-200 hover:text-cyan-300 hover:border-cyan-400/50 transition"
            aria-label="Open Settings"
          >
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Center Content */}
      <main className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 my-auto py-2 min-h-0 overflow-y-auto custom-scroll">
        {/* Left: One-Chance Fresh Mastery Quiz + Matchday Selector */}
        <section className="lg:col-span-7 flex flex-col gap-3">
          <div className="hud-panel-cyan rounded-2xl p-3.5 sm:p-4 border-2 border-purple-400/60 bg-gradient-to-br from-purple-950/60 via-slate-900/90 to-slate-950/90 space-y-2.5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[10px] font-bold uppercase tracking-widest mb-1">
                  <GraduationCap className="w-3.5 h-3.5" /> One More Chance • 20 Brand-New Questions
                </div>
                <h2 className="font-broadcast text-lg sm:text-xl font-bold text-white leading-tight">
                  Fresh Humanities Mastery Quiz
                </h2>
                <p className="text-xs text-slate-300 mt-0.5">
                  One official attempt (4 new questions per pillar). Locked answers are final—pause &amp; resume anytime.
                </p>
              </div>
              {quizStatus === 'completed' && (
                <div className="px-3 py-1 rounded-xl bg-slate-950/80 border border-purple-400/50 text-center">
                  <p className="text-[10px] uppercase text-slate-400">Final Score</p>
                  <p className="font-mono font-bold text-sm text-purple-200">
                    {finalChanceQuiz.scorePct}% (+{finalChanceQuiz.xpAwarded} XP)
                  </p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                <span className="px-2 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200">
                  85%+ (17/20) = +100 XP
                </span>
                <span className="px-2 py-1 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-200">
                  100% (20/20) = +500 XP
                </span>
              </div>
              <button
                type="button"
                onClick={startMasteryExam}
                className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-purple-400 via-fuchsia-400 to-amber-300 hover:brightness-110 text-slate-950 font-broadcast font-bold text-sm tracking-wide flex items-center justify-center gap-2 shadow-lg transition"
              >
                <GraduationCap className="w-4 h-4" />
                <span>
                  {quizStatus === 'completed'
                    ? 'REVIEW QUIZ RESULTS'
                    : quizStatus === 'in_progress'
                    ? `RESUME QUIZ (${quizAnswered}/${quizTotal})`
                    : 'START ONE-CHANCE QUIZ'}
                </span>
              </button>
            </div>
          </div>

          <div className="hud-panel-cyan rounded-2xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-cyan-300 font-bold">
                  Study Fixtures &amp; Halftime Arcade
                </p>
                <h2 className="font-broadcast text-base sm:text-lg font-bold text-white">
                  Warm Up: Kick Off Humanities Match
                </h2>
              </div>
              {missedQueue.length > 0 && (
                <span className="px-2.5 py-1 rounded-lg bg-amber-500/20 border border-amber-400/40 text-amber-200 text-xs font-semibold">
                  {missedQueue.length} Review Queued
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {TOURNAMENTS.map((t) => {
                const locked = clubOvr < t.requiredOvr;
                const selected = selectedTournament === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTournament(t.id)}
                    className={`text-left rounded-xl p-2.5 border transition ${
                      selected
                        ? 'bg-cyan-500/20 border-cyan-400 shadow-[0_0_20px_-6px_rgba(34,211,238,0.5)]'
                        : 'bg-slate-900/75 border-slate-700/80 hover:border-slate-500'
                    } ${locked ? 'opacity-70' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-broadcast font-bold text-xs sm:text-sm text-white flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5" style={{ color: t.badgeColor }} />
                        {t.name}
                      </span>
                      {locked ? (
                        <span className="text-[10px] font-bold text-rose-300 flex items-center gap-1">
                          <Lock className="w-3 h-3" /> OVR {t.requiredOvr}
                        </span>
                      ) : (
                        <span className="text-[10px] font-mono font-bold text-amber-300">
                          {t.coinMultiplier}x Coins
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">{t.description}</p>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-700/70">
              <label htmlFor="focus-subject" className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-cyan-300" />
                <span>Humanities Focus:</span>
              </label>
              <select
                id="focus-subject"
                value={focusSubject}
                onChange={(e) => setFocusSubject(e.target.value)}
                className="bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
              >
                <option value="">All Humanities Zones (Geography → History → Lit/Poetry/Bible)</option>
                {SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>
                    Focused Drill: {subj} Only
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => startMatch(selectedTournament, focusSubject || null)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed text-slate-950 font-broadcast font-bold text-base tracking-wider flex items-center justify-center gap-2 shadow-lg transition"
            >
              {isLocked ? (
                <>
                  <Lock className="w-4 h-4" />
                  <span>Reach Club OVR {currentTournament.requiredOvr} to Unlock</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>KICK OFF {currentTournament.name.toUpperCase()}</span>
                </>
              )}
            </button>
          </div>
        </section>

        {/* Right: Club Navigation Cards */}
        <section className="lg:col-span-5 grid grid-cols-2 gap-3 content-stretch">
          <button
            type="button"
            onClick={() => setScreen('training')}
            className="hud-panel rounded-2xl p-3.5 text-left hover:border-cyan-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 group-hover:scale-105 transition">
              <Dumbbell className="w-5 h-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-broadcast font-bold text-base text-white">Training Ground</h3>
              <p className="text-xs text-slate-300 mt-1">
                4 Arcade Drills: Free Kick, Keeper, Crossbar &amp; Blitz.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('packs')}
            className="hud-panel rounded-2xl p-3.5 text-left hover:border-amber-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-9 h-9 rounded-xl bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-amber-300 group-hover:scale-105 transition">
              <PackageOpen className="w-5 h-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-broadcast font-bold text-base text-white">Pack Walkouts</h3>
              <p className="text-xs text-slate-300 mt-1">
                Tunnel walkout reveals! Unlock Squad Cards, Boots &amp; Themes.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('clubhouse')}
            className="hud-panel rounded-2xl p-3.5 text-left hover:border-purple-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-400/40 flex items-center justify-center text-purple-300 group-hover:scale-105 transition">
              <Shirt className="w-5 h-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-broadcast font-bold text-base text-white">Locker Room</h3>
              <p className="text-xs text-slate-300 mt-1">
                Equip Stadium Themes, Jerseys, Ball Trails &amp; Squad ({unlockedSquad.length}/11).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setScreen('report')}
            className="hud-panel rounded-2xl p-3.5 text-left hover:border-cyan-400/60 transition flex flex-col justify-between group"
          >
            <div className="w-9 h-9 rounded-xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300 group-hover:scale-105 transition">
              <Award className="w-5 h-5" />
            </div>
            <div className="mt-3">
              <h3 className="font-broadcast font-bold text-base text-white">Manager&apos;s Report</h3>
              <p className="text-xs text-slate-300 mt-1">
                Parent review: {totalStars}/25 Humanities Stars &amp; missed queue.
              </p>
            </div>
          </button>
        </section>

        <WeeklyPlanModal />
      </main>

      {/* Footer Pitch Zone Legend */}
      <footer className="hud-panel rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span><strong className="text-sky-300">Backline:</strong> Geography</span>
          <span><strong className="text-emerald-300">Midfield:</strong> History</span>
          <span><strong className="text-amber-300">Final Third:</strong> Literature, Poetry &amp; Writing, Bible</span>
        </div>
        <span className="text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Mouse • Touch • Keys 1–4 • Xbox Gamepad
        </span>
      </footer>
    </div>
  );
}
