import { useEffect, useRef, useState } from 'react';
import { scene } from '../lib/sceneState';
import { ScrollTrigger, scrollToTarget } from '../lib/smoothScroll';

interface Shot {
  num: string;
  short: string;
  kicker: string;
  title: string;
  copy: string;
  tags: string[];
}

const SHOTS: Shot[] = [
  {
    num: '01',
    short: 'Front',
    kicker: 'FRONT ELEVATION',
    title: 'A familiar silhouette.',
    copy:
      'The system begins with a pair of eyeglasses. A miniature video camera is built into the bridge between two lenses, and the right temple routes the signal toward the processor.',
    tags: ['Bridge-mounted camera', 'Dual-lens frame'],
  },
  {
    num: '02',
    short: 'Side',
    kicker: 'SIDE PROFILE',
    title: 'Built along the temple.',
    copy:
      'Viewed from the side, the sculpted temple arm carries the cable path back from the frame. The camera sits forward at the bridge, looking out at the wearer’s scene.',
    tags: ['Sculpted temple arm', 'Signal routing'],
  },
  {
    num: '03',
    short: 'Camera',
    kicker: 'CAMERA PLACEMENT',
    title: 'The eye of the system.',
    copy:
      'Mounted at the centre of the frame, the miniature camera captures the scene in front of the wearer and sends the video signal to the body-worn video processing unit.',
    tags: ['Bridge mount', 'Scene capture', 'Video feed'],
  },
  {
    num: '04',
    short: 'Hardware',
    kicker: 'HARDWARE DETAILS',
    title: 'Hinge, temple, routing.',
    copy:
      'A precision hinge joins the frame to the temple, where a slim cable links the glasses to the video processing unit. Small details like these make the system wearable.',
    tags: ['Precision hinge', 'Temple cable', 'Wearable design'],
  },
];

export function DetailsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;

    let last = -1;
    const apply = (progress: number) => {
      sticky.style.setProperty('--details-progress', progress.toFixed(4));
      const idx = Math.min(
        SHOTS.length - 1,
        Math.max(0, Math.floor(progress * SHOTS.length + 0.5)),
      );
      if (idx !== last) {
        last = idx;
        setActive(idx);
      }
    };

    const st = ScrollTrigger.create({
      trigger: section,
      start: 'top top',
      end: 'bottom bottom',
      invalidateOnRefresh: true,
      onUpdate: (self) => {
        scene.details = self.progress;
        apply(self.progress);
      },
      onLeave: () => {
        scene.details = 1;
        apply(1);
      },
      onLeaveBack: () => {
        scene.details = 0;
        apply(0);
      },
    });

    return () => st.kill();
  }, []);

  const jumpToShot = (index: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const distance = Math.max(0, section.offsetHeight - window.innerHeight);
    scrollToTarget(top + distance * ((index + 0.5) / SHOTS.length), 0);
  };

  return (
    <section id="details" ref={sectionRef} className="details" aria-labelledby="details-heading">
      <div className="details__sticky" ref={stickyRef}>
        <div className="details__scrim" aria-hidden="true" />

        <div className="details__hud container">
          <header className="details__header">
            <div className="section-kicker">
              <span className="section-kicker__line" />
              <span className="mono-label">PRODUCT DETAILS · FOUR VIEWS</span>
            </div>
            <h2 id="details-heading" className="details__heading">
              Close <span>inspection.</span>
            </h2>
          </header>

          <div className="details__panel">
            {SHOTS.map((shot, i) => (
              <article
                key={shot.num}
                className={`shot ${active === i ? 'is-active' : ''}`}
                aria-hidden={active !== i}
              >
                <div className="shot__meta">
                  <span className="shot__num">{shot.num}</span>
                  <span className="shot__rule" />
                  <span className="shot__kicker">{shot.kicker}</span>
                </div>
                <h3 className="shot__title">{shot.title}</h3>
                <p className="shot__copy">{shot.copy}</p>
                <ul className="shot__tags" aria-label="Detail notes">
                  {shot.tags.map((tag) => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>

          <div className="details__foot">
            <nav className="details__dots" aria-label="Product detail views">
              {SHOTS.map((shot, i) => (
                <button
                  key={shot.num}
                  type="button"
                  className={`details__dot ${active === i ? 'is-active' : ''} ${active > i ? 'is-past' : ''}`}
                  onClick={() => jumpToShot(i)}
                  aria-current={active === i ? 'true' : undefined}
                  aria-label={`View ${shot.num}: ${shot.kicker}`}
                >
                  <span className="details__dot-num">{shot.num}</span>
                  <span className="details__dot-label">{shot.short}</span>
                  <span className="details__dot-line" aria-hidden="true" />
                </button>
              ))}
            </nav>
            <span className="details__counter mono-label" aria-live="polite">
              {SHOTS[active].num} / 04 · SCROLL TO ADVANCE
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
