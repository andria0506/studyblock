import { useLayoutEffect, useRef } from 'react'
import gsap from 'gsap'
import { useHover, useRooms, useUi } from '../../data/store'
import { VIEWBOX } from './geometry'
import { CommonAreas, RoomFurniture, Walls } from './Linework'

/** true only on the first visit of this browser session — gates the one hero peak */
export const IS_FIRST_LOAD = (() => {
  try {
    return !sessionStorage.getItem('sb-drawn') && !matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
})()

/** the hub as a pure drawing: walls, doors, furniture, and rooms tinted by live status */
export function FloorPlan({ variant, intro = false }: { variant: 'hero' | 'board'; intro?: boolean }) {
  const rooms = useRooms()
  const { hovered, setHovered } = useHover()
  const { openDrawer } = useUi()
  const svgRef = useRef<SVGSVGElement>(null)

  useLayoutEffect(() => {
    if (!intro || !IS_FIRST_LOAD || sessionStorage.getItem('sb-drawn')) return
    const ctx = gsap.context(() => {
      const q = gsap.utils.selector(svgRef)
      const draw = { strokeDasharray: 1, strokeDashoffset: 1 }
      gsap
        .timeline({ delay: 0.15, onComplete: () => sessionStorage.setItem('sb-drawn', '1') })
        .fromTo(q('.wall'), draw, { strokeDashoffset: 0, duration: 1.15, ease: 'power3.inOut', stagger: 0.028, clearProps: 'all' })
        .from(q('.plan-window'), { opacity: 0, duration: 0.4, stagger: 0.05, clearProps: 'opacity' }, '-=0.7')
        .fromTo(q('.door'), draw, { strokeDashoffset: 0, duration: 0.55, ease: 'power2.out', stagger: 0.035, clearProps: 'all' }, '-=0.5')
        .from(q('.room-fill, .room-hatch'), { opacity: 0, duration: 0.55, stagger: 0.045, ease: 'power2.out', clearProps: 'opacity' }, '-=0.4')
        .from(q('.plan-furn, .plan-common'), { opacity: 0, duration: 0.6, clearProps: 'opacity' }, '<')
    }, svgRef)
    return () => ctx.revert()
  }, [intro])

  return (
    <figure className={`plan plan--${variant}`}>
      <svg
        ref={svgRef}
        viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`}
        role="group"
        aria-label="Floor plan of UG Kostava Hub. Green rooms are free; select one to book it."
      >
        <g className="plan-rooms">
          {rooms.map(({ room, status }) => {
            const { x, y, w, h } = room.rect
            return (
              <g
                key={room.id}
                className="plan-room"
                data-status={status.kind}
                data-hover={hovered === room.id}
                role="button"
                tabIndex={0}
                aria-label={`${room.name}, ${status.kind === 'free' ? 'free' : status.kind === 'busy' ? 'busy' : 'booked by you'}`}
                onPointerEnter={() => setHovered(room.id)}
                onPointerLeave={() => setHovered(null)}
                onFocus={() => setHovered(room.id)}
                onBlur={() => setHovered(null)}
                onClick={() => openDrawer(room.id)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    openDrawer(room.id)
                  }
                }}
              >
                <rect className="room-fill" x={x} y={y} width={w} height={h} />
                {status.kind === 'busy' && <rect className="room-hatch" x={x} y={y} width={w} height={h} fill="url(#hatch-busy)" />}
                <RoomFurniture id={room.id} />
                <rect className="room-outline" x={x + 1.5} y={y + 1.5} width={w - 3} height={h - 3} />
              </g>
            )
          })}
        </g>
        <CommonAreas />
        <Walls />
      </svg>
    </figure>
  )
}
