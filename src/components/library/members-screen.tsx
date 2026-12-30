'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { memberStats, pastMeetings, shownMembers } from '@/lib/library'
import { Avatar, ScaleLine, Spine } from './book-parts'
import { useLibrary } from './library-provider'
import { SiteHeader } from './site-header'
import styles from './library.module.css'

export function MembersScreen() {
  const { library, openSheet } = useLibrary()
  const people = shownMembers(library).map((member) => memberStats(library, member))
  const rated = people.flatMap(({ member, average }) => (average ? [{ member, average }] : []))
  const meetings = pastMeetings(library).reverse()

  return (
    <>
      <div className={styles.cabinetRoom}>
        <SiteHeader />
        <div className={`${styles.wrap} ${styles.page}`}>
          <h1>멤버</h1>
        </div>
        <div className={styles.cabinet}>
          {people.map(({ member, read, average }) => (
            <div key={member.id} className={styles.cell}>
              <div className={styles.cellBooks}>
                {read.length ? (
                  read.map(({ book }) => <Spine key={book.id} book={book} href={`/books/${book.id}`} />)
                ) : (
                  <p>등록된 책 없음</p>
                )}
              </div>
              <Link href={`/members/${member.id}`} className={styles.label}>
                <Avatar member={member} />
                <span>
                  <b>{member.name}</b>
                  {member.leader && <span className={styles.role}>리더</span>}
                  <small>
                    {read.length}권{average && `, 평균 ${average.toFixed(1)}점`}
                  </small>
                </span>
              </Link>
            </div>
          ))}
          <div className={styles.cell}>
            <button type="button" className={styles.addMember} onClick={() => openSheet({ kind: 'member' })}>
              멤버 추가
            </button>
            <div className={styles.label} />
          </div>
        </div>
      </div>

      {rated.length > 0 && (
        <section className={styles.section}>
          <h2>평균 별점</h2>
          <div className={`${styles.scale} ${styles.bigScale}`}>
            <ScaleLine />
            {rated.map(({ member, average }) => (
              <Link
                key={member.id}
                href={`/members/${member.id}`}
                className={styles.pin}
                style={{ left: `${average * 20}%` }}
                aria-label={`${member.name} 평균 ${average.toFixed(1)}점`}
              >
                <Avatar member={member} />
                <span>{average.toFixed(1)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {meetings.length > 0 && (
        <section className={styles.section}>
          <h2>참석</h2>
          <p>점선은 기록 없음</p>
          <div className={styles.wrap}>
            <div className={styles.attendance} style={{ '--meetings': meetings.length } as CSSProperties}>
              <div className={styles.numbers} aria-hidden="true">
                <b />
                {meetings.map((meeting, index) => (
                  <i key={meeting.id}>{(index % 4 === 0 || index === meetings.length - 1) && meeting.number}</i>
                ))}
              </div>
              {people.map(({ member, attended, recorded }) => (
                <div key={member.id} role="img" aria-label={`${member.name} ${recorded}번 중 ${attended}번 참석`}>
                  <b>{member.name}</b>
                  {meetings.map((meeting) => (
                    <i
                      key={meeting.id}
                      className={
                        !meeting.attendees.length
                          ? styles.unknown
                          : meeting.attendees.includes(member.id)
                            ? styles.attended
                            : ''
                      }
                    />
                  ))}
                  <span>{attended}번</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      <div className={styles.foot} />
    </>
  )
}
