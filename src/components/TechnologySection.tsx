import { useEffect, useRef, useState } from 'react';
import { scene } from '../lib/sceneState';
import { ScrollTrigger, gsap } from '../lib/smoothScroll';

interface Chapter {
  tag: string;
  title: string;
  copy: string;
  chips: string[];
}

const CHAPTERS: Chapter[] = [
  {
    tag: 'SYSTEM OVERVIEW',
    title: 'Designed around the eye.',
    copy:
      'Argus II is an epiretinal prosthesis: a camera on the glasses, a body-worn processor and a 60-electrode implant on the retina. Together they form a closed loop of capture, translation and stimulation.',
    chips: ['Glasses-mounted camera', 'Wearable VPU', '60-electrode implant'],
  },
  {
    tag: 'OPTICAL FRONT END',
    title: 'A camera, mounted at the bridge.',
    copy:
      'A miniature video camera sits at the centre of the eyeglass frame, capturing the scene in front of the wearer. Mounting it at the bridge keeps the optical axis close to the wearer’s own line of sight.',
    chips: ['Glasses-mounted', 'Scene capture', 'Central bridge'],
  },
  {
    tag: 'EXTERNAL PROCESSING',
    title: 'A processor that speaks to the retina.',
    copy:
      'The video processing unit — worn on the body — translates the camera’s image into stimulation instructions: the pattern of electrical pulses the implant will deliver.',
    chips: ['Body-worn VPU', 'Image → stimulation pattern', 'Wired to the glasses'],
  },
  {
    tag: 'WIRELESS TELEMETRY',
    title: 'Instructions cross the skin, wirelessly.',
    copy:
      'Stimulation instructions travel from the external transmitter to the implanted receiver coil over a wireless telemetry link. No wire crosses the skin to carry the signal.',
    chips: ['External transmitter', 'Implanted receiver coil', 'Wireless telemetry'],
  },
  {
    tag: 'EPIRETINAL INTERFACE',
    title: 'Sixty electrodes. One 6 × 10 array.',
    copy:
      'The electrode array rests on the surface of the retina and is secured with a retinal tack. Patterned pulses stimulate surviving retinal cells, and the optic nerve carries the resulting signals to the brain.',
    chips: ['60 electrodes', '6 × 10 grid', 'Epiretinal placement'],
  },
];

export function TechnologySection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cards = gsap.utils.toArray<HTMLElement>('.chapter-card', section);
    let lastIndex = -1;

    const ctx = gsap.context(() => {
      gsap.set(cards, { autoAlpha: 0, y: reduced ? 0 : 46 });
      // Chapter 01 is already on stage at the top of the section (e.g. after nav jump).
      if (cards[0]) gsap.set(cards[0], { autoAlpha: 1, y: 0 });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: section,
          start: 'top top',
          end: 'bottom bottom',
          scrub: reduced ? true : 0.45,
          invalidateOnRefresh: true,
        },
      });

      cards.forEach((card, i) => {
        tl.to(card, { autoAlpha: 1, y: 0, duration: 0.17, ease: 'power2.out' }, i + 0.015);
        tl.to(card, { autoAlpha: 1, y: 0, duration: 0.62 }, i + 0.185);
        tl.to(card, { autoAlpha: 0, y: reduced ? 0 : -38, duration: 0.17, ease: 'power2.in' }, i + 0.835);
      });
      tl.set({}, {}, 5);
    }, section);

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => {
        scene.tech = self.progress;
        sticky.style.setProperty('--tech-progress', self.progress.toFixed(4));
        const idx = Math.min(CHAPTERS.length - 1, Math.floor(self.progress * CHAPTERS.length + 0.00001));
        if (idx !== lastIndex) {
          lastIndex = idx;
          setActive(idx);
        }
      },
      onLeave: () => {
        scene.tech = 1;
        sticky.style.setProperty('--tech-progress', '1');
        if (lastIndex !== CHAPTERS.length - 1) {
          lastIndex = CHAPTERS.length - 1;
          setActive(lastIndex);
        }
      },
      onLeaveBack: () => {
        scene.tech = 0;
        sticky.style.setProperty('--tech-progress', '0');
        if (lastIndex !== 0) {
          lastIndex = 0;
          setActive(0);
        }
      },
    });

    return () => {
      st.kill();
      ctx.revert();
    };
  }, []);

  return (
    <section id="technology" ref={sectionRef} className="tech" aria-labelledby="tech-heading">
      <div className="tech__sticky" ref={stickyRef}>
        <div className="tech__scrim" aria-hidden="true" />

        <div className="tech__header container">
          <div className="section-kicker">
            <span className="section-kicker__line" />
            <span className="mono-label">TECHNOLOGY</span>
          </div>
          <h2 id="tech-heading" className="sr-only">
            Inside the Argus II system
          </h2>
        </div>

        <div className="tech__cards">
          {CHAPTERS.map((chapter, i) => (
            <article key={chapter.tag} className="chapter-card" data-chapter={i}>
              <div className="chapter-card__meta">
                <span className="chapter-card__index">0{i + 1}</span>
                <span className="chapter-card__sep" />
                <span className="chapter-card__tag">{chapter.tag}</span>
              </div>
              <h3 className="chapter-card__title">{chapter.title}</h3>
              <p className="chapter-card__copy">{chapter.copy}</p>
              <ul className="chapter-card__chips" aria-label="Key attributes">
                {chapter.chips.map((chip) => (
                  <li key={chip}>{chip}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>

        {/* Desktop chapter rail */}
        <aside className="tech__rail" aria-label="Chapter progress">
          <div className="tech__rail-track">
            <span className="tech__rail-fill" />
          </div>
          <ol className="tech__rail-list">
            {['System', 'Camera', 'Processing', 'Telemetry', 'Array'].map((label, i) => (
              <li key={label} className={`tech__rail-item ${active === i ? 'is-active' : ''} ${active > i ? 'is-past' : ''}`}>
                <span className="tech__rail-num">0{i + 1}</span>
                <span className="tech__rail-label">{label}</span>
              </li>
            ))}
          </ol>
        </aside>

        {/* Compact progress segments */}
        <div className="tech__segments" aria-hidden="true">
          {CHAPTERS.map((c, i) => (
            <span key={c.tag} className={`tech__segment ${active === i ? 'is-active' : ''} ${active > i ? 'is-past' : ''}`} />
          ))}
        </div>

        <div className="tech__hint mono-label" aria-hidden="true">
          <span>ARGUS II</span>
          <span>SCROLL-DRIVEN EXPLORATION</span>
        </div>
      </div>
    </section>
  );
}
