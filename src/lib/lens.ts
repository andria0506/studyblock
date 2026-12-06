/**
 * Displacement maps for Liquid Glass refraction.
 * A rounded-rect signed-distance field drives a convex "dome" profile:
 * flat (neutral 128) in the centre, bending only inside the bezel band,
 * refracted with Snell's law at n = 1.5. R = x shift, G = y shift.
 */
const cache = new Map<string, string>()

export interface LensOptions {
  radius: number
  bezel: number
  /** 0..1 — extra magnification across the flat centre (for thumbs/knobs) */
  magnify?: number
}

const N = 1.5
const MAX_BEND = (() => {
  const ti = Math.PI / 2 - 1e-4
  return Math.sin(ti - Math.asin(Math.sin(ti) / N))
})()

function bend(x: number) {
  // x: 0 at rim → 1 at inner edge of bezel
  const u = 1 - x
  const denom = Math.pow(Math.max(1e-6, 1 - Math.pow(u, 4)), 0.75)
  const slope = Math.min(40, Math.pow(u, 3) / denom)
  const ti = Math.atan(slope)
  const tt = Math.asin(Math.sin(ti) / N)
  return Math.sin(ti - tt) / MAX_BEND
}

export function displacementMap(w: number, h: number, opts: LensOptions): string {
  w = Math.max(2, Math.round(w))
  h = Math.max(2, Math.round(h))
  const r = Math.min(opts.radius, w / 2, h / 2)
  const bezel = Math.max(2, Math.min(opts.bezel, Math.min(w, h) / 2))
  const mag = opts.magnify ?? 0
  const key = `${w}x${h}:${r}:${bezel}:${mag}`
  const hit = cache.get(key)
  if (hit) return hit

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return ''
  const img = ctx.createImageData(w, h)
  const d = img.data
  const hx = w / 2
  const hy = h / 2

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hx
      const py = y + 0.5 - hy
      const qx = Math.abs(px) - (hx - r)
      const qy = Math.abs(py) - (hy - r)
      const sdf = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r
      const depth = -sdf
      let dx = 0
      let dy = 0
      if (depth > 0 && depth < bezel) {
        let nx = 0
        let ny = 0
        if (qx > 0 && qy > 0) {
          const l = Math.hypot(qx, qy) || 1
          nx = (qx / l) * Math.sign(px)
          ny = (qy / l) * Math.sign(py)
        } else if (qx > qy) nx = Math.sign(px)
        else ny = Math.sign(py)
        const b = bend(depth / bezel)
        // sample from further inward → rim compresses the world behind it
        dx = -nx * b
        dy = -ny * b
      }
      if (mag > 0 && depth > 0) {
        dx -= (px / hx) * mag
        dy -= (py / hy) * mag
      }
      const i = (y * w + x) * 4
      d[i] = 128 + Math.max(-1, Math.min(1, dx)) * 127
      d[i + 1] = 128 + Math.max(-1, Math.min(1, dy)) * 127
      d[i + 2] = 128
      d[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  const url = canvas.toDataURL()
  cache.set(key, url)
  return url
}

let support: boolean | null = null
/** backdrop-filter:url() only works in Chromium. WebKit drops the whole declaration. */
export function supportsRefraction(): boolean {
  if (support !== null) return support
  if (typeof window === 'undefined') return (support = false)
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands
  const chromium = !!brands?.some((b) => /Chromium|Google Chrome|Microsoft Edge/i.test(b.brand))
  const reduce =
    matchMedia('(prefers-reduced-transparency: reduce)').matches || matchMedia('(prefers-contrast: more)').matches
  support = chromium && !reduce
  return support
}
