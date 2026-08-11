import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'

export const getAllBooks = unstable_cache(
  async () => {
    const books = await prisma.book.findMany({
      include: {
        addedBy: { select: { id: true, nickname: true, avatarUrl: true } },
        genres: { include: { genre: { select: { name: true } } } }
      },
      orderBy: { createdAt: 'desc' }
    })

    return books.map((book) => ({
      id: book.id,
      title: book.title,
      author: book.author,
      notes: book.notes || '',
      notesLikes: book.notesLikes || 0,
      rating: book.rating || 0,
      thumbnail: book.thumbnail || null,
      registeredDate: book.registeredDate.toISOString(),
      createdAt: book.createdAt.toISOString(),
      genres: book.genres.map((bg) => bg.genre.name),
      addedBy: book.addedBy?.nickname || 'Unknown',
      addedByAvatarUrl: book.addedBy?.avatarUrl || null,
      addedById: book.addedById || ''
    }))
  },
  ['all-books'],
  {
    revalidate: 60,
    tags: ['books']
  }
)

export const getAllMembers = unstable_cache(
  async () => {
    const members = await prisma.member.findMany({
      where: { isActive: true },
      select: {
        id: true,
        nickname: true,
        avatarUrl: true
      },
      orderBy: { nickname: 'asc' }
    })

    return members
  },
  ['all-members'],
  {
    revalidate: 60,
    tags: ['members']
  }
)
