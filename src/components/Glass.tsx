import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { motion, useReducedMotion, type HTMLMotionProps } from 'motion/react'
import { displacementMap, supportsRefraction } from '../lib/lens'

type GlassTag = 'div' | 'nav' | 'aside' | 'section'

interface GlassProps extends Omit<HTMLMotionProps<'div'>, 'children'> {
  as?: GlassTag
  children?: ReactNode
  /** corner radius in px — defaults to a full pill (h / 2) */
  radius?: number
  bezel?: number
  /** max displacement in px */
  strength?: number
  pressScale?: number
  /** watch what scrolls underneath and thicken the tint over dark blocks */
  adaptive?: boolean
}

export function Glass({
  as = 'div',
  children,
  radius,
  bezel = 16,
  strength = 38,
  pressScale = 0.96,
  adaptive = false,
  className = '',
  style,
  ...rest
}: GlassProps) {
  const ref = useRef<HTMLDivElement>(null)
  const id = 'lens-' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const [size, setSize] = useState({ w: 0, h: 0 })
  const [refract, setRefract] = useState(false)
  const [pressed, setPressed] = useState(false)
  const reduce = useReducedMotion()

  useLayoutEffect(() => {
    setRefract(supportsRefraction())
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const box = entry.borderBoxSize?.[0]
      const w = Math.round(box ? box.inlineSize : el.offsetWidth)
      const h = Math.round(box ? box.blockSize : el.offsetHeight)
      setSize((s) => (s.w === w && s.h === h ? s : { w, h }))
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!adaptive) return
    const el = ref.current
    if (!el) return
    let raf = 0
    const check = () => {
      raf = 0
      const r = el.getBoundingClientRect()
      const prev = el.style.pointerEvents
      el.style.pointerEvents = 'none'
      const under = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)
      el.style.pointerEvents = prev
      const tone = under?.closest<HTMLElement>('[data-tone]')?.dataset.tone
      el.dataset.over = tone === 'dark' ? 'dark' : 'light'
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(check) }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [adaptive])

  const r = radius ?? size.h / 2
  const map = refract && size.w > 0 ? displacementMap(size.w, size.h, { radius: r, bezel }) : ''
  const glassStyle: CSSProperties = map
    ? { ...(style as CSSProperties), backdropFilter: `blur(2px) saturate(1.7) url(#${id})` }
    : (style as CSSProperties)

  const Tag = motion[as] as typeof motion.div

  return (
    <>
      <Tag
        ref={ref}
        className={`glass ${pressed ? 'is-pressed' : ''} ${className}`}
        data-refract={map ? 'true' : 'false'}
        style={{ ...glassStyle, borderRadius: radius ?? undefined } as never}
        whileTap={reduce || pressScale === 1 ? undefined : { scale: pressScale }}
        transition={{ type: 'spring', stiffness: 300, damping: 17, mass: 0.8 }}
        onPointerMove={(e) => {
          if (reduce || e.pointerType !== 'mouse') return
          const b = e.currentTarget.getBoundingClientRect()
          e.currentTarget.style.setProperty('--mx', `${((e.clientX - b.left) / b.width) * 100}%`)
          e.currentTarget.style.setProperty('--my', `${((e.clientY - b.top) / b.height) * 100}%`)
        }}
        onPointerLeave={(e) => {
          e.currentTarget.style.removeProperty('--mx')
          e.currentTarget.style.removeProperty('--my')
          setPressed(false)
        }}
        onPointerDown={() => setPressed(true)}
        onPointerUp={() => setPressed(false)}
        onPointerCancel={() => setPressed(false)}
        {...rest}
      >
        {children}
      </Tag>
      {map && (
        <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute', pointerEvents: 'none' }}>
          <filter
            id={id}
            x="0"
            y="0"
            width={size.w}
            height={size.h}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={map} x="0" y="0" width={size.w} height={size.h} preserveAspectRatio="none" result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
    </>
  )
}
