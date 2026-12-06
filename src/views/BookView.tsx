import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FILTERS, useDemo, useHover, useRooms, useUi, type Filter } from '../data/store'
import { GRID_ORDER, capacityLabel, zoneBadge } from '../data/seed'
import { gel } from '../data/pricing'
import { FloorPlan, IS_FIRST_LOAD } from '../components/plan/FloorPlan'
import { RoomDrawing } from '../components/plan/RoomDrawing'
import { LiveClock, Magnetic, Odometer, StatusPill, TierPill } from '../components/ui'
import { PricingExplainer } from '../components/chrome'
import { setDrawerOrigin } from '../components/BookingDrawer'

type RoomInfo = ReturnType<typeof useRooms>[number]

function OccupancyMeter({ label, value, tone }: { label: string; value: number; tone: string }) {
  const ticks = 20
  const on = Math.round((value / 100) * ticks)
  return (
    <div className="meter" data-tone={tone}>
      <span className="t-label">{label}</span>
      <span className="meter__value">
        <Odometer value={String(value)} />
        <span className="meter__unit">% full</span>
      </span>
      <span className="meter__ticks" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        {Array.from({ length: ticks }, (_, i) => (
          <i key={i} className={i < on ? 'on' : ''} style={{ transitionDelay: `${i * 14}ms` }} />
        ))}
      </span>
    </div>
  )
}

function StatusStrip() {
  const { scenario, tier } = useDemo()
  return (
    <div className="strip">
      <OccupancyMeter label="Quiet zone" value={scenario.quietZone} tone={tier.tone} />
      <OccupancyMeter label="Overall hub" value={scenario.overall} tone={tier.tone} />
      <div className="strip__price">
        <span className="t-label">Price right now</span>
        <TierPill tier={tier} />
        <PricingExplainer />
      </div>
      <p className="strip__perks t-label">
        <span>Free filter coffee &amp; tea</span>
        <span>Gigabit Wi-Fi</span>
        <span>Student-only</span>
      </p>
    </div>
  )
}

function Price({ info }: { info: RoomInfo }) {
  const { tier } = useDemo()
  const { room, hourly, covered } = info
  const changed = !covered && tier.multiplier !== 1
  return (
    <div className="price">
      <div className="price__now">
        <Odometer value={gel(hourly)} className={`price__num price__num--${covered ? 'pass' : tier.tone}`} />
        <span className="price__unit">GEL/hr</span>
      </div>
      <div className="price__meta t-small">
        {covered ? (
          <span className="price__covered">Covered by Crunch Pass · was {gel(room.baseHourlyGel)}</span>
        ) : (
          <>
            <span className={`price__was ${changed ? 'is-on' : ''}`} aria-hidden={!changed}>
              {gel(room.baseHourlyGel)}
            </span>
            {changed && <span className="sr-only">base price {gel(room.baseHourlyGel)} GEL</span>}
            <span>Day pass {room.dayPassGel} GEL</span>
          </>
        )}
      </div>
    </div>
  )
}

function RoomCard({ info, index }: { info: RoomInfo; index: number }) {
  const { room, status } = info
  const { openDrawer } = useUi()
  const { hovered, setHovered } = useHover()
  const wide = room.type === 'Team Whiteboard Room'
  const open = (el: HTMLElement | null) => {
    const d = el?.closest('.room-card')?.querySelector('.room-card__drawing')
    setDrawerOrigin(d ? d.getBoundingClientRect() : null)
    openDrawer(room.id)
  }
  return (
    <motion.li
      layout
      className={`room-card ${wide ? 'room-card--wide' : ''}`}
      data-status={status.kind}
      data-hover={hovered === room.id}
      onPointerEnter={() => setHovered(room.id)}
      onPointerLeave={() => setHovered(null)}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1], delay: index * 0.04 } }}
      exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.14 } }}
      transition={{ layout: { duration: 0.32, ease: [0.16, 1, 0.3, 1] } }}
    >
      <header className="room-card__meta t-label">
        <span className="room-card__code">{room.code}</span>
        <span className={`zone zone--${room.type === 'Silent Solo Pod' ? 'silent' : 'team'}`}>{zoneBadge(room)}</span>
        <span className="room-card__cap">{capacityLabel(room)}</span>
      </header>
      <button className="room-card__drawing" onClick={(e) => open(e.currentTarget)} aria-hidden="true" tabIndex={-1}>
        <RoomDrawing room={room} status={status.kind} aspect={wide ? 1.3 : 1.5} />
      </button>
      <div className="room-card__body">
        <h3 className="room-card__name t-title">{room.name}</h3>
        <StatusPill status={status} />
        {status.kind !== 'yours' && status.upcoming && (
          <span className="room-card__upcoming t-small">
            You've booked it from {String(Math.floor(status.upcoming.startMin / 60)).padStart(2, '0')}:
            {String(status.upcoming.startMin % 60).padStart(2, '0')}
          </span>
        )}
        <ul className="tags" aria-label="Equipment">
          {room.amenities.slice(0, wide ? 5 : 4).map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ul>
      </div>
      <footer className="room-card__foot">
        <Price info={info} />
        <Magnetic>
          <button
            className={`btn ${status.kind === 'free' ? 'btn--primary' : 'btn--outline'}`}
            onClick={(e) => open(e.currentTarget)}
          >
            {status.kind === 'free' ? 'Book' : status.kind === 'busy' ? 'Book for later' : 'Book again'}
            <span className="arrow">→</span>
          </button>
        </Magnetic>
      </footer>
    </motion.li>
  )
}

