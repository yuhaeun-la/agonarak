'use client'

import { clock, monthDay, weekday } from '@/lib/dates'
import { booksOn, groupBy, meetingName, nextMeeting } from '@/lib/library'
import { Avatar, LyingBook } from './book-parts'
import { NextMeetingButton, NextMeetingText } from './home-sections'
import { useLibrary } from './library-provider'
import { SiteHeader } from './site-header'
import styles from './library.module.css'

export function MeetingsScreen() {
  const { library, memberOf, openSheet } = useLibrary()
  const next = nextMeeting(library)
  // 앞날의 다음 모임은 위 카드에 있다. 오늘 모임은 책을 추가할 수 있게 목록에도 둔다.
  const listed = library.meetings.filter((meeting) => meeting !== next || meeting.date === library.today)
  const years = groupBy(listed, (meeting) => meeting.date.slice(0, 4))

  return (
    <>
      <SiteHeader />
      <div className={`${styles.wrap} ${styles.page}`}>
        <h1>모임</h1>
        <div className={styles.nextCard}>
          <div>
            <NextMeetingText />
          </div>
          <NextMeetingButton />
        </div>
        {years.map(([year, meetings]) => (
          <section key={year}>
            <h2 className={styles.year}>{year}</h2>
            {meetings.map((meeting) => {
              const books = booksOn(library.books, meeting.date)
              return (
                <div key={meeting.id} className={styles.meetingRow}>
                  <div>
                    <h3>{meetingName(meeting)}</h3>
                    <div className={styles.when}>
                      {monthDay(meeting.date)} {weekday(meeting.date)} {clock(meeting.time)}
                      {meeting.place && `, ${meeting.place}`}
                      <button
                        type="button"
                        aria-label={`${meetingName(meeting)} 수정`}
                        onClick={() => openSheet({ kind: 'meeting', meeting })}
                      >
                        수정
                      </button>
                    </div>
                    {meeting.attendees.length ? (
                      <div className={styles.faces}>
                        {meeting.attendees.map((id) => (
                          <Avatar key={id} member={memberOf(id)} />
                        ))}
                        <span>{meeting.attendees.length}명 참석</span>
                      </div>
                    ) : (
                      <div className={styles.when}>참석 기록 없음</div>
                    )}
                    {meeting.memo && <p className={styles.memo}>{meeting.memo}</p>}
                  </div>
                  <div className={styles.stack}>
                    {books.length ? (
                      books.map((book) => <LyingBook key={book.id} book={book} />)
                    ) : (
                      <button
                        type="button"
                        className={styles.textButton}
                        onClick={() => openSheet({ kind: 'book', date: meeting.date })}
                      >
                        책 추가
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </section>
        ))}
      </div>
      <div className={styles.foot} />
    </>
  )
}
