import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState, type ReactNode } from 'react'
import { ROOMS, type Room } from './seed'
import {
  CRUNCH_PASS_GEL, SCENARIOS, fmtMin, getDemandTier, liveHourly, toMin,
  type AddonId, type DurationKey, type ScenarioId,
} from './pricing'

/* ------------------------------------------------------------------ */
/* Persisted demo state                                                */
/* ------------------------------------------------------------------ */

export interface Booking {
  id: string
  code: string
  roomId: string
  /** 0 = today, 7 = same day next week */
  dayOffset: number
  startMin: number
  endMin: number
  duration: DurationKey
  addons: AddonId[]
  repeatWeekly: boolean
  /** room charge after demand + pass, before add-ons */
  roomTotal: number
  addonsTotal: number
  total: number
  multiplier: number
  covered: boolean
  createdAt: number
}

interface DemoState {
  v: 1
  scenario: ScenarioId
  bookings: Booking[]
  passActive: boolean
  passActivatedAt: number | null
  clockStart: number
}

const KEY = 'studyblock-demo-v1'
export const SEED_REVENUE = 486
export const OTHER_PASSES = 23

const seedState = (): DemoState => ({
  v: 1,
  scenario: 'normal',
  bookings: [],
  passActive: false,
  passActivatedAt: null,
  clockStart: Date.now(),
})

function load(): DemoState {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const s = JSON.parse(raw) as DemoState
      if (s.v === 1) return s
    }
  } catch { /* corrupted or blocked storage → fall back to seed */ }
  return seedState()
}

type Action =
  | { type: 'scenario'; id: ScenarioId }
  | { type: 'book'; booking: Booking }
  | { type: 'cancel'; id: string }
  | { type: 'pass'; on: boolean }
  | { type: 'reset' }

function reducer(s: DemoState, a: Action): DemoState {
  switch (a.type) {
    case 'scenario': return { ...s, scenario: a.id }
    case 'book': return { ...s, bookings: [...s.bookings, a.booking] }
    case 'cancel': return { ...s, bookings: s.bookings.filter((b) => b.id !== a.id) }
    case 'pass': return { ...s, passActive: a.on, passActivatedAt: a.on ? Date.now() : null }
    case 'reset': return seedState()
  }
}

/* ------------------------------------------------------------------ */
/* Hub clock — a live demo clock that starts at 13:42 when the demo   */
/* starts (or is reset), so the seeded "free until 18:00" stays true. */
/* ------------------------------------------------------------------ */

const CLOCK_ORIGIN_S = 13 * 3600 + 42 * 60
const SecondsCtx = createContext(CLOCK_ORIGIN_S)
const MinuteCtx = createContext(Math.floor(CLOCK_ORIGIN_S / 60))

function ClockProvider({ start, children }: { start: number; children: ReactNode }) {
  const calc = useCallback(() => CLOCK_ORIGIN_S + Math.max(0, Math.floor((Date.now() - start) / 1000)), [start])
  const [secs, setSecs] = useState(calc)
  useEffect(() => {
    setSecs(calc())
    const t = setInterval(() => setSecs(calc()), 1000)
    return () => clearInterval(t)
  }, [calc])
  const minute = Math.floor(secs / 60)
  return (
    <SecondsCtx.Provider value={secs}>
      <MinuteCtx.Provider value={minute}>{children}</MinuteCtx.Provider>
    </SecondsCtx.Provider>
  )
}

