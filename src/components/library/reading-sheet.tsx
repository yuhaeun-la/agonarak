'use client'

import { usePathname } from 'next/navigation'
import { useState } from 'react'
import { deleteBooksAction, saveReadingAction } from '@/lib/actions/books'
import type { Book } from '@/lib/library'
import { useLibrary } from './library-provider'
import { ConfirmDelete, MemberPicker, NoteField, RatingField, Sheet, Submit, useSave } from './sheet'
import styles from './library.module.css'

export function ReadingSheet({ book, memberId, onClose }: { book: Book; memberId?: string; onClose: () => void }) {
  const { memberOf, toast } = useLibrary()
  const pathname = usePathname()
  const { saving, error, setError, save } = useSave()
  const readingOf = (id?: string) => book.readings.find((reading) => id && reading.memberId === id)

  const [who, setWho] = useState(memberId)
  const [rating, setRating] = useState(readingOf(memberId)?.rating ?? 0)
  const [note, setNote] = useState(readingOf(memberId)?.note ?? '')
  const [deleting, setDeleting] = useState(false)
  const reading = readingOf(who)
  const member = memberOf(who ?? null)

  // 사람을 바꾸면 그 사람이 전에 쓴 내용을 불러온다.
  const chooseMember = ([id]: string[]) => {
    setWho(id)
    setRating(readingOf(id)?.rating ?? 0)
    setNote(readingOf(id)?.note ?? '')
    setError('')
  }

  if (deleting && reading) {
    const last = book.readings.length === 1
    return (
      <Sheet label="기록 삭제" onClose={onClose}>
        <ConfirmDelete
          title={`${member?.name} 기록 삭제`}
          detail={last ? '이 책의 마지막 기록이라 책도 같이 삭제되고, 되돌릴 수 없어요.' : '별점과 한줄평을 삭제하고, 되돌릴 수 없어요.'}
          action={() => deleteBooksAction(last ? book.rowIds : reading.rowIds)}
          moveTo={last && pathname.startsWith('/books/') ? '/' : undefined}
          onCancel={() => setDeleting(false)}
          onDeleted={() => {
            onClose()
            toast('삭제됨')
          }}
        />
      </Sheet>
    )
  }

  return (
    <Sheet label="한줄평 쓰기" onClose={onClose}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          if (!who) return setError('읽은 사람을 골라 주세요.')
          save(
            () => saveReadingAction({ readingId: reading?.id, bookId: book.id, memberId: who, rating, note }),
            () => {
              onClose()
              toast('저장됨')
            }
          )
        }}
      >
        <h2>{book.title}</h2>
        <MemberPicker label="읽은 사람" value={who ? [who] : []} onChange={chooseMember} />
        <RatingField value={rating} onChange={setRating} member={member} />
        <NoteField value={note} onChange={setNote} />
        <Submit
          saving={saving}
          error={error}
          aside={
            reading && (
              <button type="button" className={styles.textButton} onClick={() => setDeleting(true)}>
                기록 삭제
              </button>
            )
          }
        >
          저장
        </Submit>
      </form>
    </Sheet>
  )
}
