# Anatomy Lab — app build (in progress)

Free, standalone, installable PWA. Vite + TypeScript + three.js + @mediapipe/tasks-vision.
Source of truth for content: `public/data/anatomy.json` (16 regions, 8 full, 8 stubs, EN/AR/LA).

## State
- Project scaffolded, dependencies installed, `npm run build` produces a clean dist (~272 KB).
- `src/style.css` is the exact design system CSS from the design pack (tokens, components, RTL).
- PWA shell in place: `public/manifest.webmanifest`, `public/sw.js` (cache-first, offline study content),
  `public/icons/icon.svg` (1024 brand icon), theme colour #000000.
- `src/main.ts` is a first pass: loads anatomy.json, renders Home (language toggle, region chips)
  and a region view from the real data, including stub regions showing "Coming soon".
- NOT built yet: the three.js body stage with five layers, the camera mode with MediaPipe overlay,
  the quiz flow, the install button, and the desktop rail + 400px panel layout.

## Next, in order
1. Study mode: three.js stage, Z-Anatomy model, five switchable layers, 16 hotspots positioned per region.
2. Detail: desktop 400px panel, mobile draggable sheet, accordions, physiotherapy block, exam question.
3. Quiz: 10 questions per round drawn from `exam_question` in anatomy.json, score ring, review.
4. Camera: @mediapipe/tasks-vision hand/face/pose, overlay toggle, "Illustrative overlay, not imaging".
5. Install button + offline verification (airplane mode), then deploy.

## Deploy
Blocked on a push path: the connected GitHub account (NovaSanad) authenticates, but the tool surface
has no create-repo or push action and no PAT exists for git over HTTPS.
Needed: an empty repo under NovaSanad plus a fine-grained token with Contents: read and write,
or collaborator write access. Then: push, GitHub Pages via Actions (no Vercel token needed).

## Design reference
The approved design lives at /workspace/anatomy: prototype.html (single file, offline),
design-system.html, shots/ (25 mockups at 2x), brand/ (logo, mark, app icon).
