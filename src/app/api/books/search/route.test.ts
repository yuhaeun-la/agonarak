// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET } from './route'

const fetchMock = vi.fn()

const search = (q: string) =>
  GET(new NextRequest(`http://localhost/api/books/search?q=${encodeURIComponent(q)}`))

const kakaoBook = {
  title: '미움받을 용기',
  authors: ['기시미 이치로', '고가 후미타케'],
  publisher: '인플루엔셜',
  isbn: '8996991341 9788996991342',
  thumbnail: 'https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=cover',
}

const kakaoReturns = (documents: unknown[]) =>
  fetchMock.mockResolvedValue(Response.json({ meta: {}, documents }))

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubEnv('KAKAO_REST_API_KEY', 'test-key')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  vi.unstubAllEnvs()
  vi.restoreAllMocks()
})

describe('GET /api/books/search', () => {
  it('카카오 책 검색 결과를 화면에서 쓰는 형식으로 바꾼다', async () => {
    kakaoReturns([kakaoBook])

    const response = await search('미움받을 용기')

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual([
      {
        title: '미움받을 용기',
        author: '기시미 이치로, 고가 후미타케',
        publisher: '인플루엔셜',
        isbn: '9788996991342',
        thumbnail: 'https://search1.kakaocdn.net/thumb/R120x174.q85/?fname=cover',
      },
    ])
  })

  it('REST API 키로 카카오에 검색어를 보낸다', async () => {
    kakaoReturns([])

    await search('나 & 너')

    const [input, init] = fetchMock.mock.calls[0]
    const url = new URL(input)
    expect(url.origin + url.pathname).toBe('https://dapi.kakao.com/v3/search/book')
    expect(url.searchParams.get('query')).toBe('나 & 너')
    expect(init.headers.Authorization).toBe('KakaoAK test-key')
  })

  it('ISBN이 하나뿐이면 그 값을 쓴다', async () => {
    kakaoReturns([{ ...kakaoBook, isbn: ' 9788996991342' }, { ...kakaoBook, isbn: '8996991341 ' }])

    const books = await (await search('미움받을 용기')).json()

    expect(books.map((book: { isbn: string }) => book.isbn)).toEqual(['9788996991342', '8996991341'])
  })

  it('검색어가 두 글자보다 짧으면 카카오를 호출하지 않는다', async () => {
    const response = await search(' 책 ')

    expect(await response.json()).toEqual([])
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('키가 없으면 카카오를 호출하지 않고 500을 준다', async () => {
    vi.stubEnv('KAKAO_REST_API_KEY', '')

    const response = await search('데미안')

    expect(response.status).toBe(500)
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('카카오가 오류를 주면 500을 준다', async () => {
    fetchMock.mockResolvedValue(new Response('{}', { status: 401 }))

    expect((await search('데미안')).status).toBe(500)
  })
})
