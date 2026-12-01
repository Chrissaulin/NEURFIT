import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import {
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  Pin,
  Plus,
  Rows3,
} from 'lucide-react'
import { useItems } from '../store'
import {
  colourDisplay,
  SLOTS,
  SLOT_LABEL,
  USAGES,
  USAGE_LABEL,
  type Item,
  type Slot,
  type Usage,
} from '../types'
import { t } from '../lib/i18n'
import { Reveal } from '../lib/motion'
import { ColourDot, EmptyState, Eyebrow, GarmentImage } from '../components/ui'
import ItemCard from '../components/ItemCard'

type ViewMode = 'grid' | 'carousel'
type LoopItem = { item: Item; copy: number; key: string }

const ROW_META: { slot: Slot; index: string; label: string }[] = [
  { slot: 'top', index: '01', label: 'ATASAN' },
  { slot: 'bottom', index: '02', label: 'BAWAHAN' },
  { slot: 'shoes', index: '03', label: 'SEPATU' },
  { slot: 'accessory', index: '04', label: 'AKSESORIS' },
]

function slotMap<T>(create: () => T): Record<Slot, T> {
  return Object.fromEntries(SLOTS.map((slot) => [slot, create()])) as Record<Slot, T>
}

function closestItemId(container: HTMLDivElement): string | null {
  const center = container.scrollLeft + container.clientWidth / 2
  let closest: string | null = null
  let closestDistance = Number.POSITIVE_INFINITY
  container.querySelectorAll<HTMLElement>('[data-item-id]').forEach((element) => {
    const elementCenter = element.offsetLeft + element.offsetWidth / 2
    const distance = Math.abs(elementCenter - center)
    if (distance < closestDistance) {
      closestDistance = distance
      closest = element.dataset.itemId ?? null
    }
  })
  return closest
}

function FilterSelects({
  colours,
  colour,
  usage,
  onColourChange,
  onUsageChange,
}: {
  colours: string[]
  colour: string
  usage: Usage | 'all'
  onColourChange: (value: string) => void
  onUsageChange: (value: Usage | 'all') => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      <select
        aria-label={t.closet.colour}
        value={colour}
        onChange={(event) => onColourChange(event.target.value)}
        className="border border-bone/20 bg-transparent px-2 py-1.5 text-[10px] uppercase tracking-[0.16em] text-bone/80 transition-colors hover:border-bone/45"
      >
        <option value="all" className="bg-coal">
          {t.closet.allColour}
        </option>
        {colours.map((value) => (
          <option key={value} value={value} className="bg-coal">
            {colourDisplay(value)}
          </option>
        ))}
      </select>
      <select
        aria-label={t.closet.usage}
        value={usage}
        onChange={(event) => onUsageChange(event.target.value as Usage | 'all')}
        className="border border-bone/20 bg-transparent px-2 py-1.5 text-[10px] uppercase tracking-[0.16em] text-bone/80 transition-colors hover:border-bone/45"
      >
        <option value="all" className="bg-coal">
          {t.closet.allUsage}
        </option>
        {USAGES.map((value) => (
          <option key={value} value={value} className="bg-coal">
            {USAGE_LABEL[value]}
          </option>
        ))}
      </select>
    </div>
  )
}

