export type RoomType = 'Team Whiteboard Room' | 'Duo Booth' | 'Silent Solo Pod'

export interface Rect { x: number; y: number; w: number; h: number }

export interface Room {
  id: string
  code: string
  name: string
  type: RoomType
  zone: string
  capacity: number
  baseHourlyGel: number
  dayPassGel: number
  lateNightGel: number
  availableNow: boolean
  freeUntil?: string
  freeAt?: string
  amenities: string[]
  /** real interior size in metres */
  sizeM: [number, number]
  /** position on the 1:100 plan — 40 units = 1 m */
  rect: Rect
}

export const ROOMS: Room[] = [
  {
    id: 'team-whiteboard-1',
    code: 'WB-01',
    name: 'Whiteboard Room 01',
    type: 'Team Whiteboard Room',
    zone: 'Private Team Room',
    capacity: 6,
    baseHourlyGel: 14,
    dayPassGel: 52,
    lateNightGel: 25,
    availableNow: true,
    freeUntil: '18:00',
    amenities: ['Full-Wall Whiteboard + Markers', '32" Screen (USB-C / HDMI)', 'Soundproof', '6 Power Outlets', 'Gigabit Wi-Fi'],
    sizeM: [6.0, 4.8],
    rect: { x: 0, y: 0, w: 240, h: 192 },
  },
  {
    id: 'team-whiteboard-2',
    code: 'WB-02',
    name: 'Whiteboard Room 02',
    type: 'Team Whiteboard Room',
    zone: 'Private Team Room',
    capacity: 4,
    baseHourlyGel: 12,
    dayPassGel: 45,
    lateNightGel: 22,
    availableNow: false,
    freeAt: '15:30',
    amenities: ['Large Whiteboard + Markers', '27" Monitor', 'Soundproof', '4 Power Outlets', 'Gigabit Wi-Fi'],
    sizeM: [4.6, 4.8],
    rect: { x: 240, y: 0, w: 184, h: 192 },
  },
  {
    id: 'duo-booth-1',
    code: 'DB-01',
    name: 'Duo Study Booth 01',
    type: 'Duo Booth',
    zone: 'Quiet Collaboration',
    capacity: 2,
    baseHourlyGel: 7,
    dayPassGel: 26,
    lateNightGel: 14,
    availableNow: true,
    freeUntil: '17:00',
    amenities: ['Mini Whiteboard', '27" Monitor (USB-C)', 'Acoustic Panels', '4 Power Outlets', 'Gigabit Wi-Fi'],
    sizeM: [3.4, 3.0],
    rect: { x: 424, y: 0, w: 136, h: 120 },
  },
  {
    id: 'solo-pod-1',
    code: 'SP-01',
    name: 'Silent Pod 01',
    type: 'Silent Solo Pod',
    zone: 'Dead-Silent Zone',
    capacity: 1,
    baseHourlyGel: 4,
    dayPassGel: 16,
    lateNightGel: 10,
    availableNow: true,
    freeUntil: '19:00',
    amenities: ['Dead-Silent Booth', 'Ergonomic Chair', 'Desk Lamp', 'USB-C + 2 Outlets', 'Gigabit Wi-Fi'],
    sizeM: [2.4, 3.6],
    rect: { x: 16, y: 336, w: 96, h: 144 },
  },
  {
    id: 'solo-pod-2',
    code: 'SP-02',
    name: 'Silent Pod 02 (Monitor)',
    type: 'Silent Solo Pod',
    zone: 'Dead-Silent Zone',
    capacity: 1,
    baseHourlyGel: 5,
    dayPassGel: 19,
    lateNightGel: 12,
    availableNow: true,
    freeUntil: '16:30',
    amenities: ['Dead-Silent Booth', '24" External Monitor', 'Ergonomic Chair', 'USB-C + 2 Outlets', 'Gigabit Wi-Fi'],
    sizeM: [2.4, 3.6],
    rect: { x: 120, y: 336, w: 96, h: 144 },
  },
  {
    id: 'solo-pod-3',
    code: 'SP-03',
    name: 'Silent Pod 03',
    type: 'Silent Solo Pod',
    zone: 'Dead-Silent Zone',
    capacity: 1,
    baseHourlyGel: 4,
    dayPassGel: 16,
    lateNightGel: 10,
    availableNow: false,
    freeAt: '15:00',
    amenities: ['Dead-Silent Booth', 'Ergonomic Chair', 'Desk Lamp', 'USB-C + 2 Outlets', 'Gigabit Wi-Fi'],
    sizeM: [2.4, 3.6],
    rect: { x: 224, y: 336, w: 96, h: 144 },
  },
]

/** grid order — reads like the building: big rooms anchor each row */
export const GRID_ORDER = ['team-whiteboard-1', 'duo-booth-1', 'solo-pod-1', 'solo-pod-2', 'solo-pod-3', 'team-whiteboard-2']

export const roomById = (id: string) => ROOMS.find((r) => r.id === id)!

export const capacityLabel = (r: Room) =>
  r.capacity >= 6 ? '4–6 people' : r.capacity === 4 ? 'Up to 4 people' : r.capacity === 1 ? '1 person' : `${r.capacity} people`

export const zoneBadge = (r: Room) =>
  r.type === 'Silent Solo Pod' ? 'Dead-Silent' : r.type === 'Duo Booth' ? 'Quiet Collab' : 'Private Team Room'

export const HUB = {
  name: 'UG Kostava Hub',
  address: 'Kostava St · 2 min from UG',
  hours: 'Open 24/7',
}
