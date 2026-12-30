'use server'

import type { Prisma } from '@prisma/client'
import { updateTag } from 'next/cache'
import { writeNote } from '@/lib/library'
import { prisma } from '@/lib/prisma'

export type ActionResult = { success: true; id?: string } | { success: false; error: string }

interface BookInfo {
  title: string
  author: string
  genres: string[]
  thumbnail: string | null
  date: string
}

const toRating = (value: number) => Math.min(5, Math.max(0, Math.round(value * 2) / 2)) || 0

async function genreLinks(tx: Prisma.TransactionClient, clubId: string, names: string[]) {
  const genres = await Promise.all(
    names.map((name) =>
      tx.genre.upsert({ where: { name_clubId: { name, clubId } }, update: {}, create: { name, clubId } })
    )
  )
  return genres.map((genre) => ({ genreId: genre.id }))
}

async function run(failure: string, work: () => Promise<string | void>): Promise<ActionResult> {
  try {
    const id = await work()
    updateTag('books')
    return { success: true, id: id || undefined }
  } catch (error) {
    console.error(failure, error)
    return { success: false, error: failure }
  }
}

/** 읽은 멤버마다 한 줄씩 만든다. */
export async function addBookAction(input: BookInfo & { memberIds: string[]; rating: number; note: string }) {
  const title = input.title.trim()
  if (!title || !input.date || !input.memberIds.length) {
    return { success: false, error: '제목, 날짜, 읽은 사람이 있어야 해요.' } satisfies ActionResult
  }

  return run('책을 추가하지 못했어요.', () =>
    prisma.$transaction(async (tx) => {
      const club = (await tx.club.findFirst()) ?? (await tx.club.create({ data: { name: '아고나락' } }))
      const genres = await genreLinks(tx, club.id, input.genres)
      const ids: string[] = []
      for (const addedById of input.memberIds) {
        const book = await tx.book.create({
          data: {
            title,
            author: input.author.trim(),
            notes: input.note.trim(),
            rating: toRating(input.rating),
            thumbnail: input.thumbnail,
            registeredDate: new Date(input.date),
            clubId: club.id,
            addedById,
            genres: { create: genres }
          }
        })
        ids.push(book.id)
      }
      return ids[0]
    })
  )
}

/** 책 정보만 바꾼다. 그 사이 다른 멤버가 저장한 별점과 한줄평은 건드리지 않는다. */
export async function updateBookAction(rowIds: string[], input: Omit<BookInfo, 'date'> & { date?: string }) {
  const title = input.title.trim()
  if (!title) return { success: false, error: '제목이 있어야 해요.' } satisfies ActionResult

  return run('책 정보를 저장하지 못했어요.', () =>
    prisma.$transaction(async (tx) => {
      const known = await tx.book.findMany({ where: { id: { in: rowIds } } })
      if (!known.length) throw new Error('Book not found')
      const genres = await genreLinks(tx, known[0].clubId, input.genres)
      // 화면을 연 뒤에 다른 멤버가 남긴 기록도 같이 고친다. 빠뜨리면 옛 제목으로 남아 책이 둘로 갈라진다.
      const rows = await tx.book.findMany({ where: { title: { in: known.map((row) => row.title) } } })
      const sameDay = (row: (typeof rows)[number]) =>
        known.some((other) => other.registeredDate.getTime() === row.registeredDate.getTime())
      for (const row of rows) {
        await tx.book.update({
          where: { id: row.id },
          data: {
            title,
            author: input.author.trim(),
            thumbnail: input.thumbnail,
            registeredDate: input.date && sameDay(row) ? new Date(input.date) : undefined,
            genres: { deleteMany: {}, create: genres }
          }
        })
      }
    })
  )
}

/** 이미 있는 기록이면 그 줄의 별점과 한줄평만 고치고, 없으면 책 정보를 베껴 새 줄을 만든다. */
export async function saveReadingAction(input: {
  readingId?: string
  bookId: string
  memberId: string
  rating: number
  note: string
}) {
  return run('한줄평을 저장하지 못했어요.', async () => {
    const note = input.note.trim()
    const rating = toRating(input.rating)

    if (input.readingId) {
      const { notes } = await prisma.book.findUniqueOrThrow({ where: { id: input.readingId } })
      await prisma.book.update({
        where: { id: input.readingId },
        data: { rating, notes: writeNote(notes ?? '', note) }
      })
      return
    }

    const source = await prisma.book.findUniqueOrThrow({ where: { id: input.bookId }, include: { genres: true } })
    await prisma.book.create({
      data: {
        title: source.title,
        author: source.author,
        isbn: source.isbn,
        publisher: source.publisher,
        thumbnail: source.thumbnail,
        registeredDate: source.registeredDate,
        clubId: source.clubId,
        notes: note,
        rating,
        addedById: input.memberId,
        genres: { create: source.genres.map(({ genreId }) => ({ genreId })) }
      }
    })
  })
}

export async function deleteBooksAction(rowIds: string[]) {
  return run('삭제하지 못했어요.', async () => {
    await prisma.book.deleteMany({ where: { id: { in: rowIds } } })
  })
}

export async function likeReadingAction(readingId: string, liked: boolean) {
  return run('좋아요를 저장하지 못했어요.', async () => {
    await prisma.book.updateMany({
      where: { id: readingId, ...(liked ? {} : { notesLikes: { gt: 0 } }) },
      data: { notesLikes: { increment: liked ? 1 : -1 } }
    })
  })
}
