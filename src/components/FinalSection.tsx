import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { scene } from '../lib/sceneState';
import { ScrollTrigger, scrollToTarget } from '../lib/smoothScroll';
import { AnimatedGradient } from './ui/animated-gradient';

const EASE = [0.16, 1, 0.3, 1] as const;

export function FinalSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [auroraActive, setAuroraActive] = useState(false);

  // Mount the animated mist only while the closing section is near the viewport,
  // and never for visitors who prefer reduced motion.
  useEffect(() => {
    const section = sectionRef.current;
    if (!section || reduced) {
      setAuroraActive(false);
      return;
    }
    const io = new IntersectionObserver(
      ([entry]) => setAuroraActive(entry.isIntersecting),
      { rootMargin: '30% 0px 30% 0px' },
    );
    io.observe(section);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;

    const apply = (progress: number) => {
      scene.finalEnter = progress;
      sticky.style.setProperty('--final-progress', progress.toFixed(4));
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

    return () => st.kill();
  }, []);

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

        {auroraActive && (
          <div className="closing__aurora" aria-hidden="true">
            <AnimatedGradient
              variant="mist"
              speed={0.55}
              opacity={0.72}
              className="closing__aurora-field"
            />
          </div>
        )}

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
