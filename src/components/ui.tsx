import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { motion, useMotionValue, useReducedMotion, useSpring } from 'motion/react'
import type { Tone } from '../data/pricing'
import { useClockLabel, type RoomStatus } from '../data/store'

/* ------------------------------------------------------------------ */
export function useMediaQuery(q: string) {
  return useSyncExternalStore(
    (cb) => {
      const m = matchMedia(q)
      m.addEventListener('change', cb)
      return () => m.removeEventListener('change', cb)
    },
    () => matchMedia(q).matches,
    () => false,
  )
}

/* ------------------------------------------------------------------ */
/* Odometer — digits roll to their new value (interruptible: CSS transitions) */
export function Odometer({ value, className = '', slow = false }: { value: string; className?: string; slow?: boolean }) {
  const chars = value.split('')
  return (
    <span className={`odo ${slow ? 'odo--slow' : ''} ${className}`}>
      <span className="sr-only">{value}</span>
      <span className="odo__track" aria-hidden="true">
        {chars.map((c, i) => {
          const fromRight = chars.length - 1 - i
          return /\d/.test(c) ? (
            <span key={`d${fromRight}`} className="odo__digit">
              <span
                className="odo__strip"
                style={{ transform: `translateY(${-Number(c) * 10}%)`, transitionDelay: `${fromRight * 30}ms` }}
              >
                {'0123456789'.split('').map((n) => (
                  <span key={n}>{n}</span>
                ))}
              </span>
            </span>
          ) : (
            <span key={`s${fromRight}`} className="odo__sym">{c}</span>
          )
        })}
      </span>
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Split-flap — the entry PIN clatters into place */
const FLAP = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'
export function SplitFlap({ text, delay = 0, animate = true, className = '' }: { text: string; delay?: number; animate?: boolean; className?: string }) {
  const reduce = useReducedMotion()
  const run = animate && !reduce
  const [shown, setShown] = useState(run ? text.replace(/[A-Z0-9]/g, ' ') : text)
  useEffect(() => {
    if (!run) {
      setShown(text)
      return
    }
    let raf = 0
    const t0 = performance.now() + delay
    const total = 280 + text.length * 85
    const tick = (t: number) => {
      const el = t - t0
      setShown(
        text
          .split('')
          .map((c, i) => {
            if (!/[A-Z0-9]/.test(c)) return c
            if (el < 0) return ' '
            if (el >= 280 + i * 85) return c
            return FLAP[(Math.floor(el / 42) + i * 7) % FLAP.length]
          })
          .join(''),
      )
      if (el < total) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text, delay, run])
  return (
    <span className={`flap ${className}`} role="img" aria-label={text.split('').join(' ')}>
      {shown.split('').map((c, i) => (
        <span key={i} className={`flap__cell ${/[A-Z0-9 ]/.test(text[i]) ? '' : 'is-sep'}`} aria-hidden="true">
          {c}
        </span>
      ))}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Magnetic — primary CTAs lean toward the cursor (bigger effective target) */
export function Magnetic({ children, strength = 0.3, max = 8, className = '' }: { children: ReactNode; strength?: number; max?: number; className?: string }) {
  const reduce = useReducedMotion()
  const fine = useMediaQuery('(pointer: fine)')
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const sx = useSpring(x, { stiffness: 260, damping: 18, mass: 0.5 })
  const sy = useSpring(y, { stiffness: 260, damping: 18, mass: 0.5 })
  const on = fine && !reduce
  return (
    <motion.span
      className={`magnetic ${className}`}
      style={on ? { x: sx, y: sy } : undefined}
      onPointerMove={(e) => {
        if (!on) return
        const b = e.currentTarget.getBoundingClientRect()
        const clamp = (v: number) => Math.max(-max, Math.min(max, v))
        x.set(clamp((e.clientX - (b.left + b.width / 2)) * strength))
        y.set(clamp((e.clientY - (b.top + b.height / 2)) * strength))
      }}
      onPointerLeave={() => {
        x.set(0)
        y.set(0)
      }}
    >
      {children}
    </motion.span>
  )
}

/** the only component that re-renders every second */
export function LiveClock({ short = false }: { short?: boolean }) {
  const c = useClockLabel()
  return <span className="tnum">{short ? c.slice(0, 5) : c}</span>
}

/* ------------------------------------------------------------------ */
export const fmtMult = (m: number) => (m === 1 ? '1.0' : String(m))

export function TierPill({ tier, compact = false }: { tier: { label: string; multiplier: number; tone: Tone }; compact?: boolean }) {
  return (
    <span className={`tier tier--${tier.tone}`} data-tone={tier.tone}>
      <span className="tier__mult tnum">{fmtMult(tier.multiplier)}x</span>
      {!compact && <span className="tier__label">{tier.label}</span>}
    </span>
  )
}

export function StatusPill({ status }: { status: RoomStatus }) {
  if (status.kind === 'free')
    return (
      <span className="status status--free">
        <i className="dot" /> Free now · open until {status.until}
      </span>
    )
  if (status.kind === 'busy')
    return (
      <span className="status status--busy">
        <i className="dot" /> Busy · free at {status.at}
      </span>
    )
  return (
    <span className="status status--yours">
      <i className="dot" /> Yours · until {status.until}
    </span>
  )
}

/* ------------------------------------------------------------------ */
export function Toggle({
  checked,
  onChange,
  label,
  tone = 'light',
}: {
  checked: boolean
  onChange: (v: boolean) => void
  label: string
  tone?: 'light' | 'dark'
}) {
  const [pressed, setPressed] = useState(false)
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle toggle--${tone} ${checked ? 'is-on' : ''} ${pressed ? 'is-pressed' : ''}`}
      onClick={() => onChange(!checked)}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
    >
      <span className="toggle__knob" />
    </button>
  )
}

/* ------------------------------------------------------------------ */
export function BrandMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className="brand-mark">
      <rect x="1.5" y="1.5" width="21" height="21" fill="none" stroke="currentColor" strokeWidth="3" />
      <path d="M9.5 1.5 V12 M1.5 12 H22.5 M15.5 12 V22.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <rect className="brand-mark__dot" x="17.5" y="15.5" width="3" height="4" />
    </svg>
  )
}

export function Check({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="7.25" fill="currentColor" />
      <path d="M4.6 8.3 L7 10.6 L11.4 5.6" fill="none" stroke="var(--paper-hi)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** shared SVG patterns — one copy in the document */
export function SvgDefs() {
  return (
    <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
      <defs>
        <pattern id="hatch-busy" patternUnits="userSpaceOnUse" width="7" height="7" patternTransform="rotate(-45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#d9ab72" strokeWidth="1.3" />
        </pattern>
      </defs>
    </svg>
  )
}

/** first-session flag that never flips during this page's life */
export function useOnce(flag: boolean) {
  return useRef(flag).current
}
