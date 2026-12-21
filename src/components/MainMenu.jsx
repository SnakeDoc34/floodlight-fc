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

export function MainMenu({ onOpenSettings }) {
  const xp = useGameStore((s) => s.xp);
  const coins = useGameStore((s) => s.coins);
  const bootLevel = useGameStore((s) => s.bootLevel);
  const unlockedSquad = useGameStore((s) => s.unlockedSquad);
  const unlockedSpecimens = useGameStore((s) => s.unlockedSpecimens);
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
  const currentTournament = TOURNAMENTS.find((t) => t.id === selectedTournament) || TOURNAMENTS[0];
  const isLocked = clubOvr < currentTournament.requiredOvr;

  return (
    <div className="relative z-10 flex flex-col justify-between h-full p-3 sm:p-5 max-w-6xl mx-auto">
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
              Science Cup v0.1 • Ages 8–10 • Cells, Weather, Machines, Water Cycle
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="hud-panel px-3 py-1.5 rounded-xl flex items-center gap-2 border border-purple-400/40">
            <span className="text-[11px] uppercase tracking-wider text-purple-300 font-bold">{xpRank.title}</span>
            <span className="font-mono text-sm font-bold text-white bg-purple-500/30 px-2 py-0.5 rounded-md">{xp} XP</span>
          </div>
          <div className="hud-panel px-3 py-1.5 rounded-xl flex items-center gap-1.5">
            <span className="text-[11px] uppercase tracking-widest text-slate-400">OVR</span>
            <span className="font-broadcast text-lg font-bold text-cyan-300">{clubOvr}</span>
          </div>
          <div className="hud-panel px-3 py-1.5 rounded-xl flex items-center gap-1.5 text-amber-300 font-mono font-bold text-sm">
            <Coins className="w-4 h-4" />
            <span>{coins}</span>
          </div>
          <button type="button" onClick={onOpenSettings} className="hud-panel p-2 rounded-xl text-slate-200 hover:text-cyan-300" aria-label="Open Settings">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      <main className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 my-auto py-2 min-h-0 overflow-y-auto custom-scroll">
        <section className="lg:col-span-7 flex flex-col gap-3">
          <div className="hud-panel-cyan rounded-2xl p-3.5 sm:p-4 border-2 border-purple-400/60 space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-200 text-[10px] font-bold uppercase tracking-widest">
              <GraduationCap className="w-3.5 h-3.5" /> Cup Final Review
            </div>
            <h2 className="font-broadcast text-lg sm:text-xl font-bold text-white">Mixed Science Exam</h2>
            <p className="text-xs text-slate-300">Water Cycle plus mixed Science Cup questions from every pitch zone.</p>
            <button
              type="button"
              onClick={startMasteryExam}
              className="w-full sm:w-auto px-4 py-2 rounded-xl bg-gradient-to-r from-purple-400 via-fuchsia-400 to-amber-300 text-slate-950 font-broadcast font-bold text-sm tracking-wide flex items-center justify-center gap-2"
            >
              <GraduationCap className="w-4 h-4" /> START MIXED SCIENCE EXAM
            </button>
          </div>

          <div className="hud-panel-cyan rounded-2xl p-3.5 sm:p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-widest text-cyan-300 font-bold">Study Fixtures & Halftime Arcade</p>
                <h2 className="font-broadcast text-base sm:text-lg font-bold text-white">Kick Off Science Cup Match</h2>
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
                      selected ? 'bg-cyan-500/20 border-cyan-400' : 'bg-slate-900/75 border-slate-700/80'
                    } ${locked ? 'opacity-70' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-broadcast font-bold text-xs sm:text-sm text-white flex items-center gap-1.5">
                        <Trophy className="w-3.5 h-3.5" style={{ color: t.badgeColor }} />
                        {t.name}
                      </span>
                      <span className="text-[10px] font-mono font-bold text-amber-300">{t.coinMultiplier}x Coins</span>
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5 line-clamp-2">{t.description}</p>
                    {locked && (
                      <span className="text-[10px] font-bold text-rose-300 flex items-center gap-1 mt-1">
                        <Lock className="w-3 h-3" /> OVR {t.requiredOvr}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-slate-700/70">
              <label htmlFor="focus-subject" className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4 text-cyan-300" />
                <span>Science Focus:</span>
              </label>
              <select
                id="focus-subject"
                value={focusSubject}
                onChange={(e) => setFocusSubject(e.target.value)}
                className="w-full sm:w-auto max-w-full bg-slate-900 border border-slate-600 rounded-lg px-3 py-1.5 text-xs font-semibold text-white"
              >
                <option value="">All Science Zones (Cells → Weather → Machines)</option>
                {SUBJECTS.map((subj) => (
                  <option key={subj} value={subj}>Focused Drill: {subj} Only</option>
                ))}
              </select>
            </div>

            <button
              type="button"
              disabled={isLocked}
              onClick={() => startMatch(selectedTournament, focusSubject || null)}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 via-sky-400 to-emerald-400 disabled:opacity-45 text-slate-950 font-broadcast font-bold text-base tracking-wider flex items-center justify-center gap-2"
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

        <section className="lg:col-span-5 grid grid-cols-2 gap-3 content-stretch">
          <button type="button" onClick={() => setScreen('training')} className="hud-panel rounded-2xl p-3.5 text-left hover:border-cyan-400/60">
            <Dumbbell className="w-5 h-5 text-emerald-300" />
            <h3 className="font-broadcast font-bold text-base text-white mt-3">Training Ground</h3>
            <p className="text-xs text-slate-300 mt-1">Water Cycle Keeper, Force Shot, Weather Blitz, Rhythm Kick.</p>
          </button>
          <button type="button" onClick={() => setScreen('packs')} className="hud-panel rounded-2xl p-3.5 text-left hover:border-amber-400/60">
            <PackageOpen className="w-5 h-5 text-amber-300" />
            <h3 className="font-broadcast font-bold text-base text-white mt-3">Specimen Cards</h3>
            <p className="text-xs text-slate-300 mt-1">{unlockedSpecimens.length}/11 cards unlocked by concept mastery.</p>
          </button>
          <button type="button" onClick={() => setScreen('clubhouse')} className="hud-panel rounded-2xl p-3.5 text-left hover:border-purple-400/60">
            <Shirt className="w-5 h-5 text-purple-300" />
            <h3 className="font-broadcast font-bold text-base text-white mt-3">Locker Room</h3>
            <p className="text-xs text-slate-300 mt-1">Themes, jerseys, trails, and squad style.</p>
          </button>
          <button type="button" onClick={() => setScreen('report')} className="hud-panel rounded-2xl p-3.5 text-left hover:border-cyan-400/60">
            <Award className="w-5 h-5 text-cyan-300" />
            <h3 className="font-broadcast font-bold text-base text-white mt-3">Parent Report</h3>
            <p className="text-xs text-slate-300 mt-1">Mastered vs missed concepts, printables, {totalStars} stars.</p>
          </button>
        </section>
      </main>

      <footer className="hud-panel rounded-xl px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span><strong className="text-sky-300">Backline:</strong> Cells</span>
          <span><strong className="text-emerald-300">Midfield:</strong> Weather</span>
          <span><strong className="text-amber-300">Final Third:</strong> Simple Machines</span>
          <span><strong className="text-rose-300">Cup Final:</strong> Water Cycle + Mixed Exam</span>
        </div>
        <span className="text-slate-400 flex items-center gap-1">
          <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          Mouse • Touch • Keys 1–4
        </span>
      </footer>
    </div>
  );
}
