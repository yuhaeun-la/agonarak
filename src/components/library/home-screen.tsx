'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { findBook, groupBy, shortGenre, type Book, type Reading } from '@/lib/library'
import { Book3D, RatingScale, Spine } from './book-parts'
import { HomeSections } from './home-sections'
import { useLibrary } from './library-provider'
import { memory, prefersCalm, useSpin } from './motion'
import { SiteHeader } from './site-header'
import { useStage } from './use-stage'
import styles from './library.module.css'

const MOST_HITS = 5
const plain = (text: string) => text.toLowerCase().replace(/\s/g, '')

export function HomeScreen() {
  const { library, openSheet, arriving, setArriving } = useLibrary()
  const { books } = library
  const stage = useStage(books)
  const { current, pull, settle, showOnRail } = stage
  const [finding, setFinding] = useState(false)
  const [query, setQuery] = useState('')
  const [genre, setGenre] = useState('')

  const hits = finding
    ? books.filter(
        (book) =>
          (!query.trim() || plain(book.title + book.author).includes(plain(query))) &&
          (!genre || book.genres.includes(genre))
      )
    : []
  const narrowed = Boolean(query.trim() || genre)

  const openFinder = useCallback(() => {
    setQuery('')
    setGenre('')
    setFinding(true)
    settle()
    scrollTo({ top: 0 })
  }, [settle])

  const choose = useCallback(
    (id: string) => {
      setFinding(false)
      pull(id)
    },
    [pull]
  )

  // 다른 화면의 "찾기"는 /#find 로 온다.
  useEffect(() => {
    if (location.hash !== '#find') return
    history.replaceState(null, '', '/')
    openFinder()
  }, [openFinder])

  const firstHit = narrowed ? hits[0]?.id : undefined
  useEffect(() => {
    if (firstHit) showOnRail(firstHit, true)
  }, [firstHit, showOnRail])

  useEffect(() => {
    const step = (event: KeyboardEvent) => {
      const direction = { ArrowRight: 1, ArrowLeft: -1 }[event.key]
      if (!direction || !current || scrollY > innerHeight / 2 || document.querySelector('dialog[open]')) return
      if ((event.target as Element).matches('input, textarea, select')) return
      choose(books.at((books.indexOf(current) + direction) % books.length)!.id)
    }
    addEventListener('keydown', step)
    return () => removeEventListener('keydown', step)
  }, [books, current, choose])

  // 방금 추가한 책은 선반에 떨어뜨린 다음 꺼낸다.
  const slotOf = stage.slot
  useEffect(() => {
    const book = arriving && findBook(books, arriving)
    if (!book) return
    setArriving(null)
    scrollTo({ top: 0, behavior: 'instant' })
    showOnRail(book.id, false)
    const slot = slotOf(book.id)
    if (!slot || prefersCalm()) return choose(book.id)
    slot.animate(
      [
        { transform: 'translateY(-150px)', opacity: 0 },
        { transform: 'translateY(-120px)', opacity: 1, offset: 0.3 },
        { transform: 'none', offset: 0.8 },
        { transform: 'translateY(-4px)', offset: 0.9 },
        { transform: 'none' },
      ],
      { duration: 760, easing: 'cubic-bezier(.5,0,.7,.4)' }
    ).onfinish = () => setTimeout(() => choose(book.id), 180)
  }, [arriving, books, choose, setArriving, showOnRail, slotOf])

  const pullFromBelow = (id: string) => {
    const wait = prefersCalm() ? 0 : Math.min(700, 200 + scrollY / 4)
    scrollTo({ top: 0, behavior: wait ? 'smooth' : 'instant' })
    setTimeout(() => choose(id), wait)
  }

  const out = [current?.id, ...stage.leaving.map((book) => book.id)]
  const years = groupBy(books, (book) => book.dates[0].slice(0, 4))

  return (
    <>
      <h1 className={styles.srOnly}>아고나락 책장</h1>
      <div
        className={`${styles.room} ${styles.home}`}
        style={{ '--room': current?.look.room ?? 'var(--shelf-green)' } as CSSProperties}
      >
        <SiteHeader onFind={openFinder} />
        {finding ? (
          <Finder
            {...{ query, setQuery, genre, setGenre, hits, narrowed }}
            onChoose={choose}
            onClose={() => setFinding(false)}
          />
        ) : (
          <Stage stage={stage} onStep={(step) => choose(books.at((books.indexOf(current) + step) % books.length)!.id)} />
        )}
        <div className={`${styles.rail} ${finding ? styles.finding : ''}`} ref={stage.railRef}>
          <div className={styles.row}>
            <button type="button" className={styles.addBook} onClick={() => openSheet({ kind: 'book' })}>
              책 추가
            </button>
            {years.map(([year, shelf]) => (
              <div key={year} className={styles.group}>
                {shelf.map((book) => (
                  <Spine
                    key={book.id}
                    ref={stage.slotRef(book.id)}
                    book={book}
                    className={finding ? (hits.includes(book) ? styles.hit : '') : out.includes(book.id) ? styles.away : ''}
                    onClick={() => choose(book.id)}
                  />
                ))}
                <span>
                  {year}
                  <small>{shelf.length}권</small>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <HomeSections onPull={pullFromBelow} />
    </>
  )
}

function Stage({ stage, onStep }: { stage: ReturnType<typeof useStage>; onStep: (step: number) => void }) {
  const router = useRouter()
  const { current, leaving, spotRef } = stage
  const modelRef = useRef<HTMLElement | null>(null)

  const remember = () => {
    memory.flight = spotRef.current?.getBoundingClientRect()
  }
  const spin = useSpin(modelRef, () => {
    remember()
    router.push(`/books/${current.id}`)
  })

  if (!current) return <div className={styles.stage} />
  return (
    <div className={styles.stage}>
      <div className={styles.spot} ref={spotRef} {...spin}>
        <div className={styles.ground} />
        {[...leaving, current].map((book) => (
          <Book3D
            key={book.id}
            book={book}
            className={book === current ? '' : styles.leaving}
            ref={(element) => {
              stage.modelRef(book.id)(element)
              if (book === current && element) modelRef.current = element
            }}
          />
        ))}
        <button type="button" className={`${styles.step} ${styles.prev}`} aria-label="이전 책" onClick={() => onStep(-1)}>
          ‹
        </button>
        <button type="button" className={`${styles.step} ${styles.next}`} aria-label="다음 책" onClick={() => onStep(1)}>
          ›
        </button>
      </div>
      <Talk key={current.id} book={current} entering={leaving.length > 0} onOpen={remember} />
    </div>
  )
}

/** 큰 글씨는 길이에 따라 네 단계로 줄인다. */
function saySize(text: string) {
  const length = [...text].length
  const pick = (limits: number[], sizes: number[]) => sizes[limits.filter((limit) => length > limit).length]
  return {
    '--say': `${pick([10, 24, 44], [36, 29, 23, 19])}px`,
    '--say-wide': `${pick([14, 24, 44], [64, 54, 40, 30])}px`,
  } as CSSProperties
}

function Talk({ book, entering, onOpen }: { book: Book; entering: boolean; onOpen: () => void }) {
  const { memberOf, toast } = useLibrary()
  const [entered] = useState(entering)
  const [selected, setSelected] = useState(() => (book.readings.find((r) => r.note) ?? book.readings[0])?.id)
  const reading = book.readings.find((r) => r.id === selected) ?? book.readings[0]

  const select = (next: Reading) => {
    setSelected(next.id)
    if (!next.note) toast(`${memberOf(next.memberId)?.name ?? '이름 없음'} 한줄평 없음`)
  }

  const big = reading?.note || book.title
  return (
    <div className={`${styles.talk} ${entered ? styles.talkIn : ''}`} aria-live="polite">
      <p className={styles.say} style={saySize(big)}>
        {big}
      </p>
      <div className={styles.metaRow}>
        <div>
          {reading?.note && (
            <div className={styles.who}>
              <b>{memberOf(reading.memberId)?.name ?? '이름 없음'}</b>
              {reading.likes > 0 && <span>좋아요 {reading.likes}</span>}
            </div>
          )}
          <p className={styles.meta}>
            {reading?.note && (
              <>
                <b>{book.title}</b>
                {book.author && ', '}
              </>
            )}
            {book.author}
            {book.host && `${book.author ? '. ' : ''}공통책, ${book.host} 추천`}
          </p>
        </div>
        <Link href={`/books/${book.id}`} className={styles.more} onClick={onOpen}>
          자세히
        </Link>
      </div>
      <RatingScale readings={book.readings} selected={reading?.id} onSelect={select} />
    </div>
  )
}

interface FinderProps {
  query: string
  setQuery: (query: string) => void
  genre: string
  setGenre: (genre: string) => void
  hits: Book[]
  narrowed: boolean
  onChoose: (id: string) => void
  onClose: () => void
}

function Finder({ query, setQuery, genre, setGenre, hits, narrowed, onChoose, onClose }: FinderProps) {
  const { library, openSheet } = useLibrary()
  const genres = [...new Set(library.books.flatMap((book) => book.genres))]
  return (
    <div className={styles.finder}>
      <button type="button" className={styles.finderClose} onClick={onClose}>
        닫기
      </button>
      <input
        type="search"
        autoFocus
        autoComplete="off"
        placeholder="제목, 저자"
        aria-label="제목이나 저자로 찾기"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') onClose()
          if (event.key === 'Enter' && !event.nativeEvent.isComposing && narrowed && hits[0]) onChoose(hits[0].id)
        }}
      />
      <div className={styles.chips}>
        {genres.map((name) => (
          <button
            key={name}
            type="button"
            className={styles.chip}
            aria-pressed={name === genre}
            onClick={() => setGenre(name === genre ? '' : name)}
          >
            {shortGenre(name)}
          </button>
        ))}
      </div>
      <div className={styles.hits} aria-live="polite">
        {!narrowed && `${library.books.length}권`}
        {narrowed &&
          hits.slice(0, MOST_HITS).map((book) => (
            <button key={book.id} type="button" onClick={() => onChoose(book.id)}>
              {book.title}
            </button>
          ))}
        {narrowed && hits.length > MOST_HITS && `외 ${hits.length - MOST_HITS}권`}
        {narrowed && !hits.length && (
          <>
            검색 결과 없음{' '}
            <button type="button" onClick={() => openSheet({ kind: 'book' })}>
              책 추가
            </button>
          </>
        )}
      </div>
    </div>
  )
}
