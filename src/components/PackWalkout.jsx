import { useState } from 'react';
import { ArrowLeft, Coins, Eye, PackageOpen, Sparkles, Zap } from 'lucide-react';
import { PACK_TIERS } from '../data/catalog';
import { useGameStore } from '../store/useGameStore';

export function PackWalkout() {
  const coins = useGameStore((s) => s.coins);
  const perks = useGameStore((s) => s.perks);
  const setScreen = useGameStore((s) => s.setScreen);
  const openPack = useGameStore((s) => s.openPack);
  const buyPerk = useGameStore((s) => s.buyPerk);

  const [walkoutStage, setWalkoutStage] = useState('shop'); // 'shop' | 'tunnel_intro' | 'revealed'
  const [revealedReward, setRevealedReward] = useState(null);

  const handleOpenPack = (packId) => {
    const reward = openPack(packId);
    if (!reward) return;
    setRevealedReward(reward);
    setWalkoutStage('tunnel_intro');
    setTimeout(() => {
      setWalkoutStage('revealed');
    }, 1150);
  };

  return (
    <div className="relative z-10 h-full flex flex-col justify-between max-w-6xl mx-auto p-4 sm:p-6">
      <header className="flex items-center justify-between gap-3">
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
              TUNNEL PACK WALKOUTS
            </h1>
            <p className="text-xs text-slate-300">
              3D neon tunnel reveals for Squad Cards, Boots, Themes &amp; Tactical Perks
            </p>
          </div>
        </div>
        <div className="hud-panel px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-amber-300 font-mono font-bold">
          <Coins className="w-4 h-4" />
          <span>{coins}</span>
        </div>
      </header>

      {walkoutStage === 'tunnel_intro' && (
        <main className="my-auto flex flex-col items-center justify-center text-center space-y-3 pointer-events-none">
          <div className="hud-panel-cyan px-6 py-3 rounded-2xl border border-cyan-400/60">
            <p className="font-broadcast text-2xl sm:text-3xl font-bold text-cyan-200 tracking-widest">
              WALKOUT IN PROGRESS...
            </p>
            <p className="text-xs text-slate-300 mt-1">Entering stadium neon gates</p>
          </div>
        </main>
      )}

      {walkoutStage === 'revealed' && revealedReward && (
        <main className="my-auto flex flex-col items-center justify-center">
          <div
            className="relative overflow-hidden w-full max-w-md rounded-3xl p-6 text-center border-2 shadow-2xl space-y-4 hud-panel-cyan"
            style={{ borderColor: revealedReward.accent }}
          >
            <div className="absolute inset-y-0 w-24 bg-white/15 blur-xl animate-card-shine pointer-events-none" />
            <span
              className="inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest text-slate-950"
              style={{ backgroundColor: revealedReward.accent }}
            >
              {revealedReward.rarity} • {revealedReward.type}
            </span>
            <h2 className="font-broadcast text-3xl font-bold text-white">
              {revealedReward.title}
            </h2>
            <p className="text-sm font-semibold text-cyan-200">{revealedReward.subtitle}</p>
            <p className="text-xs text-slate-300 italic">&ldquo;{revealedReward.quote}&rdquo;</p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setWalkoutStage('shop')}
                className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm"
              >
                Open Another Pack
              </button>
              <button
                type="button"
                onClick={() => setScreen('clubhouse')}
                className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold text-sm"
              >
                Locker Room
              </button>
            </div>
          </div>
        </main>
      )}

      {walkoutStage === 'shop' && (
        <main className="my-auto space-y-5 custom-scroll py-3">
          {/* 4 Pack Tiers */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {PACK_TIERS.map((pack) => {
              const canAfford = coins >= pack.cost;
              return (
                <div
                  key={pack.id}
                  className="hud-panel rounded-2xl p-4 flex flex-col justify-between gap-4 border"
                  style={{ borderColor: `${pack.color}66` }}
                >
                  <div className="space-y-2">
                    <div
                      className="w-12 h-14 rounded-xl flex items-center justify-center border shadow-lg"
                      style={{
                        background: `linear-gradient(145deg, ${pack.color}33, rgba(15,23,42,0.9))`,
                        borderColor: pack.color,
                      }}
                    >
                      <PackageOpen className="w-6 h-6" style={{ color: pack.color }} />
                    </div>
                    <h2 className="font-broadcast text-lg font-bold text-white">{pack.name}</h2>
                    <p className="text-xs text-slate-300 leading-relaxed">{pack.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => handleOpenPack(pack.id)}
                    className="w-full py-2.5 rounded-xl font-bold text-sm flex items-center justify-center gap-1.5 transition disabled:opacity-40 disabled:cursor-not-allowed text-slate-950"
                    style={{ backgroundColor: pack.color }}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Open ({pack.cost}c)</span>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Direct Tactical Perks Shop */}
          <section className="hud-panel rounded-2xl p-4">
            <h2 className="font-broadcast text-base font-bold text-cyan-200 mb-3">
              TACTICAL PERKS STOCKPILE (DIRECT BUY)
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Eye className="w-4 h-4 text-cyan-300" /> VAR Review ({perks.varReview})
                  </p>
                  <p className="text-xs text-slate-400">Removes 2 wrong answers</p>
                </div>
                <button
                  type="button"
                  disabled={coins < 50}
                  onClick={() => buyPerk('varReview', 50)}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold text-xs"
                >
                  50c
                </button>
              </div>
              <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Zap className="w-4 h-4 text-emerald-300" /> Super Sub ({perks.superSub})
                  </p>
                  <p className="text-xs text-slate-400">Auto-passes without losing streak</p>
                </div>
                <button
                  type="button"
                  disabled={coins < 75}
                  onClick={() => buyPerk('superSub', 75)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-400 hover:bg-emerald-300 disabled:opacity-40 text-slate-950 font-bold text-xs"
                >
                  75c
                </button>
              </div>
              <div className="bg-slate-900/80 border border-slate-700/80 rounded-xl p-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Coins className="w-4 h-4 text-amber-300" /> 2x Halftime ({perks.doubleCoins})
                  </p>
                  <p className="text-xs text-slate-400">Double coins for a full match</p>
                </div>
                <button
                  type="button"
                  disabled={coins < 90}
                  onClick={() => buyPerk('doubleCoins', 90)}
                  className="px-3 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-40 text-slate-950 font-bold text-xs"
                >
                  90c
                </button>
              </div>
            </div>
          </section>
        </main>
      )}

      <div className="h-2" />
    </div>
  );
}
