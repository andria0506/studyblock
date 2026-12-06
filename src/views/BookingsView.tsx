import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { dayLabel, useDemo, useNowMin, useRooms, useUi, type Booking } from '../data/store'
import { HUB, roomById } from '../data/seed'
import { ADDONS, CRUNCH_PASS_GEL, fmtMin, gel, liveHourly } from '../data/pricing'
import { RoomDrawing } from '../components/plan/RoomDrawing'
import { SplitFlap, Toggle, fmtMult } from '../components/ui'
import { setDrawerOrigin } from '../components/BookingDrawer'

function when(b: Booking, nowMin: number) {
  if (b.dayOffset >= 7) return { tag: `Next week · ${dayLabel(b.dayOffset)}`, tone: 'later' }
  if (b.startMin <= nowMin && nowMin < b.endMin) return { tag: `Now · ends ${fmtMin(b.endMin)}`, tone: 'now' }
  if (nowMin >= b.endMin) return { tag: 'Finished', tone: 'past' }
  return { tag: `Today · ${fmtMin(b.startMin)}`, tone: 'today' }
}

function BookingCard({ b, fresh }: { b: Booking; fresh: boolean }) {
  const { cancel, rebookNextWeek } = useDemo()
  const { toast } = useUi()
  const nowMin = useNowMin()
  const room = roomById(b.roomId)
  const w = when(b, nowMin)
  const [armed, setArmed] = useState(false)
  const [rebooked, setRebooked] = useState(false)
  useEffect(() => {
    if (!armed) return
    const t = setTimeout(() => setArmed(false), 2800)
    return () => clearTimeout(t)
  }, [armed])
  const addons = b.addons.map((id) => ADDONS.find((a) => a.id === id)!.label)
  return (
    <motion.li
      layout
      className="bcard"
      data-when={w.tone}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } }}
      exit={{ opacity: 0, x: -16, transition: { duration: 0.18, ease: [0.7, 0, 0.84, 0] } }}
      transition={{ layout: { duration: 0.3, ease: [0.16, 1, 0.3, 1] } }}
    >
      <div className="bcard__pin">
        <span className="t-label">Entry PIN</span>
        <SplitFlap text={b.code} animate={fresh} />
        <span className={`bcard__when bcard__when--${w.tone} t-label`}>{w.tag}</span>
      </div>
      <div className="bcard__info">
        <h3 className="t-title">{room.name}</h3>
        <p className="muted t-small">{HUB.address}</p>
        <dl className="bcard__facts">
          <div>
            <dt className="t-label">Time</dt>
            <dd className="tnum">
              {dayLabel(b.dayOffset)} · {fmtMin(b.startMin)}–{fmtMin(b.endMin)}
              {b.duration === 'day' ? ' · full day' : b.duration === 'late' ? ' · late-night' : ''}
            </dd>
          </div>
          <div>
            <dt className="t-label">Add-ons</dt>
            <dd>{addons.length ? addons.join(', ') : 'None'}</dd>
          </div>
          <div>
            <dt className="t-label">Paid</dt>
            <dd className="tnum">
              <strong>{gel(b.total)} GEL</strong>
              <span className="muted"> {b.covered ? '· room covered by Crunch Pass' : `· at ×${fmtMult(b.multiplier)}`}</span>
            </dd>
          </div>
          {b.repeatWeekly && (
            <div>
              <dt className="t-label">Repeat</dt>
              <dd>Every {dayLabel(b.dayOffset, 'long').split(' ')[0]}</dd>
            </div>
          )}
        </dl>
        <div className="bcard__actions">
          <button
            className="btn btn--primary"
            disabled={rebooked}
            onClick={() => {
              const nb = rebookNextWeek(b.id)
              if (!nb) return
              setRebooked(true)
              toast({ title: `Rebooked · ${nb.code}`, sub: `${room.name} · ${dayLabel(nb.dayOffset)} · ${fmtMin(nb.startMin)}` })
            }}
          >
            {rebooked ? 'Booked for next week' : 'Rebook Same Room Next Week'}
            {!rebooked && <span className="arrow">↻</span>}
          </button>
          <button
            className={`btn btn--ghost bcard__cancel ${armed ? 'is-armed' : ''}`}
            onClick={() => {
              if (!armed) return setArmed(true)
              cancel(b.id)
              toast({ title: `Cancelled · ${b.code}`, sub: `${gel(b.total)} GEL refunded (demo)`, tone: 'amber' })
            }}
          >
            {armed ? 'Tap again to cancel' : 'Cancel'}
          </button>
        </div>
      </div>
      <div className="bcard__drawing" aria-hidden="true">
        <RoomDrawing room={room} status={w.tone === 'now' ? 'yours' : 'free'} aspect={0.95} />
      </div>
    </motion.li>
  )
}

