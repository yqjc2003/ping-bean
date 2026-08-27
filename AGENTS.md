# AGENTS.md

Client-only Next.js app (拼豆底图生成器) that converts images into perler-bead ("拼豆") pattern grids. No backend, no API routes, no server actions — everything runs in the browser on Canvas.

## Commands

- `npm run dev` — dev server on http://localhost:3000
- `npm run build` / `npm start` — production build/serve
- **`npm run lint` is BROKEN**: the script runs `next lint`, which Next 16 removed. Don't rely on it. Use `npx tsc --noEmit` to typecheck instead.
- No test framework exists.

## Architecture

- All routes/components are `'use client'`; state orchestration lives in `src/app/page.tsx`.
- `src/lib/imageProcessor.ts` — color quantization + pixelation + bean-grid canvas rendering. All canvas-based, synchronous.
- `src/lib/backgroundRemover.ts` — two modes: `removeBackgroundSimple` (corner-color flood fill) and `removeBackgroundAI` (MediaPipe selfie segmentation).
- `src/components/` — `ImageUpload`, `ImageCropper` (A4 1:1.414 crop, rotation, bg removal), `SizeSelector`, `PreviewCanvas`.
- `@/*` alias → `./src/*` (tsconfig `paths`).

## Gotchas

- **TensorFlow.js is NOT an npm dependency.** AI background removal dynamically injects `<script>` tags from jsdelivr CDN (tfjs@4.17.0, body-segmentation@1.0.2) in `backgroundRemover.ts`. The `window.bodySegmentation` global is type-declared inline in that file. Don't add TF as a dependency or expect it in node_modules.
- **`NEXT_PUBLIC_GIT_COMMIT_HASH`** is baked at config load (`next.config.js` runs `git rev-parse --short HEAD`, shown on title hover). Restart the dev server after a commit to see the new hash; falls back to `'unknown'` outside a git repo.
- All UI copy is Chinese (zh-CN) — keep new UI text in Chinese.
- ImageUpload accepts HEIC/HEIF (iPhone default); images loaded via FileReader + `loadImage` in `imageProcessor.ts`.
- Commits follow conventional-commit prefixes with Chinese descriptions (e.g. `feat:`, `fix:`, `style:`).

## Docs

`AGENT.md` (repo root) is the verbose Chinese project doc covering algorithms and features; `AGENTS.md` is the agent-facing quick reference.
