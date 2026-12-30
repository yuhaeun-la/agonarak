import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'
import type { BookRow } from '@/lib/library'

export const getAllBooks = unstable_cache(
  async (): Promise<BookRow[]> => {
    const books = await prisma.book.findMany({
      include: { genres: { include: { genre: { select: { name: true } } } } },
      orderBy: { createdAt: 'desc' }
    })

    return books.map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      notes: book.notes || '',
      notesLikes: book.notesLikes,
      rating: book.rating || 0,
      thumbnail: book.thumbnail,
      registeredDate: book.registeredDate.toISOString(),
      createdAt: book.createdAt.toISOString(),
      genres: book.genres.map((bg) => bg.genre.name),
      addedById: book.addedById
    }))
  },
  ['all-books'],
  {
    revalidate: 60,
    tags: ['books']
  }
)
