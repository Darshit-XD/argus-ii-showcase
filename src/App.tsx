import { useCallback, useEffect, useRef, useState } from 'react';
import { IntroCutscene } from './components/IntroCutscene';
import { Navbar } from './components/Navbar';
import { HeroSection, HeroWordmark } from './components/Hero';
import { TechnologySection } from './components/TechnologySection';
import { ExplodedSection } from './components/ExplodedSection';
import { HowItWorks } from './components/HowItWorks';
import { Specifications } from './components/Specifications';
import { DetailsSection } from './components/DetailsSection';
import { FinalSection } from './components/FinalSection';
import { SiteAurora } from './components/SiteAurora';
import { SceneCanvas } from './three/Scene';
import { useOrbitInput } from './hooks/useOrbitInput';
import { useSceneZone } from './hooks/useSceneZone';
import { scene } from './lib/sceneState';
import {
  ScrollTrigger,
  destroySmoothScroll,
  initSmoothScroll,
  setScrollLock,
} from './lib/smoothScroll';

export default function App() {
  const [loading, setLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const revealedRef = useRef(false);
  const zone = useSceneZone();
  useOrbitInput();

  useEffect(() => {
    initSmoothScroll();

    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const applyReduced = () => {
      scene.reducedMotion = mq.matches;
    };
    applyReduced();
    mq.addEventListener('change', applyReduced);

    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }

    // Hold the page at the top while the opening cutscene is on screen.
    setScrollLock(true);
    document.documentElement.classList.add('is-loading');
    window.scrollTo(0, 0);

    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad);

    // Web fonts can shift layout after first paint.
    document.fonts?.ready.then(() => {
      ScrollTrigger.refresh();
    });

    return () => {
      mq.removeEventListener('change', applyReduced);
      window.removeEventListener('load', onLoad);
      destroySmoothScroll();
      ScrollTrigger.getAll().forEach((t) => t.kill());
      document.documentElement.classList.remove('is-loading', 'scroll-locked');
    };
  }, []);

  // The opening cutscene opens its iris over the live page: wake the hero and
  // 3D model as soon as the reveal starts so they are already in motion.
  const revealHero = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setReady(true);
    scene.ready = true;
  }, []);

  const finishLoading = useCallback(() => {
    revealHero();
    setLoading(false);
    setScrollLock(false);
    document.documentElement.classList.remove('is-loading');
    window.scrollTo(0, 0);
    window.setTimeout(() => ScrollTrigger.refresh(), 120);
    window.setTimeout(() => ScrollTrigger.refresh(), 700);
  }, [revealHero]);

  // The WebGL scene stays live through every chapter, including How It Works
  // and Specifications, where the glasses sit on their own translucent stage.
  const canvasActive = true;

  return (
    <>
      <div className="backdrop" aria-hidden="true">
        <div className="backdrop__grid" />
        <div className="backdrop__glow backdrop__glow--a" />
        <div className="backdrop__glow backdrop__glow--b" />
        <div className="backdrop__vignette" />
      </div>

      <HeroWordmark ready={ready} />

      <SiteAurora />

      <SceneCanvas active={canvasActive} />

      <div className="page">
        <HeroSection ready={ready} />
        <TechnologySection />
        <ExplodedSection />
        <HowItWorks />
        <Specifications />
        <DetailsSection />
        <FinalSection />
      </div>

      <div className="grain" aria-hidden="true" />
      <Navbar ready={ready} />

      {loading && <IntroCutscene onReveal={revealHero} onFinished={finishLoading} />}
    </>
  );
}
