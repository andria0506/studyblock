import type { Room } from './seed'

export type Tone = 'emerald' | 'slate' | 'amber'

export function getDemandTier(occupancyPercent: number) {
  if (occupancyPercent < 40) {
    return { label: 'Off-Peak Discount', multiplier: 0.75, tone: 'emerald' as const }
  }
  if (occupancyPercent <= 75) {
    return { label: 'Standard Rate', multiplier: 1.0, tone: 'slate' as const }
  }
  return { label: 'High Demand (Capped)', multiplier: 1.35, tone: 'amber' as const }
}

export type ScenarioId = 'quiet' | 'normal' | 'peak'

export const SCENARIOS: Record<ScenarioId, { id: ScenarioId; name: string; overall: number; quietZone: number }> = {
  quiet: { id: 'quiet', name: 'Quiet Morning', overall: 25, quietZone: 18 },
  normal: { id: 'normal', name: 'Normal Afternoon', overall: 55, quietZone: 45 },
  peak: { id: 'peak', name: 'Exam Peak', overall: 85, quietZone: 92 },
}
export const SCENARIO_ORDER: ScenarioId[] = ['quiet', 'normal', 'peak']

export const roundHalf = (n: number) => Math.round(n * 2) / 2
export const gel = (n: number) => n.toFixed(1)

export const liveHourly = (room: Room, multiplier: number) => roundHalf(room.baseHourlyGel * multiplier)

export type DurationKey = '1h' | '2h' | '3h' | 'day' | 'late'
export const DURATIONS: { key: DurationKey; label: string; hours?: number; sub?: string }[] = [
  { key: '1h', label: '1 hr', hours: 1 },
  { key: '2h', label: '2 hrs', hours: 2 },
  { key: '3h', label: '3 hrs', hours: 3 },
  { key: 'day', label: 'Full Day', sub: 'until 23:59' },
  { key: 'late', label: 'Late-Night Pass', sub: '22:00–06:00' },
]

export type AddonId = 'monitor' | 'adapter' | 'locker'
export const ADDONS: { id: AddonId; label: string; price: number; note: string }[] = [
  { id: 'monitor', label: 'Extra 24" USB-C Monitor', price: 2, note: '+2 GEL' },
  { id: 'adapter', label: 'HDMI / USB-C Adapter Kit', price: 0, note: '+0 GEL · free, deposit' },
  { id: 'locker', label: 'Day Locker', price: 1, note: '+1 GEL' },
]

export const SLOTS = ['14:00', '15:00', '16:00', '17:00', '18:00', '22:00']

export const CRUNCH_PASS_GEL = 39

export interface Quote {
  hourly: number
  baseCost: number
  roomCost: number
  demandDelta: number
  addonsCost: number
  passCredit: number
  total: number
  flat: boolean
  covered: boolean
  hours: number
}

export function quote(room: Room, multiplier: number, duration: DurationKey, addons: AddonId[], passActive: boolean): Quote {
  const hourly = liveHourly(room, multiplier)
  const d = DURATIONS.find((x) => x.key === duration)!
  let baseCost: number
  let roomCost: number
  let flat = false
  let hours: number
  if (d.hours) {
    hours = d.hours
    baseCost = room.baseHourlyGel * hours
    roomCost = hourly * hours
  } else if (duration === 'day') {
    flat = true
    hours = 0
    baseCost = roomCost = room.dayPassGel
  } else {
    flat = true
    hours = 8
    baseCost = roomCost = room.lateNightGel
  }
  const covered = passActive && room.type === 'Silent Solo Pod'
  const addonsCost = addons.reduce((s, id) => s + (ADDONS.find((a) => a.id === id)?.price ?? 0), 0)
  const passCredit = covered ? roomCost : 0
  return {
    hourly,
    baseCost,
    roomCost,
    demandDelta: roomCost - baseCost,
    addonsCost,
    passCredit,
    total: roomCost - passCredit + addonsCost,
    flat,
    covered,
    hours,
  }
}

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}
export const fmtMin = (min: number) => {
  const m = ((Math.round(min) % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}
