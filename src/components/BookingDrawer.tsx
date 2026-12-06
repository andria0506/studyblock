import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, useDragControls, useReducedMotion } from 'motion/react'
import { useDemo, useNowMin, useRooms, useUi, type Booking } from '../data/store'
import { roomById, type Room } from '../data/seed'
import { ADDONS, DURATIONS, SLOTS, fmtMin, gel, quote, toMin, type AddonId, type DurationKey } from '../data/pricing'
import { RoomDrawing } from './plan/RoomDrawing'
import { Magnetic, SplitFlap, useMediaQuery } from './ui'

/* the card drawing that was clicked — the drawer's drawing flies out of it */
let origin: DOMRect | null = null
export const setDrawerOrigin = (r: DOMRect | null) => {
  origin = r
}

const DRAWER_W = 480
const DRAWING_ASPECT = 1.9
const SHORT_ADDON: Record<AddonId, string> = { monitor: '+2', adapter: 'Free', locker: '+1' }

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

function Check({ checked, onChange, label, note }: { checked: boolean; onChange: () => void; label: string; note?: string }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className="check__box" aria-hidden="true">
        <svg viewBox="0 0 12 12"><path d="M2.5 6.2 L5 8.6 L9.6 3.6" pathLength={1} /></svg>
      </span>
      <span className="check__label">{label}</span>
      {note && <span className="check__price tnum">{note}</span>}
    </label>
  )
}

function DrawerInner({ room, mobile, onClose }: { room: Room; mobile: boolean; onClose: () => void }) {
  const { tier, state, book } = useDemo()
  const { setView } = useUi()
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
  const startMin = effStart === 'now' ? nowMin : toMin(effStart)
  const endMin = duration === 'day' ? 23 * 60 + 59 : duration === 'late' ? 30 * 60 : startMin + q.hours * 60
  const invalid = (effStart === 'now' && !canNow) || (effStart !== 'now' && !!slots.find((s) => s.label === effStart)?.disabled)

  /* fly the clicked card's drawing into the drawer header (desktop) */
  useLayoutEffect(() => {
    restoreFocus.current = document.activeElement as HTMLElement
    const el = drawingRef.current
    if (!el || !origin || mobile || reduce) return
    const finalLeft = window.innerWidth - Math.min(DRAWER_W, window.innerWidth)
    setFlight({ from: origin, to: new DOMRect(finalLeft + el.offsetLeft, el.offsetTop, el.offsetWidth, el.offsetHeight) })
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
    if (done || invalid) return
    setDip(true)
    setTimeout(() => {
      setDone(
        book({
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
        }),
      )
      setDip(false)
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
        const f = panelRef.current.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled)')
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
              <h2 id="drawer-title" className="drawer__title">{room.name.replace(' (Monitor)', '')}</h2>
              <button className="drawer__close" onClick={onClose} aria-label="Close">
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path d="M2 2 L12 12 M12 2 L2 12" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                </svg>
              </button>
            </div>
            <div ref={drawingRef} className="drawer__drawing" style={{ opacity: landed ? 1 : 0 }}>
              <RoomDrawing room={room} status={done ? 'yours' : statusKind} aspect={DRAWING_ASPECT} />
            </div>
          </header>

          {done ? (
            <motion.div
              className="done"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: [0.16, 1, 0.3, 1] } }}
            >
              <p className="done__title">You're in.</p>
              <SplitFlap text={done.code} delay={180} />
              <p className="done__when tnum">
                Today · {fmtMin(done.startMin)}–{fmtMin(done.endMin)}
              </p>
              <div className="done__actions">
                <button
                  className="btn btn--primary"
                  onClick={() => {
                    onClose()
                    setView('bookings')
                  }}
                >
                  My bookings <span className="arrow">→</span>
                </button>
                <button className="btn btn--ghost" onClick={onClose}>Done</button>
              </div>
            </motion.div>
          ) : (
            <div className="drawer__body">
              <fieldset className="step">
                <legend className="t-label">Duration</legend>
                <div className="seg seg--dur">
                  {DURATIONS.map((d) => (
                    <button
                      key={d.key}
                      type="button"
                      className="seg__opt"
                      aria-pressed={duration === d.key}
                      onClick={() => setDuration(d.key)}
                    >
                      {d.key === 'late' ? 'Late Night' : d.label}
                    </button>
                  ))}
                </div>
              </fieldset>

              <fieldset className="step">
                <legend className="t-label">Start</legend>
                <div className="chips">
                  <button
                    type="button"
                    className="chip"
                    aria-pressed={effStart === 'now'}
                    disabled={!canNow || duration === 'late'}
                    onClick={() => setStart('now')}
                  >
                    Now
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
              </fieldset>

              <fieldset className="step">
                <legend className="t-label">Extras</legend>
                <div className="checks">
                  {ADDONS.map((a) => (
                    <Check
                      key={a.id}
                      checked={addons.includes(a.id)}
                      onChange={() => toggleAddon(a.id)}
                      label={a.label.replace('Extra 24" USB-C Monitor', 'Extra monitor').replace('HDMI / USB-C Adapter Kit', 'Adapter kit')}
                      note={SHORT_ADDON[a.id]}
                    />
                  ))}
                  <Check checked={repeat} onChange={() => setRepeat((r) => !r)} label="Repeat every week" />
                </div>
              </fieldset>
            </div>
          )}
        </div>

        {!done && (
          <div className="drawer__foot">
            <Magnetic className="drawer__cta-wrap" max={5}>
              <motion.button
                className="btn btn--primary btn--lg drawer__cta"
                onClick={confirm}
                disabled={invalid}
                animate={dip ? { scale: 0.96, y: 2 } : { scale: 1, y: 0 }}
                transition={{ type: 'spring', stiffness: 700, damping: 30 }}
              >
                <span>Confirm booking</span>
                <span className="drawer__cta-total tnum">{gel(q.total)} GEL</span>
              </motion.button>
            </Magnetic>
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
