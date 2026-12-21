import { useState } from 'react';
import { ArrowLeft, Coins, Lock, PackageOpen, Sparkles } from 'lucide-react';
import { PACK_TIERS } from '../data/catalog';
import { SPECIMEN_CARDS } from '../data/scienceCup/specimenCards';
import { SpecimenEmblem } from '../data/scienceCup/illustrations';
import { useGameStore } from '../store/useGameStore';

export function PackWalkout() {
  const coins = useGameStore((s) => s.coins);
  const unlockedSpecimens = useGameStore((s) => s.unlockedSpecimens);
  const setScreen = useGameStore((s) => s.setScreen);
  const openPack = useGameStore((s) => s.openPack);
  const [revealedReward, setRevealedReward] = useState(null);

  const handleOpenPack = (packId) => {
    const reward = openPack(packId);
    if (reward) setRevealedReward(reward);
  };

  return (
    <div className="relative z-10 h-full flex flex-col max-w-6xl mx-auto p-4 sm:p-6">
      <header className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <button type="button" onClick={() => setScreen('menu')} className="hud-panel px-3.5 py-2 rounded-xl text-slate-200 text-sm font-semibold flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" /> Menu
          </button>
          <div>
            <h1 className="font-broadcast text-2xl sm:text-3xl font-bold text-white">SPECIMEN CARDS</h1>
            <p className="text-xs text-slate-300">Unlock a card by mastering its science concept. Gear packs remain optional.</p>
          </div>
        </div>
        <div className="hud-panel px-3.5 py-2 rounded-xl flex items-center gap-1.5 text-amber-300 font-mono font-bold">
          <Coins className="w-4 h-4" />
          <span>{coins}</span>
        </div>
      </header>

      {revealedReward && (
        <div className="hud-panel-cyan rounded-2xl p-4 mb-4 text-center">
          <p className="text-xs uppercase tracking-widest text-cyan-200">Gear Walkout</p>
          <h2 className="font-broadcast text-2xl font-bold text-white">{revealedReward.title}</h2>
          <p className="text-sm text-slate-300">{revealedReward.subtitle}</p>
          <button type="button" onClick={() => setRevealedReward(null)} className="mt-3 px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 text-sm font-bold">
            Close
          </button>
        </div>
      )}

      <main className="flex-1 custom-scroll space-y-5 pb-4">
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {SPECIMEN_CARDS.map((card) => {
            const owned = unlockedSpecimens.includes(card.concept_id);
            return (
              <article key={card.card_id} className={`hud-panel rounded-2xl p-4 border ${owned ? 'border-amber-300/70' : 'border-slate-700 opacity-70'}`}>
                <div className="flex items-start justify-between gap-2">
                  <SpecimenEmblem emblem={card.emblem} />
                  {owned ? <Sparkles className="w-4 h-4 text-amber-300" /> : <Lock className="w-4 h-4 text-slate-500" />}
                </div>
                <h2 className="font-broadcast text-lg font-bold text-white mt-2">{card.title}</h2>
                <p className="text-[11px] font-mono text-cyan-300 mt-1">{card.concept_id}</p>
                <p className="text-xs text-slate-300 mt-2">{owned ? card.fact : 'Master this concept to reveal the verified science fact.'}</p>
              </article>
            );
          })}
        </section>

        <section className="hud-panel rounded-2xl p-4">
          <h2 className="font-broadcast text-base font-bold text-cyan-200 mb-3 flex items-center gap-2">
            <PackageOpen className="w-4 h-4" /> OPTIONAL GEAR PACKS
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {PACK_TIERS.map((pack) => (
              <button
                key={pack.id}
                type="button"
                disabled={coins < pack.cost}
                onClick={() => handleOpenPack(pack.id)}
                className="rounded-xl p-3 text-left border disabled:opacity-40"
                style={{ borderColor: pack.color }}
              >
                <p className="font-bold text-white text-sm">{pack.name}</p>
                <p className="text-xs text-amber-300 mt-1">{pack.cost}c</p>
              </button>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
