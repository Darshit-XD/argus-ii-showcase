import { useEffect, useState } from 'react';
import { scene, type Zone } from '../lib/sceneState';
import { ScrollTrigger } from '../lib/smoothScroll';

const SECTION_ZONES: Array<{ id: string; zone: Zone; threshold: 'top' | 'mid' }> = [
  { id: 'overview', zone: 'hero', threshold: 'top' },
  { id: 'technology', zone: 'tech', threshold: 'top' },
  { id: 'engineering', zone: 'exploded', threshold: 'mid' },
  { id: 'how-it-works', zone: 'how', threshold: 'mid' },
  { id: 'specs', zone: 'specs', threshold: 'mid' },
  { id: 'details', zone: 'details', threshold: 'mid' },
];

/**
 * Derives the active scene zone from section positions. The zone is committed
 * both to the mutable scene store (read by the WebGL loop) and to React state
 * so the canvas can be paused while opaque sections cover it.
 */
export function useSceneZone() {
  const [zone, setZone] = useState<Zone>('hero');

  useEffect(() => {
    let last: Zone | null = null;

    const update = () => {
      const vh = window.innerHeight;
      let current: Zone = 'hero';

      for (const s of SECTION_ZONES) {
        const el = document.getElementById(s.id);
        if (!el) continue;
        const top = el.getBoundingClientRect().top;
        const limit = s.threshold === 'top' ? 0 : vh * 0.45;
        if (top <= limit) current = s.zone;
      }

      if (current !== last) {
        last = current;
        scene.zone = current;
        document.documentElement.dataset.zone = current;
        setZone(current);
      }
    };

    update();

    const st = ScrollTrigger.create({
      trigger: document.documentElement,
      start: 0,
      end: 'max',
      onUpdate: update,
      onRefresh: update,
    });
    window.addEventListener('resize', update, { passive: true });

    return () => {
      st.kill();
      window.removeEventListener('resize', update);
    };
  }, []);

  return zone;
}
