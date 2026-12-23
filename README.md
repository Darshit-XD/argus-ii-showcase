# ARGUS II — Bionic Vision System (3D Showcase)

An educational, editorial interactive showcase of the **Argus II Retinal Prosthesis System** — a cinematic 3D product story covering the glasses-mounted camera, body-worn video processing unit, wireless telemetry and the 60-electrode epiretinal implant.

Built with Vite, React, TypeScript, Three.js (React Three Fiber + Drei), GSAP ScrollTrigger, Framer Motion and Lenis.

## Live preview

**https://darshit-xd.github.io/argus-ii-showcase/**

Deployed automatically to GitHub Pages from `main` via GitHub Actions (`.github/workflows/deploy.yml`).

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
- Floating glass navigation, oversized wordmark hero, and a 3D glasses model that stays on stage through every chapter (including How It Works and Specifications)
- Scroll-driven 3D technology story with five chapters
- Interactive exploded engineering view (drag to orbit, reset view, anchored callouts)
- Six-stage How It Works sequence with animated diagrams, ending in an illustrative retinitis pigmentosa comparison — vision before Argus II (constricted, blurred tunnel) and with Argus II (coarse phosphene pattern)
- Technical specifications with array and placement schematics
- Four product-detail close-ups and a full-screen closing with historical disclaimer
- Site-wide animated gradient aurora powered by the WebGL `AnimatedGradient` shader (`src/components/SiteAurora.tsx`), with soft paper veils blending one section into the next
- Reduced-motion support and desktop / tablet / mobile / landscape layouts

## Animated gradient component

`AnimatedGradient` was integrated shadcn-style, so the project now includes the minimal setup it expects:

- `@` path alias to `src/` in both `vite.config.ts` and `tsconfig.json`
- `src/lib/utils.ts` with `cn()` (`clsx` + `tailwind-merge`)
- Tailwind CSS v4 via `@tailwindcss/vite`, imported in `src/styles.css` without preflight so the existing custom layout and typography are untouched
- `components.json` for shadcn CLI compatibility
- `src/components/ui/animated-gradient.tsx` (component, variants `mist`, `lava`, `vortex`) and `src/components/ui/animated-gradient-demo.tsx` (standalone usage example)

In the showcase, `src/components/SiteAurora.tsx` mounts two slow `mist` fields in a fixed, pointer-transparent layer above the paper backdrop and below the WebGL glasses and page content. One field is hue-shifted cool (cobalt/teal) and the other warm (coral/violet), so the moving colour wash reads through every section rather than only at the closing. A static multi-colour wash sits underneath. Section scrims share matching paper fades at their boundaries so the transitions between chapters and from Details into Closing blend together. Under `prefers-reduced-motion: reduce` the shader fields are not mounted and the static colour wash remains.

## Notes

- Requires Node.js 18+.
- `package.json` maps `rollup` to `@rollup/wasm-node` so builds also work on Windows machines where App Control blocks native Rollup binaries.
- Argus II is a discontinued medical device (production and support ended in 2020). This project is an independent educational reference and is not affiliated with Second Sight Medical Products.
