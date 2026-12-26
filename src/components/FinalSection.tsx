import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUp, MousePointer2, RotateCcw } from 'lucide-react';
import { clamp, overviewOrbit, scene } from '../lib/sceneState';
import { ScrollTrigger, scrollToTarget } from '../lib/smoothScroll';

const EASE = [0.16, 1, 0.3, 1] as const;

const TILT_MIN = -0.5;
const TILT_MAX = 1.05;

export function FinalSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [live, setLive] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;

    const apply = (progress: number) => {
      scene.finalEnter = progress;
      sticky.style.setProperty('--final-progress', progress.toFixed(4));
      // The 360° overview goes live once the section is pinned; until then the
      // camera is still gliding into the closing framing.
      const isLive = progress >= 0.995;
      sticky.classList.toggle('is-overview-live', isLive);
      if (!isLive) overviewOrbit.reset = true;
      setLive((prev) => (prev === isLive ? prev : isLive));
    };

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'top top',
      invalidateOnRefresh: true,
      onUpdate: (self) => apply(self.progress),
      onLeave: () => apply(1),
      onLeaveBack: () => apply(0),
    });

    return () => {
      st.kill();
      sticky.classList.remove('is-overview-live');
      overviewOrbit.reset = true;
    };
  }, []);

  const resetView = () => {
    overviewOrbit.azimuth = 0;
    overviewOrbit.elevation = 0;
    overviewOrbit.dragging = false;
    overviewOrbit.lastInteraction = 0;
    overviewOrbit.reset = true;
    document.documentElement.classList.remove('is-orbiting');
  };

  const onStageKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!live) return;
    const yawStep = event.shiftKey ? 0.45 : 0.22;
    const tiltStep = event.shiftKey ? 0.16 : 0.08;
    switch (event.key) {
      case 'ArrowLeft':
        overviewOrbit.azimuth += yawStep;
        break;
      case 'ArrowRight':
        overviewOrbit.azimuth -= yawStep;
        break;
      case 'ArrowUp':
        overviewOrbit.elevation = clamp(overviewOrbit.elevation + tiltStep, TILT_MIN, TILT_MAX);
        break;
      case 'ArrowDown':
        overviewOrbit.elevation = clamp(overviewOrbit.elevation - tiltStep, TILT_MIN, TILT_MAX);
        break;
      case 'Home':
        event.preventDefault();
        resetView();
        return;
      default:
        return;
    }
    event.preventDefault();
    overviewOrbit.lastInteraction = performance.now();
    overviewOrbit.dragging = false;
    document.documentElement.classList.remove('is-orbiting');
  };

  const rise = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 34 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, amount: 0.35 },
    transition: { duration: 1.05, delay, ease: EASE },
  });

  return (
    <section id="closing" ref={sectionRef} className="closing" aria-labelledby="closing-heading">
      <div className="closing__sticky" ref={stickyRef}>
        <div className="closing__scrim" aria-hidden="true" />

        {/* Transparent 360° overview surface: drag anywhere over the model. */}
        <div
          className="closing__stage"
          data-overview-orbit
          role="group"
          aria-roledescription="3D viewer"
          aria-label="360-degree view of the Argus II system: the glasses, the body-worn video processing unit and the 60-electrode retinal implant. Drag horizontally to rotate, drag vertically to tilt, or use the arrow keys to rotate. Press Home to reset the view."
          tabIndex={live ? 0 : -1}
          onKeyDown={onStageKeyDown}
        >
          <span className="closing__hint" aria-hidden="true">
            <MousePointer2 size={13} strokeWidth={1.7} />
            <span className="mono-label">DRAG TO ROTATE</span>
            <span className="closing__hint-dot" />
            <span className="mono-label closing__hint-extra">360° VIEW</span>
          </span>
        </div>

        <div className="closing__controls">
          <button
            type="button"
            className="pill-btn closing__reset"
            onClick={resetView}
            tabIndex={live ? 0 : -1}
            aria-hidden={!live}
            data-overview-reset
          >
            <RotateCcw size={14} strokeWidth={1.6} />
            <span>Reset view</span>
          </button>
        </div>

        <div className="closing__content container">
          <motion.div className="closing__eyebrow" {...rise(0)}>
            <span className="closing__rule" />
            <span className="mono-label">ARGUS II · BIONIC VISION SYSTEM</span>
            <span className="closing__rule" />
          </motion.div>

          <motion.h2 id="closing-heading" className="closing__title" {...rise(0.06)}>
            ARGUS <span>II</span>
          </motion.h2>

          <motion.p className="closing__tagline" {...rise(0.14)}>
            “Engineering Vision Through Technology.”
          </motion.p>

          <motion.p className="closing__disclaimer" {...rise(0.22)}>
            <strong>Historical note.</strong> Argus II is a discontinued retinal prosthesis system,
            presented here for educational purposes only. This independent exhibit is not
            affiliated with Second Sight Medical Products and does not offer medical advice,
            products, or treatment.
          </motion.p>

          <motion.div className="closing__footer" {...rise(0.3)}>
            <span className="mono-label">INDEPENDENT EDUCATIONAL EXHIBIT</span>
            <span className="mono-label closing__footer-mid">
              60 ELECTRODES · EPIRETINAL · WIRELESS TELEMETRY
            </span>
            <button type="button" className="text-link" onClick={() => scrollToTarget(0, 0)}>
              <ArrowUp size={14} strokeWidth={1.6} />
              <span>Back to top</span>
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
