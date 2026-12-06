import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'motion/react'
import { dayLabel, useDemo, useNowMin, useRooms, useUi, type Booking } from '../data/store'
import { HUB, roomById, zoneBadge, type Room } from '../data/seed'
import {
  ADDONS, DURATIONS, SLOTS, fmtMin, gel, quote, toMin,
  type AddonId, type DurationKey,
} from '../data/pricing'
import { RoomDrawing } from './plan/RoomDrawing'
import { LiveClock, Magnetic, SplitFlap, StatusPill, fmtMult, useMediaQuery } from './ui'

/* the card drawing that was clicked — the drawer's drawing flies out of it */
let origin: DOMRect | null = null
export const setDrawerOrigin = (r: DOMRect | null) => {
  origin = r
}

const DRAWER_W = 500
const DRAWING_ASPECT = 1.9

export function BookingDrawer() {
  const { drawerRoom, closeDrawer } = useUi()
  const room = drawerRoom ? roomById(drawerRoom) : null
  const mobile = useMediaQuery('(max-width: 760px)')
  return createPortal(
    <AnimatePresence>
      {room && <DrawerInner key={room.id} room={room} mobile={mobile} onClose={closeDrawer} />}
    </AnimatePresence>,
    document.body,
  )
}

function Flyer({ room, status, from, to, onDone }: { room: Room; status: string; from: DOMRect; to: DOMRect; onDone: () => void }) {
  const h0 = from.width / DRAWING_ASPECT
  const sx = from.width / to.width
  const dx = from.left - to.left
  const dy = from.top + (from.height - h0) / 2 - to.top
  return (
    <motion.div
      className="flyer"
      style={{ left: to.left, top: to.top, width: to.width, height: to.height, transformOrigin: '0 0' }}
      initial={{ x: dx, y: dy, scale: sx }}
      animate={{
        x: [dx, dx * 0.42, 0],
        y: [dy, dy * 0.42 - 70, 0],
        scale: [sx, (sx + 1) / 2 + 0.04, 1],
        transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1], times: [0, 0.45, 1] },
      }}
      onAnimationComplete={onDone}
    >
      <RoomDrawing room={room} status={status as never} aspect={DRAWING_ASPECT} />
    </motion.div>
  )
}

