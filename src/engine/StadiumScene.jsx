import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Trail } from '@react-three/drei';
import { Bloom, EffectComposer, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { useGameStore } from '../store/useGameStore';
import {
  BALL_TRAILS,
  GOAL_EXPLOSIONS,
  JERSEY_COLORS,
  STADIUM_THEMES,
} from '../data/catalog';
import { CameraRig } from './CameraRig';

function createPitchTexture(turfA, turfB, lineColor = '#e2f8ff') {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1536;
  const ctx = canvas.getContext('2d');

  // Alternating mowed stripes
  const stripeCount = 16;
  const stripeH = canvas.height / stripeCount;
  for (let i = 0; i < stripeCount; i += 1) {
    ctx.fillStyle = i % 2 === 0 ? turfA : turfB;
    ctx.fillRect(0, i * stripeH, canvas.width, stripeH + 1);
  }

  // Subtle turf grain
  ctx.fillStyle = 'rgba(255,255,255,0.02)';
  for (let i = 0; i < 1600; i += 1) {
    ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 3);
  }

  // Glowing pitch lines
  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 7;
  ctx.shadowColor = lineColor;
  ctx.shadowBlur = 10;

  const padX = 64;
  const padY = 72;
  const w = canvas.width - padX * 2;
  const h = canvas.height - padY * 2;

  // Outer touchline & goal lines
  ctx.strokeRect(padX, padY, w, h);

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(padX, canvas.height / 2);
  ctx.lineTo(canvas.width - padX, canvas.height / 2);
  ctx.stroke();

  // Center circle & spot
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 130, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = lineColor;
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height / 2, 9, 0, Math.PI * 2);
  ctx.fill();

  // Penalty boxes (North & South)
  const penW = 500;
  const penH = 220;
  ctx.strokeRect((canvas.width - penW) / 2, padY, penW, penH);
  ctx.strokeRect((canvas.width - penW) / 2, canvas.height - padY - penH, penW, penH);

  // 6-yard boxes
  const sixW = 240;
  const sixH = 85;
  ctx.strokeRect((canvas.width - sixW) / 2, padY, sixW, sixH);
  ctx.strokeRect((canvas.width - sixW) / 2, canvas.height - padY - sixH, sixW, sixH);

  // Penalty arcs
  ctx.beginPath();
  ctx.arc(canvas.width / 2, padY + 165, 110, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(canvas.width / 2, canvas.height - padY - 165, 110, 1.2 * Math.PI, 1.8 * Math.PI);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createBallTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#0f172a';
  for (let x = 16; x < 256; x += 48) {
    for (let y = 16; y < 128; y += 48) {
      ctx.beginPath();
      ctx.arc(x + ((y / 48) % 2) * 24, y, 12, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function GoalStructure({ zPos, flip = false, goalEventId, accentColor }) {
  const netRef = useRef();
  const basePositions = useRef(null);
  const rippleStart = useRef(-10);

  useEffect(() => {
    if (goalEventId > 0 && !flip) {
      rippleStart.current = performance.now() * 0.001;
    }
  }, [goalEventId, flip]);

  useEffect(() => {
    if (netRef.current && !basePositions.current) {
      basePositions.current = Float32Array.from(netRef.current.geometry.attributes.position.array);
    }
  }, []);

  useFrame(({ clock }) => {
    if (!netRef.current || !basePositions.current) return;
    const elapsed = performance.now() * 0.001 - rippleStart.current;
    const pos = netRef.current.geometry.attributes.position;
    const base = basePositions.current;

    if (elapsed >= 0 && elapsed < 2.2) {
      const damp = Math.exp(-elapsed * 1.8);
      for (let i = 0; i < pos.count; i += 1) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const bz = base[i * 3 + 2];
        const wave = Math.sin(bx * 2.2 + elapsed * 18) * Math.cos(by * 2.0 + elapsed * 14) * 0.36 * damp;
        pos.setXYZ(i, bx, by, bz - wave);
      }
      pos.needsUpdate = true;
    } else {
      const t = clock.getElapsedTime();
      for (let i = 0; i < pos.count; i += 1) {
        const bx = base[i * 3];
        const by = base[i * 3 + 1];
        const bz = base[i * 3 + 2];
        const breeze = Math.sin(t * 2 + bx * 0.8) * 0.025;
        pos.setXYZ(i, bx, by, bz + breeze);
      }
      pos.needsUpdate = true;
    }
  });

  const dir = flip ? -1 : 1;

  return (
    <group position={[0, 0, zPos]} rotation={[0, flip ? Math.PI : 0, 0]}>
      {/* Posts & Crossbar */}
      <mesh position={[-3.8, 1.35, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 2.7, 12]} />
        <meshStandardMaterial color="#f8fafc" emissive={accentColor} emissiveIntensity={0.35} metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[3.8, 1.35, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 2.7, 12]} />
        <meshStandardMaterial color="#f8fafc" emissive={accentColor} emissiveIntensity={0.35} metalness={0.6} roughness={0.2} />
      </mesh>
      <mesh position={[0, 2.7, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.08, 0.08, 7.75, 12]} />
        <meshStandardMaterial color="#f8fafc" emissive={accentColor} emissiveIntensity={0.45} metalness={0.6} roughness={0.2} />
      </mesh>

      {/* Back Support Struts */}
      <mesh position={[-3.8, 1.35, -1.7]}>
        <cylinderGeometry args={[0.04, 0.04, 2.7, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[3.8, 1.35, -1.7]}>
        <cylinderGeometry args={[0.04, 0.04, 2.7, 8]} />
        <meshStandardMaterial color="#94a3b8" metalness={0.5} roughness={0.4} />
      </mesh>

      {/* Animated Back Net */}
      <mesh ref={netRef} position={[0, 1.35, -1.7]}>
        <planeGeometry args={[7.6, 2.7, 18, 8]} />
        <meshBasicMaterial color="#e2e8f0" wireframe transparent opacity={0.42} side={THREE.DoubleSide} />
      </mesh>
      {/* Top & Side Nets */}
      <mesh position={[0, 2.7, -0.85]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.6, 1.7, 14, 4]} />
        <meshBasicMaterial color="#cbd5e1" wireframe transparent opacity={0.32} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[-3.8, 1.35, -0.85]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.7, 2.7, 4, 8]} />
        <meshBasicMaterial color="#cbd5e1" wireframe transparent opacity={0.32} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[3.8, 1.35, -0.85]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[1.7, 2.7, 4, 8]} />
        <meshBasicMaterial color="#cbd5e1" wireframe transparent opacity={0.32} side={THREE.DoubleSide} />
      </mesh>
      {/* Goal-line glow strip */}
      <mesh position={[0, 0.02, 0.05 * dir]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[7.6, 0.14]} />
        <meshBasicMaterial color={accentColor} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

function FloodlightTower({ position, lookTarget, color, goalEventId }) {
  const beamRef = useRef();
  const strobeTimer = useRef(0);

  useEffect(() => {
    if (goalEventId > 0) strobeTimer.current = 1.6;
  }, [goalEventId]);

  useFrame(({ clock }, delta) => {
    if (!beamRef.current) return;
    if (strobeTimer.current > 0) {
      strobeTimer.current = Math.max(0, strobeTimer.current - delta);
      const pulse = 0.045 + Math.abs(Math.sin(clock.getElapsedTime() * 14)) * 0.075;
      beamRef.current.material.opacity = pulse;
    } else {
      beamRef.current.material.opacity = 0.036;
    }
  });

  const towerPos = new THREE.Vector3(...position);
  const targetVec = new THREE.Vector3(...lookTarget);
  const dir = targetVec.clone().sub(towerPos).normalize();
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), dir);

  return (
    <group position={position}>
      {/* Tower Pylon */}
      <mesh position={[0, -11, 0]}>
        <cylinderGeometry args={[0.35, 0.65, 22, 8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.35} />
      </mesh>
      {/* Glowing Light Head */}
      <group quaternion={quat}>
        <mesh>
          <boxGeometry args={[3.4, 0.4, 1.8]} />
          <meshStandardMaterial color="#ffffff" emissive={color} emissiveIntensity={2.2} toneMapped={false} />
        </mesh>
        {/* Volumetric Cone */}
        <mesh ref={beamRef} position={[0, -16, 0]}>
          <coneGeometry args={[12, 32, 28, 1, true]} />
          <meshBasicMaterial
            color={color}
            transparent
            opacity={0.036}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.FrontSide}
          />
        </mesh>
      </group>
    </group>
  );
}

