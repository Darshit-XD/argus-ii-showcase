import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { MousePointer2, RotateCcw } from 'lucide-react';
import { anchors } from '../lib/sceneAnchors';
import { viewBridge } from '../lib/sceneBridge';
import { orbit, scene } from '../lib/sceneState';
import { ScrollTrigger, gsap } from '../lib/smoothScroll';

interface ComponentInfo {
  id: string;
  index: string;
  category: string;
  title: string;
  copy: string;
  tags: string[];
  anchor: string;
  side: 'left' | 'right';
}

const COMPONENTS: ComponentInfo[] = [
  {
    id: 'camera',
    index: '01',
    category: 'OPTICAL FRONT END',
    title: 'Miniature camera & frames',
    copy:
      'A tiny video camera is mounted at the bridge of the eyeglasses. The frame holds it close to the wearer’s natural line of sight, while the right temple routes the signal cable toward the processor.',
    tags: ['Bridge-mounted', 'Scene capture'],
    anchor: 'cameraLens',
    side: 'left',
  },
  {
    id: 'vpu',
    index: '02',
    category: 'EXTERNAL PROCESSING',
    title: 'Video processing unit',
    copy:
      'The body-worn VPU receives the camera signal and converts the captured scene into patterned stimulation instructions — the language of the implant.',
    tags: ['Body-worn', 'Image → pulse pattern'],
    anchor: 'vpuCenter',
    side: 'right',
  },
  {
    id: 'telemetry',
    index: '03',
    category: 'WIRELESS LINK',
    title: 'Telemetry coils',
    copy:
      'Stimulation instructions are sent wirelessly from an external transmitter coil to the implanted receiver coil. No wire crosses the skin to carry the signal.',
    tags: ['External transmitter', 'Implanted receiver'],
    anchor: 'explodedLink',
    side: 'left',
  },
  {
    id: 'array',
    index: '04',
    category: 'EPIRETINAL IMPLANT',
    title: 'Retinal electrode array',
    copy:
      'A 6 × 10 grid of 60 electrodes rests on the retinal surface and is secured with a retinal tack. A thin ribbon cable connects the array to the implant’s receiver coil and hermetic electronics case.',
    tags: ['60 electrodes', '6 × 10 grid', 'Retinal tack'],
    anchor: 'implantArray',
    side: 'right',
  },
];

