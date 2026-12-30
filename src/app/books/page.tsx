import { redirect } from 'next/navigation'

/** 책 목록은 홈의 책장이 대신한다. */
export default function BooksPage() {
  redirect('/')
}
