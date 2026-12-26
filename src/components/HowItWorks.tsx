import { useEffect, useRef, useState } from 'react';
import { StepVisual } from './HowVisuals';
import { ScrollTrigger, scrollToTarget } from '../lib/smoothScroll';

interface Step {
  num: string;
  tag: string;
  short: string;
  title: string;
  copy: string;
  note: string;
}

const STEPS: Step[] = [
  {
    num: '01',
    tag: 'IMAGE CAPTURE',
    short: 'CAPTURE',
    title: 'A scene is captured.',
    copy:
      'A miniature video camera mounted at the bridge of the glasses captures the scene in front of the wearer. The captured image is sampled as a grid of brightness values — the raw material for everything that follows.',
    note: 'Glasses-mounted camera · bridge position',
  },
  {
    num: '02',
    tag: 'IMAGE PROCESSING',
    short: 'PROCESS',
    title: 'The scene becomes a pattern.',
    copy:
      'The video processing unit, worn on the body, receives the camera signal and translates the captured image into stimulation instructions — deciding which electrodes should be active, and how strongly.',
    note: 'Body-worn VPU · image → stimulation pattern',
  },
  {
    num: '03',
    tag: 'SIGNAL TRANSMISSION',
    short: 'TELEMETRY',
    title: 'Instructions cross the skin, wirelessly.',
    copy:
      'Stimulation instructions travel from the external transmitter to the implanted receiver coil via wireless telemetry. No wire crosses the skin to carry the signal; the receiver and electronics route the pattern onward.',
    note: 'External transmitter → implanted receiver coil',
  },
  {
    num: '04',
    tag: 'RETINAL STIMULATION',
    short: 'STIMULATE',
    title: 'Patterned pulses reach the retina.',
    copy:
      'A 6 × 10 array of 60 electrodes rests on the retinal surface, secured with a retinal tack. Patterned electrical pulses from the array stimulate surviving retinal cells.',
    note: '60 electrodes · 6 × 10 epiretinal grid',
  },
  {
    num: '05',
    tag: 'VISUAL PERCEPTION',
    short: 'PERCEIVE',
    title: 'The brain sees light.',
    copy:
      'The stimulated retinal cells send signals along the optic nerve to the brain, which interprets them as spots of light — phosphenes — forming a patterned visual perception.',
    note: 'Optic nerve → brain → patterned perception',
  },
  {
    num: '06',
    tag: 'BEFORE & THE ARRAY',
    short: 'COMPARE',
    title: 'A narrow tunnel — and the electrode array.',
    copy:
      'Retinitis pigmentosa gradually degrades the light-sensing photoreceptors, narrowing awareness of a scene to a constricted, blurred tunnel. Argus II does not restore natural sight: the camera and the 60-electrode epiretinal array bypass those lost cells, delivering patterned pulses that the brain interprets as points of light — phosphenes. The panel shows the array itself: a 6 × 10 grid of platinum contacts on an amber polyimide film.',
    note: 'RP-affected vision → 6 × 10 electrode array · illustrative',
  },
];

export function HowItWorks() {
  const sectionRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const sticky = stickyRef.current;
    if (!section || !sticky) return;

    let last = -1;
    const apply = (progress: number) => {
      sticky.style.setProperty('--how-progress', progress.toFixed(4));
      const idx = Math.min(STEPS.length - 1, Math.floor(progress * STEPS.length + 0.00001));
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
      onUpdate: (self) => apply(self.progress),
      onLeave: () => apply(1),
      onLeaveBack: () => apply(0),
    });

    return () => st.kill();
  }, []);

  const jump = (index: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const rect = section.getBoundingClientRect();
    const top = rect.top + window.scrollY;
    const distance = Math.max(0, section.offsetHeight - window.innerHeight);
    scrollToTarget(top + distance * ((index + 0.5) / STEPS.length), 0);
  };

  return (
    <section id="how-it-works" ref={sectionRef} className="how" aria-labelledby="how-heading">
      <div className="how__sticky" ref={stickyRef}>
        <div className="how__bg" aria-hidden="true" />

        <div className="how__inner container">
          <header className="how__header">
            <div className="how__header-main">
              <div className="section-kicker">
                <span className="section-kicker__line" />
                <span className="mono-label">HOW IT WORKS</span>
              </div>
              <h2 id="how-heading" className="how__title">
                From light to <span>perception.</span>
              </h2>
            </div>
            <p className="how__lead">
              Six stages turn light into patterned stimulation — plus an illustrative look at
              RP-affected vision beside the 6 × 10 electrode array.
            </p>
          </header>

          <div className="how__body">
            <div className="how__copy">
              {STEPS.map((step, i) => (
                <article
                  key={step.num}
                  className={`how-step ${active === i ? 'is-active' : ''}`}
                  aria-hidden={active !== i}
                >
                  <div className="how-step__meta">
                    <span className="how-step__num">{step.num}</span>
                    <span className="how-step__rule" />
                    <span className="how-step__tag">{step.tag}</span>
                  </div>
                  <h3 className="how-step__title">{step.title}</h3>
                  <p className="how-step__copy">{step.copy}</p>
                  <p className="how-step__note mono-label">{step.note}</p>
                </article>
              ))}
            </div>

            <div className="how__stage">
              <div className="how__model" aria-hidden="true">
                <span className="how__model-tag">
                  <span className="how__model-dot" />
                  <span className="mono-label">ARGUS II · EPIRETINAL PROSTHESIS</span>
                </span>
              </div>
              <div className="how__frame">
                <div className="how__visuals">
                  {STEPS.map((step, i) => (
                    <div key={step.num} className={`how__visual ${active === i ? 'is-active' : ''}`}>
                      <StepVisual index={i} />
                    </div>
                  ))}
                </div>
                <div className="how__frame-meta">
                  <span className="mono-label">ARGUS II · SYSTEM FLOW</span>
                  <span className="how__frame-count">
                    <span>{STEPS[active].num}</span> / {String(STEPS.length).padStart(2, '0')}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <nav className="how__tabs" aria-label="How It Works stages">
            {STEPS.map((step, i) => (
              <button
                key={step.num}
                type="button"
                className={`how-tab ${active === i ? 'is-active' : ''} ${active > i ? 'is-past' : ''}`}
                onClick={() => jump(i)}
                aria-current={active === i ? 'step' : undefined}
                aria-label={`${step.num} ${step.tag}`}
              >
                <span className="how-tab__bar" aria-hidden="true">
                  <span />
                </span>
                <span className="how-tab__num">{step.num}</span>
                <span className="how-tab__label">{step.tag}</span>
                <span className="how-tab__label how-tab__label--short" aria-hidden="true">
                  {step.short}
                </span>
              </button>
            ))}
          </nav>
        </div>
      </div>
    </section>
  );
}
