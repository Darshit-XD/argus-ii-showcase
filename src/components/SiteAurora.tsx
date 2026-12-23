import { useReducedMotion } from 'framer-motion';
import { AnimatedGradient } from './ui/animated-gradient';

/**
 * Site-wide animated aurora.
 *
 * A fixed layer sits above the paper backdrop and below the WebGL glasses and
 * editorial content, so the same slow-moving colour wash travels with the
 * visitor through every chapter instead of appearing only at the closing.
 * Two mist fields with different hue rotations give the wash its cool
 * cobalt/teal and warm violet/coral range. Under `prefers-reduced-motion`
 * the shader fields are not mounted and the static colour wash remains.
 */
export function SiteAurora() {
  const reduced = useReducedMotion();

  return (
    <div className="site-aurora" aria-hidden="true">
      <div className="site-aurora__wash" />
      {!reduced && (
        <>
          <AnimatedGradient
            variant="mist"
            speed={0.42}
            opacity={0.78}
            className="site-aurora__field site-aurora__field--cool"
          />
          <AnimatedGradient
            variant="mist"
            speed={0.31}
            opacity={0.6}
            className="site-aurora__field site-aurora__field--warm"
          />
        </>
      )}
    </div>
  );
}
