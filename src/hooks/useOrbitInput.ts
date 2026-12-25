import { useEffect } from 'react';
import { clamp, orbit, overviewOrbit, scene } from '../lib/sceneState';

type OrbitMode = 'exploded' | 'closing';

interface DragState {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  touch: boolean;
  started: boolean;
  mode: OrbitMode;
}

const INTERACTIVE = 'a, button, input, textarea, select, [data-no-orbit], .callout, .pill-btn';

/** True while the closing section is pinned and its 360° overview is live. */
function closingReady() {
  return scene.zone === 'details' && scene.finalEnter >= 0.995;
}

/**
 * Custom pointer-driven orbit. Used by the exploded engineering view (drag
 * anywhere) and by the closing 360° overview (drag on its transparent stage).
 */
export function useOrbitInput() {
  useEffect(() => {
    let drag: DragState | null = null;

    const stopDragging = () => {
      drag = null;
      orbit.dragging = false;
      overviewOrbit.dragging = false;
      document.documentElement.classList.remove('is-orbiting');
    };

    const begin = (mode: OrbitMode) => {
      const target = mode === 'closing' ? overviewOrbit : orbit;
      target.dragging = true;
      target.lastInteraction = performance.now();
      document.documentElement.classList.add('is-orbiting');
    };

    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target as Element | null;
      if (target && target.closest(INTERACTIVE)) return;

      let mode: OrbitMode | null = null;
      if (closingReady() && target?.closest('[data-overview-orbit]')) {
        mode = 'closing';
      } else if (scene.orbit && scene.zone === 'exploded') {
        mode = 'exploded';
      }
      if (!mode) return;

      const touch = e.pointerType === 'touch';
      drag = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        touch,
        started: !touch,
        mode,
      };
      if (!touch) begin(mode);
    };

    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const stillActive =
        drag.mode === 'closing'
          ? closingReady()
          : scene.orbit && scene.zone === 'exploded';
      if (!stillActive) {
        stopDragging();
        return;
      }

      if (!drag.started) {
        const dx = e.clientX - drag.startX;
        const dy = e.clientY - drag.startY;
        if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          drag.started = true;
          drag.lastX = e.clientX;
          drag.lastY = e.clientY;
          begin(drag.mode);
        } else if (Math.abs(dy) > 9) {
          // vertical gesture: hand it back to the page scroller
          drag = null;
        }
        return;
      }

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      if (drag.mode === 'closing') {
        // Unlimited yaw lets the visitor turn the glasses through a full 360°.
        overviewOrbit.azimuth -= dx * 0.0068;
        overviewOrbit.elevation = clamp(overviewOrbit.elevation + dy * 0.0042, -0.5, 1.05);
        overviewOrbit.lastInteraction = performance.now();
      } else {
        orbit.azimuth -= dx * 0.0062;
        orbit.elevation = clamp(orbit.elevation + dy * 0.004, -0.14, 0.56);
        orbit.lastInteraction = performance.now();
      }
    };

    const onUp = (e: PointerEvent) => {
      if (drag && e.pointerId === drag.id) stopDragging();
    };

    const onBlur = () => stopDragging();

    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('blur', onBlur);

    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('blur', onBlur);
      stopDragging();
    };
  }, []);
}
