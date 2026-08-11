import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'

const START_DATE = new Date('2022-03-19')

export const getDashboardStats = unstable_cache(
  async () => {
    const now = new Date()
    const daysSinceStart = Math.floor((now.getTime() - START_DATE.getTime()) / 86400000)

    const [members, totalMeetings, books] = await Promise.all([
      prisma.member.findMany({ select: { id: true } }),
      prisma.meeting.count(),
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
  ['dashboard-stats'],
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
      title: book.title,
      author: book.author,
      rating: book.rating || 0,
      addedBy: book.addedBy?.nickname || 'Unknown',
      addedByAvatarUrl: book.addedBy?.avatarUrl || null,
    }
  },
  ['dashboard-top-rated-book'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books']
  }
)

export const getRecentBooks = unstable_cache(
  async () => {
    const books = await prisma.book.findMany({
      include: {
        addedBy: { select: { nickname: true, avatarUrl: true } },
        genres: { include: { genre: { select: { name: true } } } }
      },
      orderBy: { createdAt: 'desc' },
      take: 5
    })

    return books.map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      thumbnail: b.thumbnail || null,
      genres: b.genres.map((bg) => bg.genre.name),
      addedBy: b.addedBy?.nickname || 'Unknown',
      addedByAvatarUrl: b.addedBy?.avatarUrl || null,
      createdAt: b.createdAt.toISOString()
    }))
  },
  ['dashboard-recent-books'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books']
  }
)

// 재미있는 기록 (배지)
export const getFunRecords = unstable_cache(
  async () => {
    const now = new Date()

    // 모든 멤버의 참석 데이터 가져오기
    const members = await prisma.member.findMany({
      include: {
        attendances: {
          include: {
            meeting: {
              select: {
                date: true,
                id: true
              }
            }
          },
          orderBy: {
            meeting: {
              date: 'asc'
            }
          }
        },
        books: {
          select: {
            rating: true,
            notes: true
          }
        }
      }
    })

    // 가장 긴 연속 참석 계산
    let longestStreak = { nickname: '', streak: 0, avatarUrl: null as string | null }

    members.forEach(member => {
      const attendedMeetings = member.attendances
        .filter(a => a.status === 'ATTENDING')
        .map(a => ({ date: a.meeting.date, id: a.meeting.id }))
        .sort((a, b) => a.date.getTime() - b.date.getTime())

      let currentStreak = 0
      let maxStreak = 0

      for (let i = 0; i < attendedMeetings.length; i++) {
        if (i === 0) {
          currentStreak = 1
        } else {
          // 연속된 모임인지 확인 (단순히 순서대로 참석했는지)
          currentStreak++
        }
        maxStreak = Math.max(maxStreak, currentStreak)
      }

      if (maxStreak > longestStreak.streak) {
        longestStreak = {
          nickname: member.nickname,
          streak: maxStreak,
          avatarUrl: member.avatarUrl
        }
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
      longestStreak: longestStreak.streak > 0 ? longestStreak : null,
      highestRater: highestRater.avgRating > 0 ? highestRater : null,
      topReviewer: topReviewer.noteCount > 0 ? topReviewer : null
    }
  },
  ['dashboard-fun-records'],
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

    // 이번 달 모임과 참석률
    const thisMonthMeetings = await prisma.meeting.findMany({
      where: {
        date: {
          gte: startOfMonth,
          lt: now
        }
      },
      include: {
        attendances: {
          select: { status: true }
        }
      }
    })

    const lastMonthMeetings = await prisma.meeting.findMany({
      where: {
        date: {
          gte: startOfLastMonth,
          lt: startOfMonth
        }
      },
      include: {
        attendances: {
          select: { status: true }
        }
      }
    })

    const calcAttendanceRate = (meetings: any[]) => {
      if (meetings.length === 0) return 0
      const totalAttendances = meetings.reduce((sum, m) => sum + m.attendances.length, 0)
      const attended = meetings.reduce((sum, m) =>
        sum + m.attendances.filter((a: any) => a.status === 'ATTENDING').length, 0
      )
      return totalAttendances > 0 ? Math.round((attended / totalAttendances) * 100) : 0
    }

    const thisMonthAttendance = calcAttendanceRate(thisMonthMeetings)
    const lastMonthAttendance = calcAttendanceRate(lastMonthMeetings)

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

    const calcAvgRating = (books: any[]) => {
      if (books.length === 0) return 0
      const sum = books.reduce((total, b) => total + (b.rating || 0), 0)
      return Math.round((sum / books.length) * 10) / 10
    }

    const thisMonthAvgRating = calcAvgRating(thisMonthRatings)
    const lastMonthAvgRating = calcAvgRating(lastMonthRatings)

    return {
      newBooks: {
        count: thisMonthBooks,
        change: thisMonthBooks - lastMonthBooks
      },
      attendanceRate: {
        rate: thisMonthAttendance,
        change: thisMonthAttendance - lastMonthAttendance
      },
      avgRating: {
        rating: thisMonthAvgRating,
        change: Math.round((thisMonthAvgRating - lastMonthAvgRating) * 10) / 10
      }
    }
  },
  ['dashboard-monthly-stats'],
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
      thumbnail: book.thumbnail || null,
      addedBy: book.addedBy?.nickname || 'Unknown',
      addedByAvatarUrl: book.addedBy?.avatarUrl || null
    }
  },
  ['dashboard-random-book'],
  {
    revalidate: 60,
    tags: ['dashboard', 'books']
  }
)
