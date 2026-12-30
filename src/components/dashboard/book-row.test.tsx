import { afterEach, expect, it } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { BookRow } from './book-row'

afterEach(cleanup)

const books = [
  { id: 'a', title: '데미안 (초판본)', author: '헤르만 헤세', thumbnail: 'https://example.com/a.jpg' },
  { id: 'b', title: '책문', author: '김태완', thumbnail: 'https://example.com/b.jpg' },
]

it('책마다 상세 화면으로 가는 링크를 만든다', () => {
  render(<BookRow books={books} />)

  expect(screen.getByRole('link', { name: '데미안, 헤르만 헤세' })).toHaveAttribute('href', '/books/a')
  expect(screen.getByRole('link', { name: '책문, 김태완' })).toHaveAttribute('href', '/books/b')
})

it('키보드로 책에 초점을 맞추면 제목을 보여준다', () => {
  render(<BookRow books={books} />)

  fireEvent.focus(screen.getByRole('link', { name: '책문, 김태완' }))

  expect(screen.getByText('책문')).toBeInTheDocument()
})
