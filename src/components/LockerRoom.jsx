import { ArrowLeft, Check, Lock, Shield, Sparkles, Users } from 'lucide-react';
import {
  BALL_TRAILS,
  BOOT_TIERS,
  GOAL_EXPLOSIONS,
  JERSEY_COLORS,
  SQUAD_CARDS,
  STADIUM_THEMES,
} from '../data/catalog';
import { computeClubOvr, useGameStore } from '../store/useGameStore';

export function LockerRoom() {
  const setScreen = useGameStore((s) => s.setScreen);
  const bootLevel = useGameStore((s) => s.bootLevel);
  const unlockedSquad = useGameStore((s) => s.unlockedSquad);
  const unlockedThemes = useGameStore((s) => s.unlockedThemes);
  const unlockedJerseys = useGameStore((s) => s.unlockedJerseys);
  const unlockedTrails = useGameStore((s) => s.unlockedTrails);
  const unlockedExplosions = useGameStore((s) => s.unlockedExplosions);
  const equippedTheme = useGameStore((s) => s.equippedTheme);
  const equippedJersey = useGameStore((s) => s.equippedJersey);
  const equippedTrail = useGameStore((s) => s.equippedTrail);
  const equippedExplosion = useGameStore((s) => s.equippedExplosion);
  const questionStats = useGameStore((s) => s.questionStats);
  const equipVisual = useGameStore((s) => s.equipVisual);

  const clubOvr = computeClubOvr({ unlockedSquad, bootLevel, questionStats });
  const boot = BOOT_TIERS[bootLevel] || BOOT_TIERS[0];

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
            <h1 className="font-broadcast text-2xl sm:text-3xl font-bold text-white">
              CLUBHOUSE &amp; LOCKER ROOM
            </h1>
            <p className="text-xs text-slate-300">
              Preview Stadium Themes live in 3D behind the HUD • Open Packs to unlock more
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="hud-panel px-3.5 py-2 rounded-xl text-xs">
            <span className="text-slate-400">Boots: </span>
            <span className="font-bold" style={{ color: boot.color }}>{boot.name}</span>
          </div>
          <div className="hud-panel px-3.5 py-2 rounded-xl flex items-center gap-2">
            <span className="text-xs text-slate-400">OVR</span>
            <span className="font-broadcast text-xl font-bold text-cyan-300">{clubOvr}</span>
          </div>
        </div>
      </header>

      <main className="flex-1 custom-scroll space-y-5 pb-6 pr-1">
        {/* Stadium Themes */}
        <section className="hud-panel rounded-2xl p-4">
          <h2 className="font-broadcast text-base font-bold text-cyan-200 mb-3 flex items-center gap-2">
            <Sparkles className="w-4 h-4" /> STADIUM THEMES (LIVE 3D PREVIEW)
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {STADIUM_THEMES.map((t) => {
              const unlocked = unlockedThemes.includes(t.id);
              const equipped = equippedTheme === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => equipVisual('theme', t.id)}
                  className={`text-left rounded-xl p-3 border transition ${
                    equipped
                      ? 'bg-cyan-500/20 border-cyan-400'
                      : unlocked
                      ? 'bg-slate-900/80 border-slate-700 hover:border-slate-500'
                      : 'bg-slate-950/60 border-slate-800 opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-white">{t.name}</span>
                    {equipped ? (
                      <Check className="w-4 h-4 text-cyan-300" />
                    ) : !unlocked ? (
                      <Lock className="w-3.5 h-3.5 text-slate-400" />
                    ) : null}
                  </div>
                  <p className="text-xs text-slate-300 mt-1">{t.description}</p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Jerseys, Ball Trails & Goal Explosions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <section className="hud-panel rounded-2xl p-4 space-y-2.5">
            <h2 className="font-broadcast text-sm font-bold text-cyan-200">JERSEY COLORS</h2>
            {JERSEY_COLORS.map((j) => {
              const unlocked = unlockedJerseys.includes(j.id);
              const equipped = equippedJersey === j.id;
              return (
                <button
                  key={j.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => equipVisual('jersey', j.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold ${
                    equipped
                      ? 'bg-cyan-500/20 border-cyan-400 text-white'
                      : unlocked
                      ? 'bg-slate-900/80 border-slate-700 text-slate-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full border border-white/40" style={{ backgroundColor: j.primary }} />
                    {j.name}
                  </span>
                  {equipped ? <Check className="w-4 h-4 text-cyan-300" /> : !unlocked ? <Lock className="w-3.5 h-3.5" /> : null}
                </button>
              );
            })}
          </section>

          <section className="hud-panel rounded-2xl p-4 space-y-2.5">
            <h2 className="font-broadcast text-sm font-bold text-amber-200">BALL TRAILS</h2>
            {BALL_TRAILS.map((tr) => {
              const unlocked = unlockedTrails.includes(tr.id);
              const equipped = equippedTrail === tr.id;
              return (
                <button
                  key={tr.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => equipVisual('trail', tr.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold ${
                    equipped
                      ? 'bg-amber-500/20 border-amber-400 text-white'
                      : unlocked
                      ? 'bg-slate-900/80 border-slate-700 text-slate-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full" style={{ backgroundColor: tr.glow }} />
                    {tr.name}
                  </span>
                  {equipped ? <Check className="w-4 h-4 text-amber-300" /> : !unlocked ? <Lock className="w-3.5 h-3.5" /> : null}
                </button>
              );
            })}
          </section>

          <section className="hud-panel rounded-2xl p-4 space-y-2.5">
            <h2 className="font-broadcast text-sm font-bold text-rose-200">GOAL EXPLOSIONS</h2>
            {GOAL_EXPLOSIONS.map((ex) => {
              const unlocked = unlockedExplosions.includes(ex.id);
              const equipped = equippedExplosion === ex.id;
              return (
                <button
                  key={ex.id}
                  type="button"
                  disabled={!unlocked}
                  onClick={() => equipVisual('explosion', ex.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold ${
                    equipped
                      ? 'bg-rose-500/20 border-rose-400 text-white'
                      : unlocked
                      ? 'bg-slate-900/80 border-slate-700 text-slate-200'
                      : 'bg-slate-950/60 border-slate-800 text-slate-500 cursor-not-allowed'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full" style={{ backgroundColor: ex.colorA }} />
                    {ex.name}
                  </span>
                  {equipped ? <Check className="w-4 h-4 text-rose-300" /> : !unlocked ? <Lock className="w-3.5 h-3.5" /> : null}
                </button>
              );
            })}
          </section>
        </div>

        {/* Squad Collection */}
        <section className="hud-panel rounded-2xl p-4">
          <h2 className="font-broadcast text-base font-bold text-emerald-200 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4" /> FLOODLIGHT FC SQUAD ({unlockedSquad.length}/{SQUAD_CARDS.length})
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {SQUAD_CARDS.map((card) => {
              const owned = unlockedSquad.includes(card.id);
              return (
                <div
                  key={card.id}
                  className={`rounded-xl p-3 border ${
                    owned
                      ? 'bg-slate-900/85 border-slate-600'
                      : 'bg-slate-950/50 border-slate-800 opacity-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: card.accent }}>
                      {card.role}
                    </span>
                    {owned ? (
                      <Shield className="w-3.5 h-3.5 text-emerald-300" />
                    ) : (
                      <Lock className="w-3.5 h-3.5 text-slate-500" />
                    )}
                  </div>
                  <p className="font-broadcast font-bold text-sm text-white mt-1">{card.name}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{card.quote}</p>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
