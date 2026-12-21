import { SpecimenEmblem } from '../data/scienceCup/illustrations';
import { useGameStore } from '../store/useGameStore';

export function SpecimenWalkout() {
  const pendingSpecimen = useGameStore((s) => s.pendingSpecimen);
  const clearPendingSpecimen = useGameStore((s) => s.clearPendingSpecimen);
  if (!pendingSpecimen) return null;
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 flex items-center justify-center p-4">
      <div className="hud-panel-cyan max-w-md w-full rounded-3xl p-6 text-center space-y-3 border-2 border-amber-300">
        <p className="text-xs uppercase tracking-widest text-amber-200">Specimen Card Unlocked</p>
        <div className="flex justify-center">
          <SpecimenEmblem emblem={pendingSpecimen.emblem} className="w-24 h-24" />
        </div>
        <h2 className="font-broadcast text-3xl font-bold text-white">{pendingSpecimen.title}</h2>
        <p className="text-sm text-cyan-200">{pendingSpecimen.unit}</p>
        <p className="text-sm text-slate-200">{pendingSpecimen.fact}</p>
        <button type="button" onClick={clearPendingSpecimen} className="px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-sm">
          Keep Studying
        </button>
      </div>
    </div>
  );
}