function InstancedCrowd({ goalEventId, streak, accentColor }) {
  const meshRef = useRef();
  const count = 820;
  const cheerBoost = useRef(0);

  const spectators = useMemo(() => {
    const arr = [];
    for (let i = 0; i < count; i += 1) {
      const side = i % 4;
      const tier = (i % 5);
      let x = 0;
      let z = 0;
      const y = 1.8 + tier * 1.15;
      if (side === 0) {
        x = -21 - tier * 1.5;
        z = ((i / count) * 2 - 1) * 26;
      } else if (side === 1) {
        x = 21 + tier * 1.5;
        z = ((i / count) * 2 - 1) * 26;
      } else if (side === 2) {
        x = ((i / count) * 2 - 1) * 18;
        z = -31 - tier * 1.5;
      } else {
        x = ((i / count) * 2 - 1) * 18;
        z = 31 + tier * 1.5;
      }
      arr.push({
        x: x + (Math.random() - 0.5) * 0.9,
        y,
        z: z + (Math.random() - 0.5) * 0.9,
        phase: Math.random() * Math.PI * 2,
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    if (goalEventId > 0) cheerBoost.current = 2.4;
  }, [goalEventId]);

  const dummy = useMemo(() => new THREE.Object3D(), []);
  const colorObj = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    if (!meshRef.current) return;
    const palette = ['#22d3ee', '#fbbf24', '#f8fafc', '#38bdf8', '#f43f5e'];
    for (let i = 0; i < count; i += 1) {
      colorObj.set(i % 7 === 0 ? accentColor : palette[i % palette.length]);
      meshRef.current.setColorAt(i, colorObj);
    }
    if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true;
  }, [accentColor, colorObj]);

  useFrame(({ clock }, delta) => {
    if (!meshRef.current) return;
    if (cheerBoost.current > 0) cheerBoost.current = Math.max(0, cheerBoost.current - delta);
    const t = clock.getElapsedTime();
    const energy = cheerBoost.current > 0 ? 0.55 : streak >= 3 ? 0.25 : 0.08;
    const speed = cheerBoost.current > 0 ? 11 : 3.5;

    for (let i = 0; i < count; i += 1) {
      const s = spectators[i];
      const bounce = Math.abs(Math.sin(t * speed + s.phase)) * energy;
      dummy.position.set(s.x, s.y + bounce, s.z);
      dummy.scale.set(1, 1 + bounce * 0.4, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(i, dummy.matrix);
    }
    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[null, null, count]}>
      <capsuleGeometry args={[0.24, 0.48, 4, 6]} />
      <meshStandardMaterial roughness={0.6} metalness={0.1} />
    </instancedMesh>
  );
}

function PlayerSquad({ jerseyPrimary, jerseyTrim, ballTarget }) {
  const groupRef = useRef();
  const formations = useMemo(
    () => [
      // Home (Floodlight FC)
      { team: 'home', base: [0, 0, 22] },
      { team: 'home', base: [-7, 0, 14] },
      { team: 'home', base: [7, 0, 14] },
      { team: 'home', base: [-9, 0, 3] },
      { team: 'home', base: [0, 0, 0] },
      { team: 'home', base: [9, 0, 3] },
      { team: 'home', base: [-5, 0, -11] },
      { team: 'home', base: [5, 0, -11] },
      // Away
      { team: 'away', base: [0, 0, -23] },
      { team: 'away', base: [-6, 0, -16] },
      { team: 'away', base: [6, 0, -16] },
      { team: 'away', base: [-8, 0, -4] },
      { team: 'away', base: [8, 0, -4] },
      { team: 'away', base: [0, 0, 8] },
    ],
    []
  );

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    const t = clock.getElapsedTime();
    const [, , bz] = ballTarget;
    groupRef.current.children.forEach((child, idx) => {
      const f = formations[idx];
      if (!f) return;
      const shiftZ = f.team === 'home' ? bz * 0.25 : bz * 0.15;
      child.position.x = f.base[0] + Math.sin(t * 1.4 + idx) * 0.6;
      child.position.z = THREE.MathUtils.clamp(f.base[2] + shiftZ, -23, 23);
      child.position.y = Math.abs(Math.sin(t * 4 + idx)) * 0.08;
    });
  });

  return (
    <group ref={groupRef}>
      {formations.map((p, idx) => {
        const isHome = p.team === 'home';
        const color = isHome ? jerseyPrimary : '#e11d48';
        const trim = isHome ? jerseyTrim : '#fef2f2';
        return (
          <group key={idx} position={p.base}>
            {/* Body */}
            <mesh position={[0, 0.72, 0]}>
              <capsuleGeometry args={[0.28, 0.65, 6, 10]} />
              <meshStandardMaterial color={color} roughness={0.45} metalness={0.2} />
            </mesh>
            {/* Head */}
            <mesh position={[0, 1.42, 0]}>
              <sphereGeometry args={[0.21, 10, 10]} />
              <meshStandardMaterial color="#f1c27d" roughness={0.6} />
            </mesh>
            {/* Glowing Foot Halo */}
            <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.38, 0.48, 20]} />
              <meshBasicMaterial color={trim} transparent opacity={0.55} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function SoccerBallAndTrail({ ballTarget, ballMode, streak, trailTheme }) {
  const ballRef = useRef();
  const ballTex = useMemo(() => createBallTexture(), []);
  const targetVec = useRef(new THREE.Vector3(0, 0.32, 0));

  useEffect(() => {
    targetVec.current.set(ballTarget[0], ballTarget[1], ballTarget[2]);
  }, [ballTarget]);

  useFrame(({ clock }, delta) => {
    if (!ballRef.current) return;
    const speed = ballMode === 'power_shot' ? 2.4 : ballMode === 'pass' ? 5.5 : 3.2;
    const prevX = ballRef.current.position.x;
    const prevZ = ballRef.current.position.z;

    ballRef.current.position.lerp(targetVec.current, Math.min(1, delta * speed));

    // Parabolic arc during power shot
    if (ballMode === 'power_shot') {
      const dist = ballRef.current.position.distanceTo(targetVec.current);
      ballRef.current.position.y = Math.max(0.32, 0.32 + Math.sin(Math.min(Math.PI, dist * 0.25)) * 1.6);
    } else {
      ballRef.current.position.y = 0.32 + Math.abs(Math.sin(clock.getElapsedTime() * 4)) * 0.05;
    }

    const dx = ballRef.current.position.x - prevX;
    const dz = ballRef.current.position.z - prevZ;
    ballRef.current.rotation.x -= dz * 2.4;
    ballRef.current.rotation.z += dx * 2.4;
  });

  const isInForm = streak >= 3 || ballMode === 'power_shot';

  return (
    <Trail
      width={isInForm ? 1.35 : 0.45}
      length={isInForm ? 10 : 4}
      color={isInForm ? trailTheme.glow : trailTheme.color}
      attenuation={(t) => t * t}
    >
      <mesh ref={ballRef} position={[0, 0.32, 0]} castShadow>
        <sphereGeometry args={[0.32, 20, 20]} />
        <meshStandardMaterial
          map={ballTex}
          emissive={isInForm ? trailTheme.glow : '#000000'}
          emissiveIntensity={isInForm ? 1.4 : 0}
          roughness={0.3}
          metalness={0.15}
        />
      </mesh>
    </Trail>
  );
}

function AtmosphereParticles({ particleType, accentColor }) {
  const pointsRef = useRef();
  const count = 420;
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i += 1) {
      arr[i * 3] = (Math.random() - 0.5) * 62;
      arr[i * 3 + 1] = Math.random() * 22 + 0.5;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const attr = pointsRef.current.geometry.attributes.position;
    const fallSpeed = particleType === 'snow' ? 3.8 : particleType === 'embers' ? -1.4 : 0.65;
    for (let i = 0; i < count; i += 1) {
      let y = attr.getY(i) - delta * fallSpeed;
      let x = attr.getX(i) + Math.sin(y + i) * delta * 0.45;
      if (y < 0.2) y = 22;
      if (y > 23) y = 0.5;
      if (x > 31) x = -31;
      attr.setXY(i, x, y);
    }
    attr.needsUpdate = true;
  });

  const color =
    particleType === 'snow'
      ? '#e0f2fe'
      : particleType === 'cyber'
      ? '#e879f9'
      : particleType === 'embers'
      ? '#fb923c'
      : accentColor;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color={color}
        size={particleType === 'snow' ? 0.24 : 0.16}
        transparent
        opacity={particleType === 'haze' ? 0.35 : 0.72}
        depthWrite={false}
      />
    </points>
  );
}

function GoalBurst({ goalEventId, explosionTheme }) {
  const pointsRef = useRef();
  const count = 180;
  const velocities = useRef(new Float32Array(count * 3));
  const timer = useRef(-1);

  const positions = useMemo(() => new Float32Array(count * 3), []);

  useEffect(() => {
    if (goalEventId === 0 || !pointsRef.current) return;
    timer.current = 0;
    const attr = pointsRef.current.geometry.attributes.position;
    for (let i = 0; i < count; i += 1) {
      attr.setXYZ(i, (Math.random() - 0.5) * 6, 1.5, -24.5);
      const angle = Math.random() * Math.PI * 2;
      const spd = 4 + Math.random() * 10;
      velocities.current[i * 3] = Math.cos(angle) * spd;
      velocities.current[i * 3 + 1] = 5 + Math.random() * 9;
      velocities.current[i * 3 + 2] = Math.sin(angle) * spd * 0.6;
    }
    attr.needsUpdate = true;
  }, [goalEventId]);

  useFrame((_, delta) => {
    if (!pointsRef.current || timer.current < 0) return;
    timer.current += delta;
    if (timer.current > 2.5) {
      timer.current = -1;
      return;
    }
    const attr = pointsRef.current.geometry.attributes.position;
    for (let i = 0; i < count; i += 1) {
      const vx = velocities.current[i * 3];
      const vy = velocities.current[i * 3 + 1] - delta * 9.8;
      const vz = velocities.current[i * 3 + 2];
      velocities.current[i * 3 + 1] = vy;
      attr.setXYZ(i, attr.getX(i) + vx * delta, Math.max(0.1, attr.getY(i) + vy * delta), attr.getZ(i) + vz * delta);
    }
    attr.needsUpdate = true;
  });

  if (goalEventId === 0) return null;

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial
        color={explosionTheme.colorA}
        size={0.34}
        transparent
        opacity={0.95}
        toneMapped={false}
      />
    </points>
  );
}