function DrawerInner({ room, mobile, onClose }: { room: Room; mobile: boolean; onClose: () => void }) {
  const { tier, state, book, rebookNextWeek } = useDemo()
  const { setView, toast } = useUi()
  const info = useRooms().find((r) => r.room.id === room.id)!
  const nowMin = useNowMin()
  const reduce = useReducedMotion()
  const dragControls = useDragControls()
  const panelRef = useRef<HTMLDivElement>(null)
  const drawingRef = useRef<HTMLDivElement>(null)
  const restoreFocus = useRef<HTMLElement | null>(null)

  const blockedUntil =
    info.status.kind === 'busy' ? toMin(info.status.at) : info.status.kind === 'yours' ? info.status.booking.endMin : 0
  const canNow = info.status.kind === 'free'
  const slots = SLOTS.map((s) => ({ label: s, disabled: toMin(s) <= nowMin || toMin(s) < blockedUntil }))

  const [duration, setDuration] = useState<DurationKey>('1h')
  const [start, setStart] = useState<string>(() => (canNow ? 'now' : slots.find((s) => !s.disabled)?.label ?? '22:00'))
  const [addons, setAddons] = useState<AddonId[]>([])
  const [repeat, setRepeat] = useState(false)
  const [done, setDone] = useState<Booking | null>(null)
  const [dip, setDip] = useState(false)
  const [flight, setFlight] = useState<{ from: DOMRect; to: DOMRect } | null>(null)
  const [landed, setLanded] = useState(true)

  const effStart = duration === 'late' ? '22:00' : start
  const q = quote(room, tier.multiplier, duration, addons, state.passActive)
  const previews = useMemo(
    () => DURATIONS.map((d) => quote(room, tier.multiplier, d.key, [], state.passActive)),
    [room, tier.multiplier, state.passActive],
  )
  const startMin = effStart === 'now' ? nowMin : toMin(effStart)
  const endMin = duration === 'day' ? 23 * 60 + 59 : duration === 'late' ? 30 * 60 : startMin + q.hours * 60
  const startInvalid = effStart !== 'now' && slots.find((s) => s.label === effStart)?.disabled
  const nowInvalid = effStart === 'now' && !canNow

  /* fly the clicked card's drawing into the drawer header (desktop) */
  useLayoutEffect(() => {
    restoreFocus.current = document.activeElement as HTMLElement
    const el = drawingRef.current
    if (!el || !origin || mobile || reduce) return
    const finalLeft = window.innerWidth - Math.min(DRAWER_W, window.innerWidth)
    const to = new DOMRect(finalLeft + el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight)
    setFlight({ from: origin, to })
    setLanded(false)
    origin = null
  }, [mobile, reduce])

  useEffect(() => {
    panelRef.current?.focus({ preventScroll: true })
    const prev = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    return () => {
      document.documentElement.style.overflow = prev
      restoreFocus.current?.focus?.({ preventScroll: true })
    }
  }, [])

  const confirm = () => {
    if (done || startInvalid || nowInvalid) return
    setDip(true)
    setTimeout(() => {
      const b = book({
        roomId: room.id,
        dayOffset: 0,
        startMin,
        endMin,
        duration,
        addons,
        repeatWeekly: repeat,
        roomTotal: q.roomCost - q.passCredit,
        addonsTotal: q.addonsCost,
        total: q.total,
        multiplier: tier.multiplier,
        covered: q.covered,
      })
      setDip(false)
      setDone(b)
      panelRef.current?.querySelector('[data-lenis-prevent]')?.scrollTo({ top: 0 })
    }, reduce ? 0 : 90)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        confirm()
      } else if (e.key === 'Tab' && panelRef.current) {
        const f = panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), [tabindex="0"]')
        if (!f.length) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const toggleAddon = (id: AddonId) => setAddons((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]))
  const statusKind = info.status.kind

  const panelMotion = mobile
    ? {
        initial: { y: '100%' },
        animate: { y: 0, transition: { type: 'spring' as const, stiffness: 380, damping: 40 } },
        exit: { y: '100%', transition: { duration: 0.24, ease: [0.7, 0, 0.84, 0] as const } },
      }
    : {
        initial: { x: '100%' },
        animate: { x: 0, transition: { type: 'spring' as const, stiffness: 420, damping: 44 } },
        exit: { x: '100%', transition: { duration: 0.26, ease: [0.7, 0, 0.84, 0] as const } },
      }

  return (
    <>
      <motion.div
        className="scrim"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1, transition: { duration: 0.24 } }}
        exit={{ opacity: 0, transition: { duration: 0.18 } }}
      />
      <motion.div
        ref={panelRef}
        className={`drawer ${mobile ? 'drawer--sheet' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        style={mobile ? undefined : { width: Math.min(DRAWER_W, typeof window !== 'undefined' ? window.innerWidth : DRAWER_W) }}
        drag={mobile ? 'y' : false}
        dragListener={false}
        dragControls={dragControls}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.06, bottom: 0.7 }}
        onDragEnd={(_, i) => {
          if (i.offset.y > 120 || i.velocity.y > 600) onClose()
        }}
        {...panelMotion}
      >
        {mobile && (
          <div className="drawer__grab" onPointerDown={(e) => dragControls.start(e)} aria-hidden="true">
            <span />
          </div>
        )}
        <div className="drawer__scroll" data-lenis-prevent>
          <header className="drawer__head" onPointerDown={(e) => mobile && dragControls.start(e)}>
            <div className="drawer__topline">
              <p className="t-label">
                {room.code} · {zoneBadge(room)} · {HUB.address}
              </p>
              <button className="drawer__close" onClick={onClose} aria-label="Close">
                <span className="kbd">Esc</span>
              </button>
            </div>
            <h2 id="drawer-title" className="drawer__title">{room.name}</h2>
            {!done && <StatusPill status={info.status} />}
            <div ref={drawingRef} className="drawer__drawing" style={{ opacity: landed ? 1 : 0 }}>
              <RoomDrawing room={room} status={done ? 'yours' : statusKind} aspect={DRAWING_ASPECT} />
            </div>
          </header>

          {done ? (
            <Confirmation
              booking={done}
              room={room}
              onBookings={() => {
                onClose()
                setView('bookings')
              }}
              onRebook={() => {
                const b = rebookNextWeek(done.id)
                if (b) toast({ title: `Rebooked · ${b.code}`, sub: `${room.name} · ${dayLabel(7)} · ${fmtMin(b.startMin)}` })
              }}
              onClose={onClose}
            />
          ) : (
            <div className="drawer__body">
              <p className="drawer__included t-small">
                <span className="t-label">Included</span>
                {room.amenities.filter((a) => !/Wi-Fi/.test(a)).slice(0, 3).join(' · ')} · Gigabit Wi-Fi · free filter coffee &amp; tea
              </p>

              <fieldset className="step">
                <legend className="t-label"><span className="step__n">01</span> Duration</legend>
                <div className="seg seg--dur">
                  {DURATIONS.map((d, i) => {
                    const p = previews[i]
                    return (
                      <button
                        key={d.key}
                        type="button"
                        className="seg__opt"
                        aria-pressed={duration === d.key}
                        onClick={() => setDuration(d.key)}
                      >
                        <span className="seg__label">{d.label}</span>
                        <span className="seg__sub tnum">
                          {p.covered ? 'Pass' : `${gel(p.roomCost)} GEL`}
                          {d.sub ? ` · ${d.sub}` : ''}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </fieldset>

              <fieldset className="step">
                <legend className="t-label"><span className="step__n">02</span> Start time</legend>
                <div className="chips">
                  <button
                    type="button"
                    className="chip chip--now"
                    aria-pressed={effStart === 'now'}
                    disabled={!canNow || duration === 'late'}
                    onClick={() => setStart('now')}
                  >
                    {canNow && <i className="dot dot--live" />} Right Now <span className="tnum muted">{fmtMin(nowMin)}</span>
                  </button>
                  {slots.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      className="chip tnum"
                      aria-pressed={effStart === s.label}
                      disabled={s.disabled || (duration === 'late' && s.label !== '22:00')}
                      onClick={() => setStart(s.label)}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                {duration === 'late' ? (
                  <p className="step__note t-small">Late-Night Pass always runs 22:00–06:00. Flat price, no surge.</p>
                ) : !canNow ? (
                  <p className="step__note t-small">
                    {statusKind === 'yours' ? 'You already have this room until' : 'Occupied until'}{' '}
                    {statusKind === 'busy' ? info.status.at : fmtMin(blockedUntil)}. Pick a later start.
                  </p>
                ) : null}
              </fieldset>

              <fieldset className="step">
                <legend className="t-label"><span className="step__n">03</span> Add-ons</legend>
                <ul className="checks">
                  {ADDONS.map((a) => (
                    <li key={a.id}>
                      <label className="check">
                        <input type="checkbox" checked={addons.includes(a.id)} onChange={() => toggleAddon(a.id)} />
                        <span className="check__box" aria-hidden="true">
                          <svg viewBox="0 0 12 12"><path d="M2.5 6.2 L5 8.6 L9.6 3.6" pathLength={1} /></svg>
                        </span>
                        <span className="check__label">{a.label}</span>
                        <span className="check__price tnum">{a.note}</span>
                      </label>
                    </li>
                  ))}
                </ul>
              </fieldset>

              <fieldset className="step">
                <legend className="t-label"><span className="step__n">04</span> Repeat</legend>
                <label className="check check--repeat">
                  <input type="checkbox" checked={repeat} onChange={() => setRepeat((r) => !r)} />
                  <span className="check__box" aria-hidden="true">
                    <svg viewBox="0 0 12 12"><path d="M2.5 6.2 L5 8.6 L9.6 3.6" pathLength={1} /></svg>
                  </span>
                  <span className="check__label">
                    Repeat every week, same room &amp; time
                    <span className="muted t-small">For clubs and project teams. Skip any week.</span>
                  </span>
                </label>
              </fieldset>

              <div className="breakdown" aria-live="polite">
                {q.flat ? (
                  <div className="bd-row">
                    <span>{duration === 'day' ? 'Full Day pass' : 'Late-Night pass'} · flat, no surge</span>
                    <span className="tnum">{gel(q.roomCost)}</span>
                  </div>
                ) : (
                  <>
                    <div className="bd-row">
                      <span>
                        Base rate {gel(room.baseHourlyGel)} GEL/hr × {q.hours} h
                      </span>
                      <span className="tnum">{gel(q.baseCost)}</span>
                    </div>
                    <div className={`bd-row bd-row--${tier.tone}`}>
                      <span>
                        Live demand · {tier.label} ×{fmtMult(tier.multiplier)}
                      </span>
                      <span className="tnum">
                        {q.demandDelta > 0 ? '+' : q.demandDelta < 0 ? '−' : '±'}
                        {gel(Math.abs(q.demandDelta))}
                      </span>
                    </div>
                  </>
                )}
                {q.covered && (
                  <div className="bd-row bd-row--pass">
                    <span>Exam Crunch Pass · silent pods covered</span>
                    <span className="tnum">−{gel(q.passCredit)}</span>
                  </div>
                )}
                {addons.map((id) => {
                  const a = ADDONS.find((x) => x.id === id)!
                  return (
                    <div key={id} className="bd-row">
                      <span>{a.label}{a.price === 0 ? ' · deposit at desk' : ''}</span>
                      <span className="tnum">+{gel(a.price)}</span>
                    </div>
                  )
                })}
                <div className="bd-total">
                  <span>Total</span>
                  <span className="tnum">
                    {gel(q.total)} <small>GEL</small>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {!done && (
          <div className="drawer__foot">
            <p className="drawer__when t-small tnum">
              {dayLabel(0)} · {effStart === 'now' ? `now (${fmtMin(nowMin)})` : effStart}–{fmtMin(endMin)}
              {repeat ? ' · weekly' : ''}
            </p>
            <Magnetic className="drawer__cta-wrap" max={5}>
              <motion.button
                className="btn btn--primary btn--lg drawer__cta"
                onClick={confirm}
                disabled={!!startInvalid || nowInvalid}
                animate={dip ? { scale: 0.96, y: 2 } : { scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 700, damping: 30 }}
              >
                <span>Confirm Booking (Demo)</span>
                <span className="drawer__cta-total tnum">{gel(q.total)} GEL</span>
              </motion.button>
            </Magnetic>
            <p className="drawer__hint t-label">
              <span className="kbd">Ctrl</span> + <span className="kbd">↵</span> to confirm
            </p>
          </div>
        )}
      </motion.div>
      {flight && !landed && (
        <Flyer
          room={room}
          status={statusKind}
          from={flight.from}
          to={flight.to}
          onDone={() => {
            setLanded(true)
            setFlight(null)
          }}
        />
      )}
    </>
  )
}

function Confirmation({
  booking,
  room,
  onBookings,
  onRebook,
  onClose,
}: {
  booking: Booking
  room: Room
  onBookings: () => void
  onRebook: () => void
  onClose: () => void
}) {
  const [rebooked, setRebooked] = useState(false)
  const addons = booking.addons.map((id) => ADDONS.find((a) => a.id === id)!.label)
  return (
    <motion.div
      className="done"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }}
    >
      <p className="t-label done__eyebrow">
        <i className="dot" /> Booking confirmed · <LiveClock short />
      </p>
      <p className="done__title">You're in.</p>
      <div className="done__pin">
        <span className="t-label">Entry PIN</span>
        <SplitFlap text={booking.code} delay={180} />
      </div>
      <dl className="done__facts">
        <div>
          <dt className="t-label">When</dt>
          <dd className="tnum">
            {dayLabel(0)} · {fmtMin(booking.startMin)}–{fmtMin(booking.endMin)}
            {booking.repeatWeekly ? ' · every week' : ''}
          </dd>
        </div>
        <div>
          <dt className="t-label">Where</dt>
          <dd>{room.name} · {HUB.address}</dd>
        </div>
        {addons.length > 0 && (
          <div>
            <dt className="t-label">Add-ons</dt>
            <dd>{addons.join(', ')}</dd>
          </div>
        )}
        <div>
          <dt className="t-label">Paid</dt>
          <dd className="tnum">
            {gel(booking.total)} GEL{booking.covered ? ' · room covered by Crunch Pass' : ` · at ×${fmtMult(booking.multiplier)}`}
          </dd>
        </div>
      </dl>
      <p className="done__note t-small muted">
        Show the PIN at the door or type it on the keypad. Filter coffee and tea are in the pantry, on the house.
      </p>
      <div className="done__actions">
        <button className="btn btn--primary" onClick={onBookings}>
          See my bookings <span className="arrow">→</span>
        </button>
        <button
          className="btn btn--outline"
          disabled={rebooked}
          onClick={() => {
            onRebook()
            setRebooked(true)
          }}
        >
          {rebooked ? 'Next week booked' : 'Rebook same time next week'}
        </button>
        <button className="btn btn--ghost" onClick={onClose}>Done</button>
      </div>
    </motion.div>
  )
}
