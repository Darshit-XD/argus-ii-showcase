import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, Menu, X } from 'lucide-react';
import { ArgusMark } from './Logo';
import { ScrollTrigger, scrollToTarget, setScrollLock } from '../lib/smoothScroll';

const NAV_LINKS = [
  { label: 'Overview', target: '#overview', key: 'overview' },
  { label: 'Technology', target: '#technology', key: 'technology' },
  { label: 'How It Works', target: '#how-it-works', key: 'how-it-works' },
  { label: 'Specifications', target: '#specs', key: 'specs' },
];

const TRACKERS = [
  { target: '#overview', key: 'overview' },
  { target: '#technology', key: 'technology' },
  { target: '#engineering', key: 'technology' },
  { target: '#how-it-works', key: 'how-it-works' },
  { target: '#specs', key: 'specs' },
  { target: '#details', key: '' },
  { target: '#closing', key: '' },
];

export function Navbar({ ready }: { ready: boolean }) {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState('overview');
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const openRef = useRef(open);
  openRef.current = open;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 36);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!ready) return;
    const triggers: ScrollTrigger[] = [];
    const raf = requestAnimationFrame(() => {
      TRACKERS.forEach(({ target, key }) => {
        const el = document.querySelector(target);
        if (!el) return;
        const st = ScrollTrigger.create({
          trigger: el,
          start: 'top 42%',
          end: 'bottom 42%',
          onToggle: (self) => {
            if (self.isActive) setActive(key);
          },
        });
        triggers.push(st);
      });
      ScrollTrigger.refresh();
    });
    return () => {
      cancelAnimationFrame(raf);
      triggers.forEach((t) => t.kill());
    };
  }, [ready]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && openRef.current) {
        setOpen(false);
        setScrollLock(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => () => setScrollLock(false), []);

  const go = (target: string) => {
    setOpen(false);
    setScrollLock(false);
    window.setTimeout(() => scrollToTarget(target, 0), open ? 80 : 0);
  };

  const toggleMenu = () => {
    const next = !open;
    setOpen(next);
    setScrollLock(next);
  };

  return (
    <>
      <motion.header
        className={`nav ${scrolled ? 'nav--scrolled' : ''} ${open ? 'nav--open' : ''}`}
        initial={{ y: -36, opacity: 0 }}
        animate={ready ? { y: 0, opacity: 1 } : { y: -36, opacity: 0 }}
        transition={{ duration: 0.9, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      >
        <nav className="nav__inner" aria-label="Primary">
          <a
            href="#overview"
            className="nav__brand"
            onClick={(e) => {
              e.preventDefault();
              go('#overview');
            }}
            aria-label="Argus II — back to overview"
          >
            <ArgusMark size={26} className="nav__mark" />
            <span className="nav__wordmark">
              ARGUS <span>II</span>
            </span>
          </a>

          <div className="nav__links" role="list">
            {NAV_LINKS.map((link) => (
              <a
                key={link.key}
                href={link.target}
                role="listitem"
                className={`nav__link ${active === link.key ? 'is-active' : ''}`}
                aria-current={active === link.key ? 'location' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  go(link.target);
                }}
              >
                {link.label}
              </a>
            ))}
          </div>

          <div className="nav__actions">
            <a
              href="#technology"
              className="nav__cta"
              onClick={(e) => {
                e.preventDefault();
                go('#technology');
              }}
            >
              <span>Explore</span>
              <ArrowDown size={14} strokeWidth={1.6} />
            </a>
            <button
              type="button"
              className="nav__menu-btn"
              onClick={toggleMenu}
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
            >
              {open ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
            </button>
          </div>
        </nav>
      </motion.header>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-menu"
            className="mobile-menu"
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -12 }}
            transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="mobile-menu__eyebrow mono-label">NAVIGATION</div>
            <div className="mobile-menu__links">
              {NAV_LINKS.map((link, i) => (
                <motion.a
                  key={link.key}
                  href={link.target}
                  className={`mobile-menu__link ${active === link.key ? 'is-active' : ''}`}
                  initial={reduced ? { opacity: 0 } : { opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.06 + i * 0.06, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                  onClick={(e) => {
                    e.preventDefault();
                    go(link.target);
                  }}
                >
                  <span className="mobile-menu__index">0{i + 1}</span>
                  <span>{link.label}</span>
                </motion.a>
              ))}
            </div>
            <div className="mobile-menu__foot">
              <span className="mono-label">ARGUS II · BIONIC VISION SYSTEM</span>
              <span className="mono-label">EDUCATIONAL EXHIBIT</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
