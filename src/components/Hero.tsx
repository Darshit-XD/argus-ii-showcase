import { useEffect, useRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowDown } from 'lucide-react';
import { scene } from '../lib/sceneState';
import { ScrollTrigger, gsap, scrollToTarget } from '../lib/smoothScroll';

interface Props {
  ready: boolean;
}

const EASE = [0.16, 1, 0.3, 1] as const;

/**
 * Oversized editorial wordmark sitting behind the WebGL canvas so the glasses
 * can visually overlap the type.
 */
export function HeroWordmark({ ready }: Props) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reduced) return;
    const tween = gsap.to(el, {
      opacity: 0,
      yPercent: -22,
      ease: 'none',
      scrollTrigger: {
        trigger: '#overview',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
      },
    });
    return () => {
      tween.scrollTrigger?.kill();
      tween.kill();
    };
  }, [reduced]);

  return (
    <motion.div className="hero-word" aria-hidden="true" initial={false} ref={ref}>
      <span className="hero-word__mask">
        <motion.span
          className="hero-word__line"
          initial={false}
          animate={ready ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
          transition={{ duration: reduced ? 0.3 : 1.25, ease: EASE, delay: reduced ? 0 : 0.08 }}
        >
          ARGUS
        </motion.span>
      </span>
      <span className="hero-word__mask hero-word__mask--two">
        <motion.span
          className="hero-word__line hero-word__line--two"
          initial={false}
          animate={ready ? { y: '0%', opacity: 1 } : { y: '108%', opacity: 0 }}
          transition={{ duration: reduced ? 0.3 : 1.25, ease: EASE, delay: reduced ? 0 : 0.2 }}
        >
          II
        </motion.span>
      </span>
    </motion.div>
  );
}

export function HeroSection({ ready }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const st = ScrollTrigger.create({
      trigger: el,
      start: 'top top',
      end: 'bottom top',
      onUpdate: (self) => {
        scene.heroExit = self.progress;
      },
      onLeave: () => {
        scene.heroExit = 1;
      },
      onLeaveBack: () => {
        scene.heroExit = 0;
      },
    });
    return () => st.kill();
  }, []);

  const show = ready;

  return (
    <section id="overview" ref={sectionRef} className="hero" aria-label="Argus II — Bionic Vision System">
      <h1 className="sr-only">ARGUS II — Bionic Vision System. Engineering a New Perspective.</h1>

      <motion.div
        className="hero__eyebrow"
        initial={false}
        animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        transition={{ duration: 0.9, delay: reduced ? 0 : 0.55, ease: EASE }}
      >
        <span className="hero__eyebrow-line" />
        <span className="mono-label">EPIRETINAL PROSTHESIS · 60 ELECTRODES</span>
        <span className="hero__eyebrow-line" />
      </motion.div>

      <div className="hero__bottom container">
        <motion.div
          className="hero__tagline-block"
          initial={false}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 }}
          transition={{ duration: 1, delay: reduced ? 0.05 : 0.75, ease: EASE }}
        >
          <p className="hero__tagline">
            Engineering a
            <br />
            <span>New Perspective.</span>
          </p>
          <p className="hero__micro">
            A retinal prosthesis that translates the visual world into patterns of electrical
            stimulation — engineered to restore a form of useful vision.
          </p>
        </motion.div>

        <motion.button
          type="button"
          className="hero__scroll"
          onClick={() => scrollToTarget('#technology', 0)}
          initial={false}
          animate={show ? { opacity: 1 } : { opacity: 0 }}
          transition={{ duration: 1, delay: reduced ? 0.1 : 1.15 }}
          aria-label="Scroll to explore the technology"
        >
          <span className="hero__scroll-track">
            <span className="hero__scroll-dot" />
          </span>
          <span className="mono-label">SCROLL TO EXPLORE</span>
        </motion.button>

        <motion.div
          className="hero__system"
          initial={false}
          animate={show ? { opacity: 1, y: 0 } : { opacity: 0, y: 26 }}
          transition={{ duration: 1, delay: reduced ? 0.1 : 0.9, ease: EASE }}
        >
          <div className="hero__system-label">
            <span className="hero__system-rule" />
            <span>BIONIC VISION SYSTEM</span>
          </div>
          <p className="hero__system-copy">
            Argus II Retinal Prosthesis System
            <br />
            <span>Second Sight Medical Products</span>
          </p>
          <button type="button" className="text-link hero__discover" onClick={() => scrollToTarget('#technology', 0)}>
            <span>Discover the system</span>
            <ArrowDown size={14} strokeWidth={1.6} />
          </button>
        </motion.div>
      </div>
    </section>
  );
}
