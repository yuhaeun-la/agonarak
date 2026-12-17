import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BooksContent } from './books-content'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn(), push: vi.fn() }) }))

const FAILURE = /책 검색이 되지 않아요/
const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  cleanup()
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const typeTitle = (title: string) =>
  fireEvent.change(screen.getByPlaceholderText('책 제목을 입력하면 자동으로 검색됩니다'), {
    target: { value: title },
  })

const openAddDialog = () => {
  render(
    <BooksContent initialBooks={[]} initialMembers={[{ id: 'm1', nickname: '멤버', avatarUrl: null }]} />
  )
  fireEvent.click(screen.getAllByRole('button', { name: /책 추가/ })[0])
}

it('검색이 실패하면 직접 입력하라고 안내하고, 다시 입력하면 안내를 지운다', async () => {
  fetchMock.mockResolvedValue(new Response('{}', { status: 500 }))
  openAddDialog()

  typeTitle('데미안')
  expect(await screen.findByText(FAILURE)).toBeInTheDocument()

  typeTitle('데')
  await waitFor(() => expect(screen.queryByText(FAILURE)).not.toBeInTheDocument())
})

it('네트워크 오류에도 안내를 보여준다', async () => {
  fetchMock.mockRejectedValue(new Error('offline'))
  openAddDialog()

  typeTitle('데미안')

  expect(await screen.findByText(FAILURE)).toBeInTheDocument()
})

it('검색에 성공하면 결과만 보여준다', async () => {
  fetchMock.mockResolvedValue(
    Response.json([{ title: '데미안', author: '헤르만 헤세', publisher: '민음사', isbn: '', thumbnail: '' }])
  )
  openAddDialog()

  typeTitle('데미안')

  expect(await screen.findByText('헤르만 헤세')).toBeInTheDocument()
  expect(screen.queryByText(FAILURE)).not.toBeInTheDocument()
})
