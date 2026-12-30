'use client'

import { useState } from 'react'
import { createMeetingAction, deleteMeetingAction, updateMeetingAction } from '@/lib/actions/meetings'
import { monthDay } from '@/lib/dates'
import { booksOn, meetingName, nextNumber, type Meeting } from '@/lib/library'
import { useLibrary } from './library-provider'
import { Chips, ConfirmDelete, MemberPicker, Sheet, Submit, useSave } from './sheet'
import styles from './library.module.css'

const PLACES = ['디스코드', '오프라인']
const pad = (value: number) => String(value).padStart(2, '0')

export function MeetingSheet({ meeting, onClose }: { meeting?: Meeting; onClose: () => void }) {
  const { library, toast } = useLibrary()
  const { saving, error, setError, save } = useSave()
  const [deleting, setDeleting] = useState(false)
  const [title, setTitle] = useState(meeting?.title ?? `아고나락 모임 ${nextNumber(library)}차`)
  const [date, setDate] = useState(meeting?.date ?? '')
  const [time, setTime] = useState(meeting?.time ?? library.meetings[0]?.time ?? '20:00')
  const [place, setPlace] = useState(meeting?.place ?? PLACES[0])
  const [otherPlace, setOtherPlace] = useState(Boolean(meeting) && !PLACES.includes(meeting!.place))
  const [attendees, setAttendees] = useState(meeting?.attendees ?? [])
  const [memo, setMemo] = useState(meeting?.memo ?? '')

  const name = meeting ? meetingName(meeting) : `${nextNumber(library)}차`
  const held = Boolean(date) && date <= library.today

  if (deleting && meeting) {
    const books = booksOn(library.books, meeting.date).length
    return (
      <Sheet label="모임 삭제" onClose={onClose}>
        <ConfirmDelete
          title={`${name} 모임 삭제`}
          detail={`참석 기록과 사진도 같이 삭제되고, 되돌릴 수 없어요.${books ? ` 이날 읽은 책 ${books}권은 남아요.` : ''}`}
          action={() => deleteMeetingAction(meeting.id)}
          onCancel={() => setDeleting(false)}
          onDeleted={() => {
            onClose()
            toast('삭제됨')
          }}
        />
      </Sheet>
    )
  }

  const submit = () => {
    if (!date) return setError('날짜를 골라 주세요.')
    if (!time) return setError('시간을 적어 주세요.')
    const input = { title, date, time, place, memo, attendees }
    save(
      () => (meeting ? updateMeetingAction(meeting.id, input) : createMeetingAction(input)),
      () => {
        onClose()
        toast('저장됨')
      }
    )
  }

  return (
    <Sheet label={meeting ? '모임 수정' : '모임 날짜'} onClose={onClose}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <h2>{meeting ? `${name} 모임 수정` : `${name} 모임 날짜`}</h2>
        <Calendar value={date} onChange={setDate} today={library.today} />
        <label className={styles.field}>
          <span>시간</span>
          <input type="time" value={time} onChange={(event) => setTime(event.target.value)} />
        </label>
        <fieldset className={styles.field}>
          <legend>장소</legend>
          <Chips
            options={[...PLACES.map((value) => ({ value, label: value })), { value: '', label: '기타' }]}
            selected={[otherPlace ? '' : place]}
            onToggle={(value) => {
              setOtherPlace(!value)
              setPlace(value)
            }}
          />
          {otherPlace && (
            <input type="text" aria-label="장소 이름" value={place} onChange={(event) => setPlace(event.target.value)} />
          )}
        </fieldset>
        {(meeting || held) && (
          <>
            <MemberPicker label="참석" multiple value={attendees} onChange={setAttendees} />
            <label className={styles.field}>
              <span>메모</span>
              <textarea value={memo} onChange={(event) => setMemo(event.target.value)} />
            </label>
            <label className={styles.field}>
              <span>모임 이름</span>
              <input type="text" value={title} onChange={(event) => setTitle(event.target.value)} />
            </label>
          </>
        )}
        <Submit
          saving={saving}
          disabled={!date}
          error={error}
          aside={
            meeting && (
              <button type="button" className={styles.textButton} onClick={() => setDeleting(true)}>
                모임 삭제
              </button>
            )
          }
        >
          {date ? `${monthDay(date)} 저장` : '날짜 선택'}
        </Submit>
      </form>
    </Sheet>
  )
}

function Calendar({ value, onChange, today }: { value: string; onChange: (date: string) => void; today: string }) {
  const [month, setMonth] = useState((value || today).slice(0, 7))
  const [year, monthNumber] = month.split('-').map(Number)
  const first = new Date(Date.UTC(year, monthNumber - 1, 1)).getUTCDay()
  const length = new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()

  const move = (by: number) => {
    const target = new Date(Date.UTC(year, monthNumber - 1 + by, 1))
    setMonth(`${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}`)
  }

  return (
    <div>
      <div className={styles.month}>
        <button type="button" aria-label="이전 달" onClick={() => move(-1)}>
          ‹
        </button>
        <span aria-live="polite">
          {year}년 {monthNumber}월
        </span>
        <button type="button" aria-label="다음 달" onClick={() => move(1)}>
          ›
        </button>
      </div>
      <div className={styles.calendar}>
        {[...'일월화수목금토'].map((day) => (
          <small key={day}>{day}</small>
        ))}
        {Array.from({ length }, (_, index) => {
          const date = `${month}-${pad(index + 1)}`
          return (
            <button
              key={date}
              type="button"
              className={date === today ? styles.today : ''}
              style={index ? undefined : { gridColumnStart: first + 1 }}
              aria-pressed={date === value}
              aria-label={monthDay(date)}
              onClick={() => onChange(date)}
            >
              {index + 1}
            </button>
          )
        })}
      </div>
    </div>
  )
}
