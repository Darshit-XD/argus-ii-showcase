# ARGUS II — Bionic Vision System (3D Showcase)

An educational, editorial interactive showcase of the **Argus II Retinal Prosthesis System** — a cinematic 3D product story covering the glasses-mounted camera, body-worn video processing unit, wireless telemetry and the 60-electrode epiretinal implant.

Built with Vite, React, TypeScript, Three.js (React Three Fiber + Drei), GSAP ScrollTrigger, Framer Motion and Lenis.

## Live preview

**https://darshit-xd.github.io/argus-ii-showcase/**

Deployed automatically to GitHub Pages from `main` via GitHub Actions (`.github/workflows/deploy.yml`).

### Netlify

`netlify.toml` pins the Netlify build to `npm run build` with Node 22 and publishes `dist` (cached immutable `/assets/*`). Connect the repository to Netlify and set the site name to `argus-2-darshit` for **https://argus-2-darshit.netlify.app**, or deploy a local build:

```bash
npm run build
npx netlify-cli deploy --prod --dir=dist --site=argus-2-darshit
```

## Run locally

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

## Production build

```bash
npm run build
npm run preview
```

## Highlights

- Bright, white, multi-colour editorial theme with a light-tuned Three.js model
- Editorial opening cutscene: a quiet ARGUS II title card as the 60-electrode 6 × 10 constellation lights up in a diagonal cobalt wave, then an iris opens onto the live hero (skippable, static card under reduced motion)
- Floating glass navigation, oversized wordmark hero, and a 3D glasses model that stays on stage through every chapter (including How It Works and Specifications)
- Procedural Argus II eyewear (`src/three/ArgusGlasses.tsx` + `src/three/glassesModel.ts`): wrapped obsidian-acetate rims, a keyhole bridge with subtle tucked nose pads, clear coated lenses with softbox reflections, swept temples with titanium hinges and ear socks, and a bridge-mounted camera pod with a convex coated front element
- Realistic procedural hardware for the rest of the system: a bead-blasted graphite video processing unit with a layered satin-titanium bumper and bezel, a glossy obsidian glass faceplate carrying a supersampled ARGUS II identity label, a lower control deck with punched speaker perforations, knurled rotary dial, tactile key, corner socket screws and strain-relieved cable boot (plus a micro-ruled rear spec label); a silicone-encapsulated receiver coil, satin titanium hermetic case and amber Kapton 6 × 10 electrode array with gold fan-out traces and platinum contacts; and distinct external transmitter / implanted receiver telemetry coils
- Scroll-driven 3D technology story with five chapters
- Interactive exploded engineering view (drag to orbit, reset view, anchored callouts)
- Six-stage How It Works sequence with animated diagrams, ending in an illustrative retinitis pigmentosa comparison — constricted, blurred tunnel vision before Argus II beside the Argus II 6 × 10 electrode array (amber Kapton film with 60 platinum contacts scanning a pattern of light), labelled illustrative and not a guarantee of outcomes
- Technical specifications with array and placement schematics
- Four product-detail close-ups and a full-screen closing with an interactive, transparent-background 360° 3D overview of the system — glasses, video processing unit and 60-electrode retinal implant — (drag or use the arrow keys, reset view) and the historical disclaimer
- Site-wide animated gradient aurora powered by the WebGL `AnimatedGradient` shader (`src/components/SiteAurora.tsx`), with soft paper veils blending one section into the next
- Reduced-motion support and desktop / tablet / mobile / landscape layouts

## Opening cutscene

`src/components/IntroCutscene.tsx` replaces the old preloader with a calm ~3.8 s editorial title card that plays once on load and then hands off to the live hero.

