import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useDemo, useRooms, useUi, type View } from '../data/store'
import { HUB } from '../data/seed'
import { SCENARIOS, gel, getDemandTier, roundHalf } from '../data/pricing'
import { Glass } from './Glass'
import { BrandMark, Check, LiveClock, Magnetic, fmtMult } from './ui'

const TABS: { id: View; label: string; short: string; key: string }[] = [
  { id: 'book', label: 'Book a Room', short: 'Book', key: '1' },
  { id: 'bookings', label: 'My Bookings & Passes', short: 'Bookings', key: '2' },
  { id: 'manager', label: 'Hub Manager', short: 'Manager', key: '3' },
]

function useResetDemo() {
  const { reset } = useDemo()
  const { toast, setView, closeDrawer } = useUi()
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 2600)
    return () => clearTimeout(t)
  }, [armed])
  return {
    armed,
    onClick: () => {
      if (!armed) return setArmed(true)
      setArmed(false)
      closeDrawer()
      reset()
      setView('book')
      toast({ title: 'Demo reset', sub: 'Seed data restored · hub clock back to 13:42' })
    },
  }
}

/* ------------------------------------------------------------------ */
export function TopBar() {
  const { setView } = useUi()
  const r = useResetDemo()
  return (
    <header className="topbar shell">
      <a
        className="brand"
        href="#"
        onClick={(e) => {
          e.preventDefault()
          setView('book')
        }}
      >
        <BrandMark />
        <span className="brand__word">StudyBlock</span>
      </a>
      <span className="campus">
        <i className="dot dot--live" />
        <span>
          {HUB.name}
          <span className="campus__sep"> · </span>2 min from UG<span className="campus__sep"> · </span>
          {HUB.hours}
        </span>
      </span>
      <span className="verified" title="Your UG student ID is verified">
        <Check /> <span><span className="verified__long">Student </span>Verified</span>
      </span>
      <button className={`topbar__reset btn btn--ghost ${r.armed ? 'is-armed' : ''}`} onClick={r.onClick}>
        {r.armed ? 'Tap again' : 'Reset Demo'}
      </button>
    </header>
  )
}

/* ------------------------------------------------------------------ */
export function GlassNav() {
  const { view, setView } = useUi()
  const { state } = useDemo()
  const r = useResetDemo()
  const count = state.bookings.length
  return (
    <Glass as="nav" className="gnav" adaptive pressScale={1} aria-label="Views" radius={26}>
      <div className="gnav__tabs" role="tablist">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={view === t.id}
            className="gnav__tab"
            onClick={() => setView(t.id)}
            title={`${t.label} (${t.key})`}
          >
            {view === t.id && (
              <motion.span
                layoutId="gnav-active"
                className="gnav__active"
                transition={{ type: 'spring', stiffness: 560, damping: 40, mass: 0.7 }}
              />
            )}
            <span className="gnav__label">
              <span className="gnav__long">{t.label}</span>
              <span className="gnav__short">{t.short}</span>
            </span>
            {t.id === 'bookings' && count > 0 && <span className="gnav__count tnum">{count}</span>}
          </button>
        ))}
      </div>
      <span className="gnav__sep" aria-hidden="true" />
      <button className={`gnav__reset ${r.armed ? 'is-armed' : ''}`} onClick={r.onClick}>
        <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true">
          <path d="M2.5 7a4.5 4.5 0 1 0 1.4-3.3" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M3.2 1.2 L3.6 4 L6.4 3.6" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span>{r.armed ? 'Sure?' : 'Reset Demo'}</span>
      </button>
    </Glass>
  )
}

/* ------------------------------------------------------------------ */
export function Toasts() {
  const { toasts } = useUi()
  return createPortal(
    <div className="toasts" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <Glass
            key={t.id}
            className="toast"
            radius={22}
            layout
            initial={{ opacity: 0, y: 28, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: { type: 'spring', stiffness: 420, damping: 30 } }}
            exit={{ opacity: 0, y: 10, scale: 0.97, transition: { duration: 0.16, ease: [0.7, 0, 0.84, 0] } }}
          >
            <i className={`dot toast__dot toast__dot--${t.tone ?? 'emerald'}`} />
            <span className="toast__text">
              <strong>{t.title}</strong>
              {t.sub && <span>{t.sub}</span>}
            </span>
          </Glass>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
/* Popover — glass, grows from its trigger                             */
export function Popover({
  open,
  anchor,
  onClose,
  placement = 'below',
  width = 340,
  children,
  label,
}: {
  open: boolean
  anchor: DOMRect | null
  onClose: () => void
  placement?: 'below' | 'above'
  width?: number
  children: ReactNode
  label: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    const onDown = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose()
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown, true)
    window.addEventListener('scroll', onClose, { passive: true, once: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown, true)
      window.removeEventListener('scroll', onClose)
    }
  }, [open, onClose])

  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800
  const w = Math.min(width, vw - 24)
  const ax = anchor ? anchor.left + anchor.width / 2 : vw / 2
  const left = Math.max(12, Math.min(ax - w / 2, vw - w - 12))
  const pos =
    placement === 'below'
      ? { top: (anchor?.bottom ?? 80) + 10, left }
      : { bottom: vh - (anchor?.top ?? vh - 24) + 10, left }
  const origin = `${ax - left}px ${placement === 'below' ? '0%' : '100%'}`

  return createPortal(
    <AnimatePresence>
      {open && (
        <div ref={ref} className="popover-wrap" style={{ ...pos, width: w }}>
          <Glass
            className="popover"
            radius={18}
            pressScale={1}
            role="dialog"
            aria-label={label}
            style={{ transformOrigin: origin }}
            initial={{ opacity: 0, scale: 0.9, y: placement === 'below' ? -6 : 6 }}
            animate={{ opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 520, damping: 34 } }}
            exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.14, ease: [0.7, 0, 0.84, 0] } }}
          >
            {children}
          </Glass>
        </div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export function PricingExplainer() {
  const { tier, scenario } = useDemo()
  const [anchor, setAnchor] = useState<DOMRect | null>(null)
  const rows = [
    { occ: 'Under 40% full', t: getDemandTier(20) },
    { occ: '40–75% full', t: getDemandTier(55) },
    { occ: 'Over 75% full', t: getDemandTier(90) },
  ]
  return (
    <>
      <button
        className="linkish"
        aria-expanded={!!anchor}
        onClick={(e) => setAnchor(anchor ? null : e.currentTarget.getBoundingClientRect())}
      >
        How pricing works <span className="arrow">→</span>
      </button>
      <Popover open={!!anchor} anchor={anchor} onClose={() => setAnchor(null)} label="How live pricing works">
        <p className="t-label">Live pricing · hub is {scenario.overall}% full</p>
        <p className="pop__lead">Prices follow how full the hub is, so you always know why it's cheap or busy.</p>
        <ul className="pop__tiers">
          {rows.map(({ occ, t }) => (
            <li key={t.tone} data-current={t.tone === tier.tone} data-tone={t.tone}>
              <span className="pop__occ">{occ}</span>
              <span className="pop__mult tnum">{fmtMult(t.multiplier)}x</span>
              <span className="pop__ex tnum">Solo pod {gel(roundHalf(4 * t.multiplier))}</span>
            </li>
          ))}
        </ul>
        <p className="pop__fine">
          Capped at 1.35x, always. Day and late-night passes are flat. Crunch Pass holders pay 0 for silent pods.
        </p>
      </Popover>
    </>
  )
}

