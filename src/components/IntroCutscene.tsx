import { useCallback, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';
import { ArgusMark } from './Logo';
import { createCutsceneRenderer } from './cutsceneCanvas';
import { CUTSCENE, clamp01, easeInOutCubic, easeOutCubic, smooth01 } from './cutsceneTimeline';

interface Props {
  /** Fired when the iris begins to open, so the hero and model can animate in underneath. */
  onReveal: () => void;
  /** Fired when the cutscene is complete (or skipped). */
  onFinished: () => void;
}

/** Fade-and-rise a title element from the shared timeline. */
function revealCopy(el: HTMLElement | null, t: number, start: number, duration: number, rise: number) {
  if (!el) return;
  const p = easeOutCubic(clamp01((t - start) / duration));
  el.style.opacity = p >= 0.999 ? '1' : p.toFixed(3);
  el.style.transform = p >= 0.999 ? 'none' : `translate3d(0, ${((1 - p) * rise).toFixed(2)}px, 0)`;
}

export function IntroCutscene({ onReveal, onFinished }: Props) {
  const reduced = useReducedMotion() ?? false;
  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const eyebrowRef = useRef<HTMLParagraphElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);
  const taglineRef = useRef<HTMLParagraphElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);

  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;
  const finishRef = useRef(onFinished);
  finishRef.current = onFinished;
  const revealedRef = useRef(false);
  const finishedRef = useRef(false);

  const revealOnce = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    revealRef.current();
  }, []);

  const finishOnce = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    finishRef.current();
  }, []);

  const skip = useCallback(() => {
    revealOnce();
    finishOnce();
  }, [revealOnce, finishOnce]);

  // Escape skips the intro in every mode.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        skip();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [skip]);

  // Static, very short fallback for reduced motion.
  useEffect(() => {
    if (!reduced) return;
    revealOnce();
    const timer = window.setTimeout(() => finishOnce(), CUTSCENE.reducedDuration);
    return () => window.clearTimeout(timer);
  }, [reduced, revealOnce, finishOnce]);

  // Main cutscene timeline: constellation canvas, title fade-ups, iris mask.
  useEffect(() => {
    if (reduced) return;
    const root = rootRef.current;
    const world = worldRef.current;
    const core = coreRef.current;
    const canvas = canvasRef.current;
    const iris = irisRef.current;
    if (!root || !world || !core || !canvas || !iris) return;

    const renderer = createCutsceneRenderer(canvas);
    const measure = () => Math.hypot(window.innerWidth / 2, window.innerHeight / 2) + 70;
    let maxRadius = measure();
    const onResize = () => {
      renderer.resize();
      maxRadius = measure();
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let cancelled = false;
    let maskStarted = false;
    let lastIrisSize = -1;
    let lastIrisOpacity = '';
    let lastCopyKey = '';
    // Accumulate frame time rather than wall-clock: if the main thread stalls
    // while WebGL compiles its shaders, the intro pauses instead of expiring
    // unseen. The clamp skips long stalls (tab switch, shader compile).
    let elapsed = 0;
    let lastFrame = 0;

    const frame = (now: number) => {
      if (cancelled) return;
      if (lastFrame === 0) lastFrame = now;
      elapsed += Math.min(Math.max(0, now - lastFrame), 250);
      lastFrame = now;
      const t = elapsed / 1000;

      // ---- iris reveal -----------------------------------------------------
      if (elapsed >= CUTSCENE.revealAt) revealOnce();
      const revealP = clamp01((elapsed - CUTSCENE.revealAt) / (CUTSCENE.revealEnd - CUTSCENE.revealAt));
      const eased = easeInOutCubic(revealP);
      const radius = revealP <= 0 ? 0 : maxRadius * eased;

      if (revealP > 0) {
        const mask = `radial-gradient(circle at 50% 50%, rgba(0, 0, 0, 0) 0, rgba(0, 0, 0, 0) ${radius.toFixed(1)}px, #000 ${(radius + 1.6).toFixed(1)}px)`;
        world.style.setProperty('-webkit-mask-image', mask);
        world.style.setProperty('mask-image', mask);
        maskStarted = true;
      } else if (maskStarted) {
        world.style.removeProperty('-webkit-mask-image');
        world.style.removeProperty('mask-image');
        maskStarted = false;
      }

      // glowing aperture rim, fading as the opening clears the screen
      if (revealP > 0 && revealP < 1) {
        const size = Math.max(0, Math.round(radius * 2));
        if (size !== lastIrisSize) {
          lastIrisSize = size;
          iris.style.width = `${size}px`;
          iris.style.height = `${size}px`;
        }
        const ringOpacity = clamp01(Math.sin(Math.PI * revealP) * 2.25 * (1 - smooth01(0.74, 1, revealP)));
        const op = ringOpacity.toFixed(3);
        if (op !== lastIrisOpacity) {
          lastIrisOpacity = op;
          iris.style.opacity = op;
        }
      } else if (lastIrisOpacity !== '0') {
        lastIrisOpacity = '0';
        iris.style.opacity = '0';
      }

      // ---- title lock-up ---------------------------------------------------
      revealCopy(eyebrowRef.current, t, 0.1, 0.6, 10);
      revealCopy(titleRef.current, t, 0.22, 0.85, 22);
      revealCopy(taglineRef.current, t, 1.18, 0.72, 10);
      const copyKey = `${revealP.toFixed(3)}`;
      if (copyKey !== lastCopyKey) {
        lastCopyKey = copyKey;
        const fade = 1 - smooth01(0.015, 0.26, revealP);
        core.style.opacity = fade >= 0.999 ? '' : fade.toFixed(3);
        const lift = 1 + 0.045 * eased;
        core.style.transform = revealP > 0 && revealP < 1 ? `scale(${lift.toFixed(4)})` : '';
      }

      // ---- constellation ---------------------------------------------------
      renderer.draw({ time: t });

      if (elapsed >= CUTSCENE.duration) {
        finishOnce();
        return;
      }
      raf = requestAnimationFrame(frame);
    };

    raf = requestAnimationFrame(frame);
    // Keyboard users land on Skip straight away (Esc also works anywhere).
    skipRef.current?.focus({ preventScroll: true });
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      renderer.destroy();
    };
  }, [reduced, revealOnce, finishOnce]);

  return (
    <div
      ref={rootRef}
      className={`cutscene${reduced ? ' is-reduced' : ''}`}
      role="dialog"
      aria-modal="true"
      aria-label="Argus II introduction sequence. Press Escape to skip."
    >
      <div className="cutscene__world" ref={worldRef}>
        {reduced ? (
          <div className="cutscene__static">
            <ArgusMark size={60} />
            <p className="cutscene__static-title">ARGUS II</p>
            <p className="cutscene__static-sub">BIONIC VISION SYSTEM</p>
          </div>
        ) : (
          <>
            <header className="cutscene__top">
              <div className="cutscene__brand">
                <ArgusMark size={28} />
                <div className="cutscene__brand-text">
                  <span className="cutscene__brand-name">ARGUS II</span>
                  <span className="cutscene__brand-sub">RETINAL PROSTHESIS SYSTEM</span>
                </div>
              </div>
              <button ref={skipRef} type="button" className="cutscene__skip" onClick={skip} aria-label="Skip intro">
                <span className="cutscene__skip-label">Skip intro</span>
                <kbd className="cutscene__skip-key">Esc</kbd>
              </button>
            </header>

            <div ref={coreRef} className="cutscene__core" aria-hidden="true">
              <div className="cutscene__mast">
                <p className="cutscene__eyebrow" ref={eyebrowRef}>
                  Bionic vision system
                </p>
                <p className="cutscene__title" ref={titleRef}>
                  ARGUS II
                </p>
              </div>
              <canvas ref={canvasRef} className="cutscene__canvas" width={720} height={360} />
              <p className="cutscene__tagline" ref={taglineRef}>
                Sixty points of light. One new perspective.
              </p>
            </div>

            <footer className="cutscene__bottom">
              <span className="cutscene__credit">
                <span className="cutscene__credit-full">
                  SECOND SIGHT MEDICAL PRODUCTS <span className="cutscene__credit-dot">·</span>{' '}
                </span>
                EDUCATIONAL EXHIBIT
              </span>
            </footer>
          </>
        )}
      </div>
      {!reduced && <div className="cutscene__iris" ref={irisRef} aria-hidden="true" />}
    </div>
  );
}
