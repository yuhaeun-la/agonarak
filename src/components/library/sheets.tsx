'use client'

import { deleteBooksAction } from '@/lib/actions/books'
import { BookSheet } from './book-sheet'
import { useLibrary, type SheetRequest } from './library-provider'
import { MeetingSheet } from './meeting-sheet'
import { MemberSheet } from './member-sheet'
import { ReadingSheet } from './reading-sheet'
import { ConfirmDelete, Sheet } from './sheet'

/** 어느 화면에서든 openSheet 로 부르면 여기서 창을 띄운다. */
export function SheetHost({ sheet, open }: { sheet: SheetRequest | null; open: (sheet: SheetRequest | null) => void }) {
  const { toast } = useLibrary()
  if (!sheet) return null
  const close = () => open(null)

  switch (sheet.kind) {
    case 'reading':
      return <ReadingSheet key={sheet.book.id} book={sheet.book} memberId={sheet.memberId} onClose={close} />
    case 'book':
      return (
        <BookSheet
          book={sheet.book}
          memberId={sheet.memberId}
          date={sheet.date}
          onClose={close}
          onWriteReading={(book) => open({ kind: 'reading', book, memberId: sheet.memberId })}
        />
      )
    case 'meeting':
      return <MeetingSheet meeting={sheet.meeting} onClose={close} />
    case 'member':
      return <MemberSheet member={sheet.member} onClose={close} />
    case 'deleteBook': {
      const { book } = sheet
      const notes = book.readings.filter((reading) => reading.note).length
      return (
        <Sheet label="책 삭제" onClose={close}>
          <ConfirmDelete
            title={`${book.title} 삭제`}
            detail={notes ? `한줄평 ${notes}개도 같이 삭제되고, 되돌릴 수 없어요.` : '되돌릴 수 없어요.'}
            action={() => deleteBooksAction(book.rowIds)}
            moveTo="/"
            onCancel={close}
            onDeleted={() => {
              close()
              toast('삭제됨')
            }}
          />
        </Sheet>
      )
    }
  }
}
