import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Shield, Sparkles, X } from 'lucide-react';
import { soundManager } from '../engine/SoundManager';
import { useGamepad } from '../engine/useGamepad';

const ZONES = [
  { id: 'top_left', label: 'Top Left', x: -2.6, y: 2.0 },
  { id: 'top_right', label: 'Top Right', x: 2.6, y: 2.0 },
  { id: 'center', label: 'Center', x: 0, y: 1.2 },
  { id: 'low_left', label: 'Low Left', x: -2.6, y: 0.55 },
  { id: 'low_right', label: 'Low Right', x: 2.6, y: 0.55 },
];

function KeeperViewScene({ phase, targetZone, diveZone }) {
  const ballRef = useRef();
  const strikerRef = useRef();
  const glovesRef = useRef();
  const shotProgress = useRef(0);

  useEffect(() => {
    shotProgress.current = 0;
  }, [phase, targetZone]);

  useFrame(({ clock }, delta) => {
    const t = clock.getElapsedTime();
    if (strikerRef.current) {
      if (phase === 'telegraph') {
        // Striker leans subtly toward target side as a telegraph cue!
        strikerRef.current.position.z = THREE.MathUtils.lerp(strikerRef.current.position.z, -8.5, delta * 3);
        strikerRef.current.rotation.z = THREE.MathUtils.lerp(
          strikerRef.current.rotation.z,
          -targetZone.x * 0.08,
          delta * 5
        );
      } else if (phase === 'ready') {
        strikerRef.current.position.z = -11;
        strikerRef.current.rotation.z = Math.sin(t * 4) * 0.03;
      }
    }

    if (ballRef.current) {
      if (phase === 'incoming') {
        shotProgress.current = Math.min(1, shotProgress.current + delta * 1.45);
        const start = new THREE.Vector3(0, 0.32, -8);
        const end = new THREE.Vector3(targetZone.x, targetZone.y, 1.5);
        ballRef.current.position.lerpVectors(start, end, shotProgress.current);
        ballRef.current.rotation.x += 0.3;
      } else {
        ballRef.current.position.set(0, 0.32, -8);
      }
    }

    if (glovesRef.current) {
      const gx = diveZone ? diveZone.x * 0.8 : 0;
      const gy = diveZone ? diveZone.y : 1.1;
      glovesRef.current.position.x = THREE.MathUtils.lerp(glovesRef.current.position.x, gx, 0.25);
      glovesRef.current.position.y = THREE.MathUtils.lerp(glovesRef.current.position.y, gy, 0.25);
    }
  });

  return (
    <>
      <color attach="background" args={['#050a18']} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[0, 12, -14]} intensity={1.3} color="#dff4ff" />

      {/* Turf from goal line looking out */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]}>
        <planeGeometry args={[24, 24]} />
        <meshStandardMaterial color="#0f4e2d" roughness={0.85} />
      </mesh>

      {/* Penalty Spot */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -8]}>
        <circleGeometry args={[0.25, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Striker */}
      <group ref={strikerRef} position={[0, 0, -11]}>
        <mesh position={[0, 0.9, 0]}>
          <capsuleGeometry args={[0.28, 0.95, 6, 8]} />
          <meshStandardMaterial color="#e11d48" />
        </mesh>
        <mesh position={[0, 1.65, 0]}>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshStandardMaterial color="#f1c27d" />
        </mesh>
        {/* Telegraph glowing boot hint */}
        {phase === 'telegraph' && (
          <mesh position={[targetZone.x * 0.14, 0.2, 0.35]}>
            <sphereGeometry args={[0.16, 10, 10]} />
            <meshBasicMaterial color="#fbbf24" />
          </mesh>
        )}
      </group>

      {/* Incoming Ball */}
      <mesh ref={ballRef} position={[0, 0.32, -8]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial color="#f8fafc" emissive="#22d3ee" emissiveIntensity={0.35} />
      </mesh>

      {/* First-Person Keeper Gloves */}
      <group ref={glovesRef} position={[0, 1.1, 1.2]}>
        <mesh position={[-0.42, 0, 0]}>
          <boxGeometry args={[0.35, 0.42, 0.15]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.5} />
        </mesh>
        <mesh position={[0.42, 0, 0]}>
          <boxGeometry args={[0.35, 0.42, 0.15]} />
          <meshStandardMaterial color="#22d3ee" emissive="#0891b2" emissiveIntensity={0.5} />
        </mesh>
      </group>
    </>
  );
}

