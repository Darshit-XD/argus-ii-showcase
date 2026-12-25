import { Fragment } from 'react';

const MONO = '"IBM Plex Mono", monospace';

/* ------------------------------------------------------------------ */
/*  01 — IMAGE CAPTURE                                                 */
/* ------------------------------------------------------------------ */

function CaptureVisual() {
  const ticks = Array.from({ length: 36 }, (_, i) => {
    const a = (i / 36) * Math.PI * 2;
    const r1 = i % 3 === 0 ? 113 : 116;
    return {
      x1: 168 + Math.cos(a) * r1,
      y1: 200 + Math.sin(a) * r1,
      x2: 168 + Math.cos(a) * 121,
      y2: 200 + Math.sin(a) * 121,
      key: i,
    };
  });

  const sampledDots = Array.from({ length: 60 }, (_, i) => {
    const c = i % 10;
    const r = Math.floor(i / 10);
    const x = 364 + c * 21.2;
    const y = 132 + r * 28.4;
    const lum = 0.16 + 0.5 * Math.abs(Math.sin(c * 0.7 + r * 0.9));
    return { x, y, lum, key: i };
  });

  const apertureAngles = Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2);

  return (
    <svg className="step-visual" viewBox="0 0 640 400" role="img" aria-label="Diagram of a camera lens capturing a scene onto a sampling grid">
      <defs>
        <radialGradient id="cap-lens" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.55" />
          <stop offset="0.42" stopColor="#2b5f8e" stopOpacity="0.22" />
          <stop offset="1" stopColor="#0B111A" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cap-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#13283f" />
          <stop offset="0.55" stopColor="#2d5677" />
          <stop offset="1" stopColor="#0c141e" />
        </linearGradient>
        <linearGradient id="cap-scan" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0" />
          <stop offset="0.5" stopColor="#8fd3ff" stopOpacity="0.38" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </linearGradient>
        <clipPath id="cap-clip">
          <rect x="342" y="98" width="236" height="204" rx="18" />
        </clipPath>
      </defs>

      {/* quiet starfield / grid */}
      <g opacity="0.45">
        <path d="M0 100 H640 M0 300 H640 M120 0 V400 M520 0 V400" stroke="#7a90a8" strokeOpacity="0.055" />
        {Array.from({ length: 18 }, (_, i) => (
          <circle key={i} cx={36 + ((i * 97) % 580)} cy={44 + ((i * 53) % 310)} r={i % 4 === 0 ? 1.4 : 0.9} fill="#C7D0D8" opacity="0.35" />
        ))}
      </g>

      {/* lens assembly */}
      <g>
        <circle cx="168" cy="200" r="132" fill="url(#cap-lens)" />
        <circle cx="168" cy="200" r="108" fill="none" stroke="#7a90a8" strokeOpacity="0.28" strokeWidth="1.2" />
        <g transform="translate(168 200)">
          <g className="vis-spin">
            <circle r="95" fill="none" stroke="#2563EB" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="2 9" strokeLinecap="round" />
            <circle r="62" fill="none" stroke="#7a90a8" strokeOpacity="0.3" strokeWidth="1" strokeDasharray="22 14" />
          </g>
        </g>
        {ticks.map(({ key, ...t }) => (
          <line key={key} {...t} stroke="#7a90a8" strokeOpacity="0.32" strokeWidth="1" />
        ))}
        <circle cx="168" cy="200" r="77" fill="#0A1522" fillOpacity="0.72" stroke="#7a90a8" strokeOpacity="0.34" strokeWidth="1.2" />
        <circle cx="168" cy="200" r="56" fill="#0B1520" stroke="#7a90a8" strokeOpacity="0.2" />
        {apertureAngles.map((a, i) => {
          const x1 = 168 + Math.cos(a) * 56;
          const y1 = 200 + Math.sin(a) * 56;
          const a2 = a + 1.05;
          const x2 = 168 + Math.cos(a2) * 29;
          const y2 = 200 + Math.sin(a2) * 29;
          return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2563EB" strokeOpacity={0.22 + i * 0.05} strokeWidth="1.2" />;
        })}
        <circle cx="168" cy="200" r="24" fill="#0B111A" stroke="#60A5FA" strokeOpacity="0.6" strokeWidth="1.4" />
        <circle cx="168" cy="200" r="11" fill="#2563EB" fillOpacity="0.9" className="vis-soft-pulse" />
        <circle cx="161" cy="193" r="4" fill="#F4F7FA" opacity="0.85" />
        <circle cx="276" cy="176" r="2.6" fill="#60A5FA" opacity="0.8" />
      </g>

      {/* optical path */}
      <path d="M283 196 C 304 170, 320 150, 342 150" fill="none" stroke="#2563EB" strokeOpacity="0.55" strokeWidth="1.3" className="vis-flow" />
      <path d="M283 204 C 304 230, 320 250, 342 250" fill="none" stroke="#2563EB" strokeOpacity="0.35" strokeWidth="1.1" className="vis-flow" style={{ animationDelay: '-0.6s' }} />

      {/* captured frame */}
      <g>
        <rect x="342" y="98" width="236" height="204" rx="18" fill="#0B131D" stroke="#7a90a8" strokeOpacity="0.28" strokeWidth="1.2" />
        <g clipPath="url(#cap-clip)">
          <rect x="342" y="98" width="236" height="204" fill="url(#cap-sky)" />
          <circle cx="506" cy="146" r="21" fill="#D6E7F5" opacity="0.82" />
          <circle cx="506" cy="146" r="34" fill="#D6E7F5" opacity="0.08" />
          {/* skyline */}
          <rect x="352" y="190" width="30" height="112" fill="#0D1925" />
          <rect x="388" y="166" width="38" height="136" fill="#122232" />
          <rect x="432" y="204" width="28" height="98" fill="#0E1B28" />
          <rect x="466" y="176" width="44" height="126" fill="#152b3f" />
          <rect x="516" y="196" width="34" height="106" fill="#0D1925" />
          <rect x="554" y="180" width="28" height="122" fill="#122232" />
          {/* lit windows */}
          {Array.from({ length: 22 }, (_, i) => (
            <rect key={i} x={396 + ((i * 37) % 174)} y={184 + ((i * 29) % 76)} width="4" height="6" fill="#60A5FA" opacity={0.25 + ((i * 13) % 7) * 0.07} />
          ))}
          {/* street perspective */}
          <path d="M310 302 L430 302 L478 230 L512 230 L584 302 Z" fill="#091019" opacity="0.85" />
          <path d="M446 302 L474 232" stroke="#7a90a8" strokeOpacity="0.35" strokeWidth="1.4" strokeDasharray="10 12" />
          <path d="M492 302 L486 232" stroke="#7a90a8" strokeOpacity="0.2" strokeWidth="1.2" />
          {/* sampling grid */}
          {sampledDots.map((d) => (
            <circle key={d.key} cx={d.x} cy={d.y} r="2.3" fill="#F4F7FA" opacity={0.22 + d.lum * 0.55} />
          ))}
          {/* scan line */}
          <rect x="342" y="118" width="236" height="44" fill="url(#cap-scan)" className="vis-scan" />
        </g>
        {/* viewfinder corners */}
        <g fill="none" stroke="#60A5FA" strokeWidth="2" strokeLinecap="round" opacity="0.9">
          <path d="M322 124 V104 a6 6 0 0 1 6 -6 h20" />
          <path d="M594 98 h20 a6 6 0 0 1 6 6 v20" />
          <path d="M620 278 v20 a6 6 0 0 1 -6 6 h-20" />
          <path d="M322 278 v20 a6 6 0 0 0 6 6 h20" />
        </g>
        <text x="342" y="86" fill="#445b75" fillOpacity="0.85" fontFamily={MONO} fontSize="10" letterSpacing="2">
          CAPTURED FRAME · 6 × 10 SAMPLING
        </text>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  02 — IMAGE PROCESSING                                              */
/* ------------------------------------------------------------------ */

function ProcessingVisual() {
  const dotValues = Array.from({ length: 60 }, (_, i) => {
    const c = i % 10;
    const r = Math.floor(i / 10);
    const v = 0.2 + 0.55 * Math.pow(Math.abs(Math.sin(c * 0.62 + r * 0.84 + 0.4)), 1.3);
    return { x: 62 + c * 14.6, y: 158 + r * 15.8, v, key: i };
  });

  const bars = [26, 62, 20, 92, 44, 72, 30, 108, 58, 38, 82, 24];

  const traces = [
    'M 218 168 C 250 168 246 164 274 164',
    'M 218 184 C 250 184 248 182 274 182',
    'M 218 200 H 274',
    'M 218 216 C 250 216 248 218 274 218',
    'M 218 232 C 250 232 246 236 274 236',
    'M 218 246 C 248 246 250 252 274 252',
  ];

  return (
    <svg className="step-visual" viewBox="0 0 640 400" role="img" aria-label="Diagram of captured image being translated by the video processing unit into a pulse pattern">
      <defs>
        <linearGradient id="proc-bar" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#2c74b8" stopOpacity="0.25" />
          <stop offset="0.55" stopColor="#2563eb" stopOpacity="0.85" />
          <stop offset="1" stopColor="#d6efff" />
        </linearGradient>
        <radialGradient id="proc-chip" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.28" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g opacity="0.5">
        <path d="M0 104 H640 M0 296 H640" stroke="#7a90a8" strokeOpacity="0.06" />
      </g>

      {/* input image sample */}
      <g>
        <text x="56" y="118" fill="#445b75" fillOpacity="0.85" fontFamily={MONO} fontSize="10" letterSpacing="2">
          CAPTURED SCENE
        </text>
        <rect x="44" y="132" width="176" height="132" rx="14" fill="#0C141E" stroke="#7a90a8" strokeOpacity="0.2" />
        {dotValues.map((d) => (
          <circle key={d.key} cx={d.x} cy={d.y} r="4.2" fill="#60A5FA" opacity={d.v} />
        ))}
      </g>

      {/* traces into the processor */}
      {traces.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="#2563EB" strokeOpacity="0.42" strokeWidth="1.2" className="vis-flow" style={{ animationDelay: `${-i * 0.18}s` }} />
      ))}

      {/* processor core */}
      <g>
        <circle cx="330" cy="204" r="88" fill="url(#proc-chip)" />
        {Array.from({ length: 7 }, (_, i) => (
          <Fragment key={i}>
            <line x1="287" y1={172 + i * 10.6} x2="277" y2={172 + i * 10.6} stroke="#7a90a8" strokeOpacity="0.4" />
            <line x1="373" y1={172 + i * 10.6} x2="383" y2={172 + i * 10.6} stroke="#7a90a8" strokeOpacity="0.4" />
          </Fragment>
        ))}
        <rect x="287" y="160" width="86" height="88" rx="18" fill="#101A26" stroke="#7a90a8" strokeOpacity="0.36" strokeWidth="1.3" />
        <rect x="301" y="174" width="58" height="60" rx="10" fill="#0A121C" stroke="#2563EB" strokeOpacity="0.45" strokeWidth="1.1" />
        <text x="330" y="199" textAnchor="middle" fill="#F4F7FA" fontFamily={MONO} fontSize="14" fontWeight="500" letterSpacing="2">
          VPU
        </text>
        <text x="330" y="216" textAnchor="middle" fill="#d8e7f7" fillOpacity="0.72" fontFamily={MONO} fontSize="8.5" letterSpacing="1.6">
          TRANSLATE
        </text>
        <circle cx="330" cy="266" r="2.6" fill="#2563EB" className="vis-soft-pulse" />
      </g>

      {/* output traces */}
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M 383 ${186 + i * 17} C 405 ${186 + i * 17}, 406 ${200 + i * 10}, 428 ${200 + i * 10}`}
          fill="none"
          stroke="#2563EB"
          strokeOpacity="0.5"
          strokeWidth="1.2"
          className="vis-flow"
          style={{ animationDirection: 'reverse', animationDelay: `${-i * 0.22}s` }}
        />
      ))}

      {/* output pulse pattern */}
      <g>
        <text x="436" y="118" fill="#445b75" fillOpacity="0.85" fontFamily={MONO} fontSize="10" letterSpacing="2">
          STIMULATION PATTERN
        </text>
        <rect x="430" y="132" width="166" height="164" rx="14" fill="#0C141E" stroke="#7a90a8" strokeOpacity="0.2" />
        <line x1="446" y1="278" x2="584" y2="278" stroke="#7a90a8" strokeOpacity="0.22" />
        {[0, 1, 2].map((i) => (
          <line key={i} x1="446" y1={278 - (i + 1) * 36} x2="584" y2={278 - (i + 1) * 36} stroke="#7a90a8" strokeOpacity="0.07" strokeDasharray="2 5" />
        ))}
        {bars.map((h, i) => {
          const x = 450 + i * 11.2;
          return (
            <rect
              key={i}
              x={x}
              y={278 - h}
              width="5.2"
              height={h}
              rx="2.6"
              fill="url(#proc-bar)"
              className="vis-bar"
              style={{ transformOrigin: `${x + 2.6}px 278px`, animationDelay: `${-i * 0.17}s` }}
            />
          );
        })}
        {/* micro pulse squares */}
        {Array.from({ length: 12 }, (_, i) => (
          <rect key={i} x={450 + i * 11.2} y="290" width="5.2" height="3" rx="1.2" fill="#2563EB" opacity={i % 4 === 0 ? 0.8 : 0.16} className={i % 4 === 0 ? 'vis-soft-pulse' : undefined} style={{ animationDelay: `${-i * 0.15}s` }} />
        ))}
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  03 — SIGNAL TRANSMISSION                                           */
/* ------------------------------------------------------------------ */

function TelemetryVisual() {
  const coilRings = [
    { rx: 25, ry: 92, color: '#D4AD6A', opacity: 0.9 },
    { rx: 19, ry: 84, color: '#B27A45', opacity: 0.85 },
    { rx: 13, ry: 76, color: '#D4AD6A', opacity: 0.8 },
    { rx: 7, ry: 69, color: '#2563EB', opacity: 0.55 },
  ];
  const arcs = [
    'M 208 158 Q 320 68 432 158',
    'M 208 200 Q 320 142 432 200',
    'M 208 242 Q 320 330 432 242',
  ];

  return (
    <svg className="step-visual" viewBox="0 0 640 400" role="img" aria-label="Diagram of wireless telemetry between an external transmitter coil and an implanted receiver coil">
      <defs>
        <radialGradient id="tel-field" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.28" />
          <stop offset="0.55" stopColor="#2563eb" stopOpacity="0.08" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="tel-puck" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0d151f" />
          <stop offset="0.5" stopColor="#1d2a39" />
          <stop offset="1" stopColor="#0a1119" />
        </linearGradient>
      </defs>

      <ellipse cx="320" cy="200" rx="170" ry="142" fill="url(#tel-field)" className="vis-soft-pulse" />

      {/* transmitter coil: seen edge-on, facing the receiver */}
      <g>
        <ellipse cx="168" cy="200" rx="36" ry="110" fill="url(#tel-puck)" stroke="#7a90a8" strokeOpacity="0.36" strokeWidth="1.3" />
        <ellipse cx="172" cy="200" rx="30" ry="101" fill="none" stroke="#7a90a8" strokeOpacity="0.16" />
        {coilRings.map((c, i) => (
          <ellipse key={i} cx={172 + i * 3.4} cy="200" rx={c.rx * 0.55} ry={c.ry} fill="none" stroke={c.color} strokeOpacity={c.opacity} strokeWidth={i === 3 ? 2 : 1.6} />
        ))}
        <ellipse cx="184" cy="200" rx="7" ry="58" fill="#0C141E" stroke="#7a90a8" strokeOpacity="0.32" />
        <circle cx="185" cy="200" r="3.4" fill="#2563EB" className="vis-soft-pulse" />
        {/* mounting tab */}
        <rect x="154" y="78" width="28" height="16" rx="5" fill="#141E2A" stroke="#7a90a8" strokeOpacity="0.25" />
        <rect x="154" y="306" width="28" height="16" rx="5" fill="#141E2A" stroke="#7a90a8" strokeOpacity="0.25" />
        <text x="168" y="354" textAnchor="middle" fill="#445b75" fillOpacity="0.88" fontFamily={MONO} fontSize="10.5" letterSpacing="2.4">
          TRANSMITTER
        </text>
        <text x="168" y="372" textAnchor="middle" fill="#5f7189" fillOpacity="0.8" fontFamily={MONO} fontSize="8.5" letterSpacing="1.8">
          EXTERNAL · GLASSES
        </text>
      </g>

      {/* receiver coil */}
      <g>
        <ellipse cx="472" cy="200" rx="36" ry="110" fill="url(#tel-puck)" stroke="#7a90a8" strokeOpacity="0.36" strokeWidth="1.3" />
        <ellipse cx="468" cy="200" rx="30" ry="101" fill="none" stroke="#7a90a8" strokeOpacity="0.16" />
        {coilRings.map((c, i) => (
          <ellipse key={i} cx={468 - i * 3.4} cy="200" rx={c.rx * 0.55} ry={c.ry} fill="none" stroke={c.color} strokeOpacity={c.opacity} strokeWidth={i === 3 ? 2 : 1.6} />
        ))}
        <ellipse cx="456" cy="200" rx="7" ry="58" fill="#0C141E" stroke="#7a90a8" strokeOpacity="0.32" />
        <circle cx="455" cy="200" r="3.4" fill="#2563EB" className="vis-soft-pulse" style={{ animationDelay: '-0.8s' }} />
        <rect x="458" y="78" width="28" height="16" rx="5" fill="#141E2A" stroke="#7a90a8" strokeOpacity="0.25" />
        <rect x="458" y="306" width="28" height="16" rx="5" fill="#141E2A" stroke="#7a90a8" strokeOpacity="0.25" />
        <text x="472" y="354" textAnchor="middle" fill="#445b75" fillOpacity="0.88" fontFamily={MONO} fontSize="10.5" letterSpacing="2.4">
          RECEIVER
        </text>
        <text x="472" y="372" textAnchor="middle" fill="#5f7189" fillOpacity="0.8" fontFamily={MONO} fontSize="8.5" letterSpacing="1.8">
          IMPLANTED · EPIRETINAL
        </text>
      </g>

      {/* inductive telemetry arcs */}
      {arcs.map((d, i) => (
        <g key={i}>
          <path d={d} fill="none" stroke="#2563EB" strokeOpacity="0.2" strokeWidth="1.1" />
          <path
            d={d}
            fill="none"
            stroke="#60A5FA"
            strokeOpacity="0.9"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeDasharray="2 16 34 16"
            className="vis-dash"
            style={{ animationDelay: `${-i * 0.55}s`, animationDuration: `${2.2 + i * 0.35}s` }}
          />
          <circle r="3.2" fill="#D6EFFF" className="vis-orbit-dot">
            <animateMotion dur={`${2.6 + i * 0.5}s`} begin={`${i * 0.55}s`} repeatCount="indefinite" path={d} />
          </circle>
        </g>
      ))}

      {/* wireless glyph */}
      <g transform="translate(320 96)" fill="none" stroke="#7a90a8" strokeOpacity="0.42" strokeWidth="1.4" strokeLinecap="round">
        <path d="M-12 -5 A 16 16 0 0 1 12 -5" />
        <path d="M-7 1 A 9 9 0 0 1 7 1" />
        <circle cx="0" cy="7" r="1.8" fill="#2563EB" stroke="none" className="vis-soft-pulse" />
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  04 — RETINAL STIMULATION                                           */
/* ------------------------------------------------------------------ */

function StimulationVisual() {
  const cols = 10;
  const rows = 6;
  const stepX = 31.5;
  const stepY = 29.5;
  const startX = 320 - ((cols - 1) / 2) * stepX;
  const startY = 200 - ((rows - 1) / 2) * stepY;

  const contacts = Array.from({ length: cols * rows }, (_, i) => {
    const c = i % cols;
    const r = Math.floor(i / cols);
    const wave = 0.5 + 0.5 * Math.sin(c * 0.72 + r * 0.48);
    return {
      x: startX + c * stepX,
      y: startY + r * stepY,
      delay: ((c * 0.13 + r * 0.21) % 1.4) - 1.4 + wave * 0.25,
      key: i,
    };
  });

  return (
    <svg className="step-visual" viewBox="0 0 640 400" role="img" aria-label="Diagram of a 6 by 10 epiretinal electrode array with patterned electrical pulses">
      <defs>
        <radialGradient id="stim-field" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.2" />
          <stop offset="0.7" stopColor="#2563eb" stopOpacity="0.04" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="stim-film" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#1c150f" />
          <stop offset="0.5" stopColor="#241a12" />
          <stop offset="1" stopColor="#140f0c" />
        </linearGradient>
        <linearGradient id="stim-ribbon" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5b3c22" stopOpacity="0.2" />
          <stop offset="1" stopColor="#D4AD6A" stopOpacity="0.95" />
        </linearGradient>
      </defs>

      {/* retinal curvature hint */}
      <g fill="none" stroke="#7a90a8" opacity="0.5">
        <path d="M 40 372 C 120 250 240 160 420 124 C 500 108 580 108 640 118" strokeOpacity="0.11" strokeWidth="1.2" />
        <path d="M 20 396 C 110 270 236 184 420 150 C 510 134 590 136 640 146" strokeOpacity="0.07" strokeWidth="1" />
        <path d="M -30 340 C 80 200 220 104 410 66 C 510 48 590 48 660 58" strokeOpacity="0.06" strokeWidth="1" />
      </g>
      <ellipse cx="320" cy="200" rx="300" ry="180" fill="url(#stim-field)" className="vis-soft-pulse" />

      {/* incoming ribbon cable */}
      <path d="M 12 200 H 128" stroke="#1a120c" strokeWidth="12" strokeLinecap="round" />
      <path d="M 12 200 H 128" stroke="url(#stim-ribbon)" strokeWidth="2" />
      <path d="M 30 200 H 128" stroke="#2563EB" strokeWidth="1.8" strokeDasharray="3 12" strokeLinecap="round" className="vis-dash" />
      <rect x="116" y="180" width="22" height="40" rx="6" fill="#0d141c" stroke="#7a90a8" strokeOpacity="0.3" />

      {/* amber carrier film */}
      <rect x="134" y="80" width="372" height="240" rx="52" fill="#0d1219" stroke="#7a90a8" strokeOpacity="0.22" />
      <rect x="140" y="86" width="360" height="228" rx="47" fill="url(#stim-film)" stroke="#D4AD6A" strokeOpacity="0.34" strokeWidth="1.2" />
      <rect x="152" y="98" width="336" height="204" rx="38" fill="none" stroke="#D4AD6A" strokeOpacity="0.12" />

      {/* micro traces */}
      {contacts.map((p, i) => {
        const up = p.y < 200;
        return (
          <path
            key={`t${i}`}
            d={`M ${p.x} ${p.y + (up ? -11 : 11)} L ${p.x} ${p.y + (up ? -32 : 32)}`}
            stroke="#D4AD6A"
            strokeOpacity="0.16"
            strokeWidth="1"
            strokeLinecap="round"
          />
        );
      })}

      {/* 60 electrode contacts */}
      {contacts.map((p) => (
        <g key={p.key} className="vis-elec" style={{ ['--d' as string]: `${p.delay.toFixed(2)}s` }}>
          <circle cx={p.x} cy={p.y} r="15" className="vis-elec-halo" fill="#2563EB" />
          <circle cx={p.x} cy={p.y} r="8.4" fill="#0B1118" stroke="#7a90a8" strokeOpacity="0.5" strokeWidth="1.2" />
          <circle cx={p.x} cy={p.y} r="4.7" className="vis-elec-core" fill="#8a99a8" />
        </g>
      ))}

      {/* annotation ticks */}
      <g stroke="#7a90a8" strokeOpacity="0.34" strokeWidth="1">
        <path d="M134 346 H 506" />
        <path d="M134 340 V 352 M506 340 V 352" />
      </g>
      <text x="320" y="368" textAnchor="middle" fill="#445b75" fillOpacity="0.86" fontFamily={MONO} fontSize="10" letterSpacing="2.4">
        6 × 10 ARRAY · 60 ELECTRODES
      </text>
      <text x="320" y="62" textAnchor="middle" fill="#445b75" fillOpacity="0.78" fontFamily={MONO} fontSize="9.5" letterSpacing="2.2">
        EPIRETINAL SURFACE
      </text>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  05 — VISUAL PERCEPTION                                             */
/* ------------------------------------------------------------------ */

function PerceptionVisual() {
  // 7 x 6 dot field; a subset forms a bright doorway to suggest a meaningful percept
  const doors = new Set(['1,1', '1,2', '1,3', '1,4', '5,1', '5,2', '5,3', '5,4', '1,5', '2,5', '3,5', '4,5', '5,5', '0,5', '6,5']);
  const nodes = Array.from({ length: 42 }, (_, i) => {
    const c = i % 7;
    const r = Math.floor(i / 7);
    const key = `${c},${r}`;
    return {
      x: 435 + c * 23,
      y: 124 + r * 30,
      on: doors.has(key) || (c === 3 && r >= 2 && r <= 4),
      delay: `${-((c * 0.12 + r * 0.18) % 1.6).toFixed(2)}s`,
      key,
    };
  });

  const brainNodes = [
    [252, 162],
    [288, 148],
    [324, 168],
    [228, 204],
    [272, 200],
    [310, 214],
    [352, 200],
    [250, 244],
    [292, 252],
  ];

  return (
    <svg className="step-visual" viewBox="0 0 640 400" role="img" aria-label="Diagram of the optic pathway carrying retinal signals to the brain, interpreted as a perceived pattern of light">
      <defs>
        <radialGradient id="perc-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#2563eb" stopOpacity="0.25" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="perc-node" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#e2f4ff" stopOpacity="1" />
          <stop offset="0.4" stopColor="#2563eb" stopOpacity="0.95" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* eye + optic nerve */}
      <g>
        <circle cx="116" cy="200" r="78" fill="url(#perc-glow)" />
        <path d="M58 200 C 80 162 106 148 132 148 C 158 148 182 164 196 200 C 180 234 156 250 130 250 C 104 250 78 234 58 200 Z" fill="#0d1824" stroke="#7a90a8" strokeOpacity="0.45" strokeWidth="1.4" />
        <circle cx="126" cy="200" r="26" fill="#0A121C" stroke="#2563EB" strokeOpacity="0.65" strokeWidth="1.3" />
        <circle cx="126" cy="200" r="11" fill="#2563EB" fillOpacity="0.8" className="vis-soft-pulse" />
        <circle cx="120" cy="193" r="3.6" fill="#F4F7FA" opacity="0.85" />
        {/* optic nerve bundle */}
        <path d="M152 200 C 185 200 200 190 236 184" fill="none" stroke="#7a90a8" strokeOpacity="0.3" strokeWidth="7" strokeLinecap="round" />
        <path d="M152 200 C 185 200 200 190 236 184" fill="none" stroke="#2563EB" strokeOpacity="0.85" strokeWidth="1.6" strokeDasharray="5 10" className="vis-flow" />
        <text x="116" y="300" textAnchor="middle" fill="#445b75" fillOpacity="0.86" fontFamily={MONO} fontSize="9.5" letterSpacing="2">
          RETINAL SIGNAL
        </text>
      </g>

      {/* stylised brain / visual processing network */}
      <g>
        <path
          d="M 250 126 C 208 112 172 142 180 180 C 160 200 162 244 196 256 C 198 294 244 312 282 292 C 304 314 348 310 366 284 C 402 288 428 256 416 222 C 430 190 408 152 372 152 C 356 124 312 112 286 132 C 274 124 262 122 250 126 Z"
          fill="#0d1722"
          fillOpacity="0.78"
          stroke="#7a90a8"
          strokeOpacity="0.34"
          strokeWidth="1.4"
        />
        <path d="M 292 132 C 282 170 284 230 282 292 M 250 126 C 240 168 244 232 282 292 M 366 152 C 340 176 334 226 366 284" fill="none" stroke="#7a90a8" strokeOpacity="0.18" strokeWidth="1.2" />
        <path d="M 180 180 C 200 190 218 188 232 178 M 196 256 C 214 250 226 238 230 226 M 372 152 C 354 164 342 158 332 150 M 416 222 C 394 220 382 212 376 202" fill="none" stroke="#7a90a8" strokeOpacity="0.16" strokeWidth="1.1" />
        {/* network lines */}
        {brainNodes.map(([x1, y1], i) =>
          brainNodes.slice(i + 1).map(([x2, y2], j) => {
            const d = Math.hypot(x1 - x2, y1 - y2);
            if (d > 82) return null;
            return <line key={`${i}-${j}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#2563EB" strokeOpacity="0.22" strokeWidth="0.9" />;
          }),
        )}
        {brainNodes.map(([x, y], i) => (
          <g key={i}>
            <circle cx={x} cy={y} r="11" fill="url(#perc-node)" className="vis-node" style={{ ['--d' as string]: `${-i * 0.22}s` }} />
            <circle cx={x} cy={y} r="2.6" fill="#D6EFFF" className="vis-node" style={{ ['--d' as string]: `${-i * 0.22}s` }} />
          </g>
        ))}
        <text x="294" y="330" textAnchor="middle" fill="#445b75" fillOpacity="0.86" fontFamily={MONO} fontSize="9.5" letterSpacing="2">
          BRAIN INTERPRETS
        </text>
      </g>

      {/* link to perception */}
      <path d="M 398 232 C 402 244 400 256 418 262" fill="none" stroke="#2563EB" strokeOpacity="0.6" strokeWidth="1.3" className="vis-flow" />
      <circle cx="400" cy="232" r="2.4" fill="#2563EB" />

      {/* perceived phosphene pattern */}
      <g>
        <rect x="408" y="92" width="206" height="236" rx="24" fill="#0A111A" stroke="#7a90a8" strokeOpacity="0.22" />
        <rect x="408" y="92" width="206" height="236" rx="24" fill="url(#perc-glow)" opacity="0.5" />
        {nodes.map((n) =>
          n.on ? (
            <g key={n.key} className="vis-node" style={{ ['--d' as string]: n.delay }}>
              <circle cx={n.x} cy={n.y} r="15" fill="url(#perc-node)" />
              <circle cx={n.x} cy={n.y} r="4.4" fill="#BFE6FF" />
            </g>
          ) : (
            <circle key={n.key} cx={n.x} cy={n.y} r="2.6" fill="#C7D0D8" opacity="0.16" />
          ),
        )}
        {/* faint door frame outline to make percept legible */}
        <path d="M 474 272 V 176 Q 474 152 497 152 H 543 Q 566 152 566 176 V 272" fill="none" stroke="#60A5FA" strokeOpacity="0.38" strokeWidth="1.3" strokeDasharray="3 7" />
        <path d="M 446 284 H 582" stroke="#60A5FA" strokeOpacity="0.32" strokeWidth="1.3" />
        <text x="511" y="354" textAnchor="middle" fill="#2f4a68" fillOpacity="0.92" fontFamily={MONO} fontSize="10" letterSpacing="2.4">
          PATTERNED PERCEPTION
        </text>
        <text x="511" y="372" textAnchor="middle" fill="#5f7189" fillOpacity="0.84" fontFamily={MONO} fontSize="8.5" letterSpacing="1.8">
          PHOSPHENES OF LIGHT
        </text>
      </g>
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  06 — RP-affected vision before / with Argus II (illustrative)      */
/* ------------------------------------------------------------------ */

