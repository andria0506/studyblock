# StudyBlock — student-only study rooms (prototype)

Quiet pods and whiteboard rooms 2 minutes from the University of Georgia, Kostava St, Tbilisi.
Live occupancy-based pricing (0.75x / 1.0x / 1.35x capped), 10-second booking, Exam Crunch Pass.
Runs fully offline: seeded data + `localStorage`, no API keys, no auth, no payments.

```bash
npm install
npm run dev        # http://localhost:5173
```

`npm run build` type-checks and builds to `dist/` (`npm run preview` serves it).

**Demo tips:** Hub Manager → Demand Simulator flips every price in the app live.
Keys: `1` `2` `3` views · `F` filters · `B` book the quietest room · `Ctrl+Enter` confirm · `Esc` close.
**Reset** in the nav (tap twice) restores the seed state and the 13:42 hub clock.
