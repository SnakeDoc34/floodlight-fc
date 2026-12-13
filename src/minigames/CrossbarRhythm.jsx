import { useCallback, useEffect, useRef, useState } from 'react';
import { Flame, Sparkles, X } from 'lucide-react';
import { soundManager } from '../engine/SoundManager';
import { useGamepad } from '../engine/useGamepad';

export function CrossbarRhythm({ source = 'training', onComplete, onClose }) {
  const [juggles, setJuggles] = useState(0);
  const [combo, setCombo] = useState(0);
  const [phase, setPhase] = useState('juggle'); // 'juggle' | 'volley' | 'done'
  const [ringRadius, setRingRadius] = useState(110);
  const [feedback, setFeedback] = useState('Tap / Press SPACE inside the golden sweet spot!');
  const [volleyBarPos, setVolleyBarPos] = useState(0);
  const [hitCrossbar, setHitCrossbar] = useState(false);

  const ringRef = useRef(110);
  const volleyDir = useRef(1);
  const volleyRef = useRef(0);

  // Juggle shrinking ring loop
  useEffect(() => {
    if (phase !== 'juggle') return undefined;
    let raf;
    let last = performance.now();
    const speed = 105 + combo * 14;

    const tick = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      ringRef.current -= dt * speed;
      if (ringRef.current < 16) {
        ringRef.current = 115;
        setCombo(0);
        setFeedback('Too late! Keep your eye on the ring!');
      }
      setRingRadius(ringRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, combo]);

  // Final crossbar volley slider loop
  useEffect(() => {
    if (phase !== 'volley') return undefined;
    let raf;
    let last = performance.now();
    const tick = (now) => {
      const dt = (now - last) / 1000;
      last = now;
      volleyRef.current += dt * volleyDir.current * 140;
      if (volleyRef.current >= 100) {
        volleyRef.current = 100;
        volleyDir.current = -1;
      } else if (volleyRef.current <= 0) {
        volleyRef.current = 0;
        volleyDir.current = 1;
      }
      setVolleyBarPos(volleyRef.current);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const handleAction = useCallback(() => {
    if (phase === 'juggle') {
      const r = ringRef.current;
      if (r >= 34 && r <= 62) {
        const nextCombo = combo + 1;
        const nextJuggles = juggles + 1;
        soundManager.playKick(0.85);
        soundManager.playStreakChime(nextCombo);
        setCombo(nextCombo);
        setJuggles(nextJuggles);
        setFeedback(`SWEET SPOT! ${nextCombo}x Combo!`);
        ringRef.current = 115;
        if (nextJuggles >= 6) {
          setPhase('volley');
          setFeedback('VOLLEY TIME! Stop the bar in the Crossbar Zone (42%–58%)!');
        }
      } else {
        soundManager.playWrongTackle();
        setCombo(0);
        setFeedback(r > 62 ? 'Too early! Wait for the gold ring!' : 'Too late!');
        ringRef.current = 115;
      }
    } else if (phase === 'volley') {
      const pos = volleyRef.current;
      const clanged = pos >= 40 && pos <= 60;
      setHitCrossbar(clanged);
      if (clanged) {
        soundManager.playCrossbarClang();
        soundManager.playCrowdSwell(1.3);
        setFeedback('CLANG!! BULLSEYE ON THE CROSSBAR!');
      } else {
        soundManager.playNetSwish();
        setFeedback('Just missed the bar—great juggle build-up!');
      }
      setPhase('done');
    } else if (phase === 'done') {
      const coins = juggles * 6 + (hitCrossbar ? 45 : 15);
      onComplete({ scored: hitCrossbar, coins });
    }
  }, [phase, combo, juggles, hitCrossbar, onComplete]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        handleAction();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [handleAction]);

  useGamepad({
    onFaceButton: (btn) => {
      if (btn === 0) handleAction();
    },
  });

  const coinsWon = juggles * 6 + (hitCrossbar ? 45 : 15);

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md flex flex-col p-3 sm:p-6">
      <div className="max-w-3xl w-full mx-auto flex-1 flex flex-col hud-panel-cyan rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/80">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-amber-300 font-bold">
              {source === 'halftime' ? 'Halftime Skill Challenge' : 'Training Ground'}
            </p>
            <h2 className="font-broadcast text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-400" /> Crossbar Frenzy • Juggles: {juggles}/6
            </h2>
          </div>
          {source === 'training' && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Exit Crossbar Frenzy"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center space-y-6">
          <p className="text-sm sm:text-base font-semibold text-cyan-200">{feedback}</p>

          {phase === 'juggle' && (
            <button
              type="button"
              onClick={handleAction}
              className="relative w-64 h-64 rounded-full bg-slate-900/80 border border-slate-700 flex items-center justify-center select-none active:scale-95 transition"
              aria-label="Juggle ball when ring hits target"
            >
              {/* Sweet spot gold ring */}
              <div
                className="absolute rounded-full border-4 border-amber-400/85 shadow-[0_0_24px_rgba(251,191,36,0.5)]"
                style={{ width: 96, height: 96 }}
              />
              {/* Shrinking cyan timing ring */}
              <div
                className="absolute rounded-full border-4 border-cyan-400"
                style={{ width: ringRadius * 2, height: ringRadius * 2 }}
              />
              {/* Soccer ball core */}
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-white to-slate-300 border-2 border-slate-800 flex items-center justify-center font-broadcast font-bold text-slate-950 text-lg shadow-xl">
                {combo}x
              </div>
            </button>
          )}

          {phase === 'volley' && (
            <div className="w-full max-w-md space-y-5">
              <div className="relative h-12 rounded-xl bg-slate-900 border border-slate-600 overflow-hidden">
                {/* Crossbar target zone */}
                <div
                  className="absolute inset-y-0 bg-amber-400/35 border-x-2 border-amber-300"
                  style={{ left: '40%', width: '20%' }}
                />
                {/* Moving needle */}
                <div
                  className="absolute inset-y-0 w-2 bg-cyan-300 shadow-[0_0_14px_#22d3ee]"
                  style={{ left: `calc(${volleyBarPos}% - 4px)` }}
                />
              </div>
              <button
                type="button"
                onClick={handleAction}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-slate-950 font-broadcast font-bold text-xl tracking-wider shadow-lg"
              >
                LAUNCH CROSSBAR VOLLEY! (SPACE / A)
              </button>
            </div>
          )}

          {phase === 'done' && (
            <div className="space-y-4">
              <p className="font-broadcast text-3xl font-bold text-amber-300">
                {hitCrossbar ? 'CROSSBAR RINGER! +45 BONUS!' : 'GREAT TOUCH!'}
              </p>
              <button
                type="button"
                onClick={handleAction}
                className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm inline-flex items-center gap-2"
              >
                <Sparkles className="w-4 h-4" /> Collect +{coinsWon} Coins
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
