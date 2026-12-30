import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'
import { attendanceRate, longestStreak } from '@/lib/attendance'

const START_DATE = new Date('2022-03-19')

export const getDashboardStats = unstable_cache(
  async () => {
    const now = new Date()
    const daysSinceStart = Math.floor((now.getTime() - START_DATE.getTime()) / 86400000)

    const [members, totalMeetings, books] = await Promise.all([
      prisma.member.findMany({ select: { id: true } }),
      prisma.meeting.count({ where: { date: { lt: now } } }),
      prisma.book.findMany({ select: { title: true, author: true } })
    ])

    const uniqueBooks = new Set<string>()
    books.forEach((book) => {
      uniqueBooks.add(`${book.title}-${book.author}`)
    })

    return {
      daysSinceStart,
      totalBooks: uniqueBooks.size,
      totalMeetings,
      totalMembers: members.length,
    }
  },
  ['dashboard-stats-v2'],
  {
    revalidate: 60,
    tags: ['dashboard', 'members', 'meetings', 'books']
  }
)

export const getUpcomingMeeting = unstable_cache(
  async () => {
    const now = new Date()
    const meeting = await prisma.meeting.findFirst({
      where: { date: { gte: now } },
      include: {
        books: {
          include: {
            book: { select: { id: true, title: true, author: true } }
          }
        }
      },
      orderBy: { date: 'asc' }
    })

    if (!meeting) return null

    return {
      id: meeting.id,
      date: meeting.date.toISOString(),
      location: meeting.location || '',
      memo: meeting.memo || '',
      title: meeting.title || '',
      books: meeting.books.map((mb) => mb.book)
    }
  },
  ['dashboard-upcoming-meeting'],
  {
    revalidate: 60,
    tags: ['dashboard', 'meetings']
  }
)

export const getTopRatedBook = unstable_cache(
  async () => {
    const book = await prisma.book.findFirst({
      where: { rating: { gt: 0 } },
      orderBy: [{ rating: 'desc' }, { createdAt: 'desc' }],
      include: {
        addedBy: { select: { nickname: true, avatarUrl: true } },
      }
    })

    if (!book) return null

    return {
      id: book.id,
      title: book.title,
      author: book.author,
      rating: book.rating || 0,
      addedBy: book.addedBy?.nickname || 'Unknown',
      addedByAvatarUrl: book.addedBy?.avatarUrl || null,
    }
  },
  ['dashboard-top-rated-book-v2'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books']
  }
)

// 히어로 책장: 표지가 있는 책을 최근 순으로, 같은 책은 한 번만
export const getShelfBooks = unstable_cache(
  async () => {
    const books = await prisma.book.findMany({
      where: { thumbnail: { startsWith: 'http' } },
      select: { id: true, title: true, author: true, thumbnail: true },
      orderBy: { createdAt: 'desc' }
    })

    const unique = new Map<string, { id: string; title: string; author: string; thumbnail: string }>()
    for (const book of books) {
      const key = `${book.title}-${book.author}`
      if (book.thumbnail && !unique.has(key)) unique.set(key, { ...book, thumbnail: book.thumbnail })
    }
    return [...unique.values()].slice(0, 30)
  },
  ['dashboard-shelf-books-v2'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books']
  }
)

// 최근 추가된 책: 여러 멤버가 함께 등록한 책은 한 권으로 묶는다
export const getRecentBooks = unstable_cache(
  async () => {
    const books = await prisma.book.findMany({
      select: {
        id: true,
        title: true,
        author: true,
        thumbnail: true,
        addedBy: { select: { id: true, nickname: true, avatarUrl: true } }
      },
      orderBy: { createdAt: 'desc' },
      take: 40
    })

    const grouped = new Map<string, {
      id: string
      title: string
      author: string
      thumbnail: string | null
      readers: { id: string; nickname: string; avatarUrl: string | null }[]
    }>()
    for (const { addedBy, ...book } of books) {
      const key = `${book.title}-${book.author}`
      const entry = grouped.get(key) ?? { ...book, readers: [] }
      if (addedBy && !entry.readers.some((reader) => reader.id === addedBy.id)) entry.readers.push(addedBy)
      grouped.set(key, entry)
    }
    return [...grouped.values()].slice(0, 6)
  },
  ['dashboard-recent-books-v2'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books']
  }
)

