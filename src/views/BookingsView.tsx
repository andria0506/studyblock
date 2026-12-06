import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { dayLabel, useDemo, useUi, type Booking } from '../data/store'
import { roomById } from '../data/seed'
import { CRUNCH_PASS_GEL, fmtMin, gel } from '../data/pricing'
import { SplitFlap, Toggle } from '../components/ui'

function BookingCard({ b, fresh }: { b: Booking; fresh: boolean }) {
  const { cancel, rebookNextWeek } = useDemo()
  const { toast } = useUi()
  const room = roomById(b.roomId)
  const [armed, setArmed] = useState(false)
  const [rebooked, setRebooked] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 2800)
    return () => clearTimeout(t)
  }, [armed])
  return (
    <motion.li
      layout
      className="bcard"
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
      exit={{ opacity: 0, x: -16, transition: { duration: 0.18, ease: [0.7, 0, 0.84, 0] } }}
      transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
    >
      <SplitFlap text={b.code} animate={fresh} />
      <div className="bcard__info">
        <h3 className="t-title">{room.name.replace(' (Monitor)', '')}</h3>
        <p className="bcard__when tnum">
          {b.dayOffset >= 7 ? 'Next week' : 'Today'} · {fmtMin(b.startMin)}–{fmtMin(b.endMin)} · {gel(b.total)} GEL
        </p>
      </div>
      <div className="bcard__actions">
        <button
          className="btn btn--primary"
          disabled={rebooked}
          onClick={() => {
            const nb = rebookNextWeek(b.id)
            if (!nb) return
            setRebooked(true)
            toast({ title: `Rebooked for ${dayLabel(nb.dayOffset)}` })
          }}
        >
          {rebooked ? 'Rebooked' : 'Rebook next week'}
        </button>
        <button
          className={`btn btn--ghost bcard__cancel ${armed ? 'is-armed' : ''}`}
          onClick={() => {
            if (!armed) return setArmed(true)
            cancel(b.id)
            toast({ title: 'Booking cancelled', tone: 'amber' })
          }}
        >
          {armed ? 'Sure?' : 'Cancel'}
        </button>
      </div>
    </motion.li>
  )
}

function CrunchPass() {
  const { state, setPass } = useDemo()
  const { toast } = useUi()
  return (
    <section className="pass" data-tone="dark" aria-labelledby="pass-title">
      <h2 id="pass-title" className="pass__title">Exam-Week Crunch Pass</h2>
      <p className="pass__price">
        <span className="tnum">{CRUNCH_PASS_GEL}</span>
        <span className="pass__unit">GEL / 7 days</span>
      </p>
      <p className="pass__line">Unlimited silent pods. 100% immune to peak pricing during midterms &amp; finals.</p>
      <div className="pass__toggle">
        <strong>{state.passActive ? 'Pass active' : 'Activate pass'}</strong>
        <Toggle
          tone="dark"
          label="Activate Crunch Pass (demo)"
          checked={state.passActive}
          onChange={(on) => {
            setPass(on)
            toast(on ? { title: 'Crunch Pass active', tone: 'emerald' } : { title: 'Crunch Pass paused', tone: 'amber' })
          }}
        />
      </div>
    </section>
  )
}

export function BookingsView() {
  const { state } = useDemo()
  const { setView } = useUi()
  const [mountedAt] = useState(() => Date.now())
  const list = [...state.bookings].sort((a, b) => a.dayOffset - b.dayOffset || a.startMin - b.startMin)
  return (
    <section className="bookings shell">
      <div className="bookings__main">
        <h1 className="t-display bookings__title">Your rooms.</h1>
        {list.length === 0 ? (
          <div className="bempty">
            <p className="t-title">No bookings yet.</p>
            <button className="btn btn--primary" onClick={() => setView('book')}>
              Find a room <span className="arrow">→</span>
            </button>
          </div>
        ) : (
          <ul className="blist">
            <AnimatePresence mode="popLayout" initial={false}>
              {list.map((b) => (
                <BookingCard key={b.id} b={b} fresh={b.createdAt > mountedAt - 1500} />
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>
      <aside className="bookings__side">
        <CrunchPass />
      </aside>
    </section>
  )
}
