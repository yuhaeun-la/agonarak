'use client'

import { useState, type CSSProperties } from 'react'
import { addBookAction, updateBookAction } from '@/lib/actions/books'
import { fullDate } from '@/lib/dates'
import { displayTitle } from '@/lib/book-display'
import { bookLook, GENRES, meetingName, pastMeetings, shortGenre, type Book } from '@/lib/library'
import { Cover, Spine } from './book-parts'
import { useLibrary } from './library-provider'
import { Chips, MemberPicker, NoteField, RatingField, Sheet, Submit, useSave } from './sheet'
import { useBookSearch } from './use-book-search'
import styles from './library.module.css'

const plain = (text: string) => text.replace(/\s/g, '').toLowerCase()
const OTHER_DATE = 'other'

export function BookSheet({ book, memberId, date, onClose, onWriteReading }: {
  /** 있으면 책 정보 수정, 없으면 책 추가 */
  book?: Book
  memberId?: string
  date?: string
  onClose: () => void
  onWriteReading: (book: Book) => void
}) {
  const { library, memberOf, setArriving, toast } = useLibrary()
  const search = useBookSearch()
  const { saving, error, setError, save } = useSave()

  const meetings = pastMeetings(library)
  const [title, setTitle] = useState(book?.fullTitle ?? '')
  const [author, setAuthor] = useState(book?.author ?? '')
  const [thumbnail, setThumbnail] = useState(book?.thumbnail ?? null)
  const [genres, setGenres] = useState(book?.genres ?? [])
  const [day, setDay] = useState(book?.dates[0] ?? date ?? meetings[0]?.date ?? library.today)
  const [otherDate, setOtherDate] = useState(!meetings.some((meeting) => meeting.date === day))
  const [readers, setReaders] = useState(memberId ? [memberId] : [])
  const [rating, setRating] = useState(0)
  const [note, setNote] = useState('')

  // 여러 날짜에 읽은 책은 날짜를 하나로 합치지 않도록 고치지 못하게 한다.
  const canMoveDate = !book || book.dates.length === 1
  const typed = plain(title)
  const existing =
    !book && typed.length > 1 ? library.books.find((other) => plain(other.title).startsWith(plain(displayTitle(title.trim())))) : null

  const preview = {
    title: displayTitle(title.trim()) || '제목',
    author,
    cover: thumbnail === book?.thumbnail ? (book?.cover ?? null) : thumbnail,
    look: book && title === book.fullTitle ? book.look : bookLook(title.trim() || '제목', null, false),
  }

  const submit = () => {
    if (!title.trim()) return setError('제목을 적어 주세요.')
    if (!day) return setError('날짜를 골라 주세요.')
    const info = { title, author, genres, thumbnail }

    if (book) {
      save(
        () => updateBookAction(book.rowIds, { ...info, date: canMoveDate ? day : undefined }),
        () => {
          onClose()
          toast('저장됨')
        }
      )
      return
    }

    if (!readers.length) return setError('읽은 사람을 골라 주세요.')
    const alone = readers.length === 1
    save(
      () => addBookAction({ ...info, date: day, memberIds: readers, rating: alone ? rating : 0, note: alone ? note : '' }),
      (id) => {
        onClose()
        setArriving(id ?? null)
        toast('책 추가됨')
      },
      '/'
    )
  }

  return (
    <Sheet label={book ? '책 정보 수정' : '책 추가'} darkClose onClose={onClose}>
      <div className={styles.preview} style={{ '--room': preview.look.room } as CSSProperties}>
        <Spine book={preview} tabIndex={-1} aria-hidden="true" />
        <div className={styles.previewCover}>
          <Cover book={preview} />
        </div>
      </div>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <h2>{book ? '책 정보 수정' : '책 추가'}</h2>
        <label className={styles.field}>
          <span>제목</span>
          <input
            type="text"
            autoComplete="off"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              search.search(event.target.value)
              // 직접 고친 제목에 다른 책의 표지가 남지 않게 한다.
              if (!book) setThumbnail(null)
            }}
          />
        </label>
        {search.failed && (
          <p role="status" className={styles.notice}>
            지금은 책 검색이 되지 않아요. 제목과 저자를 직접 입력해 주세요.
          </p>
        )}
        {search.results.length > 0 && (
          <div className={styles.results} role="group" aria-label="검색 결과">
            {search.results.map((found) => (
              <button
                key={`${found.isbn}-${found.title}-${found.publisher}`}
                type="button"
                onClick={() => {
                  setTitle(found.title)
                  setAuthor(found.author)
                  setThumbnail(found.thumbnail || null)
                  search.clear()
                }}
              >
                {found.thumbnail ? <img src={found.thumbnail} alt="" /> : <span />}
                <span>{found.title}</span>
                <small>{[found.author, found.publisher].filter(Boolean).join(', ')}</small>
              </button>
            ))}
          </div>
        )}
        {existing && (
          <div className={styles.existing}>
            이미 있는 책: {existing.title}{' '}
            <button type="button" onClick={() => onWriteReading(existing)}>
              한줄평 쓰기
            </button>
          </div>
        )}
        <label className={styles.field}>
          <span>저자</span>
          <input type="text" autoComplete="off" value={author} onChange={(event) => setAuthor(event.target.value)} />
        </label>
        <fieldset className={styles.field}>
          <legend>장르</legend>
          <Chips
            options={[...new Set([...GENRES, ...genres])].map((value) => ({ value, label: shortGenre(value) }))}
            selected={genres}
            onToggle={(genre) =>
              setGenres(genres.includes(genre) ? genres.filter((other) => other !== genre) : [...genres, genre])
            }
          />
        </fieldset>
        {canMoveDate && (
          <div className={styles.field}>
            <span id="book-date">모임</span>
            <select
              aria-labelledby="book-date"
              value={otherDate ? OTHER_DATE : day}
              onChange={(event) => {
                setOtherDate(event.target.value === OTHER_DATE)
                if (event.target.value !== OTHER_DATE) setDay(event.target.value)
              }}
            >
              {meetings.map((meeting) => (
                <option key={meeting.id} value={meeting.date}>
                  {meetingName(meeting)}, {fullDate(meeting.date)}
                </option>
              ))}
              <option value={OTHER_DATE}>다른 날짜</option>
            </select>
            {otherDate && (
              <input type="date" aria-label="날짜" value={day} onChange={(event) => setDay(event.target.value)} />
            )}
          </div>
        )}
        {!book && (
          <>
            <MemberPicker label="읽은 사람" multiple value={readers} onChange={setReaders} />
            {readers.length < 2 && (
              <>
                <RatingField value={rating} onChange={setRating} member={memberOf(readers[0] ?? null)} />
                <NoteField value={note} onChange={setNote} />
              </>
            )}
          </>
        )}
        <Submit saving={saving} error={error}>
          {book ? '저장' : '추가'}
        </Submit>
      </form>
    </Sheet>
  )
}
