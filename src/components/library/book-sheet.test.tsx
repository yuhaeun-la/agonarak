import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { addBookAction } from '@/lib/actions/books'
import { BookSheet } from './book-sheet'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => '/' }))
vi.mock('@/lib/actions/books', () => ({ addBookAction: vi.fn(), updateBookAction: vi.fn() }))
vi.mock('./library-provider', () => {
  const member = { id: 'm1', name: '멤버', avatar: null, leader: false, active: true }
  const library = { books: [], members: [member], meetings: [], today: '2026-12-29' }
  return { useLibrary: () => ({ library, memberOf: () => member, setArriving: vi.fn(), toast: vi.fn() }) }
})

const FAILURE = /책 검색이 되지 않아요/
const DEMIAN = { title: '데미안', author: '헤르만 헤세', publisher: '민음사', isbn: '', thumbnail: '' }
const fetchMock = vi.fn()

beforeEach(() => {
  // jsdom 에는 dialog 를 여닫는 함수가 없다.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
  vi.stubGlobal('fetch', fetchMock)
  vi.spyOn(console, 'error').mockImplementation(() => {})
  render(<BookSheet onClose={vi.fn()} onWriteReading={vi.fn()} />)
})
afterEach(() => {
  cleanup()
  fetchMock.mockReset()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

const typeTitle = (title: string) =>
  fireEvent.change(screen.getByRole('textbox', { name: '제목' }), { target: { value: title } })
const add = () => fireEvent.click(screen.getByRole('button', { name: '추가' }))

it('검색이 실패하면 직접 입력하라고 안내하고, 다시 입력하면 안내를 지운다', async () => {
  fetchMock.mockResolvedValue(new Response('{}', { status: 500 }))

  typeTitle('데미안')
  expect(await screen.findByText(FAILURE)).toBeInTheDocument()

  typeTitle('데')
  await waitFor(() => expect(screen.queryByText(FAILURE)).not.toBeInTheDocument())
})

it('네트워크 오류에도 안내를 보여준다', async () => {
  fetchMock.mockRejectedValue(new Error('offline'))

  typeTitle('데미안')

  expect(await screen.findByText(FAILURE)).toBeInTheDocument()
})

it('검색 결과를 고르면 제목과 저자를 채워 저장한다', async () => {
  fetchMock.mockResolvedValue(Response.json([DEMIAN]))
  vi.mocked(addBookAction).mockResolvedValue({ success: true, id: 'b1' })

  typeTitle('데미')
  fireEvent.click(await screen.findByRole('button', { name: /헤르만 헤세/ }))
  expect(screen.queryByText(FAILURE)).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: '저자' })).toHaveValue('헤르만 헤세')

  add()
  expect(await screen.findByRole('alert')).toHaveTextContent('읽은 사람을 골라 주세요.')
  expect(addBookAction).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('checkbox', { name: '멤버' }))
  add()
  await waitFor(() =>
    expect(addBookAction).toHaveBeenCalledWith(
      expect.objectContaining({ title: '데미안', author: '헤르만 헤세', memberIds: ['m1'], date: '2026-12-29' })
    )
  )
})
