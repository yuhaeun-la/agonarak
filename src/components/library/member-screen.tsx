'use client'

import Link from 'next/link'
import type { CSSProperties } from 'react'
import { groupBy, memberStats, shortGenre } from '@/lib/library'
import { Avatar, Book3D, Spine } from './book-parts'
import { useLibrary } from './library-provider'
import { MemberQuotes } from './quotes'
import { SiteHeader } from './site-header'
import styles from './library.module.css'

export function MemberScreen({ id }: { id: string }) {
  const { library, memberOf, openSheet } = useLibrary()
  const member = memberOf(id)
  // 방금 삭제한 멤버다. 멤버 화면으로 옮겨 가는 중이다.
  if (!member) return null

  const { read, average, quotes, attended, recorded } = memberStats(library, member)
  const best = [...read].sort((a, b) => b.reading.rating - a.reading.rating)[0]
  const genres = groupBy(read, ({ book }) => shortGenre(book.genres[0] ?? '기타')).sort(
    (a, b) => b[1].length - a[1].length
  )

  return (
    <>
      <div
        className={styles.room}
        style={{ '--room': best?.book.look.room ?? 'var(--shelf-green)' } as CSSProperties}
      >
        <SiteHeader />
        <div className={styles.hero}>
          <Avatar member={member} />
          <div>
            <h1>{member.name}</h1>
            <p>
              {[
                read.length ? `${read.length}권` : '등록된 책 없음',
                average && `평균 ${average.toFixed(1)}점`,
                attended > 0 && `모임 ${recorded}번 중 ${attended}번 참석`,
              ]
                .filter(Boolean)
                .join(', ')}
            </p>
            <div className={styles.actions}>
              <button
                type="button"
                className={styles.primary}
                onClick={() => openSheet({ kind: 'book', memberId: member.id })}
              >
                책 추가
              </button>
              <button type="button" className={styles.textButton} onClick={() => openSheet({ kind: 'member', member })}>
                프로필 수정
              </button>
            </div>
          </div>
          {best && best.reading.rating > 0 && (
            <div className={styles.best}>
              <p>
                <b>{best.reading.rating}점</b>최고 별점
              </p>
              <Link href={`/books/${best.book.id}`} className={styles.spot} aria-label={best.book.title}>
                <Book3D book={best.book} />
              </Link>
            </div>
          )}
        </div>
        <div className={`${styles.rail} ${styles.memberRail}`}>
          <div className={styles.row}>
            {genres.map(([genre, books]) => (
              <div
                key={genre}
                className={styles.group}
                style={{ '--label-width': `${[...genre].length * 13 + 44}px` } as CSSProperties}
              >
                {books.map(({ book }) => (
                  <Spine key={book.id} book={book} href={`/books/${book.id}`} />
                ))}
                <span>
                  {genre}
                  <small>{books.length}권</small>
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <section className={`${styles.section} ${styles.tight}`}>
        <h2>{quotes.length ? '한줄평' : '한줄평 없음'}</h2>
        {quotes.length > 0 && <MemberQuotes quotes={quotes} />}
      </section>
      <div className={styles.foot} />
    </>
  )
}
