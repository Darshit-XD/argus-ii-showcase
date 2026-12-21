import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scene } from './sceneState';

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

const lenisRaf = (time: number) => {
  lenis?.raf(time * 1000);
};

export function initSmoothScroll() {
  if (lenis) return lenis;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  scene.reducedMotion = reduced;

  if (reduced) {
    // Native scrolling; ScrollTrigger already listens to native scroll events.
    return null;
  }

  lenis = new Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    wheelMultiplier: 0.95,
    touchMultiplier: 1.4,
    syncTouch: false,
    autoRaf: false,
  });

  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add(lenisRaf);
  gsap.ticker.lagSmoothing(0);

  return lenis;
}

export function destroySmoothScroll() {
  gsap.ticker.remove(lenisRaf);
  lenis?.destroy();
  lenis = null;
}

export function setScrollLock(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop();
    else lenis.start();
  }
  document.documentElement.classList.toggle('scroll-locked', locked);
}

export function scrollToTarget(target: string | number, offset = 0) {
  if (lenis) {
    lenis.scrollTo(target, {
      offset,
      duration: 1.5,
      easing: (t) => 1 - Math.pow(1 - t, 4),
    });
    return;
  }

  if (typeof target === 'number') {
    window.scrollTo({ top: target + offset, behavior: scene.reducedMotion ? 'auto' : 'smooth' });
    return;
  }

  const el = document.querySelector(target);
  if (el) {
    const top = el.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior: scene.reducedMotion ? 'auto' : 'smooth' });
  }
}

export { gsap, ScrollTrigger };
