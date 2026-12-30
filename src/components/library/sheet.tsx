'use client'

import { usePathname, useRouter } from 'next/navigation'
import { useEffect, useRef, useState, useTransition, type CSSProperties, type ReactNode } from 'react'
import type { ActionResult } from '@/lib/actions/books'
import type { Member } from '@/lib/library'
import { Avatar } from './book-parts'
import { useLibrary } from './library-provider'
import styles from './library.module.css'

/** 폰에서는 아래에서 올라오고 넓은 화면에서는 가운데 뜨는 창. 바깥을 누르거나 Esc 로 닫는다. */
export function Sheet({ label, className = styles.sheet, darkClose = false, onClose, children }: {
  label: string
  className?: string
  darkClose?: boolean
  onClose: () => void
  children: ReactNode
}) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const element = dialog.current
    element?.showModal()
    // 그냥 두면 첫 칸에 focus 가 가서, 고르지 않은 사람이 골라진 것처럼 보인다.
    element?.focus()
    return () => element?.close()
  }, [])

  return (
    <dialog
      ref={dialog}
      tabIndex={-1}
      className={className === styles.sheet ? className : `${styles.sheet} ${className}`}
      aria-label={label}
      onCancel={(event) => {
        // 파일 고르기 창을 취소해도 같은 이벤트가 올라온다.
        if (event.target !== event.currentTarget) return
        event.preventDefault()
        onClose()
      }}
      onPointerDown={(event) => event.target === event.currentTarget && onClose()}
    >
      {children}
      <button
        type="button"
        className={`${styles.close} ${darkClose ? styles.onDark : ''}`}
        aria-label="닫기"
        onClick={onClose}
      >
        ×
      </button>
    </dialog>
  )
}

/** 저장 버튼을 누른 뒤의 진행 상태와 오류 */
export function useSave() {
  const router = useRouter()
  const pathname = usePathname()
  const [saving, startSaving] = useTransition()
  const [error, setError] = useState('')

  /**
   * 다른 화면에서 끝나는 저장이면 moveTo 로 먼저 옮기고 저장한다.
   * 저장하고 나서 옮기면, 다른 사람이 동시에 저장했을 때 옛 화면이 와서 방금 저장한 것을 덮는다.
   */
  const save = (action: () => Promise<ActionResult>, onSaved: (id?: string) => void, moveTo?: string) => {
    setError('')
    if (moveTo && moveTo !== pathname) router.push(moveTo)
    startSaving(async () => {
      const result = await action().catch((): ActionResult => ({ success: false, error: '저장하지 못했어요.' }))
      if (result.success) onSaved(result.id)
      else setError(result.error)
    })
  }

  return { saving, error, setError, save }
}

export function Submit({ saving, disabled, error, children, aside }: {
  saving: boolean
  disabled?: boolean
  error: string
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <>
      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
      <div className={styles.submit}>
        {aside}
        <button className={`${styles.primary} ${styles.dark}`} disabled={saving || disabled}>
          {children}
        </button>
      </div>
    </>
  )
}

/** 삭제하기 전에 한 번 묻는 창의 내용 */
export function ConfirmDelete({ title, detail, action, moveTo, onCancel, onDeleted }: {
  title: string
  detail?: string
  action: () => Promise<ActionResult>
  /** 지금 화면이 없어진다면 옮겨 갈 주소 */
  moveTo?: string
  onCancel: () => void
  onDeleted: () => void
}) {
  const { saving, error, save } = useSave()
  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        save(action, onDeleted, moveTo)
      }}
    >
      <h2>{title}</h2>
      {detail && <p>{detail}</p>}
      <Submit
        saving={saving}
        error={error}
        aside={
          <button type="button" className={styles.primary} onClick={onCancel}>
            취소
          </button>
        }
      >
        삭제
      </Submit>
    </form>
  )
}

export function MemberPicker({ label, value, onChange, multiple = false }: {
  label: string
  value: string[]
  onChange: (ids: string[]) => void
  multiple?: boolean
}) {
  const { library } = useLibrary()
  const members = library.members.filter((member) => member.active || value.includes(member.id))
  return (
    <fieldset className={styles.field}>
      <legend>{label}</legend>
      <div className={styles.picker}>
        {members.map((member) => (
          <label key={member.id}>
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name="member"
              checked={value.includes(member.id)}
              onChange={(event) => {
                if (!multiple) return onChange([member.id])
                onChange(event.target.checked ? [...value, member.id] : value.filter((id) => id !== member.id))
              }}
            />
            <Avatar member={member} />
            <span>{member.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

export function RatingField({ value, onChange, member }: {
  value: number
  onChange: (rating: number) => void
  member?: Member
}) {
  return (
    <div className={styles.field}>
      <span>별점</span>
      <div className={styles.rating} style={{ '--at': `${value * 20}%` } as CSSProperties}>
        {[0, 1, 2, 3, 4, 5].map((mark) => (
          <i key={mark} style={{ left: `${mark * 20}%` }} />
        ))}
        <input
          type="range"
          min="0"
          max="5"
          step="0.5"
          value={value}
          aria-label="별점"
          aria-valuetext={value ? `${value}점` : '별점 없음'}
          onChange={(event) => onChange(Number(event.target.value))}
        />
        <Avatar member={member} />
        <output>{value ? `${value}점` : '안 줌'}</output>
      </div>
    </div>
  )
}

export function NoteField({ value, onChange }: { value: string; onChange: (note: string) => void }) {
  return (
    <label className={styles.field}>
      <span>한줄평</span>
      <textarea maxLength={200} value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  )
}

export function Chips({ options, selected, onToggle }: {
  options: { value: string; label: string }[]
  selected: string[]
  onToggle: (value: string) => void
}) {
  return (
    <div className={styles.chips}>
      {options.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          className={styles.chip}
          aria-pressed={selected.includes(value)}
          onClick={() => onToggle(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}
