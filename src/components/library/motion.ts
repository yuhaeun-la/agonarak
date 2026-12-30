import { useRef, type PointerEvent, type RefObject } from 'react'
import { pose, REST } from './book-parts'

export const prefersCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** 화면을 옮겨도 이어져야 하는 값. 새로고침하면 사라진다. */
export const memory: {
  /** 홈에서 마지막으로 꺼낸 책 */
  current?: string
  /** 홈에서 책 화면으로 넘어갈 때 책이 있던 자리 */
  flight?: DOMRect
} = {}

/** 책을 옆으로 끌면 돌아가고, 놓으면 돌아온다. 거의 안 움직였으면 누른 것으로 본다. */
export function useSpin(book: RefObject<HTMLElement | null>, onTap?: () => void) {
  const drag = useRef<{ from: number; angle: number; moved: number } | null>(null)

  const move = (event: PointerEvent) => {
    if (!drag.current || !book.current) return
    const distance = event.clientX - drag.current.from
    drag.current.moved = Math.max(drag.current.moved, Math.abs(distance))
    drag.current.angle = REST + distance * 0.6
    book.current.style.transform = pose(0, 0, 1, drag.current.angle)
  }

  const release = (tapped: boolean) => {
    const last = drag.current
    drag.current = null
    if (!last || !book.current) return
    book.current.style.transform = pose(0, 0, 1, REST)
    if (last.moved < 6) {
      if (tapped) onTap?.()
      return
    }
    if (prefersCalm()) return
    book.current.animate([{ transform: pose(0, 0, 1, last.angle) }, { transform: pose(0, 0, 1, REST) }], {
      duration: 600,
      easing: 'cubic-bezier(.2,.9,.25,1)',
    })
  }

  return {
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if ((event.target as Element).closest('button')) return
      drag.current = { from: event.clientX, angle: REST, moved: 0 }
      event.currentTarget.setPointerCapture(event.pointerId)
    },
    onPointerMove: move,
    onPointerUp: () => release(true),
    onPointerCancel: () => release(false),
  }
}