export function ExplodedSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;

    // 1 — model spread progress while the section slides up into place
    const stEnter = ScrollTrigger.create({
      trigger: section,
      start: 'top bottom',
      end: 'top top',
      onUpdate: (self) => {
        scene.explodedEnter = self.progress;
      },
      onLeave: () => {
        scene.explodedEnter = 1;
      },
      onLeaveBack: () => {
        scene.explodedEnter = 0;
      },
      invalidateOnRefresh: true,
    });

    // 2 — pinned section: progress bar + orbit availability
    const stPin = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      onToggle: (self) => {
        const active = self.isActive && self.progress <= 0.93;
        scene.orbit = active;
        if (self.isActive) {
          orbit.reset = true;
          orbit.dragging = false;
        }
        document.documentElement.classList.toggle('orbit-enabled', active);
        if (!active) document.documentElement.classList.remove('is-orbiting');
      },
      onUpdate: (self) => {
        scene.explodedP = self.progress;
        sticky.style.setProperty('--exploded-progress', self.progress.toFixed(4));
        const active = self.isActive && self.progress <= 0.93;
        if (active !== scene.orbit) {
          scene.orbit = active;
          document.documentElement.classList.toggle('orbit-enabled', active);
          if (!active) document.documentElement.classList.remove('is-orbiting');
        }
      },
      onLeave: () => {
        scene.explodedP = 1;
        scene.orbit = false;
        document.documentElement.classList.remove('orbit-enabled', 'is-orbiting');
      },
      onLeaveBack: () => {
        scene.explodedP = 0;
        scene.orbit = false;
        orbit.reset = true;
        document.documentElement.classList.remove('orbit-enabled', 'is-orbiting');
      },
      invalidateOnRefresh: true,
    });

    // 3 — callout cards enter as the section arrives
    const stReveal = ScrollTrigger.create({
      trigger: section,
      start: 'top 52%',
      end: 'bottom top',
      onToggle: (self) => {
        sticky.classList.toggle('is-revealed', self.isActive);
      },
    });

    return () => {
      stEnter.kill();
      stPin.kill();
      stReveal.kill();
      document.documentElement.classList.remove('orbit-enabled', 'is-orbiting');
      scene.orbit = false;
    };
  }, []);

  // Project 3D component anchors to screen-space and draw animated callout lines
  useEffect(() => {
    let raf = 0;
    const world = new THREE.Vector3();
    const cameraDir = new THREE.Vector3();

    const tick = () => {
      raf = requestAnimationFrame(tick);
      const sticky = stickyRef.current;
      const svg = svgRef.current;
      if (!sticky || !svg) return;
      if (window.innerWidth < 960 || scene.zone !== 'exploded' || !sticky.classList.contains('is-revealed')) {
        if (svg.style.opacity !== '0') svg.style.opacity = '0';
        return;
      }
      const cam = viewBridge.camera;
      if (!cam) return;
      svg.style.opacity = '1';
      cam.getWorldDirection(cameraDir);
      const w = window.innerWidth;
      const h = window.innerHeight;

      for (const c of COMPONENTS) {
        const group = svg.querySelector<SVGGElement>(`[data-callout="${c.id}"]`);
        const path = svg.querySelector<SVGPathElement>(`#callout-line-${c.id}`);
        const dot = svg.querySelector<SVGCircleElement>(`#callout-dot-${c.id}`);
        const ring = svg.querySelector<SVGCircleElement>(`#callout-ring-${c.id}`);
        const card = document.getElementById(`callout-${c.id}`);
        const anchor = anchors[c.anchor];
        if (!group || !path || !dot || !ring || !card || !anchor) continue;

        anchor.getWorldPosition(world);
        const facing =
          (world.x - cam.position.x) * cameraDir.x +
          (world.y - cam.position.y) * cameraDir.y +
          (world.z - cam.position.z) * cameraDir.z;
        if (facing <= 0.2) {
          group.style.opacity = '0';
          continue;
        }
        world.project(cam);
        const ax = (world.x * 0.5 + 0.5) * w;
        const ay = (-world.y * 0.5 + 0.5) * h;

        if (ax < -60 || ax > w + 60 || ay < -60 || ay > h + 60 || world.z > 1) {
          group.style.opacity = '0';
          continue;
        }

        const r = card.getBoundingClientRect();
        const attachY = Math.max(r.top + 28, Math.min(r.bottom - 26, ay));
        let d = '';
        if (c.side === 'left') {
          const sx = r.right;
          const ex = Math.max(r.right + 20, ax - 12);
          const elbow = Math.min(ex - 18, Math.max(sx + 22, sx + (ex - sx) * 0.32));
          const ancorEdge = ex + 8;
          d = `M ${sx.toFixed(1)} ${attachY.toFixed(1)} L ${elbow.toFixed(1)} ${attachY.toFixed(1)} L ${ex.toFixed(1)} ${ay.toFixed(1)} L ${ancorEdge.toFixed(1)} ${ay.toFixed(1)}`;
        } else {
          const sx = r.left;
          const ex = Math.min(r.left - 20, ax + 12);
          const elbow = Math.max(ex + 18, Math.min(sx - 22, sx + (ex - sx) * 0.32));
          const ancorEdge = ex - 8;
          d = `M ${sx.toFixed(1)} ${attachY.toFixed(1)} L ${elbow.toFixed(1)} ${attachY.toFixed(1)} L ${ex.toFixed(1)} ${ay.toFixed(1)} L ${ancorEdge.toFixed(1)} ${ay.toFixed(1)}`;
        }
        path.setAttribute('d', d);
        dot.setAttribute('cx', ax.toFixed(1));
        dot.setAttribute('cy', ay.toFixed(1));
        ring.setAttribute('cx', ax.toFixed(1));
        ring.setAttribute('cy', ay.toFixed(1));
        group.style.opacity = '1';
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Reset when the user leaves the pinned exploded view
  useEffect(() => {
    return () => {
      if (scene.zone !== 'exploded') orbit.reset = true;
    };
  }, []);

  const resetView = () => {
    orbit.azimuth = 0;
    orbit.elevation = 0.12;
    orbit.radiusScale = 1;
    orbit.lastInteraction = 0;
    orbit.reset = true;
    document.documentElement.classList.remove('is-orbiting');
  };

  return (
    <section id="engineering" ref={sectionRef} className="exploded" aria-labelledby="exploded-heading">
      <div className="exploded__sticky" ref={stickyRef}>
        <div className="exploded__vignette" aria-hidden="true" />

        <header className="exploded__header container">
          <div className="exploded__header-copy">
            <div className="section-kicker">
              <span className="section-kicker__line" />
              <span className="mono-label">PRODUCT ENGINEERING · EXPLODED VIEW</span>
            </div>
            <h2 id="exploded-heading" className="exploded__title">
              Every component, <span>in its place.</span>
            </h2>
          </div>
          <div className="exploded__controls">
            <button type="button" className="pill-btn" onClick={resetView} data-no-orbit>
              <RotateCcw size={14} strokeWidth={1.6} />
              <span>Reset view</span>
            </button>
          </div>
        </header>

        <svg ref={svgRef} className="exploded__lines" aria-hidden="true">
          {COMPONENTS.map((c) => (
            <g key={c.id} data-callout={c.id} style={{ opacity: 0 }}>
              <path id={`callout-line-${c.id}`} className="callout-line" d="" />
              <circle id={`callout-ring-${c.id}`} className="callout-ring" r="9" cx="-100" cy="-100" />
              <circle id={`callout-dot-${c.id}`} className="callout-dot" r="3.6" cx="-100" cy="-100" />
            </g>
          ))}
        </svg>

        <div className="exploded__cards">
          {COMPONENTS.map((c, i) => (
            <article
              key={c.id}
              id={`callout-${c.id}`}
              className={`callout callout--${c.side} callout--${c.id}`}
              style={{ ['--i' as string]: i }}
              data-no-orbit
            >
              <div className="callout__top">
                <span className="callout__num">{c.index}</span>
                <span className="callout__category">{c.category}</span>
              </div>
              <h3 className="callout__title">{c.title}</h3>
              <p className="callout__copy">{c.copy}</p>
              <ul className="callout__tags" aria-label="Component details">
                {c.tags.map((tag) => (
                  <li key={tag}>{tag}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        <div className="exploded__footer container">
          <div className="exploded__hint">
            <MousePointer2 size={14} strokeWidth={1.6} />
            <span className="mono-label">DRAG TO ORBIT</span>
            <span className="exploded__hint-dot" />
            <span className="mono-label">SCROLL TO CONTINUE</span>
          </div>
          <div className="exploded__progress" aria-hidden="true">
            <span className="exploded__progress-fill" />
          </div>
        </div>

        <div className="exploded__compact-hint mono-label" aria-hidden="true">
          DRAG THE MODEL TO ROTATE
        </div>
      </div>
    </section>
  );
}