const VISION_BUILDINGS = [
  { x: 20, y: 96, w: 38, h: 56, tone: 0.34 },
  { x: 64, y: 70, w: 44, h: 82, tone: 0.24 },
  { x: 114, y: 112, w: 28, h: 40, tone: 0.42 },
  { x: 148, y: 84, w: 46, h: 68, tone: 0.27 },
  { x: 200, y: 120, w: 38, h: 32, tone: 0.44 },
  { x: 244, y: 92, w: 46, h: 60, tone: 0.3 },
];

/** Deterministic luminance of the stylised street scene at (x, y), in 0..1. */
function visionSceneLum(x: number, y: number) {
  if (Math.hypot(x - 252, y - 56) < 25) return 1;
  if (y >= 170) return 0.3;
  if (y >= 152) return 0.44;
  for (const b of VISION_BUILDINGS) {
    if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= 152) {
      const litWindow = (Math.floor((x - b.x) / 9) + Math.floor((y - b.y) / 11)) % 3 === 0;
      return b.tone + (litWindow ? 0.2 : 0);
    }
  }
  return 0.86 - (y / 160) * 0.2;
}

function VisionStreet({ prefix }: { prefix: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${prefix}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#b9d7f6" />
          <stop offset="0.62" stopColor="#e7f2fc" />
          <stop offset="1" stopColor="#f8fbff" />
        </linearGradient>
        <linearGradient id={`${prefix}-ground`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a3b9d1" />
          <stop offset="1" stopColor="#7089a6" />
        </linearGradient>
      </defs>
      <rect width="320" height="220" fill={`url(#${prefix}-sky)`} />
      <circle cx="252" cy="56" r="42" fill="#fff4cf" opacity="0.28" />
      <circle cx="252" cy="56" r="23" fill="#fff7de" />
      {VISION_BUILDINGS.map((b, i) => (
        <g key={i}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={i % 2 ? '#3d5a7b' : '#2f4867'} />
          {Array.from({ length: 6 }, (_, k) => (
            <rect
              key={k}
              x={b.x + 6 + (k % 2) * (b.w - 18)}
              y={b.y + 9 + Math.floor(k / 2) * 13}
              width="6"
              height="7"
              rx="1"
              fill="#ffe6a3"
              opacity={k % 3 === 0 ? 0.85 : 0.32}
            />
          ))}
        </g>
      ))}
      <rect y="152" width="320" height="68" fill={`url(#${prefix}-ground)`} />
      <path d="M0 220 L130 152 L190 152 L320 220 Z" fill="#cddbe9" opacity="0.55" />
      <path d="M132 220 L156 152 M188 220 L164 152" stroke="#f2f7fc" strokeWidth="2" opacity="0.6" />
      <path d="M20 220 L88 152 M300 220 L232 152" stroke="#f2f7fc" strokeWidth="1.4" opacity="0.35" />
    </>
  );
}

/** "Before": a constricted, blurred, low-contrast tunnel of remaining vision. */
function RpVisionScene() {
  return (
    <svg
      className="vision-scene"
      viewBox="0 0 320 220"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Illustrative simulation of RP-affected vision: only a small, blurred, low-contrast central tunnel of a street scene is visible, surrounded by darkness."
    >
      <defs>
        <filter id="rp-blur" x="-15%" y="-15%" width="130%" height="130%">
          <feGaussianBlur stdDeviation="2.6" />
        </filter>
        <radialGradient id="rp-tunnel" gradientUnits="userSpaceOnUse" cx="160" cy="102" r="186">
          <stop offset="0" stopColor="#02060c" stopOpacity="0" />
          <stop offset="0.24" stopColor="#02060c" stopOpacity="0.04" />
          <stop offset="0.4" stopColor="#02060c" stopOpacity="0.52" />
          <stop offset="0.58" stopColor="#02060c" stopOpacity="0.93" />
          <stop offset="0.8" stopColor="#01040a" stopOpacity="1" />
          <stop offset="1" stopColor="#010307" stopOpacity="1" />
        </radialGradient>
        <linearGradient id="rp-haze" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8ea3ba" stopOpacity="0.38" />
          <stop offset="1" stopColor="#0a141f" stopOpacity="0.5" />
        </linearGradient>
      </defs>
      <g filter="url(#rp-blur)" opacity="0.85">
        <VisionStreet prefix="rp" />
      </g>
      <rect width="320" height="220" fill="url(#rp-haze)" opacity="0.55" />
      <rect width="320" height="220" fill="url(#rp-tunnel)" />
      <rect x="0.75" y="0.75" width="318.5" height="218.5" rx="14" fill="none" stroke="#f4f8fc" strokeOpacity="0.1" />
    </svg>
  );
}

interface ClearWindow {
  x: number;
  y: number;
  w: number;
  h: number;
  lit: boolean;
  key: string;
}

/** Same buildings as the "before" scene, with crisp facade, window grid and colour. */
const CLEAR_BUILDINGS = VISION_BUILDINGS.map((b, i) => {
  const facade = i % 3 === 0 ? 'url(#cv-bldg-a)' : i % 3 === 1 ? 'url(#cv-bldg-b)' : 'url(#cv-bldg-c)';
  const cols = b.w >= 44 ? 3 : 2;
  const winW = cols === 3 ? 7.4 : 8;
  const gapX = (b.w - cols * winW) / (cols + 1);
  const rowsN = Math.max(1, Math.floor((b.h - 14) / 14.4));
  const winH = 8.2;
  const windows: ClearWindow[] = [];
  for (let r = 0; r < rowsN; r++) {
    for (let c = 0; c < cols; c++) {
      windows.push({
        x: b.x + gapX + c * (winW + gapX),
        y: b.y + 8 + r * 14.4,
        w: winW,
        h: winH,
        lit: (r * 3 + c * 5 + i * 4) % 5 < 2,
        key: `${i}-${r}-${c}`,
      });
    }
  }
  return { ...b, i, facade, windows };
});

/**
 * "With Argus II": the same street scene, now clear, sharp and vivid — sun,
 * sky, buildings with lit windows and a receding road — with a soft 6 × 10
 * lattice of glowing light points (the electrode layout) pulsing over it.
 */
function ClearVisionScene() {
  const cols = 10;
  const rows = 6;
  const sparks: { x: number; y: number; b: number; key: string; delay: string }[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = 42 + c * 26.2;
      const y = 38 + r * 28.4;
      const lum = visionSceneLum(x, y);
      const b = Math.max(0, Math.min(1, (lum - 0.16) / 0.84));
      sparks.push({
        x,
        y,
        b,
        key: `${r}-${c}`,
        delay: `${(-((r * 0.37 + c * 0.23) % 3.2)).toFixed(2)}s`,
      });
    }
  }

  return (
    <svg
      className="vision-scene vision-scene--clear"
      viewBox="0 0 320 220"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label="Illustrative simulation of clearer vision with Argus II: a bright, sharply defined street scene with a warm sun, blue sky, buildings with lit windows and a receding road, overlaid with a soft lattice of glowing light points."
    >
      <defs>
        <linearGradient id="cv-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#57a6ec" />
          <stop offset="0.46" stopColor="#9ad3fb" />
          <stop offset="0.78" stopColor="#fde9c4" />
          <stop offset="1" stopColor="#fff3d6" />
        </linearGradient>
        <radialGradient id="cv-sun" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#fffef5" />
          <stop offset="0.3" stopColor="#fff1b8" stopOpacity="0.95" />
          <stop offset="0.62" stopColor="#ffd684" stopOpacity="0.38" />
          <stop offset="1" stopColor="#ffd684" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="cv-ground" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d9e5f0" />
          <stop offset="1" stopColor="#b7cbdf" />
        </linearGradient>
        <linearGradient id="cv-road" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#829bb6" />
          <stop offset="1" stopColor="#47617e" />
        </linearGradient>
        <linearGradient id="cv-bldg-a" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7191b2" />
          <stop offset="1" stopColor="#3d5a79" />
        </linearGradient>
        <linearGradient id="cv-bldg-b" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5b7c9c" />
          <stop offset="1" stopColor="#2f4a68" />
        </linearGradient>
        <linearGradient id="cv-bldg-c" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#84a0bc" />
          <stop offset="1" stopColor="#486785" />
        </linearGradient>
        <radialGradient id="cv-spark" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.32" stopColor="#fff3c8" stopOpacity="0.86" />
          <stop offset="0.66" stopColor="#9bd7ff" stopOpacity="0.32" />
          <stop offset="1" stopColor="#2563eb" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* sky, clouds and sun */}
      <rect width="320" height="220" fill="url(#cv-sky)" />
      <g fill="#ffffff">
        <ellipse cx="58" cy="36" rx="34" ry="8" opacity="0.72" />
        <ellipse cx="82" cy="30" rx="20" ry="7" opacity="0.68" />
        <ellipse cx="36" cy="41" rx="18" ry="5.5" opacity="0.6" />
        <ellipse cx="178" cy="24" rx="26" ry="6" opacity="0.56" />
        <ellipse cx="198" cy="20" rx="14" ry="5" opacity="0.5" />
      </g>
      <path
        d="M150 52 q4 -4 8 0 q4 -4 8 0 M170 42 q3 -3 6 0 q3 -3 6 0"
        fill="none"
        stroke="#31506f"
        strokeOpacity="0.5"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="252" cy="52" r="58" fill="url(#cv-sun)" />

      {/* distant skyline peeking between the nearer blocks */}
      <g fill="#b6cde3" opacity="0.8">
        <rect x="118" y="96" width="18" height="56" />
        <rect x="206" y="102" width="22" height="50" />
        <rect x="188" y="112" width="8" height="40" />
      </g>

      {/* crisp buildings */}
      {CLEAR_BUILDINGS.map((b) => (
        <g key={b.i}>
          <rect x={b.x - 1.5} y={b.y - 2.5} width={b.w + 3} height="3.6" rx="1" fill="#2a4564" />
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill={b.facade} />
          {/* sunlit edge (sun sits to the right) */}
          <rect x={b.x + b.w - 2} y={b.y} width="2" height={b.h} fill="#ffe4ad" opacity="0.5" />
          {b.windows.map((w) => (
            <g key={w.key}>
              <rect
                x={w.x}
                y={w.y}
                width={w.w}
                height={w.h}
                rx="1"
                fill={w.lit ? '#ffe08a' : '#a9cdea'}
                opacity={w.lit ? 0.96 : 0.78}
              />
              {w.lit ? (
                <>
                  <rect x={w.x + 1} y={w.y + 1} width={w.w / 2 - 1.2} height={w.h - 4} rx="0.6" fill="#fff6d4" opacity="0.8" />
                  <rect x={w.x} y={w.y + w.h / 2} width={w.w} height="0.9" fill="#c98f2e" opacity="0.4" />
                </>
              ) : (
                <rect x={w.x + 0.8} y={w.y + 0.8} width={w.w - 1.6} height="1.6" rx="0.5" fill="#e3f1fc" opacity="0.55" />
              )}
            </g>
          ))}
          {/* ground floor: lit shopfront or doorway */}
          {b.i % 2 === 0 ? (
            <g>
              <rect x={b.x + 4} y={b.y + b.h - 15} width={b.w - 8} height="11" rx="1.2" fill="#1e3854" />
              <rect x={b.x + 6} y={b.y + b.h - 13} width={b.w - 12} height="7" rx="0.8" fill="#ffd98a" opacity="0.92" />
              <rect x={b.x + b.w / 2 - 0.5} y={b.y + b.h - 13} width="1.1" height="7" fill="#1e3854" opacity="0.7" />
            </g>
          ) : (
            <g>
              <rect x={b.x + 5} y={b.y + b.h - 15} width={b.w - 10} height="11" rx="1.2" fill="#1e3854" opacity="0.9" />
              <rect x={b.x + b.w / 2 - 4.5} y={b.y + b.h - 13.5} width="9" height="11" rx="1" fill="#26425f" />
              <rect x={b.x + b.w / 2 - 3.5} y={b.y + b.h - 12.5} width="3.2" height="4.5" rx="0.5" fill="#ffd98a" opacity="0.75" />
            </g>
          )}
        </g>
      ))}

      {/* rooftop antenna on the tallest block */}
      <path d="M76 70 V55 M72 61 H80" stroke="#2a4564" strokeWidth="1.4" strokeLinecap="round" />
      <circle cx="76" cy="54" r="1.6" fill="#e0614c" />

      {/* sunlit street tree */}
      <rect x="296.6" y="128" width="2.8" height="24" rx="1.2" fill="#6b4a2f" />
      <circle cx="298" cy="117" r="12" fill="#2f8f61" />
      <circle cx="289" cy="126" r="9" fill="#3aa16f" />
      <circle cx="305" cy="127" r="9" fill="#268059" />
      <circle cx="295" cy="112" r="6" fill="#63cb92" opacity="0.85" />

      {/* pavement and road in perspective */}
      <rect y="152" width="320" height="68" fill="url(#cv-ground)" />
      <path d="M126 154 H194 L320 220 H0 Z" fill="url(#cv-road)" />
      <path d="M126 154 L0 220 M194 154 L320 220" stroke="#eef5fb" strokeWidth="2.2" opacity="0.72" />
      <path
        d="M160 164 V170 M160 177 V188 M160 196 V216"
        stroke="#f8fbff"
        strokeWidth="2.6"
        strokeLinecap="round"
        opacity="0.86"
      />

      {/* small car on the road */}
      <g>
        <ellipse cx="128" cy="188" rx="21" ry="3.4" fill="#0d1b2c" opacity="0.28" />
        <rect x="110" y="175" width="36" height="11" rx="4.5" fill="#e0614c" />
        <path d="M117 176 C119 168 126 167 136 168 L141 176 Z" fill="#e0614c" />
        <path d="M120 175 C122 170 127 169.5 133 170 L136.5 175 Z" fill="#c9e6fb" />
        <circle cx="118" cy="186" r="3.2" fill="#14263a" />
        <circle cx="138" cy="186" r="3.2" fill="#14263a" />
        <circle cx="118" cy="186" r="1.2" fill="#cbd5e1" />
        <circle cx="138" cy="186" r="1.2" fill="#cbd5e1" />
      </g>

      {/* sun glint */}
      <path
        d="M252 27 L254.1 49.9 L277 52 L254.1 54.1 L252 77 L249.9 54.1 L227 52 L249.9 49.9 Z"
        fill="#fffbe6"
        opacity="0.9"
      />

      {/* soft 6 × 10 phosphene lattice (electrode layout) */}
      {sparks.map((d) => (
        <g key={d.key} className="phos-dot" style={{ ['--d' as string]: d.delay }}>
          <circle cx={d.x} cy={d.y} r={2 + d.b * 4.6} fill="url(#cv-spark)" opacity={0.28 + d.b * 0.4} />
          <circle cx={d.x} cy={d.y} r={0.8 + d.b * 1.2} fill="#ffffff" opacity={0.5 + d.b * 0.42} />
        </g>
      ))}

      <rect x="0.75" y="0.75" width="318.5" height="218.5" rx="14" fill="none" stroke="#ffffff" strokeOpacity="0.4" />
    </svg>
  );
}

