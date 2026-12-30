import { describe, expect, it } from 'vitest'
import {
  findBook, groupBooks, memberStats, meetingNumber, nextMeeting, nextNumber, parseNote, pastMeetings, writeNote,
  type BookRow, type Library, type Meeting, type Member,
} from './library'

const row = (id: string, over: Partial<BookRow> = {}): BookRow => ({
  id, title: '사피엔스', author: '유발 하라리', notes: '', notesLikes: 0, rating: 0, thumbnail: null,
  registeredDate: '2026-05-29T00:00:00.000Z', createdAt: `2026-05-29T0${id.length}:00:00.000Z`,
  genres: ['역사'], addedById: 'm1', ...over,
})
const member = (id: string): Member => ({ id, name: id, avatar: null, leader: false, active: true })
const meeting = (number: number, date: string, attendees: string[] = []): Meeting => ({
  id: String(number), number, title: `아고나락 모임 ${number}차`, date, time: '20:00', place: '디스코드', memo: '', attendees,
})

describe('groupBooks', () => {
  it('제목이 같은 줄을 한 권으로 묶고 멤버마다 기록을 하나씩 둔다', () => {
    const books = groupBooks([
      row('a', { rating: 3, notes: '길다' }),
      row('b', { addedById: 'm2', title: '사피엔스 ' }),
      row('c', { title: '불안', registeredDate: '2026-07-10T00:00:00.000Z' }),
    ])
    expect(books.map((book) => [book.title, book.readings.map((r) => r.memberId)])).toEqual([
      ['불안', ['m1']],
      ['사피엔스', ['m1', 'm2']],
    ])
  })

  it('예전 주소의 id 로도 같은 책을 찾고, 새 기록이 더해져도 책의 id 가 바뀌지 않는다', () => {
    const first = groupBooks([row('a')])
    const later = groupBooks([row('bb', { addedById: 'm2', createdAt: '2026-06-01T00:00:00.000Z' }), row('a')])
    expect(later[0].id).toBe(first[0].id)
    expect(findBook(later, 'bb')).toBe(later[0])
  })

  it('같은 멤버가 여러 번 등록했으면 한줄평이 있는 줄을 쓰고 날짜는 모두 남긴다', () => {
    const [book] = groupBooks([
      row('a', { registeredDate: '2025-09-28T00:00:00.000Z' }),
      row('b', { registeredDate: '2025-08-24T00:00:00.000Z', notes: '좋다', rating: 4 }),
    ])
    expect(book.dates).toEqual(['2025-09-28', '2025-08-24'])
    expect(book.readings).toEqual([{ id: 'b', rowIds: ['a', 'b'], memberId: 'm1', rating: 4, note: '좋다', likes: 0 }])
  })

  it('멤버가 지워진 줄은 남긴 말이 있을 때만 보여 준다', () => {
    const [book] = groupBooks([row('a', { addedById: null }), row('b', { addedById: null, notes: '남은 말' })])
    expect(book.readings.map((r) => r.note)).toEqual(['남은 말'])
    expect(book.rowIds).toEqual(['a', 'b'])
  })
})

describe('한줄평 칸의 표시', () => {
  it('공통책 표시를 떼어 보여 주고 저장할 때 되살린다', () => {
    const raw = '은영 - 공통책 주최 // 이 저자는 나와 같다'
    expect(parseNote(raw)).toMatchObject({ host: '은영', text: '이 저자는 나와 같다' })
    expect(writeNote(raw, '다시 읽으니 다르다')).toBe('은영 - 공통책 주최 // 다시 읽으니 다르다')
    expect(writeNote(raw, '')).toBe('은영 - 공통책 주최')
    expect(writeNote('예지 - 공통책 주최', '좋다')).toBe('예지 - 공통책 주최 // 좋다')
  })

  it('자유발표 표시는 한줄평을 쓰기 전까지 남긴다', () => {
    expect(parseNote('자유발표').text).toBe('')
    expect(writeNote('자유발표', '')).toBe('자유발표')
    expect(writeNote('자유발표', '재밌다')).toBe('재밌다')
  })

  it('표시가 없으면 그대로 쓴다', () => {
    expect(writeNote('예전 말', '새 말')).toBe('새 말')
    expect(writeNote('예전 말', '')).toBe('')
  })
})

describe('모임', () => {
  const library = (meetings: Meeting[]): Library => ({
    books: groupBooks([row('a', { rating: 2 }), row('b', { title: '불안', rating: 3 }), row('c', { title: '총 균 쇠' })]),
    members: [member('m1')], meetings, today: '2026-12-29', days: 1,
  })

  it('가장 가까운 앞날의 모임을 고르고, 오늘 모임도 다음 모임으로 본다', () => {
    const list = [meeting(54, '2027-02-01'), meeting(53, '2026-12-29'), meeting(52, '2026-12-28')]
    expect(nextMeeting(library(list))?.number).toBe(53)
    expect(pastMeetings(library(list)).map((m) => m.number)).toEqual([53, 52])
    expect(nextNumber(library(list))).toBe(55)
    expect(nextMeeting(library([meeting(52, '2026-12-28')]))).toBeUndefined()
    expect(nextNumber(library([]))).toBe(1)
  })

  it('제목에서 차수를 읽는다', () => {
    expect(meetingNumber('아고나락 모임 52차')).toBe(52)
    expect(meetingNumber('송년회')).toBeNull()
  })

  it('별점을 준 책만 평균에 넣고, 참석을 적은 모임만 센다', () => {
    const stats = memberStats(library([meeting(52, '2026-12-28'), meeting(50, '2026-08-22', ['m1']), meeting(49, '2026-07-10', ['m2'])]), member('m1'))
    expect(stats.read).toHaveLength(3)
    expect(stats.average).toBe(2.5)
    expect([stats.attended, stats.recorded]).toEqual([1, 2])
  })
})
