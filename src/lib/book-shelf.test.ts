import { expect, it } from 'vitest'
import { shelvesByYear, spineFor, titleSeed } from './book-shelf'

const book = (id: string, title: string, registeredDate: string) => ({ id, title, author: '저자', registeredDate })

it('연도별로 묶고, 같은 제목은 가장 최근 등록 한 권만 남긴다', () => {
  const shelves = shelvesByYear([
    book('a', '사피엔스', '2025-03-01T00:00:00.000Z'),
    book('b', '총 균 쇠', '2026-01-10T00:00:00.000Z'),
    book('c', '사피엔스', '2026-05-02T00:00:00.000Z'),
    book('d', '불안', '2025-08-01T00:00:00.000Z'),
  ])
  expect(shelves.map((shelf) => [shelf.year, shelf.books.map((b) => b.id)])).toEqual([
    ['2026', ['c', 'b']],
    ['2025', ['d']],
  ])
})

it('목록에 없는 책은 책등 이미지가 없다', () => {
  expect(spineFor('세상에 없는 책 제목')).toBeUndefined()
})

it('같은 제목은 늘 같은 값을 준다', () => {
  expect(titleSeed('불안')).toBe(titleSeed('불안'))
  expect(titleSeed('불안')).toBeGreaterThanOrEqual(0)
  expect(titleSeed('불안')).toBeLessThan(1)
})
