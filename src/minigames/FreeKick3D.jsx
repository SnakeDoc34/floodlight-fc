import { useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Crosshair, RotateCcw, Sparkles, X } from 'lucide-react';
import { soundManager } from '../engine/SoundManager';
import { useGamepad } from '../engine/useGamepad';

function FreeKickPitchScene({ aimX, aimY, curve, shotState, keeperTargetX }) {
  const ballRef = useRef();
  const keeperRef = useRef();
  const ringLRef = useRef();
  const ringRRef = useRef();
  const startTime = useRef(0);

  useEffect(() => {
    if (shotState.flying) {
      startTime.current = performance.now() * 0.001;
    } else if (ballRef.current) {
      ballRef.current.position.set(0, 0.32, 9);
    }
  }, [shotState]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (ringLRef.current) ringLRef.current.rotation.z = t * 1.8;
    if (ringRRef.current) ringRRef.current.rotation.z = -t * 1.8;

    if (ballRef.current) {
      if (shotState.flying) {
        const p = Math.min(1, (performance.now() * 0.001 - startTime.current) / 0.85);
        const start = new THREE.Vector3(0, 0.32, 9);
        const end = new THREE.Vector3(shotState.targetX, shotState.targetY, -6.2);
        const pos = start.lerp(end, p);
        // Parabolic lift + Magnus curve around the wall
        pos.y += Math.sin(p * Math.PI) * (1.25 + shotState.power * 0.9);
        pos.x += Math.sin(p * Math.PI) * curve * 2.2;
        ballRef.current.position.copy(pos);
        ballRef.current.rotation.x -= 0.25;
        ballRef.current.rotation.y += curve * 0.3;
      } else {
        ballRef.current.position.set(0, 0.32, 9);
      }
    }

    if (keeperRef.current) {
      const targetX = shotState.flying ? keeperTargetX : Math.sin(t * 2.2) * 1.1;
      keeperRef.current.position.x = THREE.MathUtils.lerp(keeperRef.current.position.x, targetX, 0.14);
    }
  });

  return (
    <>
      <color attach="background" args={['#050b18']} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[8, 14, 10]} intensity={1.2} color="#e0f2fe" />
      <pointLight position={[0, 5, -4]} intensity={1.5} color="#22d3ee" />

      {/* Turf */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 2]}>
        <planeGeometry args={[28, 28]} />
        <meshStandardMaterial color="#0f4e2d" roughness={0.85} />
      </mesh>
      {/* Goal Line & Penalty Box */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, -6]}>
        <planeGeometry args={[18, 0.12]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>

      {/* Goal Frame */}
      <group position={[0, 0, -6]}>
        <mesh position={[-3.8, 1.35, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 2.7, 10]} />
          <meshStandardMaterial color="#ffffff" emissive="#38bdf8" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[3.8, 1.35, 0]}>
          <cylinderGeometry args={[0.08, 0.08, 2.7, 10]} />
          <meshStandardMaterial color="#ffffff" emissive="#38bdf8" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 2.7, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.08, 0.08, 7.75, 10]} />
          <meshStandardMaterial color="#ffffff" emissive="#38bdf8" emissiveIntensity={0.4} />
        </mesh>
        <mesh position={[0, 1.35, -1.2]}>
          <planeGeometry args={[7.6, 2.7, 14, 6]} />
          <meshBasicMaterial color="#cbd5e1" wireframe transparent opacity={0.35} />
        </mesh>
      </group>

      {/* Glowing Upper-90 Target Rings */}
      <mesh ref={ringLRef} position={[-2.75, 2.05, -5.85]}>
        <torusGeometry args={[0.58, 0.06, 10, 24]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>
      <mesh ref={ringRRef} position={[2.75, 2.05, -5.85]}>
        <torusGeometry args={[0.58, 0.06, 10, 24]} />
        <meshBasicMaterial color="#fbbf24" />
      </mesh>

      {/* Aim Reticle */}
      {!shotState.flying && (
        <mesh position={[aimX, aimY, -5.8]}>
          <ringGeometry args={[0.25, 0.36, 20]} />
          <meshBasicMaterial color="#22d3ee" side={THREE.DoubleSide} />
        </mesh>
      )}

      {/* 3-Man Defensive Wall */}
      {[-0.85, 0, 0.85].map((wx, idx) => (
        <group key={idx} position={[wx - 0.5, 0, 2.4]}>
          <mesh position={[0, 0.85, 0]}>
            <capsuleGeometry args={[0.27, 0.9, 6, 8]} />
            <meshStandardMaterial color="#e11d48" />
          </mesh>
          <mesh position={[0, 1.6, 0]}>
            <sphereGeometry args={[0.2, 10, 10]} />
            <meshStandardMaterial color="#f1c27d" />
          </mesh>
        </group>
      ))}

      {/* Goalkeeper */}
      <group ref={keeperRef} position={[0, 0, -5.4]}>
        <mesh position={[0, 0.95, 0]}>
          <capsuleGeometry args={[0.3, 1.0, 6, 10]} />
          <meshStandardMaterial color="#f59e0b" />
        </mesh>
        <mesh position={[0, 1.72, 0]}>
          <sphereGeometry args={[0.22, 10, 10]} />
          <meshStandardMaterial color="#f1c27d" />
        </mesh>
      </group>

      {/* Free Kick Ball */}
      <mesh ref={ballRef} position={[0, 0.32, 9]}>
        <sphereGeometry args={[0.3, 16, 16]} />
        <meshStandardMaterial color="#f8fafc" emissive="#22d3ee" emissiveIntensity={0.25} />
      </mesh>
    </>
  );
}

