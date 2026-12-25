import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArgusMark } from './Logo';
import { createCutsceneRenderer } from './cutsceneCanvas';
import { CUTSCENE, CUTSCENE_PHASES, clamp01, easeInOutCubic, smooth01 } from './cutsceneTimeline';

interface Props {
  /** Fired when the iris begins to open, so the hero and model can animate in underneath. */
  onReveal: () => void;
  /** Fired when the cutscene is complete (or skipped). */
  onFinished: () => void;
}

const EASE = [0.16, 1, 0.3, 1] as const;
const PHASE_WORD_LONG = 'PERSPECTIVE';

function readViewportCenter(root: HTMLElement) {
  const cs = getComputedStyle(root);
  const cxPct = parseFloat(cs.getPropertyValue('--cutscene-cx'));
  const cyPct = parseFloat(cs.getPropertyValue('--cutscene-cy'));
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const cx = vw * ((Number.isFinite(cxPct) ? cxPct : 50) / 100);
  const cy = vh * ((Number.isFinite(cyPct) ? cyPct : 54) / 100);
  const maxRadius = Math.hypot(Math.max(cx, vw - cx), Math.max(cy, vh - cy)) + 70;
  return { maxRadius };
}

export function IntroCutscene({ onReveal, onFinished }: Props) {
  const reduced = useReducedMotion() ?? false;
  const [phase, setPhase] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const worldRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const irisRef = useRef<HTMLDivElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);
  const fillRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  const revealRef = useRef(onReveal);
  revealRef.current = onReveal;
  const finishRef = useRef(onFinished);
  finishRef.current = onFinished;
  const revealedRef = useRef(false);
  const finishedRef = useRef(false);
  const pointerRef = useRef({ x: 0, y: 0 });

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

  // Pointer parallax for the canvas atmosphere.
  useEffect(() => {
    if (reduced) return;
    const onMove = (e: PointerEvent) => {
      pointerRef.current = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: (e.clientY / window.innerHeight) * 2 - 1,
      };
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [reduced]);

  // Static, very short fallback for reduced motion.
  useEffect(() => {
    if (!reduced) return;
    revealOnce();
    const timer = window.setTimeout(() => finishOnce(), CUTSCENE.reducedDuration);
    return () => window.clearTimeout(timer);
  }, [reduced, revealOnce, finishOnce]);

  // Main cutscene timeline: canvas, phase typography, iris mask, counter.
  useEffect(() => {
    if (reduced) return;
    const root = rootRef.current;
    const world = worldRef.current;
    const canvas = canvasRef.current;
    const iris = irisRef.current;
    if (!root || !world || !canvas || !iris) return;

    const renderer = createCutsceneRenderer(canvas, root);
    let maxRadius = readViewportCenter(root).maxRadius;
    const onResize = () => {
      renderer.resize();
      maxRadius = readViewportCenter(root).maxRadius;
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    let cancelled = false;
    let lastPhase = 0;
    let lastCount = -1;
    let maskStarted = false;
    let lastIrisSize = -1;
    let lastIrisOpacity = '';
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
      const time = elapsed / 1000;

      // ---- phase typography ------------------------------------------------
      let nextPhase = 0;
      for (let i = 0; i < CUTSCENE.phases.length; i++) {
        if (elapsed >= CUTSCENE.phases[i]) nextPhase = i;
      }
      if (nextPhase !== lastPhase) {
        lastPhase = nextPhase;
        setPhase(nextPhase);
      }

      // ---- iris reveal -----------------------------------------------------
      if (elapsed >= CUTSCENE.revealAt) revealOnce();
      const revealP = clamp01((elapsed - CUTSCENE.revealAt) / (CUTSCENE.revealEnd - CUTSCENE.revealAt));
      const eased = easeInOutCubic(revealP);
      const radius = revealP <= 0 ? 0 : maxRadius * eased;

      if (revealP > 0) {
        const mask = `radial-gradient(circle at var(--cutscene-cx) var(--cutscene-cy), rgba(0, 0, 0, 0) 0, rgba(0, 0, 0, 0) ${radius.toFixed(1)}px, #000 ${(radius + 1.6).toFixed(1)}px)`;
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

      // ---- kinetic typography fades out as the iris takes over -------------
      if (copyRef.current) {
        const copyFade = 1 - smooth01(0.06, 0.3, revealP);
        copyRef.current.style.opacity = copyFade >= 0.999 ? '' : copyFade.toFixed(3);
      }

      // ---- progress line ---------------------------------------------------
      if (fillRef.current) {
        fillRef.current.style.transform = `scaleX(${clamp01(elapsed / CUTSCENE.duration).toFixed(4)})`;
      }

      // ---- canvas ----------------------------------------------------------
      const online = renderer.draw({
        time,
        revealP,
        irisRadius: radius,
        pointerX: pointerRef.current.x,
        pointerY: pointerRef.current.y,
      });
      if (online !== lastCount) {
        lastCount = online;
        if (countRef.current) countRef.current.textContent = String(online).padStart(2, '0');
      }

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
            <div className="cutscene__grid" aria-hidden="true" />
            <canvas ref={canvasRef} className="cutscene__canvas" aria-hidden="true" />
            <div className="cutscene__vignette" aria-hidden="true" />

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

            <div className="cutscene__copy" ref={copyRef} aria-hidden="true">
              <div className="cutscene__kicker">
                <span className="cutscene__kicker-index">0{phase + 1}</span>
                <span className="cutscene__kicker-rule" />
                <span className="cutscene__kicker-wrap">
                  {CUTSCENE_PHASES.map((p, i) => (
                    <motion.span
                      key={p.kicker}
                      className="cutscene__kicker-label"
                      initial={false}
                      animate={{
                        opacity: i === phase ? 1 : 0,
                        y: i === phase ? 0 : i < phase ? -7 : 7,
                      }}
                      transition={{ duration: 0.4, ease: EASE }}
                    >
                      {p.kicker}
                    </motion.span>
                  ))}
                </span>
              </div>

              <div className="cutscene__words">
                {CUTSCENE_PHASES.map((p, i) => (
                  <motion.span
                    key={p.word}
                    className={`cutscene__word${p.word === PHASE_WORD_LONG ? ' cutscene__word--long' : ''}`}
                    initial={false}
                    animate={{
                      y: i === phase ? '0%' : i < phase ? '-114%' : '114%',
                      opacity: i === phase ? 1 : 0,
                      filter: i === phase ? 'blur(0px)' : 'blur(9px)',
                    }}
                    transition={{ duration: 0.72, ease: EASE }}
                  >
                    {p.word}
                  </motion.span>
                ))}
              </div>

              <div className="cutscene__captions">
                {CUTSCENE_PHASES.map((p, i) => (
                  <motion.p
                    key={p.word}
                    className="cutscene__caption"
                    initial={false}
                    animate={{ opacity: i === phase ? 1 : 0, y: i === phase ? 0 : 8 }}
                    transition={{ duration: 0.5, ease: EASE, delay: i === phase ? 0.12 : 0 }}
                  >
                    {p.caption}
                  </motion.p>
                ))}
              </div>
            </div>

            <footer className="cutscene__bottom">
              <div className="cutscene__bottom-row">
                <span className="cutscene__credit">
                  <span className="cutscene__credit-full">
                    SECOND SIGHT MEDICAL PRODUCTS <span className="cutscene__credit-dot">·</span>{' '}
                  </span>
                  EDUCATIONAL EXHIBIT
                </span>
                <span className="cutscene__stat" aria-hidden="true">
                  <span className="cutscene__stat-label">ELECTRODES ONLINE</span>
                  <span className="cutscene__stat-value">
                    <span ref={countRef}>00</span>
                    <span className="cutscene__stat-total">/60</span>
                  </span>
                </span>
              </div>
              <div className="cutscene__progress" aria-hidden="true">
                <span ref={fillRef} className="cutscene__progress-fill" />
                {CUTSCENE.phases.slice(1).map((ms) => (
                  <span
                    key={ms}
                    className="cutscene__progress-mark"
                    style={{ left: `${(ms / CUTSCENE.duration) * 100}%` }}
                  />
                ))}
                <span
                  className="cutscene__progress-mark cutscene__progress-mark--reveal"
                  style={{ left: `${(CUTSCENE.revealAt / CUTSCENE.duration) * 100}%` }}
                />
              </div>
            </footer>
          </>
        )}
      </div>
      {!reduced && <div className="cutscene__iris" ref={irisRef} aria-hidden="true" />}
    </div>
  );
}
