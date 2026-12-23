import { motion, useReducedMotion } from 'framer-motion';
import { Camera, Cpu, Grid3X3, History, Layers, Radio } from 'lucide-react';

const EASE = [0.16, 1, 0.3, 1] as const;

/** Deterministic 6 × 10 dot figure — one dot per electrode. */
function ElectrodeFigure() {
  const cols = 10;
  const rows = 6;
  const size = 13;
  const gap = 7;
  const w = cols * size + (cols - 1) * gap;
  const h = rows * size + (rows - 1) * gap;
  const lit = new Set([12, 13, 14, 22, 23, 24, 25, 32, 33, 34, 42, 43, 44, 45, 53, 54]);

  return (
    <div className="array-figure" aria-hidden="true">
      <svg viewBox={`-14 -14 ${w + 28} ${h + 28}`} role="presentation">
        <rect x="-12" y="-12" width={w + 24} height={h + 24} rx="18" fill="rgba(37,99,235,0.045)" stroke="rgba(15,38,64,0.12)" />
        {Array.from({ length: rows * cols }, (_, i) => {
          const c = i % cols;
          const r = Math.floor(i / cols);
          const on = lit.has(i);
          return (
            <g key={i}>
              {on && (
                <circle
                  cx={c * (size + gap) + size / 2}
                  cy={r * (size + gap) + size / 2}
                  r={size * 0.72}
                  fill="#2563EB"
                  opacity="0.16"
                  className="array-figure__halo"
                  style={{ animationDelay: `${-((c * 0.16 + r * 0.22) % 2).toFixed(2)}s` }}
                />
              )}
              <circle
                cx={c * (size + gap) + size / 2}
                cy={r * (size + gap) + size / 2}
                r={size / 2}
                fill={on ? '#2563EB' : '#dbe4ef'}
                stroke={on ? '#1d4ed8' : '#8fa2b8'}
                strokeOpacity={on ? 0.85 : 0.32}
                strokeWidth="1"
              />
            </g>
          );
        })}
      </svg>
      <span className="array-figure__caption mono-label">6 × 10 GRID · ONE DOT = ONE ELECTRODE</span>
    </div>
  );
}