function matches(info: RoomInfo, f: Filter) {
  if (f === 'all') return true
  if (f === 'open') return info.status.kind === 'free'
  return info.room.type === f
}

export function BookView() {
  const rooms = useRooms()
  const { filter, setFilter } = useUi()
  const free = rooms.filter((r) => r.status.kind === 'free').length
  const [shown, setShown] = useState(IS_FIRST_LOAD ? 0 : free)
  const [intro] = useState(IS_FIRST_LOAD && !sessionStorage.getItem('sb-drawn'))

  useEffect(() => {
    if (!intro) return setShown(free)
    const t = setTimeout(() => setShown(free), 1250)
    return () => clearTimeout(t)
  }, [free, intro])

  const ordered = GRID_ORDER.map((id) => rooms.find((r) => r.room.id === id)!)
  const visible = ordered.filter((r) => matches(r, filter))

  return (
    <>
      <section className={`hero shell ${intro ? 'is-intro' : ''}`} aria-labelledby="hero-title">
        <div className="hero__copy">
          <p className="t-label hero__eyebrow">
            <span>A-101</span>
            <span>Ground floor</span>
            <span>Kostava St</span>
            <span>Live <LiveClock /></span>
          </p>
          <h1 id="hero-title" className="hero__title">
            <span className="sr-only">{free} rooms open right now</span>
            <span className="hero__num t-giant" aria-hidden="true">
              <Odometer value={String(shown)} slow />
            </span>
            <span className="hero__words" aria-hidden="true">
              <span className="line"><span style={{ '--i': 0 } as React.CSSProperties}>rooms open</span></span>
              <span className="line"><span style={{ '--i': 1 } as React.CSSProperties}>right now</span></span>
            </span>
          </h1>
          <p className="hero__sub">
            of 6 at UG Kostava Hub, two minutes from campus. Dead-silent pods, duo booths and whiteboard rooms for verified
            students. Coffee and tea are on us.
          </p>
          <StatusStrip />
        </div>
        <div className="hero__plan">
          <FloorPlan variant="hero" intro={intro} />
        </div>
      </section>

      <section className="rooms shell" aria-label="Rooms">
        <div className="rail">
          <div className="rail__pills" role="group" aria-label="Filter rooms">
            {FILTERS.map((f) => {
              const n = rooms.filter((r) => matches(r, f.id)).length
              return (
                <button key={f.id} className="pill" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
                  {f.label}
                  <span className="pill__count tnum">{n}</span>
                </button>
              )
            })}
          </div>
          <p className="rail__meta t-label">
            Showing {visible.length} of {rooms.length}
            <span className="kbd-hint"> · <span className="kbd">F</span> to cycle</span>
          </p>
        </div>

        <motion.ul className="room-grid" layout>
          <AnimatePresence mode="popLayout" initial={true}>
            {visible.map((info, i) => (
              <RoomCard key={info.room.id} info={info} index={i} />
            ))}
          </AnimatePresence>
        </motion.ul>
        {visible.length === 0 && (
          <div className="empty">
            <p className="t-title">Nothing's free this minute.</p>
            <p className="muted">Silent Pod 03 frees up at 15:00 and Whiteboard Room 02 at 15:30. Book either one for later.</p>
            <button className="btn btn--outline" onClick={() => setFilter('all')}>Show all rooms</button>
          </div>
        )}
      </section>
    </>
  )
}
