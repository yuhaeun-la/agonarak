'use client'

import Link from 'next/link'
import { clock, fullDate, monthDay, weekday } from '@/lib/dates'
import {
  booksOn, meetingName, memberStats, nextMeeting, nextNumber, pastMeetings, shownMembers,
} from '@/lib/library'
import { Avatar, LyingBook, Spine } from './book-parts'
import { useLibrary } from './library-provider'
import styles from './library.module.css'

export function HomeSections({ onPull }: { onPull: (id: string) => void }) {
  const { library } = useLibrary()
  const people = shownMembers(library)
    .map((member) => memberStats(library, member))
    .sort((a, b) => (a.average ?? 9) - (b.average ?? 9))

  return (
    <>
      <section className={styles.section}>
        <h2>모임별 책</h2>
        <div className={styles.piles}>
          {pastMeetings(library).map((meeting) => {
            const books = booksOn(library.books, meeting.date)
            return (
              <div key={meeting.id} className={`${styles.pile} ${books.length ? '' : styles.emptyPile}`}>
                <div className={styles.stack}>
                  {books.length ? (
                    books.map((book) => <LyingBook key={book.id} book={book} onClick={() => onPull(book.id)} />)
                  ) : (
                    <p>등록된 책 없음</p>
                  )}
                </div>
                <h3>{meetingName(meeting)}</h3>
                <div>
                  {[fullDate(meeting.date), meeting.place, books.some((book) => book.host) && '공통책']
                    .filter(Boolean)
                    .join(', ')}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      <section className={styles.section}>
        <h2>멤버</h2>
        <p>평균 별점 낮은 순</p>
        <ul className={styles.folk}>
          {people.map(({ member, read, average, quotes }) => (
            <li key={member.id}>
              <Avatar member={member} />
              <div>
                <h3>
                  <Link href={`/members/${member.id}`}>{member.name}</Link>
                </h3>
                <div>
                  {read.length}권, {average ? `평균 ${average.toFixed(1)}점` : '별점 없음'}
                </div>
              </div>
              {quotes[0] ? (
                <blockquote>
                  {quotes[0].reading.note}
                  <Link href={`/books/${quotes[0].book.id}`} prefetch={false}>
                    {quotes[0].book.title}
                  </Link>
                </blockquote>
              ) : (
                <blockquote className={styles.noQuote}>한줄평 없음</blockquote>
              )}
              <div className={styles.mini}>
                {read.map(({ book }) => (
                  <Spine key={book.id} book={book} href={`/books/${book.id}`} />
                ))}
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.nextMeeting}>
        <img src="/archimedes.webp" alt="왕관을 앞에 두고 컴퍼스를 든 아르키메데스 그림" />
        <div>
          <NextMeetingText stacked />
          <NextMeetingButton />
        </div>
      </section>
    </>
  )
}

export function NextMeetingText({ stacked = false }: { stacked?: boolean }) {
  const { library } = useLibrary()
  const next = nextMeeting(library)
  const last = library.meetings[0]
  const gap = stacked ? <br /> : ' '
  if (next) {
    return (
      <>
        <h2>
          {next.number ? `${next.number}차 모임` : next.title},{gap}
          {monthDay(next.date)} {weekday(next.date)}
        </h2>
        <p>{[next.place, clock(next.time)].filter(Boolean).join(', ')}</p>
      </>
    )
  }
  return (
    <>
      <h2>
        {nextNumber(library)}차 모임,{gap}날짜 미정
      </h2>
      {last && <p>지난 모임 {[monthDay(last.date), last.place].filter(Boolean).join(', ')}</p>}
    </>
  )
}

export function NextMeetingButton() {
  const { library, openSheet } = useLibrary()
  const next = nextMeeting(library)
  return (
    <button type="button" className={styles.primary} onClick={() => openSheet({ kind: 'meeting', meeting: next })}>
      {next ? '날짜 수정' : '날짜 잡기'}
    </button>
  )
}