- `src/components/cutsceneCanvas.ts` draws one quiet motif on a 2D canvas: the 60 electrodes of the Argus II 6 × 10 array as cobalt beads on light paper. A diagonal wave lights them left to right (~450–1500 ms), each bead popping with a soft halo, then the constellation settles and breathes gently. It is DPR-aware (capped at 2) and deterministic.
- The lock-up is centred on a bright paper gradient with faint cobalt / violet / teal / coral corner washes: a mono **BIONIC VISION SYSTEM** eyebrow, a large ink-to-cobalt **ARGUS II** wordmark, the electrode constellation, and the tagline *Sixty points of light. One new perspective.*
- `src/components/cutsceneTimeline.ts` owns the shared timing (`CUTSCENE`): eyebrow and title fade up at 100–1070 ms, electrode ignition 450–1500 ms, tagline 1180–1900 ms, iris opens at 2350 ms and clears the viewport at 3650 ms, unmount at 3800 ms.
- The reveal is a CSS `mask-image` radial gradient on `.cutscene__world` at 50% / 50%: the aperture opens over the live page while the lock-up fades and eases forward, with a glowing `.cutscene__iris` rim around the hole. `onReveal` fires at 2350 ms so the hero wordmark, model and camera are already in motion beneath the aperture; `onFinished` unlocks scroll and unmounts.
- **Skip intro** (auto-focused for keyboard users, clickable) or the `Esc` key immediately wakes the hero and removes the cutscene.
- Under `prefers-reduced-motion: reduce` the canvas, iris and animation are replaced by a static ARGUS II brand card shown for ~650 ms before the hero.
- The timeline accumulates frame time (clamped per frame) instead of wall-clock time, so a slow first WebGL shader compile pauses the intro rather than consuming it unseen.
- Layout: the centred lock-up scales down on phones and short landscape screens (smaller title, canvas and gaps) and clears the header and footer credit; the footer shows the educational-exhibit credit only.

## Animated gradient component

`AnimatedGradient` was integrated shadcn-style, so the project now includes the minimal setup it expects:

- `@` path alias to `src/` in both `vite.config.ts` and `tsconfig.json`
- `src/lib/utils.ts` with `cn()` (`clsx` + `tailwind-merge`)
- Tailwind CSS v4 via `@tailwindcss/vite`, imported in `src/styles.css` without preflight so the existing custom layout and typography are untouched
- `components.json` for shadcn CLI compatibility
- `src/components/ui/animated-gradient.tsx` (component, variants `mist`, `lava`, `vortex`) and `src/components/ui/animated-gradient-demo.tsx` (standalone usage example)

In the showcase, `src/components/SiteAurora.tsx` mounts two slow `mist` fields in a fixed, pointer-transparent layer above the paper backdrop and below the WebGL glasses and page content. One field is hue-shifted cool (cobalt/teal) and the other warm (coral/violet), so the moving colour wash reads through every section rather than only at the closing. A static multi-colour wash sits underneath. Section scrims share matching paper fades at their boundaries so the transitions between chapters and from Details into Closing blend together. Under `prefers-reduced-motion: reduce` the shader fields are not mounted and the static colour wash remains.

## 3D eyewear model

The glasses are built entirely in code with no external assets:

- `src/three/glassesModel.ts` — organic superellipse rim/lens contours, the extruded keyhole bridge, swept temple/collar/ear-sock geometry, nose-pad arms and the hidden camera flex cable, plus tiny procedural canvas textures (lens softbox reflections, temple wordmark, pod etch).
- `src/three/ArgusGlasses.tsx` — assembles the frames, clear lenses, tucked nose pads, machined barrel hinges, camera pod with coated optic and status LED, and exposes the `cameraLens`, `glassesTelemetry`, `rightTemple` and `rightHinge` anchors used by callouts and telemetry arcs.
- `src/three/geometry.ts` — dedicated `glasses*` materials (dark polished acetate, titanium, rubber, lens, nose pad, camera glass, coating) so the rest of the system keeps its own palette.

## Module models and animation

