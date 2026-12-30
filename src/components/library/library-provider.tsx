'use client'

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Book, Library, Meeting, Member } from '@/lib/library'
import { SheetHost } from './sheets'
import styles from './library.module.css'

export type SheetRequest =
  | { kind: 'reading'; book: Book; memberId?: string }
  | { kind: 'book'; book?: Book; memberId?: string; date?: string }
  | { kind: 'deleteBook'; book: Book }
  | { kind: 'meeting'; meeting?: Meeting }
  | { kind: 'member'; member?: Member }

interface LibraryContextValue {
  library: Library
  memberOf: (id: string | null) => Member | undefined
  openSheet: (sheet: SheetRequest) => void
  /** 방금 추가해서 홈 선반에 떨어질 책 */
  arriving: string | null
  setArriving: (id: string | null) => void
  toast: (message: string) => void
}

const LibraryContext = createContext<LibraryContextValue | null>(null)

export function useLibrary() {
  const value = useContext(LibraryContext)
  if (!value) throw new Error('useLibrary must be used inside LibraryProvider')
  return value
}

export function LibraryProvider({ library, children }: { library: Library; children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetRequest | null>(null)
  const [arriving, setArriving] = useState<string | null>(null)
  const [message, setMessage] = useState({ text: '', shown: false })
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const toast = useCallback((text: string) => {
    clearTimeout(timer.current)
    setMessage({ text, shown: true })
    timer.current = setTimeout(() => setMessage({ text, shown: false }), 2400)
  }, [])

  const value = useMemo(
    () => ({
      library,
      memberOf: (id: string | null) => library.members.find((member) => member.id === id),
      openSheet: setSheet,
      arriving,
      setArriving,
      toast,
    }),
    [library, arriving, toast]
  )

  return (
    <LibraryContext.Provider value={value}>
      {children}
      <SheetHost sheet={sheet} open={setSheet} />
      <div role="status" className={`${styles.toast} ${message.shown ? styles.toastOn : ''}`}>
        {message.text}
      </div>
    </LibraryContext.Provider>
  )
}