export function FreeKick3D({ source = 'training', onComplete, onClose }) {
  const [aimX, setAimX] = useState(2.6);
  const [aimY, setAimY] = useState(2.0);
  const [curve, setCurve] = useState(0.5);
  const [power, setPower] = useState(0.65);
  const [shotState, setShotState] = useState({ flying: false, targetX: 0, targetY: 1.5, power: 0.7 });
  const [keeperTargetX, setKeeperTargetX] = useState(0);
  const [result, setResult] = useState(null);
  const powerDir = useRef(1);

  // Oscillating power meter when not shooting
  useEffect(() => {
    if (shotState.flying || result) return undefined;
    const id = setInterval(() => {
      setPower((prev) => {
        let next = prev + powerDir.current * 0.032;
        if (next >= 1) {
          next = 1;
          powerDir.current = -1;
        } else if (next <= 0.25) {
          next = 0.25;
          powerDir.current = 1;
        }
        return next;
      });
    }, 30);
    return () => clearInterval(id);
  }, [shotState.flying, result]);

  const takeShot = () => {
    if (shotState.flying || result) return;
    soundManager.playKick(0.8 + power * 0.6);

    const finalX = aimX + curve * 0.45;
    const finalY = aimY + (power - 0.65) * 0.6;
    const kDive = (Math.random() - 0.5) * 4.8;
    setKeeperTargetX(kDive);
    setShotState({ flying: true, targetX: finalX, targetY: finalY, power });

    setTimeout(() => {
      const hitWall = Math.abs(aimX + 0.5) < 1.15 && power < 0.48;
      const inGoalBounds = Math.abs(finalX) < 3.65 && finalY > 0.2 && finalY < 2.65;
      const hitCrossbar = Math.abs(finalX) <= 3.85 && finalY >= 2.55 && finalY <= 2.95;
      const keeperSaved = Math.abs(finalX - kDive) < 0.95 && finalY < 1.9;
      const isTopBins =
        inGoalBounds &&
        !keeperSaved &&
        ((Math.abs(finalX - -2.75) < 0.95 && Math.abs(finalY - 2.05) < 0.75) ||
          (Math.abs(finalX - 2.75) < 0.95 && Math.abs(finalY - 2.05) < 0.75));

      let outcome = { scored: false, coins: 10, label: 'WIDE OF THE POST!' };
      if (hitWall) {
        soundManager.playWrongTackle();
        outcome = { scored: false, coins: 10, label: 'BLOCKED BY THE WALL!' };
      } else if (hitCrossbar) {
        soundManager.playCrossbarClang();
        outcome = { scored: false, coins: 20, label: 'OFF THE CROSSBAR! SO CLOSE!' };
      } else if (keeperSaved) {
        soundManager.playNetSwish();
        outcome = { scored: false, coins: 15, label: 'KEEPER FINGERTIP SAVE!' };
      } else if (isTopBins) {
        soundManager.playGoalFanfare();
        outcome = { scored: true, coins: 75, label: 'TOP-BINS SCREAMER! (+75 COINS)' };
      } else if (inGoalBounds) {
        soundManager.playGoalFanfare();
        outcome = { scored: true, coins: 45, label: 'GOAL! BACK OF THE NET! (+45 COINS)' };
      } else {
        soundManager.playWrongTackle();
      }
      setResult(outcome);
    }, 880);
  };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a') setAimX((x) => Math.max(-3.5, x - 0.35));
      if (e.key === 'ArrowRight' || e.key === 'd') setAimX((x) => Math.min(3.5, x + 0.35));
      if (e.key === 'ArrowUp' || e.key === 'w') setAimY((y) => Math.min(2.75, y + 0.25));
      if (e.key === 'ArrowDown' || e.key === 's') setAimY((y) => Math.max(0.4, y - 0.25));
      if (e.key === ' ' || e.key === 'Enter') {
        e.preventDefault();
        if (result) onComplete(result);
        else takeShot();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  useGamepad({
    onStickMove: (ax, ay) => {
      setAimX((x) => THREE.MathUtils.clamp(x + ax * 0.14, -3.5, 3.5));
      setAimY((y) => THREE.MathUtils.clamp(y - ay * 0.12, 0.4, 2.75));
    },
    onFaceButton: (btn) => {
      if (btn === 0) {
        if (result) onComplete(result);
        else takeShot();
      }
    },
  });

  const handlePointerAim = (e) => {
    if (shotState.flying || result) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = 1 - ((e.clientY - rect.top) / rect.height) * 2;
    setAimX(THREE.MathUtils.clamp(nx * 4.0, -3.5, 3.5));
    setAimY(THREE.MathUtils.clamp(1.4 + ny * 1.4, 0.4, 2.75));
  };

  return (
    <div className="fixed inset-0 z-40 bg-slate-950/90 backdrop-blur-md flex flex-col p-3 sm:p-6">
      <div className="max-w-5xl w-full mx-auto flex-1 flex flex-col hud-panel-cyan rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/80">
          <div>
            <p className="text-[11px] uppercase tracking-widest text-amber-300 font-bold">
              {source === 'power_shot' ? 'Streak Power Shot' : source === 'halftime' ? 'Halftime Set-Piece' : 'Training Ground'}
            </p>
            <h2 className="font-broadcast text-xl sm:text-2xl font-bold text-white flex items-center gap-2">
              <Crosshair className="w-5 h-5 text-cyan-400" /> Top-Bins Free Kick
            </h2>
          </div>
          {source === 'training' && (
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200"
              aria-label="Exit Free Kick"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* 3D Viewport */}
        <div
          className="relative flex-1 min-h-[260px] cursor-crosshair"
          onPointerMove={(e) => e.buttons === 1 && handlePointerAim(e)}
          onPointerDown={handlePointerAim}
        >
          <Canvas camera={{ position: [0, 2.3, 13.5], fov: 48 }}>
            <FreeKickPitchScene
              aimX={aimX}
              aimY={aimY}
              curve={curve}
              shotState={shotState}
              keeperTargetX={keeperTargetX}
            />
          </Canvas>
          <div className="absolute top-3 left-3 hud-panel px-3 py-1.5 rounded-lg text-xs text-slate-200 pointer-events-none">
            Tap/Drag goal or use Arrows/Stick to aim for the glowing gold rings!
          </div>

          {result && (
            <div className="absolute inset-0 bg-slate-950/70 flex flex-col items-center justify-center p-4 text-center space-y-4">
              <p className="font-broadcast text-3xl sm:text-4xl font-bold text-amber-300">
                {result.label}
              </p>
              <div className="flex gap-3">
                {source === 'training' && (
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setShotState({ flying: false, targetX: 0, targetY: 1.5, power: 0.65 });
                    }}
                    className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" /> Kick Again
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onComplete(result)}
                  className="px-6 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm flex items-center gap-2"
                >
                  <Sparkles className="w-4 h-4" /> Collect +{result.coins} Coins
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Controls Footer */}
        <div className="p-4 bg-slate-900/95 border-t border-slate-700/80 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div>
            <label htmlFor="fk-curve" className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
              <span>Curl / Spin</span>
              <span className="text-cyan-300">{curve > 0.15 ? 'Right Curl' : curve < -0.15 ? 'Left Curl' : 'Driven'}</span>
            </label>
            <input
              id="fk-curve"
              type="range"
              min="-1"
              max="1"
              step="0.1"
              value={curve}
              onChange={(e) => setCurve(Number(e.target.value))}
              className="w-full accent-cyan-400"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
              <span>Shot Power</span>
              <span className="text-amber-300">{Math.round(power * 100)}%</span>
            </div>
            <div className="w-full h-3 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
              <div
                className="h-full bg-gradient-to-r from-emerald-400 via-amber-400 to-rose-500"
                style={{ width: `${Math.round(power * 100)}%` }}
              />
            </div>
          </div>

          <button
            type="button"
            disabled={shotState.flying || Boolean(result)}
            onClick={takeShot}
            className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:brightness-110 disabled:opacity-50 text-slate-950 font-broadcast font-bold text-lg tracking-wider shadow-lg transition"
          >
            STRIKE! (SPACE / A)
          </button>
        </div>
      </div>
    </div>
  );
}
