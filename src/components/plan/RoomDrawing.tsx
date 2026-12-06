import { useId, useLayoutEffect, useRef, useState } from 'react'
import type { Rect, Room } from '../../data/seed'
import type { RoomStatus } from '../../data/store'
import { cropAround } from './geometry'
import { RoomFurniture, Walls } from './Linework'

const PAD = 26

/** one drawing scale for every crop, so a team room really reads bigger than a pod */
function fixedCrop(r: Rect, box: { w: number; h: number }, scale: number) {
  const fit = Math.min(box.w / (r.w + PAD * 2), box.h / (r.h + PAD * 2))
  const k = Math.min(scale, fit)
  const w = box.w / k
  const h = box.h / k
  return { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h }
}

/** a crop of the 1:100 plan centred on one room — neighbours veiled, the room in focus */
export function RoomDrawing({
  room,
  status,
  aspect = 1.45,
  scale = 0.95,
  className = '',
}: {
  room: Room
  status: RoomStatus['kind']
  aspect?: number
  /** px per plan unit; the crop grows with its container instead of zooming */
  scale?: number
  className?: string
}) {
  const ref = useRef<SVGSVGElement>(null)
  const [box, setBox] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect
      if (width > 0 && height > 0) setBox((b) => (b && b.w === width && b.h === height ? b : { w: width, h: height }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const vb = box ? fixedCrop(room.rect, box, scale) : cropAround(room.rect, aspect, PAD)
  const mask = 'veil-' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const { x, y, w, h } = room.rect
  return (
    <svg
      ref={ref}
      className={`room-drawing ${className}`}
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <defs>
        <mask id={mask}>
          <rect x={vb.x} y={vb.y} width={vb.w} height={vb.h} fill="#fff" />
          <rect x={x - 5} y={y - 5} width={w + 10} height={h + 10} fill="#000" />
        </mask>
      </defs>
      <g className="plan-room" data-status={status}>
        <rect className="room-fill" x={x} y={y} width={w} height={h} />
        {status === 'busy' && <rect className="room-hatch" x={x} y={y} width={w} height={h} fill="url(#hatch-busy)" />}
        <RoomFurniture id={room.id} />
      </g>
      <Walls />
      <rect className="room-veil" x={vb.x} y={vb.y} width={vb.w} height={vb.h} mask={`url(#${mask})`} />
    </svg>
  )
}
