import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FILTERS, useDemo, useHover, useRooms, useUi, type Filter } from '../data/store'
import { GRID_ORDER } from '../data/seed'
import { gel } from '../data/pricing'
import { FloorPlan, IS_FIRST_LOAD } from '../components/plan/FloorPlan'
import { RoomDrawing } from '../components/plan/RoomDrawing'
import { Odometer, TierPill } from '../components/ui'
import { setDrawerOrigin } from '../components/BookingDrawer'

type RoomInfo = ReturnType<typeof useRooms>[number]

function RoomCard({ info, index }: { info: RoomInfo; index: number }) {
  const { room, status, hourly, covered } = info
  const { tier } = useDemo()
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
      <button className="room-card__drawing" onClick={(e) => open(e.currentTarget)} aria-hidden="true" tabIndex={-1}>
        <RoomDrawing room={room} status={status.kind} aspect={wide ? 1.3 : 1.5} />
      </button>
      <div className="room-card__body">
        <h3 className="room-card__name t-title">{room.name.replace(' (Monitor)', '')}</h3>
        <div className="room-card__foot">
          <p className="price">
            <Odometer value={gel(hourly)} className={`price__num price__num--${covered ? 'pass' : tier.tone}`} />
            <span className="price__unit">GEL/hr</span>
          </p>
          <button
            className={`btn ${status.kind === 'free' ? 'btn--primary' : 'btn--outline'}`}
            onClick={(e) => open(e.currentTarget)}
          >
            {status.kind === 'free' ? 'Book' : 'Book later'}
            <span className="arrow">→</span>
          </button>
        </div>
      </div>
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
  const { tier, scenario } = useDemo()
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
          <p className="hero__sub">Quiet study rooms for students, two minutes from UG.</p>
          <div className="hero__tier">
            <TierPill tier={tier} extra={`${scenario.overall}% full`} />
          </div>
        </div>
        <div className="hero__plan">
          <FloorPlan variant="hero" intro={intro} />
        </div>
      </section>

      <section className="rooms shell" aria-label="Rooms">
        <div className="rail" role="group" aria-label="Filter rooms">
          {FILTERS.map((f) => (
            <button key={f.id} className="pill" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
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
            <button className="btn btn--outline" onClick={() => setFilter('all')}>Show all rooms</button>
          </div>
        )}
      </section>
    </>
  )
}
