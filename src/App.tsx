import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import Lenis from 'lenis'
import { DemoProvider, FILTERS, UiProvider, useDemo, useRooms, useUi } from './data/store'
import { BookView } from './views/BookView'
import { BookingsView } from './views/BookingsView'
import { ManagerView } from './views/ManagerView'
import { BookingDrawer, setDrawerOrigin } from './components/BookingDrawer'
import { Footer, GlassNav, ShortcutSheet, Toasts, TopBar } from './components/chrome'
import { SvgDefs } from './components/ui'

let lenis: Lenis | null = null

function useSmoothScroll(locked: boolean) {
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
    lenis = new Lenis({ autoRaf: true, lerp: 0.13, wheelMultiplier: 0.95 })
    return () => {
      lenis?.destroy()
      lenis = null
    }
  }, [])
  useEffect(() => {
    if (locked) lenis?.stop()
    else lenis?.start()
  }, [locked])
}

function useShortcuts() {
  const ui = useUi()
  const rooms = useRooms()
  const ref = useRef({ ui, rooms })
  ref.current = { ui, rooms }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const { ui, rooms } = ref.current
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select, [contenteditable="true"]')) return
      if (e.metaKey || e.ctrlKey || e.altKey || ui.drawerRoom) return
      const k = e.key.toLowerCase()
      if (k === '1') ui.setView('book')
      else if (k === '2') ui.setView('bookings')
      else if (k === '3') ui.setView('manager')
      else if (k === '?') ui.setShortcuts(!ui.shortcuts.open)
      else if (k === 'f' && ui.view === 'book') {
        const i = FILTERS.findIndex((f) => f.id === ui.filter)
        ui.setFilter(FILTERS[(i + 1) % FILTERS.length].id)
      } else if (k === 'b') {
        const q = rooms.filter((r) => r.status.kind === 'free').sort((a, b) => a.hourly - b.hourly)[0]
        if (q) {
          setDrawerOrigin(null)
          ui.openDrawer(q.room.id)
        }
      } else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}

const TONE_HEX = { emerald: '%230F6E4E', slate: '%233A4A5E', amber: '%23A24C06' }

function useLiveTitle() {
  const rooms = useRooms()
  const { tier } = useDemo()
  const free = rooms.filter((r) => r.status.kind === 'free').length
  useEffect(() => {
    document.title = `● ${free} free · ${tier.multiplier === 1 ? '1.0' : tier.multiplier}x · StudyBlock`
    const c = TONE_HEX[tier.tone]
    const svg = `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Crect x='3' y='3' width='26' height='26' fill='%23EFEBE3' stroke='%231B1A17' stroke-width='3'/%3E%3Cpath d='M13 3v13M3 16h26M21 16v13' stroke='%231B1A17' stroke-width='2' fill='none'/%3E%3Ccircle cx='25' cy='25' r='6' fill='${c}' stroke='%23EFEBE3' stroke-width='2'/%3E%3C/svg%3E`
    document.getElementById('favicon')?.setAttribute('href', svg)
  }, [free, tier])
}

function Shell() {
  const { view, drawerRoom } = useUi()
  useSmoothScroll(!!drawerRoom)
  useShortcuts()
  useLiveTitle()
  const first = useRef(true)
  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
    else window.scrollTo(0, 0)
  }, [view])

  return (
    <>
      <SvgDefs />
      <a className="skip" href="#main">Skip to content</a>
      <TopBar />
      <GlassNav />
      <main id="main">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0, transition: { duration: 0.18, ease: [0.16, 1, 0.3, 1] } }}
            exit={{ opacity: 0, transition: { duration: 0.12, ease: [0.7, 0, 0.84, 0] } }}
          >
            {view === 'book' ? <BookView /> : view === 'bookings' ? <BookingsView /> : <ManagerView />}
          </motion.div>
        </AnimatePresence>
      </main>
      <Footer />
      <BookingDrawer />
      <Toasts />
      <ShortcutSheet />
    </>
  )
}

export default function App() {
  return (
    <DemoProvider>
      <UiProvider>
        <Shell />
      </UiProvider>
    </DemoProvider>
  )
}
