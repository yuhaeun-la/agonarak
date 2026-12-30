'use client'

import Link from 'next/link'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { likeReadingAction } from '@/lib/actions/books'
import type { Book, MemberBook, Reading } from '@/lib/library'
import { Avatar, Cover } from './book-parts'
import { useLibrary } from './library-provider'
import { prefersCalm } from './motion'
import styles from './library.module.css'

/** 책 화면의 한줄평. 왼쪽에 별점, 아래에 쓴 사람이 온다. */
export function BookQuotes({ book, hot }: { book: Book; hot: { id: string } | null }) {
  const { memberOf } = useLibrary()
  const quotes = book.readings.filter((r) => r.note).sort((a, b) => b.likes - a.likes)
  return (
    <ol className={styles.quotes}>
      {quotes.map((reading) => {
        const member = memberOf(reading.memberId)
        return (
          <Quote
            key={reading.id}
            book={book}
            reading={reading}
            hot={hot?.id === reading.id ? hot : null}
            side={<div className={styles.score}>{reading.rating || <small>별점 없음</small>}</div>}
          >
            <Avatar member={member} />
            {member ? <Link href={`/members/${member.id}`}>{member.name}</Link> : <span>이름 없음</span>}
          </Quote>
        )
      })}
    </ol>
  )
}

/** 멤버 화면의 한줄평. 왼쪽에 표지, 아래에 책 제목이 온다. */
export function MemberQuotes({ quotes }: { quotes: MemberBook[] }) {
  return (
    <ol className={styles.quotes}>
      {quotes.map(({ book, reading }) => (
        <Quote
          key={reading.id}
          book={book}
          reading={reading}
          side={
            <Link href={`/books/${book.id}`} prefetch={false} className={styles.thumb} aria-label={book.title}>
              <Cover book={book} />
            </Link>
          }
        >
          <span>
            {book.title}
            {reading.rating > 0 && `, ${reading.rating}점`}
          </span>
        </Quote>
      ))}
    </ol>
  )
}

function Quote({ book, reading, side, hot = null, children }: {
  book: Book
  reading: Reading
  side: ReactNode
  hot?: { id: string } | null
  children: ReactNode
}) {
  const { openSheet } = useLibrary()
  const row = useRef<HTMLLIElement>(null)
  const [lit, setLit] = useState(false)

  useEffect(() => {
    if (!hot) return
    row.current?.scrollIntoView({ block: 'center', behavior: prefersCalm() ? 'instant' : 'smooth' })
    setLit(true)
    const timer = setTimeout(() => setLit(false), 1200)
    return () => clearTimeout(timer)
  }, [hot])

  return (
    <li ref={row} className={lit ? styles.hot : ''}>
      {side}
      <div>
        <blockquote>{reading.note}</blockquote>
        <div className={styles.by}>
          {children}
          <LikeButton reading={reading} />
          {reading.memberId && (
            <button
              type="button"
              onClick={() => openSheet({ kind: 'reading', book, memberId: reading.memberId! })}
            >
              수정
            </button>
          )}
        </div>
      </div>
    </li>
  )
}

const LIKED = 'liked-readings'

/** 로그인이 없어서, 좋아요를 눌렀는지는 이 브라우저에만 기억한다. */
function readLiked(): string[] {
  try {
    return JSON.parse(localStorage.getItem(LIKED) ?? '[]')
  } catch {
    return []
  }
}

function LikeButton({ reading }: { reading: Reading }) {
  const { toast } = useLibrary()
  const [liked, setLiked] = useState(false)
  const [likes, setLikes] = useState(reading.likes)
  const [saving, setSaving] = useState(false)

  useEffect(() => setLiked(readLiked().includes(reading.id)), [reading.id])
  useEffect(() => setLikes(reading.likes), [reading.likes])

  const toggle = async () => {
    if (saving) return
    const next = !liked
    setSaving(true)
    setLiked(next)
    setLikes((count) => Math.max(0, count + (next ? 1 : -1)))
    const result = await likeReadingAction(reading.id, next).catch(() => null)
    setSaving(false)
    if (!result?.success) {
      setLiked(liked)
      setLikes(reading.likes)
      toast('좋아요를 저장하지 못했어요.')
      return
    }
    const others = readLiked().filter((id) => id !== reading.id)
    try {
      localStorage.setItem(LIKED, JSON.stringify(next ? [...others, reading.id] : others))
    } catch {
      // 저장 공간을 막아 둔 브라우저에서는 새로고침하면 잊는다.
    }
  }

  return (
    <button type="button" aria-pressed={liked} onClick={toggle}>
      좋아요{likes > 0 && ` ${likes}`}
    </button>
  )
}