function CrunchPass() {
  const { state, setPass, tier } = useDemo()
  const { toast } = useUi()
  const pod = roomById('solo-pod-1')
  const threeHours = liveHourly(pod, tier.multiplier) * 3
  const until = state.passActivatedAt
    ? new Date(state.passActivatedAt + 7 * 86400000).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })
    : null
  return (
    <section className="pass" data-tone="dark" aria-labelledby="pass-title">
      <p className="t-label pass__eyebrow">Exam-week Crunch Pass</p>
      <h2 id="pass-title" className="pass__title">
        7-Day Unlimited
        <br />
        Focus Pass
      </h2>
      <p className="pass__price">
        <span className="tnum">{CRUNCH_PASS_GEL}</span>
        <span className="pass__unit">GEL / 7 days</span>
      </p>
      <ul className="pass__list">
        <li>Lock in your rate: 100% immune to peak-hour dynamic pricing during midterms &amp; finals.</li>
        <li>Unlimited Silent Solo Pod hours, seven days straight. Open 24/7.</li>
        <li>Filter coffee, tea and gigabit Wi-Fi, as always.</li>
      </ul>
      <p className="pass__math t-small">
        Right now a 3-hour silent pod costs <strong className="tnum">{gel(threeHours)} GEL</strong> at ×{fmtMult(tier.multiplier)}.{' '}
        With the pass: <strong>0 GEL</strong>.
      </p>
      <div className="pass__toggle">
        <span>
          <strong>{state.passActive ? 'Pass active' : 'Activate Pass (Demo)'}</strong>
          <span className="t-small">{state.passActive ? `Valid until ${until} · silent pods 0 GEL` : 'Zeroes silent pod charges at checkout'}</span>
        </span>
        <Toggle
          tone="dark"
          label="Activate Crunch Pass (demo)"
          checked={state.passActive}
          onChange={(on) => {
            setPass(on)
            toast(
              on
                ? { title: 'Crunch Pass active', sub: 'Silent pods are 0 GEL for 7 days · surge-proof', tone: 'emerald' }
                : { title: 'Crunch Pass paused', sub: 'Silent pods back to live pricing', tone: 'amber' },
            )
          }}
        />
      </div>
    </section>
  )
}

export function BookingsView() {
  const { state } = useDemo()
  const { openDrawer, setView } = useUi()
  const rooms = useRooms()
  const [mountedAt] = useState(() => Date.now())
  const list = [...state.bookings].sort((a, b) => a.dayOffset - b.dayOffset || a.startMin - b.startMin)
  const quiet = rooms.filter((r) => r.status.kind === 'free').sort((a, b) => a.hourly - b.hourly)[0]
  return (
    <section className="bookings shell">
      <div className="bookings__main">
        <p className="t-label">My bookings · {list.length} {list.length === 1 ? 'booking' : 'bookings'}</p>
        <h1 className="t-display bookings__title">Your rooms.</h1>
        {list.length === 0 ? (
          <div className="bempty">
            <svg viewBox="0 0 120 150" className="bempty__drawing" aria-hidden="true">
              <path d="M10 140 V10 H40 M76 10 H110 V140" fill="none" stroke="currentColor" strokeWidth="5" strokeLinecap="square" />
              <path d="M40 10 V46 A36 36 0 0 0 76 10" fill="none" stroke="currentColor" strokeWidth="1" opacity=".6" />
              <rect x="18" y="112" width="84" height="22" rx="2" fill="none" stroke="currentColor" opacity=".6" />
              <rect x="52" y="90" width="16" height="12" rx="3" fill="none" stroke="currentColor" opacity=".6" />
              <circle cx="92" cy="123" r="5" fill="none" stroke="currentColor" opacity=".6" />
            </svg>
            <div>
              <p className="t-title">No bookings yet. Your pod is waiting.</p>
              {quiet && (
                <p className="muted">
                  Quietest room right now: {quiet.room.name} · {quiet.covered ? 'covered by your pass' : `${gel(quiet.hourly)} GEL/hr`}.
                </p>
              )}
              <div className="bempty__actions">
                {quiet && (
                  <button
                    className="btn btn--primary"
                    onClick={() => {
                      setDrawerOrigin(null)
                      openDrawer(quiet.room.id)
                    }}
                  >
                    Book {quiet.room.code} <span className="arrow">→</span>
                  </button>
                )}
                <button className="btn btn--outline" onClick={() => setView('book')}>See all rooms</button>
              </div>
            </div>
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
