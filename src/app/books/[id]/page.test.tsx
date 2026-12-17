import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import BookDetailPage from './page'

const book = vi.hoisted(() => ({
  id: 'b1', title: '데미안', author: '헤르만 헤세', genres: [], notes: '', notesLikes: 0, rating: 0,
  thumbnail: null, registeredDate: '2026-08-01', addedBy: '멤버', addedByAvatarUrl: null,
  addedById: 'm1', createdAt: '2026-08-01',
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), back: vi.fn() }),
  useParams: () => ({ id: 'b1' }),
  usePathname: () => '/books/b1',
}))
vi.mock('@/hooks/useBooks', () => ({ useBook: () => ({ data: book, isLoading: false, refetch: vi.fn() }) }))
vi.mock('@/hooks/useMembers', () => ({ useMembers: () => ({ data: [] }) }))
vi.mock('@/components/layout/navbar', () => ({ Navbar: () => null }))

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

it('책 수정 화면에서도 검색이 실패하면 안내한다', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{}', { status: 500 })))
  render(<BookDetailPage />)
  fireEvent.click(screen.getByRole('button', { name: /수정/ }))

  fireEvent.change(screen.getByPlaceholderText('책 제목을 입력하면 자동으로 검색됩니다'), {
    target: { value: '싯다르타' },
  })

  expect(await screen.findByText(/책 검색이 되지 않아요/)).toBeInTheDocument()
})