/** Side-view schematic of epiretinal placement — the array sits on the retinal surface. */
function PlacementFigure() {
  return (
    <div className="placement-figure" aria-hidden="true">
      <svg viewBox="0 0 560 176" role="presentation">
        <defs>
          <radialGradient id="placement-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#2563EB" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* incoming light */}
        <g fill="none" stroke="#2563EB" strokeOpacity="0.34" strokeWidth="1" strokeDasharray="2 6" className="placement-figure__rays">
          <path d="M16 60 L94 82" />
          <path d="M16 94 L90 94" />
          <path d="M16 128 L94 106" />
        </g>

        {/* globe */}
        <circle cx="170" cy="94" r="64" fill="rgba(37,99,235,0.035)" stroke="#5f7189" strokeOpacity="0.62" strokeWidth="1.3" />
        {/* cornea */}
        <path d="M114 66 C 88 74, 88 114, 114 122" fill="rgba(37,99,235,0.06)" stroke="#0f1c2e" strokeOpacity="0.38" strokeWidth="1.3" />
        {/* lens */}
        <ellipse cx="122" cy="94" rx="11" ry="27" fill="rgba(37,99,235,0.09)" stroke="#0f1c2e" strokeOpacity="0.4" strokeWidth="1.2" />
        {/* inner retinal surface */}
        <path d="M198 46.5 A 54 54 0 0 1 198 141.5" fill="none" stroke="#0d9488" strokeOpacity="0.72" strokeWidth="2.2" strokeLinecap="round" />
        <circle cx="212" cy="94" r="34" fill="url(#placement-glow)" />
        {/* optic nerve */}
        <path d="M226 112 C 254 120, 274 130, 310 136" fill="none" stroke="#5f7189" strokeOpacity="0.68" strokeWidth="6.5" strokeLinecap="round" />
        <path d="M226 112 C 254 120, 274 130, 310 136" fill="none" stroke="#f7f9fc" strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />

        {/* electrode array resting on the retinal surface */}
        <g transform="rotate(8 207 94)">
          <rect x="202" y="76" width="9" height="36" rx="3" fill="#0f1c2e" stroke="#2563EB" strokeWidth="1.4" />
          {Array.from({ length: 6 }, (_, i) => (
            <circle key={i} cx="206.5" cy={80.5 + i * 5.5} r="1.5" fill="#93c5fd" />
          ))}
        </g>
        {/* retinal tack fixation */}
        <path d="M212 94 L 218 94" stroke="#0f1c2e" strokeOpacity="0.85" strokeWidth="2" strokeLinecap="round" />

        {/* leaders */}
        <g fill="none" stroke="#5f7189" strokeOpacity="0.4" strokeWidth="1" className="placement-figure__leaders">
          <path d="M96 70 L 58 34 L 18 34" />
          <path d="M201 57 L 250 34 L 328 34" />
          <path d="M214 87 L 264 76 L 328 76" />
          <path d="M292 134 L 304 150 L 328 150" />
        </g>

        {/* labels */}
        <g fontFamily='"IBM Plex Mono", monospace' fontSize="10" letterSpacing="1.6" fill="#5f7189" className="placement-figure__labels">
          <text x="18" y="27">CORNEA &amp; LENS</text>
          <text x="334" y="37">RETINA</text>
          <text x="334" y="80" fill="#1d4ed8">ELECTRODE ARRAY</text>
          <text x="334" y="93" fontSize="8.2" fill="#7a8ca3">60 ELECTRODES · 6 × 10 GRID</text>
          <text x="334" y="153">OPTIC NERVE → BRAIN</text>
        </g>
      </svg>
      <span className="array-figure__caption mono-label">
        EPIRETINAL PLACEMENT · ARRAY ON THE RETINAL SURFACE
      </span>
    </div>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="spec-row">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export function Specifications() {
  const reduced = useReducedMotion();
  const reveal = (delay = 0) => ({
    initial: reduced ? false : { opacity: 0, y: 30 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: '-60px' },
    transition: { duration: 0.85, delay, ease: EASE },
  });

  return (
    <section id="specs" className="specs" aria-labelledby="specs-heading">
      <div className="specs__bg" aria-hidden="true" />
      <div className="specs__inner container">
        <header className="specs__header">
          <motion.div className="specs__header-copy" {...reveal(0)}>
            <div className="section-kicker">
              <span className="section-kicker__line" />
              <span className="mono-label">SPECIFICATIONS</span>
            </div>
            <h2 id="specs-heading" className="specs__title">
              The system, <span>by design.</span>
            </h2>
            <p className="specs__lead">
              Publicly documented characteristics of the Argus II Retinal Prosthesis System,
              gathered as an educational reference.
            </p>
          </motion.div>
          <div className="specs__model" aria-hidden="true">
            <span className="specs__model-tag">
              <span className="specs__model-dot" />
              <span className="mono-label">ARGUS II · SYSTEM OVERVIEW</span>
            </span>
          </div>
        </header>

        <div className="specs__grid">
          {/* 01 — Retinal electrode array */}
          <motion.article className="spec-card spec-card--array" {...reveal(0)}>
            <div className="spec-card__head">
              <span className="spec-card__index">01</span>
              <span className="spec-card__category">
                <Grid3X3 size={14} strokeWidth={1.6} />
                RETINAL ELECTRODE ARRAY
              </span>
            </div>
            <div className="spec-card__array-body">
              <div className="spec-card__stat">
                <span className="spec-card__big">60</span>
                <span className="spec-card__unit">
                  electrodes
                  <br />
                  on a 6 × 10 grid
                </span>
              </div>
              <ElectrodeFigure />
            </div>
            <p className="spec-card__copy">
              A 6 × 10 grid of 60 electrodes rests on the surface of the retina. Each electrode
              measures 200 µm in diameter and is stimulated in patterns that correspond to the
              captured scene.
            </p>
            <PlacementFigure />
            <dl className="spec-card__rows">
              <SpecRow label="Array" value="6 × 10 grid · 60 electrodes" />
              <SpecRow label="Electrode diameter" value="200 µm" />
              <SpecRow label="Placement" value="Epiretinal — on the retinal surface" />
            </dl>
          </motion.article>

          {/* 02 — External camera system */}
          <motion.article className="spec-card spec-card--camera" {...reveal(0.06)}>
            <div className="spec-card__head">
              <span className="spec-card__index">02</span>
              <span className="spec-card__category">
                <Camera size={14} strokeWidth={1.6} />
                EXTERNAL CAMERA
              </span>
            </div>
            <h3 className="spec-card__title">Glasses-mounted capture.</h3>
            <p className="spec-card__copy">
              A miniature video camera is mounted at the bridge of the eyeglasses, looking out at
              the scene in front of the wearer. The camera sits at the centre of the frame, close
              to the wearer’s own line of sight.
            </p>
            <dl className="spec-card__rows">
              <SpecRow label="Location" value="Bridge of the glasses" />
              <SpecRow label="Role" value="Scene capture" />
              <SpecRow label="Connection" value="Wired to the VPU" />
            </dl>
          </motion.article>

          {/* 03 — Video processing unit */}
          <motion.article className="spec-card spec-card--vpu" {...reveal(0.1)}>
            <div className="spec-card__head">
              <span className="spec-card__index">03</span>
              <span className="spec-card__category">
                <Cpu size={14} strokeWidth={1.6} />
                VIDEO PROCESSING UNIT
              </span>
            </div>
            <h3 className="spec-card__title">Body-worn translation.</h3>
            <p className="spec-card__copy">
              The video processing unit is worn on the body. It receives the camera signal and
              converts the captured scene into patterned stimulation instructions for the implant.
            </p>
            <dl className="spec-card__rows">
              <SpecRow label="Wear" value="Body-worn external unit" />
              <SpecRow label="Function" value="Image → stimulation pattern" />
              <SpecRow label="Link" value="Wired to the glasses" />
            </dl>
          </motion.article>

          {/* 04 — Wireless communication */}
          <motion.article className="spec-card spec-card--wireless" {...reveal(0.04)}>
            <div className="spec-card__head">
              <span className="spec-card__index">04</span>
              <span className="spec-card__category">
                <Radio size={14} strokeWidth={1.6} />
                WIRELESS COMMUNICATION
              </span>
            </div>
            <h3 className="spec-card__title">Telemetry across the skin.</h3>
            <p className="spec-card__copy">
              Stimulation instructions are sent from the external transmitter to the implanted
              receiver coil over a wireless telemetry link. No wire crosses the skin to carry the
              signal.
            </p>
            <div className="wireless-figure" aria-hidden="true">
              <span className="wireless-figure__node">TRANSMITTER</span>
              <span className="wireless-figure__link">
                <i />
                <i />
                <i />
              </span>
              <span className="wireless-figure__node">RECEIVER COIL</span>
            </div>
            <dl className="spec-card__rows">
              <SpecRow label="Link" value="Wireless telemetry" />
              <SpecRow label="Transmitter" value="External (glasses)" />
              <SpecRow label="Receiver" value="Implanted coil" />
            </dl>
          </motion.article>

          {/* 05 — Epiretinal implantation */}
          <motion.article className="spec-card spec-card--implant" {...reveal(0.08)}>
            <div className="spec-card__head">
              <span className="spec-card__index">05</span>
              <span className="spec-card__category">
                <Layers size={14} strokeWidth={1.6} />
                EPIRETINAL IMPLANTATION
              </span>
            </div>
            <h3 className="spec-card__title">On the retinal surface.</h3>
            <p className="spec-card__copy">
              The electrode array is placed on the surface of the retina and secured with a retinal
              tack. A thin ribbon cable connects the array to the implanted receiver coil and
              electronics case, which decode the wireless instructions.
            </p>
            <dl className="spec-card__rows">
              <SpecRow label="Approach" value="Epiretinal prosthesis" />
              <SpecRow label="Fixation" value="Retinal tack" />
              <SpecRow label="Implant" value="Receiver coil · electronics case · 60-electrode array" />
            </dl>
          </motion.article>

          {/* 06 — Status & timeline */}
          <motion.article className="spec-card spec-card--timeline" {...reveal(0.12)}>
            <div className="spec-card__head">
              <span className="spec-card__index">06</span>
              <span className="spec-card__category">
                <History size={14} strokeWidth={1.6} />
                HISTORY &amp; STATUS
              </span>
            </div>
            <h3 className="spec-card__title">A landmark system, now retired.</h3>
            <ol className="timeline">
              <li>
                <span className="timeline__year">2011</span>
                <span className="timeline__text">European approval — March 2011</span>
              </li>
              <li>
                <span className="timeline__year">2013</span>
                <span className="timeline__text">FDA humanitarian device exemption — February 2013</span>
              </li>
              <li>
                <span className="timeline__year">2020</span>
                <span className="timeline__text">Production and support discontinued</span>
              </li>
            </ol>
            <p className="spec-card__copy spec-card__copy--small">
              Argus II was intended for people with severe retinitis pigmentosa. This exhibit is an
              independent educational reference and does not describe a currently available
              treatment.
            </p>
          </motion.article>
        </div>

        <p className="specs__note mono-label">
          FIGURES REFLECT PUBLICLY DOCUMENTED CHARACTERISTICS · EDUCATIONAL REFERENCE ONLY
        </p>
      </div>
    </section>
  );
}
