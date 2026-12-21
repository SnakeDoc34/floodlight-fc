import { ArrowLeft, Coins, Crosshair, Flame, Play, Shield, Zap } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

const GAMES = [
  {
    id: 'free_kick',
    title: 'Force & Angle Shot',
    subtitle: 'Simple Machines • 3D Free Kick',
    description: 'Use force and angle, like a lever and ramp, to bend a shot into the glowing rings.',
    reward: '+45 to +75 Coins',
    icon: Crosshair,
    color: 'text-amber-300',
    border: 'border-amber-400/40',
  },
  {
    id: 'penalty_keeper',
    title: 'Water Cycle Keeper',
    subtitle: 'Collect, Save, Repeat',
    description: 'Guard the goal the way a lake collects rain: read the shot and dive to the right corner.',
    reward: '+15 to +115 Coins',
    icon: Shield,
    color: 'text-emerald-300',
    border: 'border-emerald-400/40',
  },
  {
    id: 'crossbar_rhythm',
    title: 'Rhythm Kick',
    subtitle: 'Timing + Crossbar Volley',
    description: 'Keep a steady rhythm, then launch a volley onto the crossbar.',
    reward: '+30 to +81 Coins',
    icon: Flame,
    color: 'text-orange-300',
    border: 'border-orange-400/40',
  },
  {
    id: 'counter_blitz',
    title: 'Weather Blitz',
    subtitle: '20s Fast-Break Dash',
    description: 'Move as quickly as a weather front: thread passes and finish before the lane closes.',
    reward: '+15 to +140 Coins',
    icon: Zap,
    color: 'text-cyan-300',
    border: 'border-cyan-400/40',
  },
];

export function TrainingGround() {
  const coins = useGameStore((s) => s.coins);
  const setScreen = useGameStore((s) => s.setScreen);
  const openTrainingMinigame = useGameStore((s) => s.openTrainingMinigame);

  return (
    <div className="relative z-10 h-full flex flex-col max-w-5xl mx-auto p-4 sm:p-6">
      <header className="flex items-center justify-between gap-3 mb-5">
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
              TRAINING GROUND
            </h1>
            <p className="text-xs text-slate-300">
              Non-academic arcade drills • Earn bonus Match Coins anytime
            </p>
          </div>
        </div>
        <div className="hud-panel px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-amber-300 font-mono font-bold">
          <Coins className="w-4 h-4" />
          <span>{coins}</span>
        </div>
      </header>

      <main className="grid grid-cols-1 sm:grid-cols-2 gap-4 my-auto custom-scroll pb-4">
        {GAMES.map((g) => {
          const Icon = g.icon;
          return (
            <div
              key={g.id}
              className={`hud-panel rounded-2xl p-5 border ${g.border} flex flex-col justify-between gap-4`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className={`w-11 h-11 rounded-xl bg-slate-900 border border-slate-700 flex items-center justify-center ${g.color}`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <span className="text-xs font-mono font-bold text-amber-300 bg-amber-500/15 border border-amber-400/30 px-2.5 py-1 rounded-lg">
                    {g.reward}
                  </span>
                </div>
                <h2 className="font-broadcast text-xl font-bold text-white">{g.title}</h2>
                <p className="text-xs font-semibold text-cyan-300 uppercase tracking-wider">
                  {g.subtitle}
                </p>
                <p className="text-sm text-slate-300">{g.description}</p>
              </div>
              <button
                type="button"
                onClick={() => openTrainingMinigame(g.id)}
                className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-broadcast font-bold text-base tracking-wide flex items-center justify-center gap-2 transition"
              >
                <Play className="w-4 h-4 fill-current" /> PLAY DRILL
              </button>
            </div>
          );
        })}
      </main>
    </div>
  );
}
