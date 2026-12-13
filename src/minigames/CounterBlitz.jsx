import { useCallback, useEffect, useRef, useState } from 'react';
import { Sparkles, Timer, X, Zap } from 'lucide-react';
import { soundManager } from '../engine/SoundManager';
import { useGamepad } from '../engine/useGamepad';

export function CounterBlitz({ source = 'training', onComplete, onClose }) {
  const canvasRef = useRef(null);
  const [timeLeft, setTimeLeft] = useState(20);
  const [goals, setGoals] = useState(0);
  const [done, setDone] = useState(false);

  const stateRef = useRef({
    ball: { x: 100, y: 170 },
    targetPos: null,
    progress: 0,
    zone: 0, // 0 -> 1 -> 2 -> shoot
    teammates: [],
    defenders: [],
  });

  const spawnPlay = useCallback((zone) => {
    const s = stateRef.current;
    s.zone = zone;
    const baseX = 110 + zone * 165;
    s.ball = { x: baseX - 65, y: 170 };
    s.targetPos = null;

    if (zone < 3) {
      s.teammates = [
        { x: baseX + 95, y: 72, id: 0 },
        { x: baseX + 115, y: 170, id: 1 },
        { x: baseX + 95, y: 268, id: 2 },
      ];
      s.defenders = [
        { x: baseX + 45, y: 105, vy: 85 },
        { x: baseX + 55, y: 230, vy: -95 },
      ];
    } else {
      // Final shot window!
      s.teammates = [
        { x: 645, y: 115, id: 0, isGoal: true },
        { x: 645, y: 225, id: 1, isGoal: true },
      ];
      s.defenders = [{ x: 615, y: 170, vy: 145 }];
    }
  }, []);

  useEffect(() => {
    spawnPlay(0);
  }, [spawnPlay]);

  // Countdown timer
  useEffect(() => {
    if (done) return undefined;
    const id = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(id);
          setDone(true);
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [done]);

  const attemptPass = useCallback(
    (idx) => {
      if (done) return;
      const s = stateRef.current;
      const target = s.teammates[idx];
      if (!target) return;

      // Check if any defender blocks the line
      const blocked = s.defenders.some((d) => {
        const midX = (s.ball.x + target.x) * 0.5;
        const midY = (s.ball.y + target.y) * 0.5;
        return Math.hypot(d.x - midX, d.y - midY) < 34 || Math.hypot(d.x - target.x, d.y - target.y) < 32;
      });

      if (blocked) {
        soundManager.playWrongTackle();
        spawnPlay(Math.max(0, s.zone - 1));
      } else if (target.isGoal) {
        soundManager.playGoalFanfare();
        setGoals((g) => g + 1);
        spawnPlay(0);
      } else {
        soundManager.playKick(0.95);
        spawnPlay(s.zone + 1);
      }
    },
    [done, spawnPlay]
  );

  // Canvas animation loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let raf;
    let last = performance.now();

    const draw = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = stateRef.current;

      // Move defenders up/down
      s.defenders.forEach((d) => {
        d.y += d.vy * dt;
        if (d.y < 52 || d.y > 288) d.vy *= -1;
      });

      // Pitch background
      ctx.fillStyle = '#0c3f25';
      ctx.fillRect(0, 0, 700, 340);
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(20, 20, 660, 300);
      ctx.beginPath();
      ctx.moveTo(350, 20);
      ctx.lineTo(350, 320);
      ctx.stroke();

      // Goal mouth on right
      ctx.fillStyle = 'rgba(34,211,238,0.18)';
      ctx.fillRect(640, 90, 40, 160);
      ctx.strokeStyle = '#22d3ee';
      ctx.strokeRect(640, 90, 40, 160);

      // Teammates / Shot targets
      s.teammates.forEach((tm, idx) => {
        ctx.beginPath();
        ctx.arc(tm.x, tm.y, tm.isGoal ? 22 : 19, 0, Math.PI * 2);
        ctx.fillStyle = tm.isGoal ? '#fbbf24' : '#22d3ee';
        ctx.fill();
        ctx.fillStyle = '#040812';
        ctx.font = 'bold 14px Inter, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(tm.isGoal ? `SHOOT ${idx + 1}` : `${idx + 1}`, tm.x, tm.y);
      });

      // Defenders
      s.defenders.forEach((d) => {
        ctx.beginPath();
        ctx.arc(d.x, d.y, 18, 0, Math.PI * 2);
        ctx.fillStyle = '#f43f5e';
        ctx.fill();
        ctx.strokeStyle = '#fecdd3';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Ball
      ctx.beginPath();
      ctx.arc(s.ball.x, s.ball.y, 12, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 3;
      ctx.stroke();

      raf = requestAnimationFrame(draw);
    };

    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, []);

  const handleCanvasClick = (e) => {
    if (done) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 700;
    const y = ((e.clientY - rect.top) / rect.height) * 340;
    const s = stateRef.current;
    let bestIdx = -1;
    let bestDist = 65;
    s.teammates.forEach((tm, idx) => {
      const dist = Math.hypot(tm.x - x, tm.y - y);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0) attemptPass(bestIdx);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (['1', '2', '3'].includes(e.key)) attemptPass(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [attemptPass]);

  useGamepad({
    onFaceButton: (btn) => {
      if (done && btn === 0) onComplete({ scored: goals > 0, coins: goals * 25 + 15 });
      else if (btn < 3) attemptPass(btn);
    },
  });

  const coinsWon = goals * 25 + 15;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md flex flex-col p-3 sm:p-6">
      <div className="max-w-4xl w-full mx-auto flex-1 flex flex-col hud-panel-cyan rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/80">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-cyan-300 font-bold">
              {source === 'halftime' ? 'Halftime Tactical Blitz' : 'Training Ground'}
            </p>
            <h2 className="font-broadcast text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-cyan-400" /> Counter-Attack Blitz • Goals: {goals}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <span className="px-3 py-1 rounded-lg bg-slate-800 border border-slate-600 font-mono font-bold text-amber-300 flex items-center gap-1.5">
              <Timer className="w-4 h-4" /> {timeLeft}s
            </span>
            {source === 'training' && (
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
                aria-label="Exit Counter Blitz"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        <div className="relative flex-1 flex flex-col items-center justify-center p-4 space-y-3">
          <p className="text-xs sm:text-sm text-slate-300">
            Tap open teammates (or press keys 1 / 2 / 3) when red defenders clear the lane!
          </p>
          <canvas
            ref={canvasRef}
            width={700}
            height={340}
            onClick={handleCanvasClick}
            className="w-full max-w-3xl rounded-xl border-2 border-cyan-500/40 cursor-pointer touch-manipulation"
          />

          {done && (
            <div className="absolute inset-0 bg-slate-950/85 flex flex-col items-center justify-center p-4 text-center space-y-4">
              <p className="font-broadcast text-3xl sm:text-4xl font-bold text-cyan-300">
                BLITZ COMPLETE: {goals} {goals === 1 ? 'GOAL' : 'GOALS'}!
              </p>
              <button
                type="button"
                onClick={() => onComplete({ scored: goals > 0, coins: coinsWon })}
                className="px-6 py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-2"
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