export default function ClosetPage() {
  const { items, remove, loading, error } = useItems()
  const [params, setParams] = useSearchParams()
  const initialSlot = params.get('slot') as Slot | null

  const [viewMode, setViewMode] = useState<ViewMode>(
    params.get('view') === 'carousel' ? 'carousel' : 'grid',
  )
  const [slot, setSlot] = useState<Slot | 'all'>(
    initialSlot && SLOTS.includes(initialSlot) ? initialSlot : 'all',
  )
  const [colour, setColour] = useState('all')
  const [usage, setUsage] = useState<Usage | 'all'>('all')
  const [showAccessory, setShowAccessory] = useState(true)
  const [rowOrder, setRowOrder] = useState<Record<Slot, string[]>>(() => slotMap(() => []))
  const [pinned, setPinned] = useState<Record<Slot, string | null>>(() => slotMap(() => null))
  const [activeId, setActiveId] = useState<Record<Slot, string | null>>(() => slotMap(() => null))
  const [draggingSlot, setDraggingSlot] = useState<Slot | null>(null)

  const scrollRefs = useRef<Record<Slot, HTMLDivElement | null>>(slotMap(() => null))
  const scrollTimers = useRef<Record<Slot, number | undefined>>(slotMap(() => undefined))
  const scrollTargets = useRef<Record<Slot, number | undefined>>(slotMap(() => undefined))
  const scrollFrames = useRef<Record<Slot, number | undefined>>(slotMap(() => undefined))
  const dragSnapTimers = useRef<Record<Slot, number | undefined>>(slotMap(() => undefined))
  const dragState = useRef<{
    slot: Slot
    pointerId: number
    startX: number
    startScroll: number
    lastX: number
    lastTime: number
    velocity: number
    moved: boolean
  } | null>(null)
  const suppressClick = useRef(false)

  useEffect(() => {
    setSlot(initialSlot && SLOTS.includes(initialSlot) ? initialSlot : 'all')
  }, [initialSlot])

  useEffect(() => {
    setViewMode(params.get('view') === 'carousel' ? 'carousel' : 'grid')
  }, [params])

  const changeView = (mode: ViewMode) => {
    setViewMode(mode)
    const next = new URLSearchParams(params)
    if (mode === 'carousel') {
      next.set('view', 'carousel')
    } else {
      next.delete('view')
    }
    setParams(next, { replace: true })
  }

  const colours = useMemo(() => Array.from(new Set(items.map((item) => item.base_colour))), [items])

  const visible = useMemo(
    () =>
      items.filter(
        (item) =>
          (slot === 'all' || item.slot === slot) &&
          (colour === 'all' || item.base_colour === colour) &&
          (usage === 'all' || item.usage === usage),
      ),
    [items, slot, colour, usage],
  )

  const filteredRows = useMemo(() => {
    const rows = slotMap<string[]>(() => [])
    for (const item of items) {
      if (colour !== 'all' && item.base_colour !== colour) continue
      if (usage !== 'all' && item.usage !== usage) continue
      rows[item.slot].push(item.id)
    }
    return rows
  }, [items, colour, usage])

  useEffect(() => {
    setRowOrder((previous) => {
      let changed = false
      const next = { ...previous }
      for (const currentSlot of SLOTS) {
        const available = filteredRows[currentSlot]
        const availableSet = new Set(available)
        const kept = previous[currentSlot].filter((id) => availableSet.has(id))
        const keptSet = new Set(kept)
        const added = available.filter((id) => !keptSet.has(id))
        const merged = [...kept, ...added]
        const same =
          merged.length === previous[currentSlot].length &&
          merged.every((id, index) => id === previous[currentSlot][index])
        if (!same) {
          next[currentSlot] = merged
          changed = true
        }
      }
      return changed ? next : previous
    })
  }, [filteredRows])

  useEffect(() => {
    setPinned((previous) => {
      let changed = false
      const next = { ...previous }
      for (const currentSlot of SLOTS) {
        const pinnedId = previous[currentSlot]
        if (pinnedId && !rowOrder[currentSlot].includes(pinnedId)) {
          next[currentSlot] = null
          changed = true
        }
      }
      return changed ? next : previous
    })
  }, [rowOrder])

  useEffect(() => {
    setActiveId((previous) => {
      let changed = false
      const next = { ...previous }
      for (const currentSlot of SLOTS) {
        const ids = rowOrder[currentSlot]
        const current = previous[currentSlot]
        const nextId = current && ids.includes(current) ? current : (ids[0] ?? null)
        if (nextId !== current) {
          next[currentSlot] = nextId
          changed = true
        }
      }
      return changed ? next : previous
    })
  }, [rowOrder])

  const itemMap = useMemo(
    () => new Map(items.map((item) => [item.id, item] as const)),
    [items],
  )

  const rows = useMemo(
    () =>
      ROW_META.map((meta) => {
        const items = rowOrder[meta.slot]
          .map((id) => itemMap.get(id))
          .filter((item): item is Item => item !== undefined)
        const loopItems: LoopItem[] =
          items.length > 1
            ? [0, 1, 2].flatMap((copy) =>
                items.map((item) => ({ item, copy, key: `${copy}-${item.id}` })),
              )
            : items.map((item) => ({ item, copy: 0, key: `0-${item.id}` }))
        return { ...meta, items, loopItems }
      }),
    [rowOrder, itemMap],
  )

  const counts = useMemo(
    () =>
      Object.fromEntries(SLOTS.map((currentSlot) => [
        currentSlot,
        items.filter((item) => item.slot === currentSlot).length,
      ])) as Record<Slot, number>,
    [items],
  )

  const setActive = useCallback((currentSlot: Slot, id: string) => {
    setActiveId((previous) =>
      previous[currentSlot] === id ? previous : { ...previous, [currentSlot]: id },
    )
  }, [])

  const scrollToItem = useCallback(
    (currentSlot: Slot, id: string, behavior: ScrollBehavior = 'smooth') => {
      const container = scrollRefs.current[currentSlot]
      if (!container) return
      const nodes = Array.from(
        container.querySelectorAll<HTMLElement>('[data-item-id]'),
      ).filter((element) => element.dataset.itemId === id)
      if (nodes.length === 0) return
      const center = container.scrollLeft + container.clientWidth / 2
      const target = nodes.reduce((best, node) => {
        const nodeCenter = node.offsetLeft + node.offsetWidth / 2
        const bestCenter = best.offsetLeft + best.offsetWidth / 2
        return Math.abs(nodeCenter - center) < Math.abs(bestCenter - center) ? node : best
      })
      const left = target.offsetLeft - (container.clientWidth - target.clientWidth) / 2
      container.scrollTo({ left: Math.max(0, left), behavior })
    },
    [],
  )

  const recenterLoop = useCallback((currentSlot: Slot, id: string | null) => {
    if (!id) return
    const container = scrollRefs.current[currentSlot]
    if (!container) return
    const nodes = Array.from(
      container.querySelectorAll<HTMLElement>('[data-item-id]'),
    ).filter((element) => element.dataset.itemId === id)
    if (nodes.length < 2) return
    const middle = nodes.find((element) => element.dataset.copy === '1')
    if (!middle) return
    const center = container.scrollLeft + container.clientWidth / 2
    const nearest = nodes.reduce((best, node) => {
      const nodeCenter = node.offsetLeft + node.offsetWidth / 2
      const bestCenter = best.offsetLeft + best.offsetWidth / 2
      return Math.abs(nodeCenter - center) < Math.abs(bestCenter - center) ? node : best
    })
    if (nearest === middle) return
    const delta = middle.offsetLeft - nearest.offsetLeft
    if (delta === 0) return
    const previousBehavior = container.style.scrollBehavior
    container.style.scrollBehavior = 'auto'
    container.scrollLeft += delta
    container.style.scrollBehavior = previousBehavior
  }, [])

  const cancelScrollAnimation = useCallback((currentSlot: Slot) => {
    const frame = scrollFrames.current[currentSlot]
    if (frame !== undefined) window.cancelAnimationFrame(frame)
    scrollFrames.current[currentSlot] = undefined
    scrollTargets.current[currentSlot] = undefined
  }, [])

  const finishSnap = useCallback(
    (currentSlot: Slot) => {
      const container = scrollRefs.current[currentSlot]
      const nextId = container ? closestItemId(container) : null
      if (container && nextId) {
        setActive(currentSlot, nextId)
        scrollToItem(currentSlot, nextId)
        window.setTimeout(() => recenterLoop(currentSlot, nextId), 520)
      }
      const existing = dragSnapTimers.current[currentSlot]
      if (existing !== undefined) window.clearTimeout(existing)
      dragSnapTimers.current[currentSlot] = window.setTimeout(() => {
        setDraggingSlot((current) => (current === currentSlot ? null : current))
        dragSnapTimers.current[currentSlot] = undefined
      }, 460)
    },
    [recenterLoop, scrollToItem, setActive],
  )

  const animateScroll = useCallback(
    (
      currentSlot: Slot,
      node: HTMLDivElement,
      target: number,
      onDone?: () => void,
    ) => {
      const frame = scrollFrames.current[currentSlot]
      if (frame !== undefined) window.cancelAnimationFrame(frame)
      const start = node.scrollLeft
      const distance = target - start
      if (Math.abs(distance) < 0.5) {
        scrollFrames.current[currentSlot] = undefined
        scrollTargets.current[currentSlot] = undefined
        onDone?.()
        return
      }
      node.style.scrollBehavior = 'auto'
      const startedAt = performance.now()
      const duration = Math.min(520, Math.max(280, Math.abs(distance) * 1.15))
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / duration)
        const eased = 1 - Math.pow(1 - progress, 3)
        node.scrollLeft = start + distance * eased
        if (progress < 1) {
          scrollFrames.current[currentSlot] = window.requestAnimationFrame(tick)
        } else {
          node.scrollLeft = target
          node.style.scrollBehavior = ''
          scrollFrames.current[currentSlot] = undefined
          scrollTargets.current[currentSlot] = undefined
          onDone?.()
        }
      }
      scrollFrames.current[currentSlot] = window.requestAnimationFrame(tick)
    },
    [],
  )

  const setScrollRef = useCallback((currentSlot: Slot, node: HTMLDivElement | null) => {
    scrollRefs.current[currentSlot] = node
    if (!node) cancelScrollAnimation(currentSlot)
  }, [cancelScrollAnimation])

  useLayoutEffect(() => {
    if (viewMode !== 'carousel') return
    for (const meta of ROW_META) {
      if (meta.slot === 'accessory' && !showAccessory) continue
      if (rowOrder[meta.slot].length < 2) continue
      const container = scrollRefs.current[meta.slot]
      if (!container) continue
      const middle = container.querySelector<HTMLElement>('[data-copy="1"]')
      if (!middle) continue
      const left = middle.offsetLeft - (container.clientWidth - middle.clientWidth) / 2
      container.style.scrollBehavior = 'auto'
      container.scrollLeft = Math.max(0, left)
      container.style.scrollBehavior = ''
    }
  }, [rowOrder, showAccessory, viewMode])

  const handlePointerDown = (
    currentSlot: Slot,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    if (event.pointerType === 'touch') return
    if (event.pointerType === 'mouse' && event.button !== 0) return
    const container = event.currentTarget
    const existing = dragSnapTimers.current[currentSlot]
    if (existing !== undefined) window.clearTimeout(existing)
    dragSnapTimers.current[currentSlot] = undefined
    cancelScrollAnimation(currentSlot)
    container.style.scrollBehavior = ''
    setDraggingSlot(currentSlot)
    const now = performance.now()
    dragState.current = {
      slot: currentSlot,
      pointerId: event.pointerId,
      startX: event.clientX,
      startScroll: container.scrollLeft,
      lastX: event.clientX,
      lastTime: now,
      velocity: 0,
      moved: false,
    }
  }

  const handlePointerMove = (
    currentSlot: Slot,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const state = dragState.current
    if (!state || state.slot !== currentSlot || state.pointerId !== event.pointerId) return
    const container = event.currentTarget
    const delta = event.clientX - state.startX
    const now = performance.now()
    const elapsed = now - state.lastTime
    if (elapsed > 0) {
      const instant = (event.clientX - state.lastX) / elapsed
      state.velocity = state.velocity * 0.65 + instant * 0.35
    }
    state.lastX = event.clientX
    state.lastTime = now
    if (!state.moved && Math.abs(delta) > 4) {
      state.moved = true
      cancelScrollAnimation(currentSlot)
      container.setPointerCapture(event.pointerId)
      container.style.scrollBehavior = 'auto'
    }
    if (!state.moved) return
    event.preventDefault()
    container.scrollLeft = state.startScroll - delta
  }

  const handlePointerUp = (
    currentSlot: Slot,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const state = dragState.current
    if (!state || state.slot !== currentSlot) return
    const container = event.currentTarget
    if (container.hasPointerCapture(state.pointerId)) {
      container.releasePointerCapture(state.pointerId)
    }
    dragState.current = null
    container.style.scrollBehavior = ''
    if (!state.moved) {
      finishSnap(currentSlot)
      return
    }
    suppressClick.current = true
    window.setTimeout(() => {
      suppressClick.current = false
    }, 0)
    const idle = performance.now() - state.lastTime
    const velocity = idle > 100 ? 0 : state.velocity
    const maxScroll = container.scrollWidth - container.clientWidth
    const projected = Math.max(
      0,
      Math.min(maxScroll, container.scrollLeft - velocity * 180),
    )
    if (Math.abs(velocity) > 0.18 && Math.abs(projected - container.scrollLeft) > 12) {
      scrollTargets.current[currentSlot] = projected
      animateScroll(currentSlot, container, projected, () => finishSnap(currentSlot))
    } else {
      finishSnap(currentSlot)
    }
  }

  const handlePointerCancel = (
    currentSlot: Slot,
    event: ReactPointerEvent<HTMLDivElement>,
  ) => {
    const state = dragState.current
    if (!state || state.slot !== currentSlot) return
    const container = event.currentTarget
    if (container.hasPointerCapture(state.pointerId)) {
      container.releasePointerCapture(state.pointerId)
    }
    dragState.current = null
    container.style.scrollBehavior = ''
    finishSnap(currentSlot)
  }

  useEffect(() => {
    for (const meta of ROW_META) {
      if (meta.slot === 'accessory' && !showAccessory) continue
      const id = activeId[meta.slot] ?? rowOrder[meta.slot][0]
      if (id) scrollToItem(meta.slot, id)
    }
  }, [activeId, rowOrder, showAccessory, scrollToItem, viewMode])

  useEffect(
    () => () => {
      for (const currentSlot of SLOTS) {
        const timer = scrollTimers.current[currentSlot]
        if (timer !== undefined) window.clearTimeout(timer)
        const node = scrollRefs.current[currentSlot]
        const frame = scrollFrames.current[currentSlot]
        if (frame !== undefined) window.cancelAnimationFrame(frame)
        const snapTimer = dragSnapTimers.current[currentSlot]
        if (snapTimer !== undefined) window.clearTimeout(snapTimer)
        if (node) node.style.scrollBehavior = ''
      }
    },
    [],
  )

  const handleScroll = (currentSlot: Slot, container: HTMLDivElement) => {
    const currentTimer = scrollTimers.current[currentSlot]
    if (currentTimer !== undefined) window.clearTimeout(currentTimer)
    scrollTimers.current[currentSlot] = window.setTimeout(() => {
      const nextId = closestItemId(container)
      if (nextId) {
        setActiveId((previous) =>
          previous[currentSlot] === nextId
            ? previous
            : { ...previous, [currentSlot]: nextId },
        )
        recenterLoop(currentSlot, nextId)
      }
    }, 150)
  }

  const step = (currentSlot: Slot, direction: -1 | 1) => {
    const ids = rowOrder[currentSlot]
    if (ids.length < 2) return
    const current = activeId[currentSlot] ?? ids[0]
    const index = Math.max(0, ids.indexOf(current))
    const nextIndex = (index + direction + ids.length) % ids.length
    const nextId = ids[nextIndex]
    setActive(currentSlot, nextId)
    window.setTimeout(() => recenterLoop(currentSlot, nextId), 560)
  }

  const togglePin = (currentSlot: Slot, id: string) => {
    setPinned((previous) => ({
      ...previous,
      [currentSlot]: previous[currentSlot] === id ? null : id,
    }))
    setActive(currentSlot, id)
  }

  const shuffleRows = () => {
    const nextOrder = { ...rowOrder }
    const nextActive = { ...activeId }
    let changed = false
    for (const currentSlot of SLOTS) {
      if (pinned[currentSlot] || rowOrder[currentSlot].length < 2) continue
      const ids = [...rowOrder[currentSlot]]
      for (let index = ids.length - 1; index > 0; index -= 1) {
        const swapIndex = Math.floor(Math.random() * (index + 1))
        const value = ids[index]
        ids[index] = ids[swapIndex]
        ids[swapIndex] = value
      }
      nextOrder[currentSlot] = ids
      nextActive[currentSlot] = ids[0]
      changed = true
    }
    if (!changed) return
    setRowOrder(nextOrder)
    setActiveId(nextActive)
  }

  const canShuffle = SLOTS.some(
    (currentSlot) => !pinned[currentSlot] && rowOrder[currentSlot].length > 1,
  )

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-10 sm:px-6 sm:py-14 lg:px-10">
      <Reveal>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Eyebrow className="text-bone/60">KOLEKSI PRIBADI</Eyebrow>
            <h1 className="mt-2 font-slab uppercase text-4xl leading-none sm:text-6xl">{t.closet.title}</h1>
            <p className="mt-3 text-[10px] uppercase tracking-[0.16em] text-muted">
              {SLOTS.map(
                (currentSlot) =>
                  `${SLOT_LABEL[currentSlot].toUpperCase()} [${String(counts[currentSlot]).padStart(2, '0')}]`,
              ).join(' · ')}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex border border-[#EDE9DA]/30 bg-[#222220] p-1">
              <button
                type="button"
                aria-pressed={viewMode === 'grid'}
                onClick={() => changeView('grid')}
                className={`flex items-center gap-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-[#EDE9DA] text-[#181817] font-bold hover:!text-[#181817]'
                    : 'text-[#EDE9DA]/75 hover:!text-[#EDE9DA]'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                GRID
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'carousel'}
                onClick={() => changeView('carousel')}
                className={`flex items-center gap-2 px-3 py-2 font-mono text-[10px] uppercase tracking-[0.16em] transition-colors ${
                  viewMode === 'carousel'
                    ? 'bg-[#EDE9DA] text-[#181817] font-bold hover:!text-[#181817]'
                    : 'text-[#EDE9DA]/75 hover:!text-[#EDE9DA]'
                }`}
              >
                <Rows3 className="h-3.5 w-3.5" />
                CAROUSEL GESER
              </button>
            </div>
            <Link
              to="/upload"
              className="flex items-center gap-1 bg-bone px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-coal hover:!text-[#181817]"
            >
              <Plus className="h-3 w-3" /> TAMBAH ITEM
            </Link>
          </div>
        </div>
      </Reveal>

      {error && (
        <div className="mt-6 border border-terracotta/50 bg-terracotta/10 px-4 py-3 text-xs text-terracotta">
          {error}
        </div>
      )}

      {loading && items.length === 0 ? (
        <div className="mt-8 border border-dashed border-bone/20 px-6 py-16 text-center">
          <p className="text-[10px] uppercase tracking-[0.16em] text-bone/60">Memuat koleksi dari SQLite...</p>
        </div>
      ) : viewMode === 'grid' ? (
        <>
          <Reveal delay={0.1}>
            <div className="mt-8 flex flex-wrap items-center gap-2 border-y border-bone/15 py-4">
              {(['all', ...SLOTS] as const).map((currentSlot) => (
                <button
                  key={currentSlot}
                  type="button"
                  onClick={() => setSlot(currentSlot)}
                  className={`border px-3 py-1.5 text-[10px] uppercase tracking-[0.16em] transition-colors ${
                    slot === currentSlot
                      ? 'border-bone bg-bone text-coal hover:!text-[#181817]'
                      : 'border-bone/20 text-bone/70 hover:border-bone/55 hover:!text-[#C9A24B]'
                  }`}
                >
                  {currentSlot === 'all' ? t.closet.all : SLOT_LABEL[currentSlot]}
                </button>
              ))}
              <div className="ml-auto">
                <FilterSelects
                  colours={colours}
                  colour={colour}
                  usage={usage}
                  onColourChange={setColour}
                  onUsageChange={setUsage}
                />
              </div>
            </div>
          </Reveal>

          <div className="mt-8">
            {visible.length === 0 ? (
              <EmptyState title={t.closet.noMatch}>
                <button
                  type="button"
                  onClick={() => {
                    setSlot('all')
                    setColour('all')
                    setUsage('all')
                  }}
                  className="bg-bone px-4 py-2 text-[10px] font-bold uppercase tracking-[0.16em] text-coal hover:!text-[#181817]"
                >
                  {t.closet.clear}
                </button>
              </EmptyState>
            ) : (
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                {visible.map((item, index) => (
                  <Reveal key={item.id} delay={index * 0.04}>
                    <ItemCard item={item} onDelete={(id) => void remove(id)} />
                  </Reveal>
                ))}
              </div>
            )}
          </div>
        </>
      ) : (
        <Reveal delay={0.1}>
          <div className="mx-auto mt-8 max-w-[760px]">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#EDE9DA]/15 pb-4">
              <button
                type="button"
                onClick={shuffleRows}
                disabled={!canShuffle}
                className="bg-[#EDE9DA] px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-[#181817] transition-colors hover:!text-[#181817] disabled:cursor-not-allowed disabled:opacity-40"
              >
                ACAK (SHUFFLE)
              </button>
              <button
                type="button"
                onClick={() => setShowAccessory((value) => !value)}
                className="border border-[#EDE9DA]/30 px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-[#EDE9DA] transition-colors hover:border-[#C9A24B]"
              >
                {showAccessory ? 'SEMBUNYIKAN AKSESORIS' : '+ AKSESORIS'}
              </button>
            </div>

            <div className="mb-6 flex justify-end">
              <FilterSelects
                colours={colours}
                colour={colour}
                usage={usage}
                onColourChange={setColour}
                onUsageChange={setUsage}
              />
            </div>

            <div className="space-y-10">
              {rows
                .filter((row) => row.slot !== 'accessory' || showAccessory)
                .map((row) => {
                  const activeItem =
                    row.items.find((item) => item.id === activeId[row.slot]) ??
                    row.items[0] ??
                    null
                  const activeIndex = activeItem
                    ? row.items.findIndex((item) => item.id === activeItem.id)
                    : -1
                  const colourName = activeItem ? colourDisplay(activeItem.base_colour) : ''
                  const displayName =
                    activeItem && colourName && activeItem.name.toLowerCase().endsWith(colourName.toLowerCase())
                      ? activeItem.name.slice(0, activeItem.name.length - colourName.length).trim()
                      : (activeItem?.name ?? '')
                  return (
                    <div key={row.slot}>
                      <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <span className="font-mono text-[11px] tracking-[0.2em] text-[#A8A498]">
                          {row.index} {row.label}
                        </span>
                        <div className="min-w-0 text-center">
                          {activeItem ? (
                            <div className="flex items-center justify-center gap-2">
                              <span className="truncate font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9DA]/80">
                                {displayName}
                              </span>
                              <span className="flex shrink-0 items-center gap-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[#A8A498]">
                                <ColourDot colour={activeItem.base_colour} />
                                {colourName}
                              </span>
                            </div>
                          ) : (
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A8A498]">
                              BELUM ADA ITEM
                            </span>
                          )}
                        </div>
                        <span className="text-right font-mono text-[10px] tracking-[0.16em] text-[#A8A498]">
                          {activeIndex >= 0 ? activeIndex + 1 : 0} / {row.items.length}
                        </span>
                      </div>

                      {row.items.length === 0 ? (
                        <div className="flex justify-center py-2">
                          <div className="flex aspect-square w-[165px] flex-col items-center justify-center gap-3 border border-dashed border-[#EDE9DA]/25 bg-[#222220] px-4 text-center sm:w-[205px]">
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#A8A498]">
                              BELUM ADA {row.label}
                            </span>
                            <Link
                              to="/upload"
                              className="border border-[#EDE9DA]/30 px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[#EDE9DA] transition-colors hover:border-[#C9A24B]"
                            >
                              + TAMBAH
                            </Link>
                          </div>
                        </div>
                      ) : (
                        <div className="relative">
                          <button
                            type="button"
                            onClick={() => step(row.slot, -1)}
                            disabled={row.items.length < 2}
                            aria-label={`Geser ${row.label} ke kiri`}
                            className="absolute left-1 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 place-items-center border border-[#EDE9DA]/25 bg-[#181817]/85 text-[#EDE9DA] backdrop-blur transition-colors hover:border-[#C9A24B] disabled:pointer-events-none disabled:opacity-30 sm:grid"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>

                          <div
                            ref={(node) => setScrollRef(row.slot, node)}
                            onScroll={(event) => handleScroll(row.slot, event.currentTarget)}
                            onPointerDown={(event) => handlePointerDown(row.slot, event)}
                            onPointerMove={(event) => handlePointerMove(row.slot, event)}
                            onPointerUp={(event) => handlePointerUp(row.slot, event)}
                            onPointerCancel={(event) => handlePointerCancel(row.slot, event)}
                            onDragStart={(event) => event.preventDefault()}
                            onClickCapture={(event) => {
                              if (!suppressClick.current) return
                              event.preventDefault()
                              event.stopPropagation()
                              suppressClick.current = false
                            }}
                            className={`no-scrollbar relative flex select-none items-center gap-4 overflow-x-auto scroll-smooth px-[28%] py-3 sm:px-[33%] ${
                              draggingSlot === row.slot
                                ? 'cursor-grabbing snap-none'
                                : 'cursor-grab snap-x snap-mandatory'
                            }`}
                          >
                            {row.loopItems.map(({ item, copy, key }) => {
                              const isActive = activeItem?.id === item.id
                              const isPinned = pinned[row.slot] === item.id
                              return (
                                <div
                                  key={key}
                                  data-item-id={item.id}
                                  data-copy={copy}
                                  className={`relative aspect-square shrink-0 snap-center transition-[transform,opacity] duration-300 ${
                                    isActive
                                      ? 'w-[165px] scale-100 opacity-100 sm:w-[205px]'
                                      : 'w-[165px] scale-90 cursor-pointer opacity-40 hover:opacity-70 sm:w-[205px]'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    onClick={() => setActive(row.slot, item.id)}
                                    aria-label={`Pilih ${item.name}`}
                                    aria-current={isActive ? 'true' : undefined}
                                    className="block h-full w-full"
                                  >
                                    <GarmentImage
                                      src={item.image_url}
                                      alt={item.name}
                                      slot={item.slot}
                                      colour
                                      bare
                                      className="h-full w-full"
                                    />
                                  </button>
                                  {isActive && (
                                    <button
                                      type="button"
                                      onClick={() => togglePin(row.slot, item.id)}
                                      aria-label={
                                        isPinned
                                          ? `Lepas pin ${item.name}`
                                          : `Pin ${item.name}`
                                      }
                                      title={isPinned ? 'Lepas pin' : 'Pin item'}
                                      className={`absolute right-2 top-2 z-20 grid h-8 w-8 place-items-center border transition-colors ${
                                        isPinned
                                          ? 'border-[#C9A24B] bg-[#C9A24B] text-[#181817] hover:!text-[#181817]'
                                          : 'border-[#EDE9DA]/25 bg-[#181817]/80 text-[#EDE9DA]/70'
                                      }`}
                                    >
                                      <Pin
                                        className={`h-3.5 w-3.5 ${isPinned ? 'fill-current' : ''}`}
                                      />
                                    </button>
                                  )}
                                </div>
                              )
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={() => step(row.slot, 1)}
                            disabled={row.items.length < 2}
                            aria-label={`Geser ${row.label} ke kanan`}
                            className="absolute right-1 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 place-items-center border border-[#EDE9DA]/25 bg-[#181817]/85 text-[#EDE9DA] backdrop-blur transition-colors hover:border-[#C9A24B] disabled:pointer-events-none disabled:opacity-30 sm:grid"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  )
                })}
            </div>
          </div>
        </Reveal>
      )}
    </div>
  )
}
