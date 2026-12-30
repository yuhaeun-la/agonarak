'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { coverUrl, displayAuthor, displayTitle } from '@/lib/book-display'
import styles from './book-row.module.css'

interface ShelfBook {
  id: string
  title: string
  author: string
  thumbnail: string
}

const SPINES = ['#2c4f63', '#195433', '#6b1405', '#494e68', '#7f7263', '#021f42', '#8a4a1c', '#2a2929']
const STIFFNESS = 70
const DAMPING = 12.5

/** 커서 근처의 책이 물결처럼 솟아오르는 3D 책 줄 */
export function BookRow({ books }: { books: ShelfBook[] }) {
  const stageRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<(HTMLLIElement | null)[]>([])
  const focusRef = useRef<number | null>(null)
  const [active, setActive] = useState<number | null>(null)

  useEffect(() => {
    const stage = stageRef.current
    if (!stage || !window.matchMedia) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const touch = window.matchMedia('(hover: none)').matches
    const springs = books.map(() => ({ y: 0, v: 0 }))
    let centers: { x: number; y: number }[] = []
    let pointer: { x: number; y: number } | null = null
    let visible = true
    let frame = 0
    let last = 0

    // 솟아오르지 않은 자리를 기준으로 거리를 재야 책이 떨리지 않는다
    const measure = () => {
      const origin = stage.getBoundingClientRect()
      const lifts = itemRefs.current.map((item) => item?.style.getPropertyValue('--lift') ?? '')
      itemRefs.current.forEach((item) => item?.style.setProperty('--lift', '0'))
      centers = itemRefs.current.map((item) => {
        const rect = item?.getBoundingClientRect()
        return rect
          ? { x: rect.left + rect.width / 2 - origin.left, y: rect.top + rect.height / 2 - origin.top }
          : { x: 0, y: 0 }
      })
      itemRefs.current.forEach((item, i) => item?.style.setProperty('--lift', lifts[i] || '0'))
    }

    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      let target = focusRef.current !== null ? centers[focusRef.current] : pointer
      if (!target && touch && centers.length > 1) {
        const at = ((Math.sin(now / 2200) + 1) / 2) * (centers.length - 1)
        target = centers[Math.round(at)]
      }
      const reach = Math.max(stage.clientWidth * 0.085, 70)
      let moving = touch

      springs.forEach((spring, i) => {
        const center = centers[i]
        const lift =
          target && center
            ? Math.exp(-((center.x - target.x) ** 2 + ((center.y - target.y) * 0.55) ** 2) / reach ** 2)
            : 0
        for (let step = 0; step < 4; step++) {
          const h = dt / 4
          spring.v += ((lift - spring.y) * STIFFNESS - spring.v * DAMPING) * h
          spring.y += spring.v * h
        }
        if (Math.abs(spring.v) > 0.001 || Math.abs(lift - spring.y) > 0.001) moving = true
        itemRefs.current[i]?.style.setProperty('--lift', spring.y.toFixed(4))
      })
      frame = moving && visible ? requestAnimationFrame(tick) : 0
    }

    const wake = () => {
      if (frame || !visible) return
      last = performance.now()
      frame = requestAnimationFrame(tick)
    }
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') return
      const origin = stage.getBoundingClientRect()
      pointer = { x: event.clientX - origin.left, y: event.clientY - origin.top }
      wake()
    }
    const onLeave = () => {
      pointer = null
      wake()
    }

    const resize = new ResizeObserver(measure)
    const viewport = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      if (visible) wake()
    })
    measure()
    resize.observe(stage)
    viewport.observe(stage)
    stage.addEventListener('pointermove', onMove)
    stage.addEventListener('pointerleave', onLeave)
    stage.addEventListener('focusin', wake)
    stage.addEventListener('focusout', wake)
    wake()

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      viewport.disconnect()
      stage.removeEventListener('pointermove', onMove)
      stage.removeEventListener('pointerleave', onLeave)
      stage.removeEventListener('focusin', wake)
      stage.removeEventListener('focusout', wake)
    }
  }, [books])

  const activeBook = active === null ? null : books[active]

  return (
    <div ref={stageRef} className={styles.stage}>
      <ul className={styles.row} aria-label="함께 읽은 책">
        {books.map((book, i) => (
          <li
            key={book.id}
            ref={(element) => { itemRefs.current[i] = element }}
            className={styles.book}
            style={{ '--i': i, '--delay': `${0.15 + (books.length - i) * 0.03}s`, '--spine': SPINES[i % SPINES.length] } as CSSProperties}
          >
            <Link
              href={`/books/${book.id}`}
              className={styles.body}
              aria-label={`${displayTitle(book.title)}, ${displayAuthor(book.author)}`}
              onPointerEnter={() => setActive(i)}
              onPointerLeave={() => setActive(null)}
              onFocus={(event) => {
                // 클릭이 아니라 키보드로 들어왔을 때만 그 책을 들어 올린다
                if (event.currentTarget.matches(':focus-visible')) focusRef.current = i
                setActive(i)
              }}
              onBlur={() => {
                focusRef.current = null
                setActive(null)
              }}
            >
              <span className={styles.spine} />
              <span className={styles.pagesTop} />
              <img className={styles.cover} src={coverUrl(book.thumbnail)} alt="" draggable={false} />
            </Link>
          </li>
        ))}
      </ul>
      <p className={styles.caption} data-visible={activeBook !== null} aria-hidden="true">
        {activeBook && (
          <>
            <span>{displayTitle(activeBook.title)}</span>
            <span>{displayAuthor(activeBook.author)}</span>
          </>
        )}
      </p>
    </div>
  )
}