// 재미있는 기록 (배지)
export const getFunRecords = unstable_cache(
  async () => {
    const now = new Date()

    const [members, pastMeetings] = await Promise.all([
      prisma.member.findMany({
        include: {
          attendances: {
            where: { status: 'ATTENDING' },
            select: { meetingId: true }
          },
          books: {
            select: {
              rating: true,
              notes: true
            }
          }
        }
      }),
      // 참석 기록을 아직 안 남긴 모임 때문에 연속 기록이 끊기지 않게 뺀다
      prisma.meeting.findMany({
        where: { date: { lt: now }, attendances: { some: {} } },
        select: { id: true },
        orderBy: { date: 'asc' }
      })
    ])
    const meetingIds = pastMeetings.map((meeting) => meeting.id)

    // 가장 긴 연속 참석 계산
    let longest = { nickname: '', streak: 0, avatarUrl: null as string | null }

    members.forEach(member => {
      const streak = longestStreak(meetingIds, new Set(member.attendances.map((a) => a.meetingId)))
      if (streak > longest.streak) {
        longest = { nickname: member.nickname, streak, avatarUrl: member.avatarUrl }
      }
    })

    // 최고 평점 평균
    let highestRater = { nickname: '', avgRating: 0, avatarUrl: null as string | null }

    members.forEach(member => {
      const ratings = member.books.filter(b => b.rating && b.rating > 0).map(b => b.rating!)
      if (ratings.length > 0) {
        const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length
        if (avg > highestRater.avgRating) {
          highestRater = {
            nickname: member.nickname,
            avgRating: Math.round(avg * 10) / 10,
            avatarUrl: member.avatarUrl
          }
        }
      }
    })

    // 숨은 평론가 (노트가 가장 많은 사람)
    let topReviewer = { nickname: '', noteCount: 0, avatarUrl: null as string | null }

    members.forEach(member => {
      const noteCount = member.books.filter(b => b.notes && b.notes.trim().length > 0).length
      if (noteCount > topReviewer.noteCount) {
        topReviewer = {
          nickname: member.nickname,
          noteCount,
          avatarUrl: member.avatarUrl
        }
      }
    })

    return {
      longestStreak: longest.streak > 0 ? longest : null,
      highestRater: highestRater.avgRating > 0 ? highestRater : null,
      topReviewer: topReviewer.noteCount > 0 ? topReviewer : null
    }
  },
  ['dashboard-fun-records-v2'],
  {
    revalidate: 60,
    tags: ['dashboard', 'members', 'meetings', 'books']
  }
)

// 이번 달 통계
export const getMonthlyStats = unstable_cache(
  async () => {
    const now = new Date()
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59)

    // 이번 달 책
    const [thisMonthBooks, lastMonthBooks] = await Promise.all([
      prisma.book.count({
        where: { createdAt: { gte: startOfMonth } }
      }),
      prisma.book.count({
        where: {
          createdAt: {
            gte: startOfLastMonth,
            lte: endOfLastMonth
          }
        }
      })
    ])

    // 이번 달 참석률 (참석자만 기록되므로 전체 멤버 수를 기준으로 계산)
    const attendeeCounts = async (gte: Date, lt: Date) => {
      const meetings = await prisma.meeting.findMany({
        where: { date: { gte, lt } },
        select: { _count: { select: { attendances: { where: { status: 'ATTENDING' } } } } }
      })
      return meetings.map((meeting) => meeting._count.attendances)
    }
    const [memberCount, thisMonthAttendees, lastMonthAttendees] = await Promise.all([
      prisma.member.count({ where: { isActive: true } }),
      attendeeCounts(startOfMonth, now),
      attendeeCounts(startOfLastMonth, startOfMonth)
    ])
    const thisMonthAttendance = attendanceRate(thisMonthAttendees, memberCount)
    const lastMonthAttendance = attendanceRate(lastMonthAttendees, memberCount)

    // 평균 평점
    const [thisMonthRatings, lastMonthRatings] = await Promise.all([
      prisma.book.findMany({
        where: {
          createdAt: { gte: startOfMonth },
          rating: { gt: 0 }
        },
        select: { rating: true }
      }),
      prisma.book.findMany({
        where: {
          createdAt: {
            gte: startOfLastMonth,
            lte: endOfLastMonth
          },
          rating: { gt: 0 }
        },
        select: { rating: true }
      })
    ])

    const calcAvgRating = (books: { rating: number | null }[]) => {
      if (books.length === 0) return null
      const sum = books.reduce((total, b) => total + (b.rating || 0), 0)
      return Math.round((sum / books.length) * 10) / 10
    }

    const thisMonthAvgRating = calcAvgRating(thisMonthRatings)
    const lastMonthAvgRating = calcAvgRating(lastMonthRatings)

    // 비교할 값이 한쪽이라도 없으면 변화량도 보여주지 않는다
    const change = (current: number | null, previous: number | null) =>
      current === null || previous === null ? null : Math.round((current - previous) * 10) / 10

    return {
      newBooks: { value: thisMonthBooks, change: change(thisMonthBooks, lastMonthBooks) },
      attendanceRate: { value: thisMonthAttendance, change: change(thisMonthAttendance, lastMonthAttendance) },
      avgRating: { value: thisMonthAvgRating, change: change(thisMonthAvgRating, lastMonthAvgRating) }
    }
  },
  ['dashboard-monthly-stats-v2'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books', 'meetings']
  }
)

// 랜덤 책 추천
export const getRandomBook = unstable_cache(
  async () => {
    const books = await prisma.book.findMany({
      where: {
        rating: { gt: 0 }
      },
      include: {
        addedBy: { select: { nickname: true, avatarUrl: true } }
      }
    })

    if (books.length === 0) return null

    // 날짜 기반 시드로 매일 다른 책 선택 (같은 날엔 같은 책)
    const today = new Date().toISOString().split('T')[0]
    const seed = today.split('-').reduce((sum, num) => sum + parseInt(num), 0)
    const randomIndex = seed % books.length

    const book = books[randomIndex]

    return {
      id: book.id,
      title: book.title,
      author: book.author,
      rating: book.rating || 0,
      notes: book.notes?.trim() || null,
      thumbnail: book.thumbnail || null,
      addedBy: book.addedBy?.nickname || 'Unknown',
      addedByAvatarUrl: book.addedBy?.avatarUrl || null
    }
  },
  ['dashboard-random-book-v2'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books']
  }
)