export function VisionComparison() {
  return (
    <div className="vision-compare">
      <div className="vision-panels">
        <figure className="vision-panel vision-panel--before">
          <RpVisionScene />
          <figcaption className="vision-panel__cap">
            <span className="vision-panel__badge">BEFORE · RP-AFFECTED VISION</span>
            <span className="vision-panel__sub">Constricted tunnel · blurred · low contrast</span>
          </figcaption>
        </figure>
        <figure className="vision-panel vision-panel--after">
          <ClearVisionScene />
          <figcaption className="vision-panel__cap">
            <span className="vision-panel__badge">WITH ARGUS II · CLEAR VISION</span>
            <span className="vision-panel__sub">Bright, detailed scene · shapes, light and colour</span>
          </figcaption>
        </figure>
      </div>
      <p className="vision-compare__note mono-label">
        Illustrative simulations — not a depiction of any one person’s sight, nor a guarantee of outcomes.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Switcher                                                           */
/* ------------------------------------------------------------------ */

export function StepVisual({ index }: { index: number }) {
  switch (index) {
    case 0:
      return <CaptureVisual />;
    case 1:
      return <ProcessingVisual />;
    case 2:
      return <TelemetryVisual />;
    case 3:
      return <StimulationVisual />;
    case 4:
      return <PerceptionVisual />;
    default:
      return <VisionComparison />;
  }
}
