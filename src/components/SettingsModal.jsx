import { useEffect, useRef, useState } from 'react';
import { Copy, Download, RotateCcw, Upload, Volume2, VolumeX, X } from 'lucide-react';
import { useGameStore } from '../store/useGameStore';

export function SettingsModal({ open, onClose }) {
  const dialogRef = useRef(null);
  const muted = useGameStore((s) => s.muted);
  const volume = useGameStore((s) => s.volume);
  const reducedMotion = useGameStore((s) => s.reducedMotion);
  const setAudioSettings = useGameStore((s) => s.setAudioSettings);
  const setReducedMotion = useGameStore((s) => s.setReducedMotion);
  const exportSaveJSON = useGameStore((s) => s.exportSaveJSON);
  const importSaveJSON = useGameStore((s) => s.importSaveJSON);
  const resetProgress = useGameStore((s) => s.resetProgress);

  const [saveText, setSaveText] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) {
      setSaveText(exportSaveJSON());
      setStatusMsg('');
      setConfirmReset(false);
      dlg.showModal();
    } else if (!open && dlg.open) {
      dlg.close();
    }
  }, [open, exportSaveJSON]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(saveText);
      setStatusMsg('Save JSON copied to clipboard!');
    } catch {
      setStatusMsg('Copy failed—select and copy the box text manually.');
    }
  };

  const handleDownload = () => {
    const blob = new Blob([saveText], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'floodlight-fc-save.json';
    a.click();
    URL.revokeObjectURL(url);
    setStatusMsg('Downloaded floodlight-fc-save.json');
  };

  const handleImport = () => {
    const res = importSaveJSON(saveText);
    if (res.ok) {
      setStatusMsg('Save restored successfully!');
    } else {
      setStatusMsg(`Import failed: ${res.error}`);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="settings-title"
      className="m-auto w-[92vw] max-w-xl rounded-2xl bg-slate-950 text-slate-100 border border-cyan-400/40 p-0 shadow-2xl"
    >
      <div className="p-5 sm:p-6 space-y-5 max-h-[88dvb] custom-scroll">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 id="settings-title" className="font-broadcast text-2xl font-bold text-white">
            SETTINGS &amp; SAVE DATA
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
            aria-label="Close Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Audio Settings */}
        <section className="space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-300">
            Stadium Audio (Web Audio Synth)
          </h3>
          <div className="flex items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-xl p-3">
            <button
              type="button"
              onClick={() => setAudioSettings({ muted: !muted })}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold flex items-center gap-2"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-cyan-300" />}
              <span>{muted ? 'Muted' : 'Sound On'}</span>
            </button>
            <div className="flex-1">
              <label htmlFor="volume-slider" className="sr-only">Master Volume</label>
              <input
                id="volume-slider"
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(e) => setAudioSettings({ volume: Number(e.target.value) })}
                className="w-full accent-cyan-400"
              />
            </div>
          </div>

          <label className="flex items-center justify-between bg-slate-900/80 border border-slate-800 rounded-xl p-3 cursor-pointer">
            <div>
              <span className="text-sm font-semibold text-white block">Reduced Camera Motion</span>
              <span className="text-xs text-slate-400">Softens whip-pans, FOV surges, and goal impact shake</span>
            </div>
            <input
              type="checkbox"
              checked={reducedMotion}
              onChange={(e) => setReducedMotion(e.target.checked)}
              className="w-5 h-5 accent-cyan-400"
            />
          </label>
        </section>

        {/* Export / Import Save Code */}
        <section className="space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-widest text-cyan-300">
            Export / Import JSON Save Code
          </h3>
          <label htmlFor="save-json-area" className="text-xs text-slate-400 block">
            Copy this save JSON to move Ryder&apos;s progress to another iPad or browser, or paste a saved JSON below and click Import.
          </label>
          <textarea
            id="save-json-area"
            rows={5}
            value={saveText}
            onChange={(e) => setSaveText(e.target.value)}
            className="w-full rounded-xl bg-slate-900 border border-slate-700 p-2.5 font-mono text-xs text-cyan-100"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" /> Copy JSON
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" /> Download .json
            </button>
            <button
              type="button"
              onClick={handleImport}
              className="px-3.5 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-xs font-bold text-slate-950 flex items-center gap-1.5"
            >
              <Upload className="w-3.5 h-3.5" /> Import Save
            </button>
          </div>
          {statusMsg && <p className="text-xs font-semibold text-emerald-300">{statusMsg}</p>}
        </section>

        {/* Danger Zone */}
        <section className="pt-2 border-t border-slate-800 flex items-center justify-between">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="text-xs font-semibold text-rose-300 hover:text-rose-200 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset All Progress
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-xs text-rose-300 font-bold">Erase all coins &amp; stats?</span>
              <button
                type="button"
                onClick={() => {
                  resetProgress();
                  onClose();
                }}
                className="px-3 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold"
              >
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-xs"
              >
                Cancel
              </button>
            </div>
          )}
        </section>
      </div>
    </dialog>
  );
}
