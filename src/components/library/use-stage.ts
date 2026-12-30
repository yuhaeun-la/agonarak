import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { findBook, type Book } from '@/lib/library'
import { pose, REST, spineZoom } from './book-parts'
import { memory, prefersCalm } from './motion'

/** 선반이 이 책을 가운데 두려면 얼마나 넘어가 있어야 하는지 */
function railOffset(rail: HTMLElement, slot: HTMLElement) {
  const group = slot.parentElement!
  const center = group.offsetLeft + slot.offsetLeft - rail.clientWidth / 2
  return Math.max(0, Math.min(rail.scrollWidth - rail.clientWidth, center))
}

/** 처음 들어오면 좋아요를 가장 많이 받은 한줄평의 책을 보여 준다. 같으면 최근 책이다. */
function firstBook(books: Book[]): Book | undefined {
  const likes = (book: Book) => Math.max(-1, ...book.readings.filter((r) => r.note).map((r) => r.likes))
  return books.reduce((best, book) => (likes(book) > likes(best) ? book : best), books[0])
}

/** 책장에서 한 권을 꺼내 보여 준다. 다른 책을 꺼내면 보던 책은 제자리로 돌아간다. */
export function useStage(books: Book[]) {
  const [stage, setStage] = useState(() => ({
    current: memory.current ?? firstBook(books)?.id,
    leaving: [] as string[],
  }))
  const railRef = useRef<HTMLDivElement>(null)
  const spotRef = useRef<HTMLDivElement>(null)
  const slots = useRef(new Map<string, HTMLElement>())
  const models = useRef(new Map<string, HTMLElement>())
  const shown = useRef(stage.current)

  const current = findBook(books, stage.current ?? '') ?? books[0]

  const pull = useCallback((id: string) => {
    setStage((before) => {
      if (before.current === id) return before
      const leaving = before.leaving.filter((other) => other !== id && other !== before.current)
      return { current: id, leaving: before.current && !prefersCalm() ? [...leaving, before.current] : [] }
    })
  }, [])

  /** 돌아가던 책을 바로 제자리에 둔다. 무대가 사라지면 움직임이 끝났다는 신호를 못 받는다. */
  const settle = useCallback(() => {
    setStage((before) => (before.leaving.length ? { ...before, leaving: [] } : before))
  }, [])

  const showOnRail = useCallback((id: string, smooth: boolean) => {
    const rail = railRef.current
    const slot = slots.current.get(id)
    if (!rail || !slot) return 0
    const left = railOffset(rail, slot)
    const distance = left - rail.scrollLeft
    rail.scrollTo({ left, behavior: smooth && !prefersCalm() ? 'smooth' : 'instant' })
    return distance
  }, [])

  useLayoutEffect(() => {
    if (!current) return
    const from = shown.current
    shown.current = current.id
    memory.current = current.id
    if (from === current.id) {
      showOnRail(current.id, false)
      return
    }

    const distance = showOnRail(current.id, true)
    const spot = spotRef.current
    if (!spot || prefersCalm()) return
    const stand = spot.getBoundingClientRect()

    // 선반이 다 넘어간 뒤의 자리까지 거리
    const wayTo = (id: string, model: HTMLElement) => {
      const slot = slots.current.get(id)?.getBoundingClientRect()
      if (!slot) return null
      return {
        x: slot.left - distance + slot.width / 2 - stand.left - stand.width / 2,
        y: slot.top + slot.height / 2 - stand.top - stand.height / 2,
        scale: slot.height / model.offsetHeight / spineZoom(model),
      }
    }

    const next = models.current.get(current.id)
    const start = next && wayTo(current.id, next)
    if (next && start) {
      next.getAnimations().forEach((animation) => animation.cancel())
      const { x, y, scale } = start
      next.animate(
        [
          { transform: pose(x, y, scale, 90) },
          {
            transform: pose(x, y - spot.clientHeight * 0.16, scale * 1.03, 90),
            offset: 0.24,
            easing: 'cubic-bezier(.3,0,.15,1)',
          },
          { transform: pose(0, 0, 1, REST) },
        ],
        { duration: 1050, easing: 'ease-out' }
      )
    }

    if (!from) return
    const putBack = () =>
      setStage((before) => ({ ...before, leaving: before.leaving.filter((id) => id !== from) }))
    const old = models.current.get(from)
    const end = old && wayTo(from, old)
    if (!old || !end) return putBack()
    old.getAnimations().forEach((animation) => animation.cancel())
    old.animate(
      [
        { transform: pose(0, 0, 1, REST) },
        { transform: pose(end.x * 0.6, end.y * 0.35, (1 + end.scale) / 2, 82), offset: 0.45 },
        { transform: pose(end.x, end.y, end.scale, 90) },
      ],
      { duration: 640, easing: 'cubic-bezier(.45,0,.3,1)', fill: 'forwards' }
    ).onfinish = putBack
  }, [current, showOnRail])

  // 앞뒤 책의 표지를 미리 받아 두면 꺼낼 때 빈 표지가 보이지 않는다.
  useEffect(() => {
    if (!current) return
    const at = books.indexOf(current)
    for (const near of [at - 1, at + 1, at + 2]) {
      const cover = books.at(near % books.length)?.cover
      if (cover) new Image().src = cover
    }
  }, [books, current])

  const keep = (map: Map<string, HTMLElement>, id: string) => (element: HTMLElement | null) => {
    if (element) map.set(id, element)
    else map.delete(id)
  }

  return {
    current,
    leaving: books.filter((book) => stage.leaving.includes(book.id) && book !== current),
    railRef,
    spotRef,
    slotRef: (id: string) => keep(slots.current, id),
    modelRef: (id: string) => keep(models.current, id),
    slot: (id: string) => slots.current.get(id),
    model: () => (current ? (models.current.get(current.id) ?? null) : null),
    pull,
    settle,
    showOnRail,
  }
}