export function PenaltyKeeper({ source = 'training', onComplete, onClose }) {
  const [round, setRound] = useState(1);
  const [saves, setSaves] = useState(0);
  const [phase, setPhase] = useState('ready'); // 'ready' | 'telegraph' | 'incoming' | 'round_end' | 'done'
  const [targetZone, setTargetZone] = useState(ZONES[0]);
  const [diveZone, setDiveZone] = useState(null);
  const [banner, setBanner] = useState('Watch the striker\'s lean and dive!');
  const diveRef = useRef(null);
  diveRef.current = diveZone;

  const totalRounds = 5;

  const startRound = useCallback((nextRound) => {
    const pick = ZONES[Math.floor(Math.random() * ZONES.length)];
    setTargetZone(pick);
    setDiveZone(null);
    setPhase('telegraph');
    setBanner(`Shot ${nextRound}/${totalRounds}: Read the striker's telegraph!`);

    setTimeout(() => {
      soundManager.playKick(1.1);
      setPhase('incoming');
      setBanner('DIVE NOW!');
    }, 950);

    setTimeout(() => {
      const saved = diveRef.current?.id === pick.id;
      if (saved) {
        soundManager.playNetSwish();
        soundManager.playCrowdSwell(0.9);
        setSaves((s) => s + 1);
        setBanner('FINGERTIP SAVE! (+20 COINS)');
      } else {
        soundManager.playWrongTackle();
        setBanner(`GOAL CONCEDED (${pick.label})`);
      }
      setPhase('round_end');
      setTimeout(() => {
        if (nextRound >= totalRounds) {
          setPhase('done');
        } else {
          setRound(nextRound + 1);
          startRound(nextRound + 1);
        }
      }, 950);
    }, 1750);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => startRound(1), 500);
    return () => clearTimeout(t);
  }, [startRound]);

  const chooseDive = (zone) => {
    if (phase === 'done' || phase === 'round_end') return;
    setDiveZone(zone);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'q' || e.key === 'Q') chooseDive(ZONES[0]);
      if (e.key === 'e' || e.key === 'E') chooseDive(ZONES[1]);
      if (e.key === ' ' || e.key === 'ArrowUp') chooseDive(ZONES[2]);
      if (e.key === 'ArrowLeft' || e.key === 'a') chooseDive(ZONES[3]);
      if (e.key === 'ArrowRight' || e.key === 'd') chooseDive(ZONES[4]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useGamepad({
    onDpad: (dir) => {
      if (dir === 'left') chooseDive(ZONES[3]);
      if (dir === 'right') chooseDive(ZONES[4]);
      if (dir === 'up') chooseDive(ZONES[2]);
    },
    onFaceButton: (btn) => {
      if (btn === 2) chooseDive(ZONES[0]); // X -> Top Left
      if (btn === 3) chooseDive(ZONES[1]); // Y -> Top Right
      if (btn === 0 && phase === 'done') {
        onComplete({ scored: saves >= 3, coins: saves * 20 + 15 });
      }
    },
  });

  const coinsWon = saves * 20 + 15;

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md flex flex-col p-3 sm:p-6">
      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col hud-panel-cyan rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/80">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-emerald-300 font-bold">
              {source === 'halftime' ? 'Halftime Reflex Challenge' : 'Training Ground'}
            </p>
            <h2 className="font-broadcast text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" /> Water Cycle Keeper • Saves: {saves}/{totalRounds}
            </h2>
          </div>
          {source === 'training' && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Exit Keeper Reflexes"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="relative flex-1 min-h-[280px]">
          <Canvas camera={{ position: [0, 1.45, 3.3], fov: 62 }}>
            <KeeperViewScene phase={phase} targetZone={targetZone} diveZone={diveZone} />
          </Canvas>

          {/* Status Banner */}
          <div className="absolute top-3 inset-x-0 flex justify-center pointer-events-none">
            <div className="hud-panel px-4 py-1.5 rounded-full text-xs sm:text-sm font-bold text-cyan-200">
              {banner}
            </div>
          </div>

          {/* 5 Tap / Click Dive Targets Overlay */}
          {phase !== 'done' && (
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-2 gap-2 p-4 sm:p-8 pointer-events-none">
              <button
                type="button"
                onClick={() => chooseDive(ZONES[0])}
                className={`pointer-events-auto rounded-xl border-2 font-broadcast font-bold text-xs sm:text-sm transition ${
                  diveZone?.id === 'top_left'
                    ? 'bg-cyan-400/35 border-cyan-300 text-white'
                    : 'bg-slate-950/35 hover:bg-cyan-500/20 border-slate-500/40 text-slate-200'
                }`}
              >
                TOP LEFT (Q)
              </button>
              <button
                type="button"
                onClick={() => chooseDive(ZONES[2])}
                className={`row-span-2 pointer-events-auto rounded-xl border-2 font-broadcast font-bold text-xs sm:text-sm transition ${
                  diveZone?.id === 'center'
                    ? 'bg-cyan-400/35 border-cyan-300 text-white'
                    : 'bg-slate-950/30 hover:bg-cyan-500/20 border-slate-500/40 text-slate-200'
                }`}
              >
                HOLD CENTER (SPACE)
              </button>
              <button
                type="button"
                onClick={() => chooseDive(ZONES[1])}
                className={`pointer-events-auto rounded-xl border-2 font-broadcast font-bold text-xs sm:text-sm transition ${
                  diveZone?.id === 'top_right'
                    ? 'bg-cyan-400/35 border-cyan-300 text-white'
                    : 'bg-slate-950/35 hover:bg-cyan-500/20 border-slate-500/40 text-slate-200'
                }`}
              >
                TOP RIGHT (E)
              </button>
              <button
                type="button"
                onClick={() => chooseDive(ZONES[3])}
                className={`pointer-events-auto rounded-xl border-2 font-broadcast font-bold text-xs sm:text-sm transition ${
                  diveZone?.id === 'low_left'
                    ? 'bg-cyan-400/35 border-cyan-300 text-white'
                    : 'bg-slate-950/35 hover:bg-cyan-500/20 border-slate-500/40 text-slate-200'
                }`}
              >
                LOW LEFT (←)
              </button>
              <button
                type="button"
                onClick={() => chooseDive(ZONES[4])}
                className={`pointer-events-auto rounded-xl border-2 font-broadcast font-bold text-xs sm:text-sm transition ${
                  diveZone?.id === 'low_right'
                    ? 'bg-cyan-400/35 border-cyan-300 text-white'
                    : 'bg-slate-950/35 hover:bg-cyan-500/20 border-slate-500/40 text-slate-200'
                }`}
              >
                LOW RIGHT (→)
              </button>
            </div>
          )}

          {phase === 'done' && (
            <div className="absolute inset-0 bg-slate-950/80 flex flex-col items-center justify-center p-4 text-center space-y-4">
              <p className="font-broadcast text-3xl sm:text-4xl font-bold text-emerald-300">
                SHOOTOUT COMPLETE: {saves}/{totalRounds} SAVES!
              </p>
              <p className="text-sm text-slate-300">
                {saves >= 3 ? 'Golden Glove performance! Bonus goal momentum earned!' : 'Solid reflexes under pressure!'}
              </p>
              <button
                type="button"
                onClick={() => onComplete({ scored: saves >= 3, coins: coinsWon })}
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