- `src/three/ProcessingUnit.tsx` — layered VPU chassis (graphite core, satin titanium bumper, bezel and chamfer band, flush obsidian glass faceplate with a supersampled 2048 px ARGUS II identity label and status LED bezel, lower control deck with instanced speaker perforations, knurled dial, rubber-grip key, corner socket screws, side key, rear spring clip with a micro-ruled spec label, overmolded connector boot and lanyard eyelet). The status LED breathes with two incommensurate harmonics and its weight is damped across zones.
- `src/three/RetinalImplant.tsx` — receiver coil with translucent silicone overmold, ferrite carrier and twelve fine copper windings; hermetic case with weld seam, glass faceplate and micro screws; amber polyimide ribbon with four gold conductors and molded strain reliefs; 6 × 10 electrode array with gold fan-out trace artwork, recessed wells, platinum contacts and a feathered phosphene glow layer. Per-electrode intensities are damped and driven by a smooth travelling wave, radial breathing and a soft sweep rather than hard flicker.
- `src/three/TelemetryModule.tsx` — external transmitter paddle (anodized housing, titanium bash ring, glossy deck, ferrite hub, copper windings, pigtail cable) and implanted receiver (polyimide carrier, silicone overmold, fixation tabs with eyelets), plus dark readable identifiers and RF telemetry arcs.
- `src/three/energyArcs.ts` — shared arc helpers: a single GPU shader material with travelling pulses and per-geometry phase, built once and driven by uniforms so no geometry is allocated per frame. Used by both the telemetry module and the glasses-to-implant wireless link in `Scene.tsx`.
- All zone and chapter weights are frame-rate-independently damped (`damp()` in `src/lib/sceneState.ts`), pulse sprites each own their material, and `prefers-reduced-motion` keeps arcs static (no travelling pulses or pulse sprites) with steady LEDs and glow.

## Closing 360° overview

The closing section doubles as a full 360° product viewer for the whole system. The glasses, the body-worn video processing unit and the 60-electrode retinal implant are the same transparent WebGL models used throughout the site (the canvas has no background of its own, so the page's aurora, grid and paper scrim show straight through) sharing the closing lock-up.

- `src/three/closingShowcase.ts` plans the closing trio from the live DOM lock-up: it measures the free band between the top controls (hint chip, reset pill, nav) and the headline, fits a row (desktop / landscape), a compact strip between the two pills (short landscape phones) or a stack (portrait), and converts each slot into world units on the resting camera-facing plane. Models scale to their measured silhouettes and carry a per-model visual centre used for spin and placement.
- `overviewOrbit` in `src/lib/sceneState.ts` stores the interactive yaw/elevation offsets. `overviewOrbit.azimuth` spins each showcased component around its own vertical axis in `src/three/Scene.tsx` (each faces the camera at rest, from the `CLOSING_VIEW` resting pose in `src/three/camera.ts`), while `solveCamera` tilts the camera around the pivot on its right axis so the elevation drag lifts and lowers the viewpoint without moving the band-centred lock-up.
- During the slide-in (`scene.finalEnter`) the glasses glide from the detail plate into their slot while the VPU and implant are staggered in, rising and turning into place; the measured `lift` from the plan keeps the lock-up centred in the populated band on every viewport.
- Once the closing section is pinned (`scene.zone === 'details' && scene.finalEnter >= 0.995`), `src/three/Scene.tsx` turns the trio on a slow idle turntable. Grabbing it records `lastInteraction` and stops the spin; **Reset view** (or the `Home` key) returns to the starting framing and resumes the turntable. Leaving the section resets the orbit, so re-entry always starts clean.
- `src/hooks/useOrbitInput.ts` shares the pointer drag handler with the exploded engineering view: mouse drags rotate yaw and tilt elevation, touch gestures start rotating only on a horizontal swipe (`touch-action: pan-y` leaves vertical scrolling to the page), and drags that begin on buttons or cards are ignored.
- `src/components/FinalSection.tsx` mounts an invisible `[data-overview-orbit]` drag stage over the model with a focusable `group` role (`aria-roledescription="3D viewer"`), a "Drag to rotate · 360° view" hint chip, a **Reset view** pill, and arrow-key / Shift-arrow rotation. The controls fade in only while the section is pinned.
- Under `prefers-reduced-motion: reduce` the idle turntable and all shader motion are disabled; manual dragging, keyboard rotation and reset still work.
- The hint compacts under 960px / 420px and drops the "360° view" tail on short landscape phones; on short landscape viewports the closing camera eases its framing back (`landscapeFill` / `landscapeLift` in `camera.ts`) so the trio fits the strip between the top pills.

## Notes

- Requires Node.js 18+.
- `package.json` maps `rollup` to `@rollup/wasm-node` so builds also work on Windows machines where App Control blocks native Rollup binaries.
- Argus II is a discontinued medical device (production and support ended in 2020). This project is an independent educational reference and is not affiliated with Second Sight Medical Products.
