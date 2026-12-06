import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from 'motion/react'
import { useDemo } from '../data/store'
import { SCENARIOS, SCENARIO_ORDER, gel, getDemandTier, type ScenarioId } from '../data/pricing'
import { FloorPlan } from '../components/plan/FloorPlan'
import { Odometer } from '../components/ui'
import { displacementMap } from '../lib/lens'

const PAD = 6

function SegLabels({ active }: { active: ScenarioId }) {
  return (
    <>
      {SCENARIO_ORDER.map((id) => {
        const s = SCENARIOS[id]
        const t = getDemandTier(s.overall)
        return (
          <span key={id} className="sim__seg-inner" data-active={id === active} data-tone={t.tone}>
            <span className="sim__name">{s.name}</span>
          </span>
        )
      })}
    </>
  )
}

/** 3-state demand simulator. The thumb is a glass lens over an aligned, refracted copy of the labels. */
function DemandSimulator() {
  const { state, setScenario } = useDemo()
  const reduce = useReducedMotion()
  const trackRef = useRef<HTMLDivElement>(null)
  const [dims, setDims] = useState({ seg: 0, h: 0, inner: 0 })
  const idx = SCENARIO_ORDER.indexOf(state.scenario)
  const x = useMotionValue(0)
  const copyX = useTransform(x, (v) => -v)
  const lensId = 'lens-sim'
  const placed = useRef(false)

  useLayoutEffect(() => {
    const el = trackRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const inner = el.clientWidth - PAD * 2
      setDims({ seg: inner / 3, h: el.clientHeight - PAD * 2, inner })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!dims.seg) return
    const target = idx * dims.seg
    if (reduce || !placed.current) {
      x.set(target)
      placed.current = true
    }
    else animate(x, target, { type: 'spring', stiffness: 360, damping: 31, mass: 0.9 })
  }, [idx, dims.seg, reduce, x])

  const map = dims.seg ? displacementMap(dims.seg, dims.h, { radius: 18, bezel: 18, magnify: 0.22 }) : ''

  const onKey = (e: KeyboardEvent) => {
    const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0
    if (!d) return
    e.preventDefault()
    const next = SCENARIO_ORDER[Math.max(0, Math.min(2, idx + d))]
    setScenario(next)
    ;(trackRef.current?.querySelectorAll<HTMLButtonElement>('.sim__seg')[SCENARIO_ORDER.indexOf(next)])?.focus()
  }

  return (
    <div className="sim">
      <div className="sim__track" ref={trackRef} role="radiogroup" aria-label="Demand simulator" onKeyDown={onKey}>
        <div className="sim__row">
          {SCENARIO_ORDER.map((id) => (
            <button
              key={id}
              role="radio"
              aria-checked={state.scenario === id}
              tabIndex={state.scenario === id ? 0 : -1}
              className="sim__seg"
              onClick={() => setScenario(id)}
              aria-label={`${SCENARIOS[id].name}, ${SCENARIOS[id].overall}% full`}
            />
          ))}
        </div>
        <div className="sim__labels" aria-hidden="true">
          <SegLabels active={state.scenario} />
        </div>
        {dims.seg > 0 && (
          <motion.div
            className="sim__thumb"
            style={{ x, width: dims.seg, height: dims.h }}
            drag="x"
            dragConstraints={{ left: 0, right: dims.seg * 2 }}
            dragElastic={0.16}
            dragMomentum={false}
            whileTap={{ scaleY: 1.04, scaleX: 0.985 }}
            onDragEnd={() => {
              const i = Math.max(0, Math.min(2, Math.round(x.get() / dims.seg)))
              if (SCENARIO_ORDER[i] !== state.scenario) setScenario(SCENARIO_ORDER[i])
              else animate(x, i * dims.seg, { type: 'spring', stiffness: 360, damping: 31 })
            }}
            aria-hidden="true"
          >
            <div className="sim__lens" style={{ filter: map ? `url(#${lensId})` : undefined }}>
              <motion.div className="sim__copy" style={{ x: copyX, width: dims.inner }}>
                <SegLabels active={state.scenario} />
              </motion.div>
            </div>
            <div className="sim__rim" />
          </motion.div>
        )}
        {map && (
          <svg width="0" height="0" aria-hidden="true" style={{ position: 'absolute' }}>
            <filter id={lensId} x="0" y="0" width={dims.seg} height={dims.h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
              <feImage href={map} x="0" y="0" width={dims.seg} height={dims.h} preserveAspectRatio="none" result="map" />
              <feDisplacementMap in="SourceGraphic" in2="map" scale={Math.min(34, dims.seg * 0.14)} xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </svg>
        )}
      </div>
    </div>
  )
}

function Kpis() {
  const { scenario, tier, revenue, activePasses } = useDemo()
  return (
    <dl className="kpis">
      <div className="kpi">
        <dt className="t-label">Live occupancy</dt>
        <dd className="kpi__value">
          <Odometer value={String(scenario.overall)} />
          <span className="kpi__unit">%</span>
        </dd>
      </div>
      <div className="kpi kpi--accent" data-tone={tier.tone}>
        <dt className="t-label">Price multiplier</dt>
        <dd className="kpi__value">
          <Odometer value={tier.multiplier.toFixed(2)} />
          <span className="kpi__unit">x</span>
        </dd>
      </div>
      <div className="kpi">
        <dt className="t-label">Today's revenue</dt>
        <dd className="kpi__value">
          <Odometer value={gel(revenue)} />
          <span className="kpi__unit">GEL</span>
        </dd>
      </div>
      <div className="kpi">
        <dt className="t-label">Crunch Passes</dt>
        <dd className="kpi__value">
          <Odometer value={String(activePasses)} />
        </dd>
      </div>
    </dl>
  )
}

export function ManagerView() {
  return (
    <section className="manager shell">
      <header className="manager__head">
        <h1 className="t-display">
          Live pricing,
          <br />
          on stage.
        </h1>
      </header>
      <DemandSimulator />
      <Kpis />
      <div className="board">
        <FloorPlan variant="board" />
      </div>
    </section>
  )
}
