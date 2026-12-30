'use client'

import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { fullDate } from '@/lib/dates'
import { booksOn, findBook, meetingName, shortGenre, type Reading } from '@/lib/library'
import { Avatar, Book3D, LyingBook, pose, RatingScale, REST } from './book-parts'
import { useLibrary } from './library-provider'
import { memory, prefersCalm, useSpin } from './motion'
import { BookQuotes } from './quotes'
import { SiteHeader } from './site-header'
import styles from './library.module.css'

function titleSize(title: string) {
  const length = [...title].length
  const step = length <= 9 ? 0 : length <= 16 ? 1 : 2
  return {
    '--say': `${[44, 34, 27][step]}px`,
    '--say-wide': `${[80, 60, 42][step]}px`,
  } as CSSProperties
}

export function BookScreen({ id }: { id: string }) {
  const { library, memberOf, openSheet, toast } = useLibrary()
  const [hot, setHot] = useState<{ id: string } | null>(null)
  const spot = useRef<HTMLDivElement>(null)
  const model = useRef<HTMLDivElement>(null)
  const spin = useSpin(model)
  const book = findBook(library.books, id)

  // 홈에서 눌러 왔으면 책이 있던 자리에서 날아온다.
  useLayoutEffect(() => {
    const from = memory.flight
    memory.flight = undefined
    if (!from || !spot.current || !model.current || prefersCalm()) return
    scrollTo({ top: 0, behavior: 'instant' })
    const to = spot.current.getBoundingClientRect()
    const x = from.left + from.width / 2 - to.left - to.width / 2
    const y = from.top + from.height / 2 - to.top - to.height / 2
    model.current.animate(
      [{ transform: pose(x, y, from.height / to.height, REST) }, { transform: pose(0, 0, 1, REST) }],
      { duration: 620, easing: 'cubic-bezier(.3,0,.15,1)' }
    )
  }, [])

  // 방금 삭제한 책이다. 홈으로 옮겨 가는 중이다.
  if (!book) return null

  const meetings = library.meetings.filter((meeting) => book.dates.includes(meeting.date))
  const quoted = book.readings.filter((r) => r.note)
  const silent = book.readings.filter((r) => !r.note)
  const sameDay = library.books.filter(
    (other) => other !== book && book.dates.some((date) => booksOn([other], date).length)
  )

  const showQuote = (reading: Reading) => {
    if (reading.note) setHot({ id: reading.id })
    else toast(`${memberOf(reading.memberId)?.name ?? '이름 없음'} 한줄평 없음`)
  }

  return (
    <>
      <div
        className={`${styles.room} ${styles.bookRoom}`}
        style={{ '--room': book.look.room } as CSSProperties}
      >
        <SiteHeader />
        <div className={styles.stage}>
          <div className={styles.spot} ref={spot} {...spin}>
            <div className={styles.ground} />
            <Book3D ref={model} book={book} />
          </div>
          <div className={styles.talk}>
            <h1 className={styles.say} style={titleSize(book.title)}>
              {book.title}
            </h1>
            <div className={styles.meta}>
              {book.author && <p>{book.author}</p>}
              <p>{book.genres.map(shortGenre).join(', ')}</p>
              <p>
                {[meetings.map((m) => `${meetingName(m)}${m.number ? ' 모임' : ''}`).join(', '), fullDate(book.dates[0])]
                  .filter(Boolean)
                  .join(', ')}
                {book.host && `. 공통책, ${book.host} 추천`}
              </p>
            </div>
            <RatingScale readings={book.readings} onSelect={showQuote} />
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => openSheet({ kind: 'reading', book })}
              >
                한줄평 쓰기
              </button>
              <button type="button" className={styles.textButton} onClick={() => openSheet({ kind: 'book', book })}>
                책 정보 수정
              </button>
              <button
                type="button"
                className={styles.textButton}
                onClick={() => openSheet({ kind: 'deleteBook', book })}
              >
                삭제
              </button>
            </div>
          </div>
        </div>
      </div>

      <section className={`${styles.section} ${styles.tight}`}>
        <h2>{quoted.length ? '한줄평' : '한줄평 없음'}</h2>
        {quoted.length > 0 && <BookQuotes book={book} hot={hot} />}
        {silent.length > 0 && (
          <div className={styles.silent}>
            {silent.map((reading) => (
              <div key={reading.id}>
                <Avatar member={memberOf(reading.memberId)} />
                <span>
                  {memberOf(reading.memberId)?.name ?? '이름 없음'}{' '}
                  {reading.rating ? `${reading.rating}점` : '별점 없음'}
                </span>
                {reading.memberId && (
                  <button
                    type="button"
                    onClick={() => openSheet({ kind: 'reading', book, memberId: reading.memberId! })}
                  >
                    수정
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {sameDay.length > 0 && (
        <section className={styles.section}>
          <h2>같은 날 읽은 책</h2>
          <div className={`${styles.wrap} ${styles.spaced}`}>
            <div className={`${styles.stack} ${styles.bookStack}`}>
              {sameDay.map((other) => (
                <LyingBook key={other.id} book={other} />
              ))}
            </div>
          </div>
        </section>
      )}
      <div className={styles.foot} />
    </>
  )
}
