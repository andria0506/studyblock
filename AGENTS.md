# AGENTS.md — StudyBlock

## Commands
- Install: `npm install`
- Dev: `npm run dev` (Vite, port 5173)
- Verify: `npm run build` (runs `tsc -b` then `vite build`; must pass with zero errors)

## Stack
React 19 + TypeScript + Vite 8, Motion (`motion/react`) for UI/layout/springs, GSAP for the one-time
hero plan-draw timeline, Lenis smooth scroll. Fonts self-hosted (Archivo variable via `src/styles/fonts.css`,
IBM Plex Mono via Fontsource) so the demo works offline. No CSS framework — plain CSS with tokens.

## Layout
- `src/data/` — `seed.ts` (rooms + plan geometry), `pricing.ts` (`getDemandTier`, `quote`, round to 0.5 GEL),
  `store.tsx` (persisted demo state in `localStorage` key `studyblock-demo-v1`, UI state, live hub clock).
- `src/components/plan/` — the 1:100 floor plan (`FloorPlan`, `RoomDrawing` crops, `Linework`, `geometry`).
- `src/components/Glass.tsx` + `src/lib/lens.ts` — Liquid Glass (SDF displacement map; refraction only in
  Chromium via `backdrop-filter: … url(#lens)`; base layer everywhere).
- `src/views/` — Book a Room, My Bookings & Passes, Hub Manager. `BookingDrawer.tsx` is the 10-second flow.
- `DESIGN.md` — approved design brief (palette, type, motion tokens, glass rules). Follow it for new UI.

## Rules learned
- Presentation cut (DESIGN.md Rev. 3): no small supporting text. Don't add labels, chips, annotations or breakdowns back.
- Liquid Glass only on the control layer (nav/dock, toasts, simulator thumb, pressed toggle knob).
  Never on cards/drawer/sections. Regular variant only.
- Status colours mean status only: emerald = free/off-peak, amber = busy/peak, ink = yours.
- Beware CSS specificity: `.plan-legend span` and similar descendant rules override single-class `display` rules.
- The Odometer's `overflow:hidden` digits break baseline alignment — align with `flex-end` + padding instead.
- Windows Playwright-WebKit has no variable-font support (renders Archivo's default thin instance); real Safari is fine.
