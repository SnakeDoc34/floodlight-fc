import { useEffect, useRef, useState } from 'react';

/**
 * Web Gamepad API hook supporting Bluetooth Xbox & standard controllers.
 * Standard mapping:
 *  0 = A (bottom), 1 = B (right), 2 = X (left), 3 = Y (top)
 *  12 = D-Pad Up, 13 = D-Pad Down, 14 = D-Pad Left, 15 = D-Pad Right
 *  9 = Start / Menu
 *  Axes 0 (left stick X), 1 (left stick Y)
 */
export function useGamepad({
  onFaceButton,
  onStickMove,
  onDpad,
  onStart,
  enabled = true,
} = {}) {
  const [connectedName, setConnectedName] = useState(null);
  const prevButtonsRef = useRef([]);
  const prevDpadRef = useRef({ up: false, down: false, left: false, right: false });
  const callbacksRef = useRef({ onFaceButton, onStickMove, onDpad, onStart });
  callbacksRef.current = { onFaceButton, onStickMove, onDpad, onStart };

  useEffect(() => {
    if (typeof window === 'undefined' || !navigator.getGamepads) return undefined;

    const syncConnected = () => {
      const pads = navigator.getGamepads();
      const active = Array.from(pads || []).find((p) => p && p.connected);
      setConnectedName(active ? active.id.split('(')[0].trim() : null);
    };

    window.addEventListener('gamepadconnected', syncConnected);
    window.addEventListener('gamepaddisconnected', syncConnected);
    syncConnected();

    let rafId = null;
    const poll = () => {
      if (enabled) {
        const pads = navigator.getGamepads();
        const pad = Array.from(pads || []).find((p) => p && p.connected);
        if (pad) {
          // Face buttons A(0), B(1), X(2), Y(3)
          [0, 1, 2, 3].forEach((btnIdx) => {
            const pressed = Boolean(pad.buttons[btnIdx]?.pressed);
            const wasPressed = Boolean(prevButtonsRef.current[btnIdx]);
            if (pressed && !wasPressed) {
              callbacksRef.current.onFaceButton?.(btnIdx);
            }
            prevButtonsRef.current[btnIdx] = pressed;
          });

          // Start button (9)
          const startPressed = Boolean(pad.buttons[9]?.pressed);
          if (startPressed && !prevButtonsRef.current[9]) {
            callbacksRef.current.onStart?.();
          }
          prevButtonsRef.current[9] = startPressed;

          // D-pad edge triggers
          const dpad = {
            up: Boolean(pad.buttons[12]?.pressed),
            down: Boolean(pad.buttons[13]?.pressed),
            left: Boolean(pad.buttons[14]?.pressed),
            right: Boolean(pad.buttons[15]?.pressed),
          };
          Object.entries(dpad).forEach(([dir, isDown]) => {
            if (isDown && !prevDpadRef.current[dir]) {
              callbacksRef.current.onDpad?.(dir);
            }
          });
          prevDpadRef.current = dpad;

          // Left analog stick continuous input with deadzone
          const axX = Math.abs(pad.axes[0] || 0) > 0.16 ? pad.axes[0] : 0;
          const axY = Math.abs(pad.axes[1] || 0) > 0.16 ? pad.axes[1] : 0;
          if (axX !== 0 || axY !== 0) {
            callbacksRef.current.onStickMove?.(axX, axY);
          }
        }
      }
      rafId = requestAnimationFrame(poll);
    };

    rafId = requestAnimationFrame(poll);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('gamepadconnected', syncConnected);
      window.removeEventListener('gamepaddisconnected', syncConnected);
    };
  }, [enabled]);

  return { connectedName };
}