/* ------------------------------------------------------------------ */
const KEYS: [string, string][] = [
  ['1 · 2 · 3', 'Switch view'],
  ['F', 'Cycle room filters'],
  ['B', 'Book the quietest free room'],
  ['Ctrl ↵', 'Confirm booking'],
  ['Esc', 'Close drawer or popover'],
  ['?', 'This sheet'],
]
export function ShortcutSheet() {
  const { shortcuts, setShortcuts } = useUi()
  const o = shortcuts.origin
  const anchor = o ? new DOMRect(o.x - 1, o.y - 1, 2, 2) : null
  return (
    <Popover
      open={shortcuts.open}
      anchor={anchor}
      placement="above"
      width={320}
      onClose={() => setShortcuts(false)}
      label="Keyboard shortcuts"
    >
      <p className="t-label">Keyboard</p>
      <dl className="keys">
        {KEYS.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </Popover>
  )
}

/* ------------------------------------------------------------------ */
export function Footer() {
  const { tier, scenario } = useDemo()
  const rooms = useRooms()
  const { openDrawer, setShortcuts } = useUi()
  const quiet = rooms
    .filter((r) => r.status.kind === 'free')
    .sort((a, b) => a.hourly - b.hourly || (a.room.type === 'Silent Solo Pod' ? -1 : 1))[0]
  return (
    <footer className="foot" data-tone="light">
      <div className="shell">
        <div className="foot__closing">
          <p className="foot__big">
            Quiet is two
            <br />
            minutes away.
          </p>
          <div className="foot__cta">
            {quiet ? (
              <>
                <p className="muted t-small">
                  Quietest room right now: <strong>{quiet.room.name}</strong> ·{' '}
                  {quiet.covered ? 'covered by your Crunch Pass' : `${gel(quiet.hourly)} GEL/hr`}
                </p>
                <Magnetic>
                  <button className="btn btn--primary btn--lg" onClick={() => openDrawer(quiet.room.id)}>
                    Book it in 10 seconds <span className="arrow">→</span>
                  </button>
                </Magnetic>
              </>
            ) : (
              <p className="muted">Every room is taken this minute. Silent Pod 03 frees up at 15:00.</p>
            )}
          </div>
        </div>

        <div className="titleblock" role="contentinfo">
          <div className="tb tb--wide">
            <span className="t-label">Project</span>
            <span>StudyBlock — student-only study rooms</span>
          </div>
          <div className="tb">
            <span className="t-label">Location</span>
            <span>{HUB.address}</span>
          </div>
          <div className="tb">
            <span className="t-label">Sheet</span>
            <span>A-101 · Ground floor</span>
          </div>
          <div className="tb">
            <span className="t-label">Scale</span>
            <span>1:100</span>
          </div>
          <div className="tb">
            <span className="t-label">Hub time</span>
            <LiveClock />
          </div>
          <div className="tb">
            <span className="t-label">Revision</span>
            <span>
              Live · {fmtMult(tier.multiplier)}x · {SCENARIOS[scenario.id].name.toLowerCase()}
            </span>
          </div>
          <div className="tb tb--keys">
            <span className="t-label">Keys</span>
            <button
              className="linkish"
              onClick={(e) => {
                const b = e.currentTarget.getBoundingClientRect()
                setShortcuts(true, { x: b.left + b.width / 2, y: b.top })
              }}
            >
              Press <span className="kbd">?</span> for shortcuts
            </button>
          </div>
          <div className="tb tb--north" aria-hidden="true">
            <svg viewBox="-20 -20 40 40" width="40" height="40">
              <circle r="16" fill="none" stroke="currentColor" strokeWidth="0.8" />
              <path d="M0 -12 L5 8 L0 4 L-5 8 Z" fill="currentColor" />
            </svg>
          </div>
        </div>
        <p className="foot__fine">
          Verified UG students only — TSU, Ilia and TSMU next. Pilot: 2–3 revenue-shared rooms on Kostava St. Prototype with
          seeded data; no payments are taken.
        </p>
      </div>
    </footer>
  )
}
