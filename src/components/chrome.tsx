import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'motion/react'
import { useDemo, useRooms, useUi, type View } from '../data/store'
import { Glass } from './Glass'
import { BrandMark, Magnetic } from './ui'

const TABS: { id: View; label: string; short: string; key: string }[] = [
  { id: 'book', label: 'Book a Room', short: 'Book', key: '1' },
  { id: 'bookings', label: 'My Bookings & Passes', short: 'Bookings', key: '2' },
  { id: 'manager', label: 'Hub Manager', short: 'Manager', key: '3' },
]

/* ------------------------------------------------------------------ */
export function TopBar() {
  const { setView } = useUi()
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
    </header>
  )
}

/* ------------------------------------------------------------------ */
export function GlassNav() {
  const { view, setView, toast, closeDrawer } = useUi()
  const { reset } = useDemo()
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 2600)
    return () => clearTimeout(t)
  }, [armed])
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
          </button>
        ))}
      </div>
      <span className="gnav__sep" aria-hidden="true" />
      <button
        className={`gnav__reset ${armed ? 'is-armed' : ''}`}
        onClick={() => {
          if (!armed) return setArmed(true)
          setArmed(false)
          closeDrawer()
          reset()
          setView('book')
          toast({ title: 'Demo reset' })
        }}
      >
        {armed ? 'Sure?' : 'Reset'}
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
            <strong className="toast__text">{t.title}</strong>
          </Glass>
        ))}
      </AnimatePresence>
    </div>,
    document.body,
  )
}

/* ------------------------------------------------------------------ */
export function Footer() {
  const rooms = useRooms()
  const { openDrawer } = useUi()
  const quiet = rooms
    .filter((r) => r.status.kind === 'free')
    .sort((a, b) => a.hourly - b.hourly || (a.room.type === 'Silent Solo Pod' ? -1 : 1))[0]
  return (
    <footer className="foot" data-tone="light">
      <div className="shell foot__closing">
        <p className="foot__big">
          Quiet is two
          <br />
          minutes away.
        </p>
        {quiet && (
          <Magnetic>
            <button className="btn btn--primary btn--lg" onClick={() => openDrawer(quiet.room.id)}>
              Book a room <span className="arrow">→</span>
            </button>
          </Magnetic>
        )}
      </div>
    </footer>
  )
}
