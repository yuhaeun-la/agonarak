import { describe, expect, it } from 'vitest'
import { coverUrl, displayAuthor, displayTitle } from './book-display'

describe('displayTitle', () => {
  it('뒤에 붙은 부제 괄호를 뗀다', () => {
    expect(displayTitle('사피엔스 (유인원에서 사이보그까지)')).toBe('사피엔스')
  })
  it('제목에 붙어 있는 괄호는 남긴다', () => {
    expect(displayTitle('플레이(Play) (게임 키드들이 모여)')).toBe('플레이(Play)')
    expect(displayTitle('미움받을 용기(합본호)')).toBe('미움받을 용기(합본호)')
  })
  it('괄호뿐인 제목은 그대로 둔다', () => {
    expect(displayTitle('(제목 없음)')).toBe('(제목 없음)')
  })
})

it('displayAuthor는 예전 네이버 구분자를 쉼표로 바꾼다', () => {
  expect(displayAuthor('김민자^하지수')).toBe('김민자, 하지수')
})

describe('coverUrl', () => {
  it('카카오 썸네일은 원본 이미지로 바꾼다', () => {
    const thumb =
      'https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=http%3A%2F%2Ft1.daumcdn.net%2Flbook%2Fimage%2F1%3Ftimestamp%3D2'
    expect(coverUrl(thumb)).toBe('https://t1.daumcdn.net/lbook/image/1?timestamp=2')
  })
  it('원본이 다음 이미지 서버가 아니면 썸네일을 그대로 쓴다', () => {
    const thumb = 'https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=http%3A%2F%2Fexample.com%2Fa.jpg'
    expect(coverUrl(thumb)).toBe(thumb)
  })
  it('다른 주소와 잘못된 주소는 그대로 둔다', () => {
    expect(coverUrl('https://shopping-phinf.pstatic.net/a.jpg')).toBe('https://shopping-phinf.pstatic.net/a.jpg')
    expect(coverUrl('cover.jpg')).toBe('cover.jpg')
  })
})
