import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Coins,
  Eye,
  Flag,
  Flame,
  Gamepad2,
  GraduationCap,
  Home,
  Lightbulb,
  Lock,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import { useGameStore } from '../store/useGameStore';
import { TOURNAMENTS } from '../data/catalog';
import { SUBJECTS, ZONE_CONFIG, questionPool } from '../data/questionBank';
import { useGamepad } from '../engine/useGamepad';

const GAMEPAD_LABELS = ['A', 'B', 'X', 'Y'];

export function MatchHUD({ paused = false }) {
  const match = useGameStore((s) => s.match);
  const xp = useGameStore((s) => s.xp);
  const finalChanceQuiz = useGameStore((s) => s.finalChanceQuiz);
  const coins = useGameStore((s) => s.coins);
  const perks = useGameStore((s) => s.perks);
  const flaggedIds = useGameStore((s) => s.flaggedIds);
  const cameraState = useGameStore((s) => s.cameraState);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const activeMinigame = useGameStore((s) => s.activeMinigame);
  const gamepadName = useGameStore((s) => s.gamepadName);

  const answerCurrentQuestion = useGameStore((s) => s.answerCurrentQuestion);
  const advanceMatchStep = useGameStore((s) => s.advanceMatchStep);
  const triggerBulletTimeGoal = useGameStore((s) => s.triggerBulletTimeGoal);
  const launchPowerShotFreeKick = useGameStore((s) => s.launchPowerShotFreeKick);
  const useVarReview = useGameStore((s) => s.useVarReview);
  const useSuperSub = useGameStore((s) => s.useSuperSub);
  const useDoubleCoins = useGameStore((s) => s.useDoubleCoins);
  const setQuestionClockRunning = useGameStore((s) => s.setQuestionClockRunning);
  const flagCurrentQuestion = useGameStore((s) => s.flagCurrentQuestion);
  const setScreen = useGameStore((s) => s.setScreen);
  const startMatch = useGameStore((s) => s.startMatch);
  const startMasteryExam = useGameStore((s) => s.startMasteryExam);

  const [goalBanner, setGoalBanner] = useState(false);
  const [stagedChoice, setStagedChoice] = useState(null);

  const tournament = TOURNAMENTS.find((t) => t.id === match.tournamentId) || TOURNAMENTS[0];
  const zone = ZONE_CONFIG[match.zoneId] || ZONE_CONFIG.backline;
  const q = match.currentQuestion;
  const isQuestionActive = match.phase === 'question' || match.phase === 'recovery';
  const mayFlag =
    !match.isMasteryExam &&
    q &&
    questionPool({ focusSubject: q.subject, flaggedIds: [...flaggedIds, q.id] }).length > 0;

  useEffect(() => {
    setStagedChoice(null);
  }, [match.turn, match.phase, q?.id]);

  useEffect(() => {
    if (paused || activeMinigame || !q || match.phase !== 'question' || match.usedHelp) {
      setQuestionClockRunning(false);
      return undefined;
    }
    const sync = () =>
      setQuestionClockRunning(document.visibilityState === 'visible' && document.hasFocus());
    const pause = () => setQuestionClockRunning(false);
    sync();
    document.addEventListener('visibilitychange', sync);
    window.addEventListener('focus', sync);
    window.addEventListener('blur', pause);
    window.addEventListener('pagehide', pause);
    window.addEventListener('pageshow', sync);
    return () => {
      document.removeEventListener('visibilitychange', sync);
      window.removeEventListener('focus', sync);
      window.removeEventListener('blur', pause);
      window.removeEventListener('pagehide', pause);
      window.removeEventListener('pageshow', sync);
      pause();
    };
  }, [paused, activeMinigame, q, match.phase, match.turn, match.usedHelp, setQuestionClockRunning]);

  useEffect(() => {
    if (cameraState === 'bullet_time') {
      setGoalBanner(true);
      const timer = setTimeout(() => setGoalBanner(false), 2300);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [cameraState]);

  const handleChoiceSelect = (idx) => {
    if (!isQuestionActive || match.eliminatedChoices.includes(idx)) return;
    if (match.isMasteryExam) {
      setStagedChoice(idx);
    } else {
      answerCurrentQuestion(idx);
    }
  };

  const handleLockQuizAnswer = () => {
    if (!match.isMasteryExam || stagedChoice === null || !isQuestionActive) return;
    answerCurrentQuestion(stagedChoice);
  };

  useEffect(() => {
    if (activeMinigame || paused) return undefined;
    const onKeyDown = (e) => {
      if (e.repeat || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
      if ((e.key === 'Enter' || e.key === ' ') && document.activeElement?.tagName === 'BUTTON') return;
      if (isQuestionActive && ['1', '2', '3', '4'].includes(e.key)) {
        const idx = Number(e.key) - 1;
        if (!match.eliminatedChoices.includes(idx)) {
          if (match.isMasteryExam) setStagedChoice(idx);
          else answerCurrentQuestion(idx);
        }
      } else if (match.isMasteryExam && isQuestionActive && e.key === 'Enter' && stagedChoice !== null) {
        e.preventDefault();
        answerCurrentQuestion(stagedChoice);
      } else if (match.phase === 'feedback' && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        advanceMatchStep();
      } else if (match.phase === 'power_shot_prompt') {
        if (e.key === '1' || e.key === 'Enter') {
          e.preventDefault();
          triggerBulletTimeGoal(true, 45);
        } else if (e.key === '2' || e.key === ' ') {
          e.preventDefault();
          launchPowerShotFreeKick();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeMinigame,
    paused,
    isQuestionActive,
    match.isMasteryExam,
    match.phase,
    match.eliminatedChoices,
    stagedChoice,
    answerCurrentQuestion,
    advanceMatchStep,
    triggerBulletTimeGoal,
    launchPowerShotFreeKick,
  ]);

  useGamepad({
    enabled: !activeMinigame && !paused,
    onFaceButton: (btnIdx) => {
      if (isQuestionActive) {
        if (!match.eliminatedChoices.includes(btnIdx)) {
          if (match.isMasteryExam) setStagedChoice(btnIdx);
          else answerCurrentQuestion(btnIdx);
        }
      } else if (match.phase === 'feedback' && btnIdx === 0) {
        advanceMatchStep();
      } else if (match.phase === 'power_shot_prompt') {
        if (btnIdx === 0) triggerBulletTimeGoal(true, 45);
        if (btnIdx === 2) launchPowerShotFreeKick();
      }
    },
  });

  if (activeMinigame) return null;

  const totalTurns = match.isMasteryExam ? match.examDeck.length || 20 : match.questionsPerHalf * 2;
  const progressPct = Math.min(100, Math.round((match.turn / totalTurns) * 100));
  const examLivePct =
    match.attemptCount > 0 ? Math.round((match.correctCount / match.attemptCount) * 100) : 100;
  const finalExamPct =
    match.isMasteryExam && totalTurns > 0
      ? Math.round((match.correctCount / totalTurns) * 100)
      : 0;
  const quizCompleted = finalChanceQuiz?.status === 'completed';

  return (
    <div className="relative z-10 flex flex-col justify-between h-full p-3 sm:p-5 pointer-events-none">
      {cameraState === 'whip_pan' && !reducedMotion && (
        <div className="fixed inset-0 speed-lines pointer-events-none opacity-65 transition-opacity duration-300" />
      )}

      {goalBanner && (
        <div className="fixed inset-x-0 top-24 flex justify-center pointer-events-none z-30">
          <div className="hud-panel-cyan px-8 py-3 rounded-2xl border-2 border-amber-400/80 shadow-2xl text-center">
            <p className="font-broadcast text-3xl sm:text-5xl font-bold tracking-wider text-amber-300 drop-shadow">
              GOAL! TOP BINS!
            </p>
            <p className="text-xs uppercase tracking-widest text-cyan-200 mt-0.5">
              Bullet-Time Power Strike • Floodlight FC
            </p>
          </div>
        </div>
      )}

      {/* TOP BROADCAST SCOREBUG */}
      <header className="flex flex-wrap items-center justify-between gap-2 pointer-events-auto">
        <div className="hud-panel rounded-xl px-3 py-2 flex items-center gap-3 sm:gap-5">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-6 rounded-sm bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
              <span className="font-broadcast font-bold text-sm sm:text-base text-white">FFC</span>
            </div>
            <div className="bg-slate-950/90 border border-slate-700/80 rounded-lg px-2.5 py-1 font-mono font-bold text-base sm:text-lg text-white">
              {match.homeScore} <span className="text-slate-500">-</span> {match.awayScore}
            </div>
            <div className="flex items-center gap-1.5">
              <span className="font-broadcast font-bold text-sm sm:text-base text-rose-200 uppercase">
                {match.isMasteryExam ? 'EXM' : tournament.opponent.slice(0, 3)}
              </span>
              <span className="w-2.5 h-6 rounded-sm bg-rose-500" />
            </div>
          </div>

          <div className="hidden md:block h-7 w-px bg-slate-700/70" />

          <div className="flex flex-col">
            <div className="flex items-center gap-2 text-xs font-semibold text-cyan-300 uppercase tracking-wider">
              <span>
                {match.isMasteryExam
                  ? 'Final Chance Quiz'
                  : match.half === 1
                  ? '1st Half'
                  : '2nd Half'}
              </span>
              <span className="text-slate-400">•</span>
              <span>
                Q {Math.min(match.turn + 1, totalTurns)}/{totalTurns}
              </span>
            </div>
            <div className="w-28 sm:w-36 h-1.5 bg-slate-800 rounded-full overflow-hidden mt-1">
              <div
                className={`h-full transition-all duration-300 ${
                  match.isMasteryExam
                    ? 'bg-gradient-to-r from-purple-400 to-amber-400'
                    : 'bg-gradient-to-r from-cyan-400 to-emerald-400'
                }`}
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 border-l border-slate-700/70 pl-3">
            {match.isMasteryExam ? (
              <div>
                <p className="text-[10px] uppercase tracking-widest text-purple-300 font-bold">
                  Live Mastery
                </p>
                <p className="text-xs font-mono font-bold text-white">
                  {match.correctCount}/{match.attemptCount} ({examLivePct}%) • 85% = 100 XP / 100% = 500 XP
                </p>
              </div>
            ) : (
              <>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-slate-400">Pitch Zone</p>
                  <p className="text-xs font-bold text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: zone.accent }} />
                    {zone.label}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest text-slate-400">Momentum</p>
                  <div className="w-20 h-2 bg-slate-800 rounded-full overflow-hidden mt-1">
                    <div
                      className="h-full bg-gradient-to-r from-amber-400 to-cyan-400 transition-all duration-300"
                      style={{ width: `${match.momentum}%` }}
                    />
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {match.streak > 0 && (
            <div
              className={`px-3 py-1.5 rounded-xl font-broadcast font-bold text-xs sm:text-sm flex items-center gap-1.5 border ${
                match.streak >= 3
                  ? 'bg-amber-500/20 border-amber-400 text-amber-300 animate-pulse-glow'
                  : 'hud-panel text-cyan-200 border-cyan-400/30'
              }`}
            >
              <Flame className="w-4 h-4 text-amber-400" />
              <span>{match.streak}x {match.streak >= 3 ? 'IN FORM!' : 'STREAK'}</span>
            </div>
          )}

          {gamepadName && (
            <div className="hidden lg:flex hud-panel px-2.5 py-1.5 rounded-xl items-center gap-1.5 text-xs text-emerald-300">
              <Gamepad2 className="w-4 h-4" />
              <span>Pad Ready</span>
            </div>
          )}

          <div className="hidden sm:flex hud-panel px-2.5 py-1.5 rounded-xl items-center gap-1 text-purple-300 font-mono font-bold text-xs">
            <span>{xp} XP</span>
          </div>

          <div className="hud-panel px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-amber-300 font-mono font-bold text-sm">
            <Coins className="w-4 h-4" />
            <span>{coins}</span>
            {match.doubleCoinsActive && (
              <span className="ml-1 text-[10px] bg-amber-400 text-slate-950 px-1.5 py-0.5 rounded font-bold">2X</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setScreen('menu')}
            className="hud-panel px-3 py-2 rounded-xl text-slate-200 hover:text-white hover:border-cyan-400/50 transition flex items-center gap-1.5 text-xs font-semibold"
            aria-label="Save and Return to Main Menu"
          >
            <Home className="w-4 h-4" />
            <span className="hidden sm:inline">{match.isMasteryExam && !quizCompleted ? 'Save & Exit' : 'Menu'}</span>
          </button>
        </div>
      </header>

      <div className="sr-only" aria-live="polite">
        Score Floodlight FC {match.homeScore} to {match.awayScore}. Zone: {zone.label}.
      </div>

      {/* BOTTOM TACTICAL QUESTION / FEEDBACK / FULLTIME CARD */}
      <main className="flex flex-col items-center w-full min-h-0 max-w-4xl mx-auto pointer-events-auto overflow-y-auto custom-scroll">
        {match.phase === 'fulltime' && match.isMasteryExam ? (
          <section className="hud-panel-cyan w-full rounded-2xl p-5 sm:p-6 space-y-4 border-2 border-purple-400/70">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-purple-500/25 border border-purple-400/50 text-purple-200 text-xs font-bold uppercase tracking-widest">
                <GraduationCap className="w-4 h-4" /> Final Chance Humanities Quiz • Locked Result
              </div>
              <h1 className="font-broadcast text-3xl sm:text-4xl font-bold text-white">
                {finalExamPct === 100
                  ? 'PERFECT 100% MASTERY!'
                  : match.correctCount * 100 >= 85 * totalTurns
                  ? `${finalExamPct}% MASTERY EARNED!`
                  : `${finalExamPct}% — FINAL SCORE LOCKED`}
              </h1>
              <p className="text-sm text-slate-300">
                {finalExamPct === 100
                  ? '20 out of 20! Flawless mastery across all 5 Humanities pillars—Ryder is ready for tomorrow!'
                  : match.correctCount * 100 >= 85 * totalTurns
                  ? 'Passed 85%+ mastery and earned +100 XP! Review any missed items below before tomorrow.'
                  : 'Final attempt recorded (0 Mastery XP below 85%). Review the missed items below orally with a parent tonight!'}
              </p>
            </div>

            <div className="grid grid-cols-3 gap-3 max-w-xl mx-auto">
              <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-3 text-center">
                <p className="text-[11px] uppercase text-slate-400">Quiz Score</p>
                <p className="font-mono text-2xl font-bold text-cyan-300">
                  {match.correctCount}/{totalTurns} ({finalExamPct}%)
                </p>
              </div>
              <div className="bg-purple-950/70 border border-purple-400/50 rounded-xl p-3 text-center">
                <p className="text-[11px] uppercase text-purple-300 font-bold">Mastery XP</p>
                <p className="font-mono text-2xl font-bold text-purple-200">+{match.xpAwarded} XP</p>
              </div>
              <div className="bg-slate-900/90 border border-slate-700 rounded-xl p-3 text-center">
                <p className="text-[11px] uppercase text-slate-400">Coins Won</p>
                <p className="font-mono text-2xl font-bold text-amber-300">+{match.coinsEarned}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
              {SUBJECTS.map((subj) => {
                const b = match.examBreakdown[subj] || { correct: 0, total: 4 };
                const clean = b.correct === b.total && b.total > 0;
                return (
                  <div
                    key={subj}
                    className={`rounded-xl p-2.5 border text-center ${
                      clean
                        ? 'bg-emerald-500/15 border-emerald-400/50'
                        : 'bg-slate-900/80 border-slate-700'
                    }`}
                  >
                    <p className="text-[11px] font-bold text-slate-200 truncate">{subj}</p>
                    <p className={`font-mono text-base font-bold mt-0.5 ${clean ? 'text-emerald-300' : 'text-amber-300'}`}>
                      {b.correct}/{b.total}
                    </p>
                  </div>
                );
              })}
            </div>

            {match.examMissedItems.length > 0 ? (
              <div className="bg-slate-900/85 border border-rose-400/35 rounded-xl p-3.5 space-y-2.5">
                <h2 className="font-broadcast text-sm font-bold text-rose-200 flex items-center gap-1.5">
                  <XCircle className="w-4 h-4" /> REVIEW MISSED ITEMS ({match.examMissedItems.length})
                </h2>
                <ul className="space-y-2 text-xs">
                  {match.examMissedItems.map((item) => (
                    <li key={item.id} className="rounded-lg bg-slate-950/80 border border-slate-800 p-2.5 space-y-1">
                      <p className="font-bold text-white">
                        [{item.subject}] {item.prompt}
                      </p>
                      <p className="text-rose-300">
                        <strong>You chose:</strong> {item.wrongAnswer}
                      </p>
                      <p className="text-emerald-300">
                        <strong>Correct:</strong> {item.correctAnswer}
                      </p>
                      <p className="text-slate-300">{item.explanation}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-500/15 border border-emerald-400/40 p-3 flex items-center justify-center gap-2 text-emerald-200 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5" /> 20/20 Perfect Sweep! +500 XP Mastery Jackpot Saved!
              </div>
            )}

            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setScreen('report')}
                className="px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-2"
              >
                <Award className="w-4 h-4" /> Manager&apos;s Report &amp; Oral Review
              </button>
              <button
                type="button"
                onClick={() => setScreen('packs')}
                className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Open Packs
              </button>
              <button
                type="button"
                onClick={() => setScreen('menu')}
                className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm"
              >
                Main Menu
              </button>
            </div>
          </section>
        ) : match.phase === 'fulltime' ? (
          <section className="hud-panel-cyan w-full rounded-2xl p-6 text-center space-y-5">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-300 text-xs font-bold uppercase tracking-widest">
              <Trophy className="w-4 h-4" /> Full Time Whistle
            </div>
            <h1 className="font-broadcast text-3xl sm:text-4xl font-bold text-white">
              Floodlight FC {match.homeScore} — {match.awayScore} {tournament.opponent}
            </h1>
            <p className="text-slate-300 text-sm sm:text-base">
              {match.homeScore > match.awayScore
                ? 'Victory under the floodlights! Ready for your One-Chance Fresh Humanities Mastery Quiz?'
                : 'Great Humanities prep! Check any missed items in the Manager\'s Report before taking your One-Chance Quiz.'}
            </p>
            <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto">
              <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-3">
                <p className="text-[11px] uppercase text-slate-400">First-Try Accuracy</p>
                <p className="font-mono text-2xl font-bold text-cyan-300">
                  {match.attemptCount > 0 ? Math.round((match.correctCount / match.attemptCount) * 100) + '%' : '—'}
                </p>
              </div>
              <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-3">
                <p className="text-[11px] uppercase text-slate-400">Coins + XP</p>
                <p className="font-mono text-xl font-bold text-amber-300">
                  +{match.coinsEarned}c • +{match.xpAwarded}XP
                </p>
              </div>
              <div className="bg-slate-900/80 border border-slate-700/70 rounded-xl p-3">
                <p className="text-[11px] uppercase text-slate-400">First-Try Correct</p>
                <p className="font-mono text-2xl font-bold text-emerald-300">
                  {match.correctCount}/{match.attemptCount}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startMasteryExam}
                className="px-5 py-3 rounded-xl bg-gradient-to-r from-purple-400 to-amber-300 text-slate-950 font-bold text-sm flex items-center gap-2 transition"
              >
                <GraduationCap className="w-4 h-4" />
                <span>{quizCompleted ? 'Review Mastery Quiz' : 'Open One-Chance Quiz (20Q)'}</span>
              </button>
              <button
                type="button"
                onClick={() => startMatch(match.tournamentId, match.focusSubject, match.focusSkill)}
                className="px-5 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-2 transition"
              >
                <RefreshCw className="w-4 h-4" /> Rematch
              </button>
              <button
                type="button"
                onClick={() => setScreen('report')}
                className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold text-sm flex items-center gap-2 transition"
              >
                <Award className="w-4 h-4 text-cyan-300" /> Manager&apos;s Report
              </button>
              <button
                type="button"
                onClick={() => setScreen('menu')}
                className="px-5 py-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 font-semibold text-sm"
              >
                Main Menu
              </button>
            </div>
          </section>
        ) : match.phase === 'power_shot_prompt' ? (
          <section className="hud-panel-cyan w-full rounded-2xl p-5 sm:p-6 border-2 border-amber-400/70 text-center space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold uppercase tracking-widest">
              <Flame className="w-4 h-4" /> 3-Answer Streak • Ball Ignited!
            </div>
            <h2 className="font-broadcast text-2xl sm:text-3xl font-bold text-white">
              POWER SHOT OPPORTUNITY!
            </h2>
            <p className="text-sm text-slate-200 max-w-xl mx-auto">
              {q?.explanation}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => triggerBulletTimeGoal(true, 45)}
                className="px-6 py-3.5 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 font-bold text-sm sm:text-base flex items-center gap-2 shadow-lg transition"
              >
                <Zap className="w-5 h-5" /> Bullet-Time Strike (+45c)
              </button>
              <button
                type="button"
                onClick={launchPowerShotFreeKick}
                className="px-6 py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm sm:text-base flex items-center gap-2 shadow-lg transition"
              >
                <Sparkles className="w-5 h-5" /> Aim 3D Top-Bins Free Kick (+75c)
              </button>
            </div>
          </section>
        ) : q ? (
          <section className="hud-panel-cyan w-full rounded-2xl p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 text-xs font-bold uppercase tracking-wider">
                  {q.subject}
                </span>
                <span className="text-xs font-medium text-slate-300">{q.topic}</span>
                {q.isSpacedReview && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/25 border border-purple-400/40 text-purple-200 text-[11px] font-semibold">
                    Spaced Review
                  </span>
                )}
                {match.phase === 'recovery' && (
                  <span className="px-2.5 py-0.5 rounded bg-rose-500/25 border border-rose-400/60 text-rose-200 text-xs font-bold flex items-center gap-1">
                    <ShieldAlert className="w-3.5 h-3.5" /> RECOVERY TACKLE
                  </span>
                )}
              </div>

              {match.isMasteryExam ? (
                <span className="px-2.5 py-1 rounded-lg bg-amber-400/15 border border-amber-400/40 text-amber-200 text-[11px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Lock className="w-3 h-3" /> One Attempt • Tap Choice then Lock Answer
                </span>
              ) : isQuestionActive ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={perks.varReview <= 0 || match.usedHelp || match.phase !== 'question'}
                    onClick={useVarReview}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 border border-slate-600/80 text-xs font-semibold text-cyan-200 flex items-center gap-1 transition"
                    title="VAR Review: Remove 2 wrong choices"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>VAR ({perks.varReview})</span>
                  </button>
                  <button
                    type="button"
                    disabled={perks.superSub <= 0}
                    onClick={useSuperSub}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 border border-slate-600/80 text-xs font-semibold text-emerald-300 flex items-center gap-1 transition"
                    title="Super Sub: Get help now and practice again later"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Sub ({perks.superSub})</span>
                  </button>
                  <button
                    type="button"
                    disabled={perks.doubleCoins <= 0 || match.doubleCoinsActive}
                    onClick={useDoubleCoins}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 disabled:opacity-40 border border-slate-600/80 text-xs font-semibold text-amber-300 flex items-center gap-1 transition"
                    title="Double Coins for the rest of this match"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    <span>2x ({perks.doubleCoins})</span>
                  </button>
                </div>
              ) : null}
            </div>

            <h2 className="text-base sm:text-xl font-bold text-white leading-snug">
              {q.prompt}
            </h2>

            {match.phase === 'recovery' && (
              <div className="rounded-xl bg-amber-500/15 border border-amber-400/50 px-3.5 py-2.5 flex items-start gap-2.5 text-amber-100 text-xs sm:text-sm">
                <Lightbulb className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold text-amber-300">Coach&apos;s Recovery Hint: </span>
                  {q.hint}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {q.choices.map((choice, idx) => {
                const isEliminated = match.eliminatedChoices.includes(idx);
                const isSelected = match.selectedChoice === idx;
                const isStaged = match.isMasteryExam && isQuestionActive && stagedChoice === idx;
                const isCorrectChoice = idx === q.answerIndex;

                let btnStyle =
                  'bg-slate-900/85 hover:bg-slate-800 border-slate-700/90 hover:border-cyan-400/70 text-slate-100';

                if (match.phase === 'feedback') {
                  if (isCorrectChoice) {
                    btnStyle = 'bg-emerald-500/25 border-emerald-400 text-emerald-100';
                  } else if (isSelected) {
                    btnStyle = 'bg-rose-500/25 border-rose-400 text-rose-100';
                  } else {
                    btnStyle = 'bg-slate-900/50 border-slate-800 text-slate-500';
                  }
                } else if (isEliminated) {
                  btnStyle = 'bg-slate-900/35 border-slate-800/60 text-slate-500 line-through opacity-50 cursor-not-allowed';
                } else if (isStaged) {
                  btnStyle = 'bg-purple-500/30 border-purple-300 text-white shadow-[0_0_18px_-4px_rgba(192,132,252,0.7)]';
                }

                return (
                  <button
                    key={idx}
                    type="button"
                    aria-pressed={match.isMasteryExam && isQuestionActive ? isStaged : undefined}
                    disabled={!isQuestionActive || isEliminated}
                    onClick={() => handleChoiceSelect(idx)}
                    className={`group text-left rounded-xl border px-3.5 py-3 transition flex items-start gap-3 ${btnStyle}`}
                  >
                    <span
                      className={`shrink-0 w-7 h-7 rounded-lg border flex items-center justify-center font-mono text-xs font-bold transition ${
                        isStaged
                          ? 'bg-purple-400 border-purple-200 text-slate-950'
                          : 'bg-slate-800 border-slate-600 text-cyan-300 group-hover:bg-cyan-400 group-hover:text-slate-950'
                      }`}
                    >
                      {isStaged ? '✓' : gamepadName ? GAMEPAD_LABELS[idx] : idx + 1}
                    </span>
                    <span className="text-xs sm:text-sm font-medium leading-snug">{choice}</span>
                  </button>
                );
              })}
            </div>

            {/* Lock Answer Confirmation Bar during One-Chance Mastery Quiz */}
            {match.isMasteryExam && isQuestionActive && (
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-700/70">
                <p className="text-xs text-slate-300">
                  {stagedChoice === null
                    ? 'Select an answer above to stage your choice.'
                    : 'Ready? Locked answers are final for this One-Chance Quiz.'}
                </p>
                <button
                  type="button"
                  disabled={stagedChoice === null}
                  onClick={handleLockQuizAnswer}
                  className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 hover:brightness-110 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-broadcast font-bold text-sm tracking-wide flex items-center gap-2 transition"
                >
                  <Lock className="w-4 h-4" />
                  <span>{match.turn + 1 >= totalTurns ? 'LOCK & SCORE QUIZ' : 'LOCK ANSWER'}</span>
                </button>
              </div>
            )}

            {!match.isMasteryExam && isQuestionActive && match.phase === 'question' && mayFlag && (
              <button
                type="button"
                onClick={flagCurrentQuestion}
                className="inline-flex items-center gap-1.5 py-1 text-xs text-slate-300 hover:text-white"
                title="Skip this question and save it for a parent to check"
              >
                <Flag className="w-3.5 h-3.5" /> Skip &amp; flag question
              </button>
            )}

            {match.phase === 'feedback' && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1 border-t border-slate-700/70">
                <div className="text-xs sm:text-sm">
                  <span
                    className={`font-bold mr-2 ${
                      match.lastWasCorrect && !match.usedHelp ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {match.lastWasCorrect && !match.usedHelp ? 'Clean Pass!' : 'Study Takeaway:'}
                  </span>
                  <span className="text-slate-200">{q.explanation}</span>
                  {match.usedHelp && (
                    <p className="mt-1 text-slate-300">You&apos;ll see this again without a hint.</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={advanceMatchStep}
                  className="shrink-0 w-full sm:w-auto px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center justify-center gap-2 transition"
                >
                  <span>{match.isMasteryExam && match.turn + 1 >= totalTurns ? 'See Final Score' : 'Next Play'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </section>
        ) : null}
      </main>
    </div>
  );
}