function TunnelWalkoutStage({ visible, reward }) {
  const cardRef = useRef();

  useFrame(({ clock }) => {
    if (cardRef.current && visible) {
      cardRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 1.6) * 0.45 + clock.getElapsedTime() * 0.9;
      cardRef.current.position.y = 2.05 + Math.sin(clock.getElapsedTime() * 2.4) * 0.12;
    }
  });

  if (!visible) return null;

  const gateColors = ['#22d3ee', '#38bdf8', '#e879f9', '#fbbf24'];

  return (
    <group>
      {/* Dark Tunnel Floor & Walls */}
      <mesh position={[0, 0.02, 36]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 28]} />
        <meshStandardMaterial color="#050914" roughness={0.25} metalness={0.6} />
      </mesh>
      <mesh position={[0, 4.6, 36]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[8, 28]} />
        <meshStandardMaterial color="#030712" roughness={0.8} />
      </mesh>
      <mesh position={[-4, 2.3, 36]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[28, 4.6]} />
        <meshStandardMaterial color="#070d1d" roughness={0.7} />
      </mesh>
      <mesh position={[4, 2.3, 36]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[28, 4.6]} />
        <meshStandardMaterial color="#070d1d" roughness={0.7} />
      </mesh>

      {/* Neon Light Gates */}
      {[42, 38, 34, 30, 26].map((z, idx) => {
        const col = reward?.accent || gateColors[idx % gateColors.length];
        return (
          <group key={z} position={[0, 2.1, z]}>
            <mesh position={[-3.3, 0, 0]}>
              <boxGeometry args={[0.16, 4.2, 0.16]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.5} toneMapped={false} />
            </mesh>
            <mesh position={[3.3, 0, 0]}>
              <boxGeometry args={[0.16, 4.2, 0.16]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.5} toneMapped={false} />
            </mesh>
            <mesh position={[0, 2.1, 0]}>
              <boxGeometry args={[6.76, 0.16, 0.16]} />
              <meshStandardMaterial color={col} emissive={col} emissiveIntensity={2.5} toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Spinning 3D Holographic Metallic Reward Card */}
      <group ref={cardRef} position={[0, 2.05, 24]}>
        <mesh>
          <boxGeometry args={[2.1, 2.9, 0.12]} />
          <meshStandardMaterial
            color="#0f172a"
            emissive={reward?.accent || '#22d3ee'}
            emissiveIntensity={0.85}
            metalness={0.88}
            roughness={0.18}
          />
        </mesh>
        <mesh position={[0, 0, 0.07]}>
          <ringGeometry args={[0.55, 0.72, 24]} />
          <meshBasicMaterial color={reward?.accent || '#fbbf24'} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function StadiumWorld() {
  const equippedThemeId = useGameStore((s) => s.equippedTheme);
  const equippedJerseyId = useGameStore((s) => s.equippedJersey);
  const equippedTrailId = useGameStore((s) => s.equippedTrail);
  const equippedExplosionId = useGameStore((s) => s.equippedExplosion);
  const ballTarget = useGameStore((s) => s.ballTarget);
  const ballMode = useGameStore((s) => s.ballMode);
  const goalEventId = useGameStore((s) => s.goalEventId);
  const cameraState = useGameStore((s) => s.cameraState);
  const streak = useGameStore((s) => s.match.streak);
  const lastPackReward = useGameStore((s) => s.lastPackReward);

  const theme = STADIUM_THEMES.find((t) => t.id === equippedThemeId) || STADIUM_THEMES[0];
  const jersey = JERSEY_COLORS.find((j) => j.id === equippedJerseyId) || JERSEY_COLORS[0];
  const trailTheme = BALL_TRAILS.find((b) => b.id === equippedTrailId) || BALL_TRAILS[0];
  const explosionTheme = GOAL_EXPLOSIONS.find((e) => e.id === equippedExplosionId) || GOAL_EXPLOSIONS[0];

  const pitchTex = useMemo(
    () => createPitchTexture(theme.turfA, theme.turfB, theme.id === 'neon_cyber' ? '#22d3ee' : '#f1f5f9'),
    [theme.turfA, theme.turfB, theme.id]
  );

  return (
    <>
      <color attach="background" args={[theme.skyColor]} />
      <fog attach="fog" args={[theme.fogColor, 34, 95]} />

      <ambientLight intensity={0.42} />
      <directionalLight position={[18, 28, 12]} intensity={0.85} color={theme.floodlightColor} />
      <directionalLight position={[-18, 24, -14]} intensity={0.65} color={theme.accentColor} />

      <CameraRig />

      {/* Main Pitch Surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[38, 56]} />
        <meshStandardMaterial map={pitchTex} roughness={0.82} metalness={0.05} />
      </mesh>

      {/* Stadium Perimeter Apron & Glowing LED Boards */}
      <mesh position={[0, -0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[52, 74]} />
        <meshStandardMaterial color="#070d1b" roughness={0.95} />
      </mesh>
      {[
        { pos: [-19.5, 0.55, 0], size: [0.3, 1.1, 52] },
        { pos: [19.5, 0.55, 0], size: [0.3, 1.1, 52] },
        { pos: [0, 0.55, -27.5], size: [39, 1.1, 0.3] },
      ].map((board, i) => (
        <mesh key={i} position={board.pos}>
          <boxGeometry args={board.size} />
          <meshStandardMaterial
            color="#0f172a"
            emissive={theme.accentColor}
            emissiveIntensity={0.65}
          />
        </mesh>
      ))}

      {/* Stadium Bowl Tiered Stands */}
      {[
        { pos: [-24, 3.2, 0], rot: [0, 0, -0.35], args: [8, 0.6, 58] },
        { pos: [24, 3.2, 0], rot: [0, 0, 0.35], args: [8, 0.6, 58] },
        { pos: [0, 3.2, -33], rot: [0.35, 0, 0], args: [44, 0.6, 8] },
        { pos: [0, 3.2, 33], rot: [-0.35, 0, 0], args: [44, 0.6, 8] },
      ].map((stand, i) => (
        <mesh key={i} position={stand.pos} rotation={stand.rot}>
          <boxGeometry args={stand.args} />
          <meshStandardMaterial color="#0b1326" roughness={0.85} metalness={0.2} />
        </mesh>
      ))}

      {/* Goals */}
      <GoalStructure zPos={-25.3} flip={false} goalEventId={goalEventId} accentColor={theme.accentColor} />
      <GoalStructure zPos={25.3} flip={true} goalEventId={0} accentColor={theme.accentColor} />

      {/* 4 Floodlight Pylons with Volumetric Beams */}
      <FloodlightTower position={[-22, 22, -28]} lookTarget={[0, 0, -8]} color={theme.floodlightColor} goalEventId={goalEventId} />
      <FloodlightTower position={[22, 22, -28]} lookTarget={[0, 0, -8]} color={theme.floodlightColor} goalEventId={goalEventId} />
      <FloodlightTower position={[-22, 22, 28]} lookTarget={[0, 0, 8]} color={theme.floodlightColor} goalEventId={goalEventId} />
      <FloodlightTower position={[22, 22, 28]} lookTarget={[0, 0, 8]} color={theme.floodlightColor} goalEventId={goalEventId} />

      {/* Instanced Animated Crowd */}
      <InstancedCrowd goalEventId={goalEventId} streak={streak} accentColor={theme.accentColor} />

      {/* Players & Ball */}
      <PlayerSquad jerseyPrimary={jersey.primary} jerseyTrim={jersey.trim} ballTarget={ballTarget} />
      <SoccerBallAndTrail
        ballTarget={ballTarget}
        ballMode={ballMode}
        streak={streak}
        trailTheme={trailTheme}
      />

      {/* Atmospheric Haze / Snow / Cyber Sparks */}
      <AtmosphereParticles particleType={theme.particleType} accentColor={theme.accentColor} />

      {/* Goal Celebration Fireworks */}
      <GoalBurst goalEventId={goalEventId} explosionTheme={explosionTheme} />

      {/* Pack Walkout Tunnel */}
      <TunnelWalkoutStage visible={cameraState === 'tunnel'} reward={lastPackReward} />

      {/* Postprocessing: Selective Bloom + Vignette */}
      <EffectComposer multisampling={0}>
        <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.85} />
        <Vignette eskil={false} offset={0.22} darkness={0.48} />
      </EffectComposer>
    </>
  );
}

export function StadiumScene() {
  return (
    <div className="fixed inset-0 z-0 pointer-events-none" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        camera={{ position: [24, 14, 24], fov: 48, near: 0.2, far: 180 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <StadiumWorld />
      </Canvas>
    </div>
  );
}
