import type { CSSProperties } from 'react'
import Link from 'next/link'
import { displayAuthor, displayTitle } from '@/lib/book-display'
import { shelvesByYear, spineFor, titleSeed, type ShelfBook } from '@/lib/book-shelf'
import styles from './book-shelf.module.css'

const COLORS = ['#2c4f63', '#195433', '#6b1405', '#494e68', '#7f7263', '#021f42', '#8a4a1c', '#2a2929']

/** 책등이 보이게 꽂은 책장. 기본은 연도별 선반이고, singleShelf 면 한 선반에 모은다. */
export function BookShelf({ books, singleShelf = false }: { books: ShelfBook[]; singleShelf?: boolean }) {
  const byYear = shelvesByYear(books)
  const shelves = singleShelf ? [{ year: '', books: byYear.flatMap((shelf) => shelf.books) }] : byYear
  return (
    <div className={styles.shelves}>
      {shelves.map((shelf) => (
        <section key={shelf.year}>
          {!singleShelf && (
            <div className={styles.year}>
              <h3>{shelf.year}</h3>
              <span>{shelf.books.length}권</span>
            </div>
          )}
          <div className={styles.shelf}>
            {shelf.books.map((book) => {
              const spine = spineFor(book.title)
              const seed = titleSeed(book.title)
              const title = displayTitle(book.title)
              const style = {
                '--scale': 0.86 + seed * 0.14,
                '--ratio': spine?.ratio ?? 0.085 + (seed % 0.04),
                '--spine': COLORS[Math.floor(seed * COLORS.length)],
              } as CSSProperties
              return (
                <Link
                  key={book.id}
                  href={`/books/${book.id}`}
                  className={spine ? styles.book : `${styles.book} ${styles.plain}`}
                  style={style}
                  aria-label={`${title}, ${displayAuthor(book.author)}`}
                >
                  {spine ? (
                    <img src={spine.url} alt="" draggable={false} />
                  ) : (
                    <span className={styles.title}>{title}</span>
                  )}
                  <span className={styles.tip} aria-hidden="true">
                    <b>{title}</b>
                    {displayAuthor(book.author)}
                  </span>
                </Link>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
