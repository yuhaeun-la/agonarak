import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { BookScreen } from '@/components/library/book-screen'
import { getLibrary } from '@/lib/data/library'
import { findBook } from '@/lib/library'

interface Props {
  params: Promise<{ id: string }>
}

export async function generateStaticParams() {
  const { books } = await getLibrary()
  return books.map(({ id }) => ({ id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const { books } = await getLibrary()
  return { title: findBook(books, id)?.title }
}

export default async function BookPage({ params }: Props) {
  const { id } = await params
  const { books } = await getLibrary()
  if (!findBook(books, id)) notFound()
  return <BookScreen key={id} id={id} />
}