export const useNowMin = () => useContext(MinuteCtx)
export function useClockLabel() {
  const s = useContext(SecondsCtx) % 86400
  const p = (n: number) => String(n).padStart(2, '0')
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`
}

/* ------------------------------------------------------------------ */
/* Derived helpers                                                    */
/* ------------------------------------------------------------------ */

export type RoomStatus =
  | { kind: 'free'; until: string; upcoming?: Booking }
  | { kind: 'busy'; at: string; upcoming?: Booking }
  | { kind: 'yours'; until: string; booking: Booking }

export function roomStatus(room: Room, bookings: Booking[], nowMin: number): RoomStatus {
  const mine = bookings.filter((b) => b.roomId === room.id && b.dayOffset === 0)
  const active = mine.find((b) => b.startMin <= nowMin && nowMin < b.endMin)
  if (active) return { kind: 'yours', until: fmtMin(active.endMin), booking: active }
  const upcoming = mine.filter((b) => b.startMin > nowMin).sort((a, b) => a.startMin - b.startMin)[0]
  if (room.availableNow) return { kind: 'free', until: room.freeUntil!, upcoming }
  if (nowMin >= toMin(room.freeAt!)) return { kind: 'free', until: '22:00', upcoming }
  return { kind: 'busy', at: room.freeAt!, upcoming }
}

export function dayLabel(offset: number, style: 'short' | 'long' = 'short') {
  const d = new Date(Date.now() + offset * 86400000)
  return d.toLocaleDateString('en-GB', style === 'short'
    ? { weekday: 'short', day: 'numeric', month: 'short' }
    : { weekday: 'long', day: 'numeric', month: 'long' })
}

/* ------------------------------------------------------------------ */
/* Demo API                                                           */
/* ------------------------------------------------------------------ */

interface DemoApi {
  state: DemoState
  scenario: (typeof SCENARIOS)[ScenarioId]
  tier: ReturnType<typeof getDemandTier>
  revenue: number
  activePasses: number
  setScenario: (id: ScenarioId) => void
  book: (b: Omit<Booking, 'id' | 'code' | 'createdAt'>) => Booking
  cancel: (id: string) => void
  rebookNextWeek: (id: string) => Booking | null
  setPass: (on: boolean) => void
  reset: () => void
}

const DemoCtx = createContext<DemoApi | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, load)
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage full or blocked */ }
  }, [state])

  const api = useMemo<DemoApi>(() => {
    const scenario = SCENARIOS[state.scenario]
    const tier = getDemandTier(scenario.overall)
    const revenue =
      SEED_REVENUE + state.bookings.reduce((s, b) => s + b.total, 0) + (state.passActive ? CRUNCH_PASS_GEL : 0)

    const newCode = () => {
      const used = new Set(stateRef.current.bookings.map((b) => b.code))
      if (!used.has('UG-4829')) return 'UG-4829'
      let c = ''
      do c = `UG-${Math.floor(1000 + Math.random() * 9000)}`
      while (used.has(c))
      return c
    }

    const book: DemoApi['book'] = (b) => {
      const booking: Booking = {
        ...b,
        id: typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Math.random()).slice(2),
        code: newCode(),
        createdAt: Date.now(),
      }
      dispatch({ type: 'book', booking })
      return booking
    }

    return {
      state,
      scenario,
      tier,
      revenue,
      activePasses: OTHER_PASSES + (state.passActive ? 1 : 0),
      setScenario: (id) => dispatch({ type: 'scenario', id }),
      book,
      cancel: (id) => dispatch({ type: 'cancel', id }),
      rebookNextWeek: (id) => {
        const src = stateRef.current.bookings.find((b) => b.id === id)
        if (!src) return null
        const room = ROOMS.find((r) => r.id === src.roomId)!
        const covered = stateRef.current.passActive && room.type === 'Silent Solo Pod'
        const hours = (src.endMin - src.startMin) / 60
        const roomCost =
          src.duration === 'day' ? room.dayPassGel
          : src.duration === 'late' ? room.lateNightGel
          : liveHourly(room, tier.multiplier) * hours
        const roomTotal = covered ? 0 : roomCost
        return book({
          ...src,
          dayOffset: src.dayOffset + 7,
          multiplier: tier.multiplier,
          covered,
          roomTotal,
          total: roomTotal + src.addonsTotal,
        })
      },
      setPass: (on) => dispatch({ type: 'pass', on }),
      reset: () => dispatch({ type: 'reset' }),
    }
  }, [state])

  return (
    <DemoCtx.Provider value={api}>
      <ClockProvider start={state.clockStart}>{children}</ClockProvider>
    </DemoCtx.Provider>
  )
}

export function useDemo() {
  const v = useContext(DemoCtx)
  if (!v) throw new Error('useDemo outside DemoProvider')
  return v
}

/* ------------------------------------------------------------------ */
/* Ephemeral UI state                                                 */
/* ------------------------------------------------------------------ */

export type View = 'book' | 'bookings' | 'manager'
export type Filter = 'all' | 'open' | 'Silent Solo Pod' | 'Duo Booth' | 'Team Whiteboard Room'
export const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'open', label: 'Open Right Now' },
  { id: 'Silent Solo Pod', label: 'Silent Solo Pod' },
  { id: 'Duo Booth', label: 'Duo Booth' },
  { id: 'Team Whiteboard Room', label: 'Team Whiteboard Room' },
]

export interface Toast { id: number; title: string; sub?: string; tone?: 'ink' | 'emerald' | 'amber' }

interface UiApi {
  view: View
  setView: (v: View) => void
  filter: Filter
  setFilter: (f: Filter) => void
  drawerRoom: string | null
  openDrawer: (roomId: string) => void
  closeDrawer: () => void
  toasts: Toast[]
  toast: (t: Omit<Toast, 'id'>) => void
  shortcuts: { open: boolean; origin: { x: number; y: number } | null }
  setShortcuts: (open: boolean, origin?: { x: number; y: number } | null) => void
}

const UiCtx = createContext<UiApi | null>(null)
const HoverCtx = createContext<{ hovered: string | null; setHovered: (id: string | null) => void }>({
  hovered: null,
  setHovered: () => {},
})

const viewFromHash = (): View => {
  const h = location.hash.replace('#', '')
  return h === 'bookings' || h === 'manager' ? h : 'book'
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [view, setViewState] = useState<View>(viewFromHash)
  const [filter, setFilter] = useState<Filter>('all')
  const [drawerRoom, setDrawerRoom] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [hovered, setHovered] = useState<string | null>(null)
  const [shortcuts, setShortcutsState] = useState<UiApi['shortcuts']>({ open: false, origin: null })
  const tid = useRef(0)

  useEffect(() => {
    const onHash = () => setViewState(viewFromHash())
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const api = useMemo<UiApi>(() => ({
    view,
    setView: (v) => {
      if (v === view) return
      history.replaceState(null, '', v === 'book' ? location.pathname : `#${v}`)
      setViewState(v)
    },
    filter,
    setFilter,
    drawerRoom,
    openDrawer: (id) => setDrawerRoom(id),
    closeDrawer: () => setDrawerRoom(null),
    toasts,
    toast: (t) => {
      const id = ++tid.current
      setToasts((ts) => [...ts.slice(-2), { ...t, id }])
      setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 3400)
    },
    shortcuts,
    setShortcuts: (open, origin = null) => setShortcutsState({ open, origin }),
  }), [view, filter, drawerRoom, toasts, shortcuts])

  const hover = useMemo(() => ({ hovered, setHovered }), [hovered])

  return (
    <UiCtx.Provider value={api}>
      <HoverCtx.Provider value={hover}>{children}</HoverCtx.Provider>
    </UiCtx.Provider>
  )
}

export function useUi() {
  const v = useContext(UiCtx)
  if (!v) throw new Error('useUi outside UiProvider')
  return v
}
export const useHover = () => useContext(HoverCtx)

/** convenience: every room with its live status + price */
export function useRooms() {
  const { state, tier } = useDemo()
  const nowMin = useNowMin()
  return useMemo(
    () =>
      ROOMS.map((room) => {
        const covered = state.passActive && room.type === 'Silent Solo Pod'
        return {
          room,
          status: roomStatus(room, state.bookings, nowMin),
          hourly: covered ? 0 : liveHourly(room, tier.multiplier),
          covered,
        }
      }),
    [state.bookings, state.passActive, tier.multiplier, nowMin],
  )
}
