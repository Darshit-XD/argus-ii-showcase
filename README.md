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

- Floating glass navigation, oversized wordmark hero, scroll-driven 3D technology story
- Interactive exploded engineering view (drag to orbit, reset view, anchored callouts)
- Five-step How It Works sequence with animated diagrams
- Technical specifications with array and placement schematics
- Four product-detail close-ups and a full-screen closing with historical disclaimer
- Closing aurora powered by the WebGL `AnimatedGradient` shader (`src/components/ui/animated-gradient.tsx`)
- Reduced-motion support and desktop / tablet / mobile / landscape layouts

## Animated gradient component

`AnimatedGradient` was integrated shadcn-style, so the project now includes the minimal setup it expects:

- `@` path alias to `src/` in both `vite.config.ts` and `tsconfig.json`
- `src/lib/utils.ts` with `cn()` (`clsx` + `tailwind-merge`)
- Tailwind CSS v4 via `@tailwindcss/vite`, imported in `src/styles.css` without preflight so the existing custom layout and typography are untouched
- `components.json` for shadcn CLI compatibility
- `src/components/ui/animated-gradient.tsx` (component, variants `mist`, `lava`, `vortex`) and `src/components/ui/animated-gradient-demo.tsx` (standalone usage example)

In the showcase it is mounted inside the closing section (`src/components/FinalSection.tsx`) as a full-bleed, pointer-transparent, screen-blended aurora tinted to the electric-blue Argus palette. It only mounts while the closing section is near the viewport (so the second WebGL context does not run during the rest of the story) and is skipped entirely for `prefers-reduced-motion: reduce`.

## Notes

- Requires Node.js 18+.
- `package.json` maps `rollup` to `@rollup/wasm-node` so builds also work on Windows machines where App Control blocks native Rollup binaries.
- Argus II is a discontinued medical device (production and support ended in 2020). This project is an independent educational reference and is not affiliated with Second Sight Medical Products.
