import { useEffect } from 'react';
import { clamp, orbit, scene } from '../lib/sceneState';

interface DragState {
  id: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  touch: boolean;
  started: boolean;
}

const INTERACTIVE = 'a, button, input, textarea, select, [data-no-orbit], .callout, .pill-btn';

/** Custom pointer-driven orbit for the exploded view (works with mouse and horizontal touch drags). */
export function useOrbitInput() {
  useEffect(() => {
    let drag: DragState | null = null;

    const stopDragging = () => {
      drag = null;
      orbit.dragging = false;
      document.documentElement.classList.remove('is-orbiting');
    };

    const onDown = (e: PointerEvent) => {
      if (!scene.orbit || scene.zone !== 'exploded') return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const target = e.target as Element | null;
      if (target && target.closest(INTERACTIVE)) return;
      const touch = e.pointerType === 'touch';
      drag = {
        id: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        touch,
        started: !touch,
      };
      if (!touch) {
        orbit.dragging = true;
        orbit.lastInteraction = performance.now();
        document.documentElement.classList.add('is-orbiting');
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!scene.orbit) {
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
          orbit.dragging = true;
          orbit.lastInteraction = performance.now();
          document.documentElement.classList.add('is-orbiting');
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

      orbit.azimuth -= dx * 0.0062;
      orbit.elevation = clamp(orbit.elevation + dy * 0.004, -0.14, 0.56);
      orbit.lastInteraction = performance.now();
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
