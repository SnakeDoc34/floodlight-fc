import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import gsap from 'gsap';
import { useGameStore } from '../store/useGameStore';

/**
 * GSAP-driven 5-State Camera Rig:
 * 1. orbit       -> Stadium Drone Orbit (Main Menu / Clubhouse / Training / Report)
 * 2. sideline    -> Sideline Broadcast Cam (Question Phase)
 * 3. whip_pan    -> Whip-Pan Follow Cam (Correct Answer + FOV surge)
 * 4. bullet_time -> Bullet-Time Goal Cam (Power Shot slow-mo + impact shake)
 * 5. tunnel      -> Tunnel Walkout Cam (Pack Opening through neon light gates)
 */
export function CameraRig() {
  const { camera } = useThree();
  const cameraState = useGameStore((s) => s.cameraState);
  const ballTarget = useGameStore((s) => s.ballTarget);
  const goalEventId = useGameStore((s) => s.goalEventId);
  const crossbarEventId = useGameStore((s) => s.crossbarEventId);
  const reducedMotion = useGameStore((s) => s.reducedMotion);

  const lookAtVec = useRef(new THREE.Vector3(0, 1, 0));
  const orbitAngle = useRef(0.45);
  const shakeOffset = useRef({ x: 0, y: 0, z: 0 });
  const activeTween = useRef(null);

  useEffect(() => {
    if (activeTween.current) {
      activeTween.current.kill();
    }

    const dur = reducedMotion ? 0.35 : 0.95;
    const [, , tz] = ballTarget;

    if (cameraState === 'sideline') {
      const targetCamZ = THREE.MathUtils.clamp(tz * 0.55 + 8, -14, 20);
      const lookZ = THREE.MathUtils.clamp(tz * 0.65, -18, 16);

      const tl = gsap.timeline();
      tl.to(camera.position, {
        x: 24,
        y: 13.5,
        z: targetCamZ,
        duration: dur,
        ease: 'power3.out',
      }, 0);
      tl.to(lookAtVec.current, {
        x: 0,
        y: 0.9,
        z: lookZ,
        duration: dur,
        ease: 'power3.out',
      }, 0);
      tl.to(camera, {
        fov: 46,
        duration: dur * 0.8,
        onUpdate: () => camera.updateProjectionMatrix(),
      }, 0);
      activeTween.current = tl;
    } else if (cameraState === 'whip_pan') {
      const [bx, , bz] = ballTarget;
      const targetCamZ = THREE.MathUtils.clamp(bz + 10, -18, 22);
      const tl = gsap.timeline();
      tl.to(camera.position, {
        x: 16 + bx * 0.25,
        y: 9.5,
        z: targetCamZ,
        duration: reducedMotion ? 0.35 : 0.65,
        ease: 'power4.out',
      }, 0);
      tl.to(lookAtVec.current, {
        x: bx * 0.6,
        y: 1.0,
        z: bz,
        duration: reducedMotion ? 0.35 : 0.55,
        ease: 'power3.out',
      }, 0);
      if (!reducedMotion) {
        tl.to(camera, {
          fov: 62,
          duration: 0.24,
          ease: 'power2.out',
          onUpdate: () => camera.updateProjectionMatrix(),
        }, 0).to(camera, {
          fov: 46,
          duration: 0.45,
          ease: 'power2.inOut',
          onUpdate: () => camera.updateProjectionMatrix(),
        }, 0.24);
      }
      activeTween.current = tl;
    } else if (cameraState === 'bullet_time') {
      const tl = gsap.timeline();
      // Drop low behind the curling power shot
      tl.to(camera.position, {
        x: -2.4,
        y: 1.9,
        z: -8.5,
        duration: reducedMotion ? 0.25 : 0.42,
        ease: 'power3.out',
      }, 0);
      tl.to(lookAtVec.current, {
        x: 1.8,
        y: 1.8,
        z: -24.5,
        duration: reducedMotion ? 0.25 : 0.42,
        ease: 'power2.out',
      }, 0);
      if (!reducedMotion) {
        tl.to(camera, {
          fov: 56,
          duration: 0.35,
          onUpdate: () => camera.updateProjectionMatrix(),
        }, 0);
        // Slow-motion sweep to net-impact angle (simulating timeScale = 0.25 feel)
        tl.to(camera.position, {
          x: 6.2,
          y: 2.3,
          z: -18.2,
          duration: 1.6,
          ease: 'power1.inOut',
        }, 0.42);
        tl.to(camera, {
          fov: 42,
          duration: 1.4,
          onUpdate: () => camera.updateProjectionMatrix(),
        }, 0.5);
      }
      activeTween.current = tl;
    } else if (cameraState === 'tunnel') {
      // Cut immediately to tunnel entrance and push through neon gates
      camera.position.set(0, 2.1, 47);
      lookAtVec.current.set(0, 2.0, 24);
      camera.fov = 54;
      camera.updateProjectionMatrix();

      const tl = gsap.timeline();
      tl.to(camera.position, {
        x: 0,
        y: 2.05,
        z: 30.5,
        duration: reducedMotion ? 0.5 : 1.75,
        ease: 'power2.inOut',
      }, 0);
      tl.to(lookAtVec.current, {
        x: 0,
        y: 2.0,
        z: 24,
        duration: reducedMotion ? 0.5 : 1.75,
        ease: 'power2.out',
      }, 0);
      if (!reducedMotion) {
        tl.to(camera, {
          fov: 46,
          duration: 1.6,
          onUpdate: () => camera.updateProjectionMatrix(),
        }, 0.2);
      }
      activeTween.current = tl;
    }

    return () => {
      if (activeTween.current) activeTween.current.kill();
    };
  }, [camera, cameraState, ballTarget, reducedMotion]);

  // Camera shake on Goal Impact or Crossbar Clang
  useEffect(() => {
    if ((goalEventId === 0 && crossbarEventId === 0) || reducedMotion) return;
    const tl = gsap.timeline();
    tl.to(shakeOffset.current, {
      x: 0.35,
      y: 0.22,
      duration: 0.06,
      delay: goalEventId > 0 ? 0.42 : 0,
      repeat: 5,
      yoyo: true,
      ease: 'sine.inOut',
    }).to(shakeOffset.current, {
      x: 0,
      y: 0,
      z: 0,
      duration: 0.12,
    });
  }, [goalEventId, crossbarEventId, reducedMotion]);

  useFrame((_, delta) => {
    if (cameraState === 'orbit') {
      const speed = reducedMotion ? 0.03 : 0.14;
      orbitAngle.current += delta * speed;
      const radius = 32;
      const targetX = Math.sin(orbitAngle.current) * radius;
      const targetZ = Math.cos(orbitAngle.current) * 26;
      const targetY = 12 + Math.sin(orbitAngle.current * 0.7) * 2.5;
      camera.position.lerp(new THREE.Vector3(targetX, targetY, targetZ), 0.04);
      lookAtVec.current.lerp(new THREE.Vector3(0, 1.5, 0), 0.05);
      if (Math.abs(camera.fov - 48) > 0.2) {
        camera.fov = THREE.MathUtils.lerp(camera.fov, 48, 0.06);
        camera.updateProjectionMatrix();
      }
    }

    camera.lookAt(
      lookAtVec.current.x + shakeOffset.current.x,
      lookAtVec.current.y + shakeOffset.current.y,
      lookAtVec.current.z + shakeOffset.current.z
    );
  });

  return null;
}
