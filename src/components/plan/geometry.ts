/** 1:100 plan of UG Kostava Hub. 40 units = 1 m. Footprint 19.0 × 12.0 m. */
export const M = 40
export const FOOT = { w: 760, h: 480 }
export const VIEWBOX = { x: -60, y: -92, w: 916, h: 650 }

const PODS = [16, 120, 224]

export const EXTERIOR = [
  'M0 40 V0 H40',
  'M200 0 H280',
  'M384 0 H600',
  'M720 0 H760 V204',
  'M760 260 V480 H600',
  'M400 480 H0 V150',
]

export const INTERIOR = [
  'M240 0 V192',
  'M424 0 V192',
  'M560 0 V192',
  'M0 192 H180',
  'M220 192 H364',
  'M404 192 H424',
  'M424 120 H440',
  'M476 120 H560',
  'M560 192 H600',
  'M700 192 H760',
  'M0 272 H280',
  'M320 272 H336 V480',
  'M664 384 H760',
  'M664 384 V400',
  'M664 436 V480',
]

export const ACOUSTIC = PODS.flatMap((x) => [`M${x} 480 V336 H${x + 14}`, `M${x + 50} 336 H${x + 96} V480`])

export const DOORS = [
  'M180 192 V152 A40 40 0 0 1 220 192',
  'M404 192 V152 A40 40 0 0 0 364 192',
  'M440 120 V84 A36 36 0 0 1 476 120',
  'M320 272 V312 A40 40 0 0 1 280 272',
  ...PODS.map((x) => `M${x + 14} 336 V372 A36 36 0 0 0 ${x + 50} 336`),
  'M664 400 H700 A36 36 0 0 1 664 436',
  'M760 204 H732 A28 28 0 0 0 760 232',
  'M760 260 H732 A28 28 0 0 1 760 232',
]

/** window openings: [x1, y1, x2, y2] along exterior walls */
export const WINDOWS: [number, number, number, number][] = [
  [40, 0, 200, 0],
  [280, 0, 384, 0],
  [600, 0, 720, 0],
  [400, 480, 600, 480],
  [0, 40, 0, 150],
]

export const LABELS: Record<string, { x: number; y: number }> = {
  'team-whiteboard-1': { x: 14, y: 166 },
  'team-whiteboard-2': { x: 254, y: 166 },
  'duo-booth-1': { x: 434, y: 92 },
  'solo-pod-1': { x: 26, y: 392 },
  'solo-pod-2': { x: 130, y: 392 },
  'solo-pod-3': { x: 234, y: 392 },
}

/** crop the plan around a room at a target aspect ratio */
export function cropAround(r: { x: number; y: number; w: number; h: number }, aspect: number, pad = 30) {
  const nw = r.w + pad * 2
  const nh = r.h + pad * 2
  let w = nw
  let h = nh
  if (nw / nh < aspect) w = nh * aspect
  else h = nw / aspect
  return { x: r.x + r.w / 2 - w / 2, y: r.y + r.h / 2 - h / 2, w, h }
}

export const PODS_X = PODS
