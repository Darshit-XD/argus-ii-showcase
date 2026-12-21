import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArgusMark } from './Logo';

interface Props {
  onFinished: () => void;
}

export function LoadingScreen({ onFinished }: Props) {
  const [progress, setProgress] = useState(0);
  const reduced = useReducedMotion();
  const finishRef = useRef(onFinished);
  finishRef.current = onFinished;

  useEffect(() => {
    let raf = 0;
    let timer = 0;
    let fontsReady = false;
    let cancelled = false;
    const start = performance.now();
    const duration = reduced ? 500 : 1750;

    document.fonts?.ready.then(() => {
      fontsReady = true;
    });

    const finish = () => {
      if (cancelled) return;
      setProgress(100);
      timer = window.setTimeout(() => finishRef.current(), reduced ? 80 : 420);
    };

    const tick = (now: number) => {
      if (cancelled) return;
      const elapsed = now - start;
      const raw = Math.min(1, elapsed / duration);
      let pct = Math.min(97, Math.round(raw * 97));
      if (raw >= 1 && (fontsReady || elapsed > 3800)) {
        finish();
        return;
      }
      if (raw >= 1) pct = 98;
      setProgress(pct);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      window.clearTimeout(timer);
    };
  }, [reduced]);

  return (
    <motion.div
      className="loader"
      initial={{ opacity: 1 }}
      exit={{ y: '-100%', transition: { duration: reduced ? 0.25 : 1.05, ease: [0.76, 0, 0.24, 1] } }}
      role="dialog"
      aria-label="Loading Argus II showcase"
      aria-live="polite"
    >
      <div className="loader__grid" aria-hidden="true" />
      <div className="loader__top">
        <span className="mono-label">SECOND SIGHT MEDICAL PRODUCTS</span>
        <span className="mono-label">RETINAL PROSTHESIS SYSTEM</span>
      </div>

      <div className="loader__center">
        <motion.div
          className="loader__mark"
          initial={{ opacity: 0, scale: 0.86 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
        >
          <ArgusMark size={64} />
        </motion.div>
        <motion.h1
          className="loader__title"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 1, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
        >
          ARGUS II
        </motion.h1>
        <motion.p
          className="loader__sub"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.3 }}
        >
          BIONIC VISION SYSTEM
        </motion.p>
      </div>

      <div className="loader__bottom">
        <div className="loader__meta">
          <span className="mono-label">PREPARING 3D EXHIBIT</span>
          <span className="loader__count" aria-label={`${progress} percent loaded`}>
            {String(progress).padStart(3, '0')}
            <span>%</span>
          </span>
        </div>
        <div className="loader__bar" aria-hidden="true">
          <motion.span
            className="loader__bar-fill"
            animate={{ scaleX: progress / 100 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
          />
        </div>
        <div className="loader__foot">
          <span>EPIRETINAL · 60 ELECTRODES</span>
          <span>EDUCATIONAL EXHIBIT</span>
        </div>
      </div>
    </motion.div>
  );
}
