import { useLayoutEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useHover, useRooms, useUi } from '../../data/store'
import { gel } from '../../data/pricing'
import type { Room } from '../../data/seed'
import { LABELS, VIEWBOX } from './geometry'
import { Annotations, CommonAreas, RoomFurniture, Walls } from './Linework'

/** true only on the first visit of this browser session — gates the one hero peak */
export const IS_FIRST_LOAD = (() => {
  try {
    return !sessionStorage.getItem('sb-drawn') && !matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
})()

function RoomDims({ room }: { room: Room }) {
  const { x, y, w, h } = room.rect
  const i = 7
  return (
    <g className="room-dims" aria-hidden="true">
      <line x1={x + 6} y1={y + i} x2={x + w - 6} y2={y + i} />
      <path d={`M${x + 2} ${y + i + 4} L${x + 10} ${y + i - 4} M${x + w - 10} ${y + i + 4} L${x + w - 2} ${y + i - 4}`} />
      <text x={x + w / 2} y={y + i + 3} textAnchor="middle">{(w / 40).toFixed(2)}</text>
      <line x1={x + i} y1={y + 6} x2={x + i} y2={y + h - 6} />
      <path d={`M${x + i - 4} ${y + 10} L${x + i + 4} ${y + 2} M${x + i - 4} ${y + h - 2} L${x + i + 4} ${y + h - 10}`} />
      <text x={x + i} y={y + h / 2} textAnchor="middle" transform={`rotate(-90 ${x + i} ${y + h / 2})`} dy={3}>
        {(h / 40).toFixed(2)}
      </text>
    </g>
  )
}

export function FloorPlan({ variant, intro = false }: { variant: 'hero' | 'board'; intro?: boolean }) {
  const rooms = useRooms()
  const { hovered, setHovered } = useHover()
  const { openDrawer, toast } = useUi()
  const svgRef = useRef<SVGSVGElement>(null)
  const crossRef = useRef<SVGGElement>(null)
  const coffee = useRef<number[]>([])
  const [brew, setBrew] = useState(0)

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
        .from(q('.room-label'), { opacity: 0, y: 5, duration: 0.45, stagger: 0.045, ease: 'power3.out', clearProps: 'all' }, '-=0.35')
        .from(q('.plan-anno > g'), { opacity: 0, duration: 0.5, stagger: 0.07, clearProps: 'opacity' }, '-=0.45')
    }, svgRef)
    return () => ctx.revert()
  }, [intro])

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const g = crossRef.current
    const svg = svgRef.current
    if (!g || !svg || e.pointerType !== 'mouse') return
    const ctm = svg.getScreenCTM()
    if (!ctm) return
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse())
    const inside = p.x >= 0 && p.x <= 760 && p.y >= 0 && p.y <= 480
    g.style.opacity = inside ? '1' : '0'
    if (!inside) return
    const [v, hz, t] = g.children as unknown as [SVGLineElement, SVGLineElement, SVGTextElement]
    v.setAttribute('x1', String(p.x))
    v.setAttribute('x2', String(p.x))
    hz.setAttribute('y1', String(p.y))
    hz.setAttribute('y2', String(p.y))
    const flip = p.x > 640
    t.setAttribute('x', String(p.x + (flip ? -10 : 10)))
    t.setAttribute('y', String(p.y - 10))
    t.setAttribute('text-anchor', flip ? 'end' : 'start')
    t.textContent = `x ${(p.x / 40).toFixed(2)} · y ${(p.y / 40).toFixed(2)} m`
  }

  const onCoffee = () => {
    const now = performance.now()
    coffee.current = [...coffee.current.filter((t) => now - t < 1600), now]
    if (coffee.current.length >= 3) {
      coffee.current = []
      setBrew((b) => b + 1)
      toast({ title: "Filter coffee's on us.", sub: "That's your 3rd cup — exams, huh?", tone: 'ink' })
    }
  }

  return (
    <figure className={`plan plan--${variant}`}>
      <svg
        ref={svgRef}
        viewBox={`${VIEWBOX.x} ${VIEWBOX.y} ${VIEWBOX.w} ${VIEWBOX.h}`}
        role="group"
        aria-label="Live floor plan of UG Kostava Hub. Select a room to book it."
        onPointerMove={onMove}
        onPointerLeave={() => {
          if (crossRef.current) crossRef.current.style.opacity = '0'
        }}
      >
        <g className="plan-rooms">
          {rooms.map(({ room, status, hourly, covered }) => {
            const { x, y, w, h } = room.rect
            const l = LABELS[room.id]
            const label =
              status.kind === 'free' ? `free until ${status.until}`
              : status.kind === 'busy' ? `busy, free at ${status.at}`
              : `booked by you until ${status.until}`
            return (
              <g
                key={room.id}
                className="plan-room"
                data-status={status.kind}
                data-hover={hovered === room.id}
                role="button"
                tabIndex={0}
                aria-label={`${room.name}, ${label}, ${covered ? 'covered by Crunch Pass' : `${gel(hourly)} GEL per hour`}`}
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
                <g className="room-label">
                  <text className="code" x={l.x} y={l.y}>
                    {room.code}
                    {status.kind === 'yours' ? ' · YOU' : ''}
                  </text>
                  <text key={`${hourly}-${covered}`} className="price" x={l.x} y={l.y + 15}>
                    {covered ? 'PASS' : `${gel(hourly)} GEL/h`}
                  </text>
                </g>
                {hovered === room.id && <RoomDims room={room} />}
                <rect className="room-outline" x={x + 1.5} y={y + 1.5} width={w - 3} height={h - 3} />
              </g>
            )
          })}
        </g>
        <CommonAreas onCoffee={onCoffee} brew={brew} />
        <Walls />
        <Annotations />
        <g ref={crossRef} className="plan-cross" aria-hidden="true">
          <line x1={0} y1={-6} x2={0} y2={486} />
          <line x1={-6} y1={0} x2={766} y2={0} />
          <text />
        </g>
      </svg>
      {variant === 'hero' && (
        <figcaption className="plan-legend t-label">
          <span><i className="sw sw--free" /> Free now</span>
          <span><i className="sw sw--busy" /> Busy</span>
          <span><i className="sw sw--yours" /> Yours</span>
          <span className="plan-legend__hint">
            <span className="hint-fine">Hover to measure · click a room to book</span>
            <span className="hint-touch">Tap a room to book</span>
          </span>
        </figcaption>
      )}
    </figure>
  )
}
