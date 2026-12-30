import { expect, it } from 'vitest'
import { spineFor, titleSeed } from './book-shelf'

it('목록에 없는 책은 책등 이미지가 없다', () => {
  expect(spineFor('세상에 없는 책 제목')).toBeUndefined()
})

it('같은 제목은 늘 같은 값을 준다', () => {
  expect(titleSeed('불안')).toBe(titleSeed('불안'))
  expect(titleSeed('불안')).toBeGreaterThanOrEqual(0)
  expect(titleSeed('불안')).toBeLessThan(1)
})
