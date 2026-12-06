# StudyBlock — Design Brief

> Working title "StudyBlock". A student-only network of quiet pods and whiteboard rooms,
> starting at **UG Kostava Hub**, 2 minutes from the University of Georgia, Tbilisi.

> **Rev. 3 — presentation cut.** This is a site to present, not a working product. Every small supporting detail
> is gone: status pills, equipment lines, day-pass and meta labels, plan annotations and measurements, the
> legend, the price breakdown, the title block, the shortcut sheet and the easter egg. What's left are the big
> moments: the giant numeral, the drawings, room names, big prices, the glass nav, the split-flap PIN, the
> simulator and the closing line. Where the sections below still mention removed details, they describe Rev. 1.
>
> **Rev. 2 — calmer.** After review the UI was too busy, so I ran Muji's rule ("remove until it breaks")
> again and kept the direction and the drawings. The hero now has one occupancy meter with the 40% and 75%
> price thresholds marked, plus one price row (no perks row). The plan keeps one dimension chain and four area
> labels, with no crosshair or hint text. Cards have three parts: the drawing, a single meta line with
> equipment as quiet text, and the price. The footer title block has four cells. I also removed the hover zoom,
> the extra pulses and the magnetic effect on every card.

---

## 1. Concept

**"The building is the interface."** StudyBlock is the hub's own architectural drawing, come
alive. It's a 1:100 floor plan that shows you which room is quiet right now and what it costs
this minute, and lets you book it in 10 seconds.

**Adjectives:** quiet · exact · warm

The plan is the hero, the map and the room imagery all at once. Every room card carries a
drawing of that room. The plan in the header is synced with the list. When you book a room,
it turns solid ink on the plan. No photos, no illustrations, no icons used as decoration.
Just drawing, numbers and type.

### Benchmarks (2 + 1), with the principle stolen, never the look

| Role | Benchmark | Principle we take | What we refuse |
|---|---|---|---|
| **Dominant** | **Linear** (UI design) | A 4/8px grid, 1px low-contrast rules, tight tracking on large type, 150–200ms transitions, keyboard-first (`1/2/3` views, `Esc`, `Ctrl/⌘+Enter` to confirm), layered depth through borders rather than shadows | Dark UI, the purple glow and Inter. We're warm paper and ink. |
| Supporting | **Airbnb** (search/filter) | Filters show **result counts**, feedback is instant, and the **map and list are synced** (our map is the floor plan). Bottom tab bar on mobile. | Big search pill, photo carousels |
| Supporting | **Muji** (minimalism) | A muted, natural palette. Remove until it breaks, then add one thing back. Nothing decorative without a job. | Emptiness and blandness: every surface carries live data |

**Why these three:** this is product UI for a pitch demo. The brief literally asks for
*"crisp, calm, architectural… D Block / Scandinavian study spaces / Linear"*, plus
*filter pills + live room cards*. Linear sets the precision bar. Airbnb solves "find a free
room fast". Muji keeps the warmth and stops the dashboard from getting noisy.

---

## 2. Research notes (Phase 1)

Screenshots are in `research/`. The specifics I'm taking from each:

| Reference | Observed specifics | What we take |
|---|---|---|
| **Linear** (linear.app) | Inter Variable 64px / −1.4px / wt 510; 15px body in a gray 2 steps down; sections divided by full-bleed 1px hairlines; product UI as hero. Next.js + Motion. | Hairline section rules, the real product as the hero, fast UI motion |
| **D Block** (dblock.com, the Tbilisi coworking 50m from our hub) | Akkurat 40/56, white plus a faint **grid-paper** background, a hand-drawn architectural section as hero video, **dimensioned line drawings** of the meeting table / mic | Line drawings with dimension lines as the *only* imagery. Avoid their electric-blue pills. |
| **The CubeHouse** (Awwwards SOTD 7.48) | Borna at 157px with **−6% tracking**, one word split across the hero, a 2-color system (#E5F77D / #FAFAF9), Lenis, a sticky CTA | Extreme negative tracking on one giant numeral, a 2-color discipline |
| **Likova / Vide Infra** (SOTD Aug 2026) | 2 colors, one typeface at 2 weights; the office **finder is built from the same system** as the marketing pages; picking from the site plan | The finder *is* the brand, and you can book straight from the plan |
| **Airbnb** | Segmented pill, category tabs with an underline, 14px Cereal, bottom tab bar on mobile | Counts on filters, a mobile bottom dock |
| **Alcove** (Vuesax) | Boska + Spline Sans Mono; a mono eyebrow `INTERIOR STUDIO · LISBOA · EST. 2014`; a **live local clock**; a floor-plan minimap tracking position; a glass nav pill | A mono "drawing annotation" layer, a live hub clock |
| **Casa Momo** (SOTD Nov 2026) | Framer + Lenis, dark olive #0E1201 with cream type, one small cream "Book Now" chip | Calm warmth, exactly one loud CTA per screen |
| **Outpace Studios glass** | Physically computed refraction (squircle dome + Snell's law at n = 1.5), **"refract a copy, not the backdrop"** for cross-browser glass | The glass technique for the simulator thumb (refracting a copy) |
| **kube.io Liquid Glass** | An SDF displacement map → `feDisplacementMap`; `backdrop-filter:url()` only works in Chromium | The refraction pipeline for the nav pill |
| **Relay / departure boards** | Tabular numerals, hairline grid, "glanceability": status answered before you finish asking | Tabular figures on every price/time, status-first cards |
| **Camp App** (Awwwards HM) | "Dynamic open hours", a booking modal | "Free now · until 18:00" live status language |
| **Verholy** (SOTD) | A spa booking flow driven by micro-interactions, GSAP | Every booking control responds in under 100ms |

---

## 3. Typography

Two families, used as one system: **lettering + annotation**, the way an architectural sheet
is lettered. Both are self-hosted through Fontsource, so the demo runs **fully offline**.

- **Archivo Variable** (Google, axes `wdth 62–125`, `wght 100–900`): the display and UI face.
  The width axis is the trick. The giant numerals are set **expanded + light** (title-block
  lettering), names are normal width, and labels are slightly condensed.
- **IBM Plex Mono** (500): the annotation layer. Drawing labels, eyebrows, room codes, the
  entry PIN, timestamps and dimension text.

All numbers use `font-variant-numeric: tabular-nums`, so prices never jitter when they change.

| Token | Size | Settings |
|---|---|---|
| `--fs-giant` (hero numeral) | `clamp(6rem, 3rem + 11vw, 13.5rem)` | wdth 125, wght 220, tracking −0.06em, lh .8 |
| `--fs-display` (view titles) | `clamp(2.5rem, 1.6rem + 3.2vw, 4.5rem)` | wdth 112, wght 380, tracking −0.04em, lh .95 |
| `--fs-price` (card price) | `clamp(1.9rem, 1.5rem + 1.2vw, 2.6rem)` | wdth 120, wght 300, tracking −0.03em |
| `--fs-title` (room names) | `1.25rem / 1.2` | wdth 100, wght 580, tracking −0.015em |
| `--fs-body` | `0.9375rem / 1.5` (15px) | wght 420 |
| `--fs-small` | `0.8125rem / 1.4` (13px) | wght 460 |
| `--fs-label` (mono) | `0.6875rem / 1.2` (11px) | Plex Mono 500, uppercase, +0.08em |

Scale contrast: from the 216px giant numeral to the 11px label is about a **20:1** ratio. Type is the visual.

---

## 4. Palette: drafting paper, ink, two signals

| Token | Hex | Use | Ratio |
|---|---|---|---|
| `--paper` | `#EFEBE3` | Page ground: limewash / drafting paper | ~60% |
| `--paper-hi` | `#F7F5F0` | Solid raised surfaces: room cards, drawer | ~12% |
| `--ink` | `#1B1A17` | Text, plan walls, "Booked by you" fill, the Crunch Pass card | ~20% |
| `--ink-60` | `#5F5B52` | Secondary text (5.7:1 on paper) | |
| `--rule` | `#D6D0C4` | Every 1px border and hairline | |
| `--emerald` | `#0F6E4E` | Free / off-peak (5.3:1 on paper) | ~5% |
| `--emerald-wash` | `#D5E6DA` | Free room fill on the plan, free pill | |
| `--amber` | `#A24C06` | Busy / peak (4.9:1 on paper) | ~3% |
| `--amber-wash` | `#F3DFC2` | Busy room fill, peak pill | |
| `--slate` | `#3A4A5E` / wash `#DDE2E8` | Standard 1.0x tier only | rare |

There are no gradients except the paper grain and the glass sheen. Signal colors **only ever
mean status**. They're never decoration.

---

## 5. Layout

- **12-column grid**, 1440 max, 32px gutters (16px on mobile), **4/8px spacing scale**
  (`4 8 12 16 24 32 48 64 96 128`).
- A faint **grid-paper** texture (24px hairlines at 4% ink), plus SVG grain at 3.5%.
- **Asymmetric hero (View 1).** The left 5 columns hold the giant `4` (rooms free) with
  "rooms open right now" set beside it, then the live status strip. The right 7 columns
  hold the **floor plan, bleeding off the right edge** (an intentional break in the grid).
- **Room grid sized by real room size.** Team rooms span 2 columns, booths and pods span 1.
  Row rhythm: `[WB-01 ×2][Duo][Pod 01]` / `[Pod 02][Pod 03][WB-02 ×2]`. The grid reads like
  the building.
- **Radii are not uniform.** Cards 4px (architectural), pills 999px, the drawer 20px on its
  leading corners only, glass fully round.
- **Varied rhythm.** A tall hero, a tight filter rail, a dense card grid, then a quiet
  title-block footer. The section padding is different every time (96 / 24 / 48 / 128).
- **View 3:** bookings in the left 7 columns. The **Crunch Pass card** sits in the right 5,
  sticky, and is the only ink-black block in the app (Von Restorff).
- **View 4:** a KPI strip of 4 cells split by hairlines, a big **demand simulator**, and the
  floor plan reused at full width as the room status board.
- **Mobile 390:** one column. The plan sits full-bleed under the numeral. The filter rail
  scrolls sideways. A **bottom glass dock** holds the 3 tabs. Booking becomes a draggable
  **bottom sheet**.

---

## 6. Material: Liquid Glass (control layer only, **Regular** variant only)

| Element | Where | Underneath (what it refracts) |
|---|---|---|
| **Nav pill** (tabs + morphing active indicator) | Top right, sticky; becomes the bottom dock on mobile | Floor-plan linework, emerald/amber room fills, giant numeral, cards scrolling under |
| **Demand simulator thumb** | View 4 | An aligned **copy** of the 3 labels under it, refracted by `filter:url(#lens)` (works in all browsers) |
| **Crunch Pass toggle knob** | While pressed/dragged only | Track + label |
| **Toast / popover** ("Booked · UG-4829", "How pricing works", shortcut sheet) | Grows from its trigger | Cards and plan |

- **Never glass:** cards, the drawer, the KPI strip, section backgrounds.
- **No glass on glass.** The active tab indicator is an ink fill inside the glass, not a second lens.
- **At most 3 glass elements** on screen at once.
- **Build:**
  - The base layer goes everywhere: a `blur(6px) saturate(160%)` tint, a lit top rim, a hairline,
    a lift shadow, and a cursor-following specular sheen.
  - On Chromium only, the `.has-refraction` class adds
    `backdrop-filter: blur(3px) saturate(1.8) url(#lens-nav)`.
  - The displacement map is generated per element size on a canvas, from a rounded-rect SDF
    (neutral 128 in the center, inward shift only in the bezel band). It's regenerated on resize.
- **Tint adapts to what's underneath:** a slightly darker tint over light paper, lighter over the ink Pass card.
- **Liquid behavior:**
  - Press: `scale(.96)` with a brighter rim, then a spring release with overshoot.
  - The active indicator morphs between tabs (layout animation).
- **Accessibility:**
  - Ink text on glass stays ≥ 7:1.
  - `prefers-reduced-transparency` or `prefers-contrast: more` switch to a near-opaque paper
    fill with a solid 1px ink border.
  - `prefers-reduced-motion` turns off sheen motion and morphing.

---

## 7. Motion system

```css
--ease-out:    cubic-bezier(.16, 1, .3, 1);   /* entrances, reveals */
--ease-in-out: cubic-bezier(.65, 0, .35, 1);  /* path drawing, morphs */
--ease-in:     cubic-bezier(.7, 0, .84, 0);   /* exits (25% faster) */
--t-micro: 140ms;  --t-hover: 220ms;  --t-ui: 280ms;
--t-reveal: 720ms; --t-peak: 1400ms;
spring (Motion): { stiffness: 520, damping: 34 } (UI) · { stiffness: 260, damping: 22 } (glass release, overshoot)
```

**Stack:**
- React + TS + Vite.
- **Motion** (framer-motion) for layout and FLIP, springs, presence and drag/rubber-banding.
- **GSAP** for the one hero timeline (the plan draws itself).
- **Lenis** for smooth page scroll (off in the drawer and with reduced motion).

**The ONE peak moment (first load only):** the floor plan **draws itself**.
1. Walls stroke in on `--ease-in-out` (~1.1s).
2. Door swings arc open.
3. Rooms flood with their status tint, staggered 45ms.
4. The giant numeral rolls up from `0` to `4`.
5. The mono annotations type in last.

It runs once per session and is skipped with reduced motion.

**Per view:**

| Moment | Motion | Timing |
|---|---|---|
| Tab switch (frequent) | Crossfade + 6px rise, no stagger | 180ms in / 130ms out |
| Filter change (frequent) | Cards **layout-animate** to new positions; leavers fade and scale to .98 | 220ms, 30ms stagger |
| Hover a card ↔ plan | Room highlights on the plan with a dimension-line callout drawn in; the card lifts its border to ink | 160ms |
| Demand change (pitch moment) | Every price **rolls like an odometer**; base price gets a strike line drawn across; tier pill color-morphs | 380ms, 30ms per digit |
| Open booking | The card's plan drawing **flies (shared element) into the drawer header**; the drawer slides in from the right / rises as a sheet | 420ms, spring |
| Confirm (end moment) | Button dips (anticipation) → **split-flap PIN reveal** `UG-4829` → room turns ink on the plan with one ring pulse → glass toast | ≈900ms total |
| Press (everything) | `scale(.97)`, glass `.96` | 120ms |
| Bottom sheet | Drag down to dismiss, rubber-band past the top | spring |

---

## 8. Details nobody asked for

1. **Plan ↔ list sync.** Hover a card and its room lights up on the plan with a drawn
   dimension callout (`4.2 × 3.1 m`). Hover or click a room on the plan to open booking.
2. ~~Drafting cursor on the plan~~ *(removed in Rev. 2, too busy)*.
3. **Odometer prices with a drawn strike-through** when the multiplier ≠ 1.0x.
4. **Split-flap entry PIN** reveal on the confirmation.
5. **Title-block footer**, like an architectural sheet: `Project StudyBlock · UG Kostava Hub ·
   Sheet A-101 · Scale 1:100 · Rev. live` + a **live hub clock** + north arrow.
6. **Paper grain + grid-paper** texture (SVG `feTurbulence`, static, no repaint cost).
7. **Live tab title + favicon.** `● 4 free · StudyBlock`, and the favicon dot turns amber at peak.
8. **Keyboard-first.**
   - `1/2/3` switch views, `F` cycles filters, `Esc` closes, `Ctrl/⌘+Enter` confirms.
   - `?` opens a glass shortcut sheet that grows from its trigger.
9. **Magnetic primary buttons** (Book / Confirm) that pull a few px toward the cursor.
   This enlarges the effective hit area.
10. **Easter egg.** Click the coffee machine in the plan's pantry 3 times. Steam lines
    draw up and you get *"Filter coffee's on us. That's your 3rd cup — exams, huh?"*
11. **Helpful empty state** in My Bookings. A drawn empty pod plus *"Quietest room right now:
    Silent Pod 01 · 4.0 GEL/hr"* with a one-tap Book.

---

## 9. Product rules honored (from the handoff)

- 4 views exactly: **Book a Room · Booking drawer · My Bookings & Passes · Hub Manager**.
- No AI chat, no bill-splitting, 100% student-only framing ("Student Verified · UG").
- Pricing:
  - `getDemandTier`: `<40% → 0.75x`, `40–75% → 1.0x`, `>75% → 1.35x` (capped).
  - Prices are rounded to 0.5 GEL.
  - Day and Late-Night passes are flat (marked "flat · no surge").
- **Crunch Pass** (39 GEL / 7 days) zeroes the room charge for Silent Solo Pods and makes
  them surge-immune. Add-ons are still listed.
- Bookings:
  - Every booking updates room status and goes into My Bookings with **Rebook Same Room Next
    Week** and **Cancel**.
  - It adds to Hub Manager revenue.
- Seeded data plus `localStorage`, all offline. **Reset Demo** restores the seed state.
- Starts with `npm run dev`. `npm run build` must pass.

## 10. Banned-list self-check (pre-build)

- No centered hero + blob.
- No 3 identical icon cards. Cards differ by size and drawing.
- No purple/blue gradient, no Linear glow, no Stripe mesh.
- No flat glassmorphism and no glass on content.
- Radii vary, and there are no generic shadows (depth comes from rules).
- No fade-up-only motion, and durations differ per job.
- No icon-library decoration, no stock photos.
