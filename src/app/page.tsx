import Link from 'next/link'
import { Suspense } from 'react'
import { Navbar } from '@/components/layout/navbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Calendar,
  BookOpen,
  Clock,
  MapPin,
  ArrowRight,
  Loader2,
  Trophy,
  TrendingUp,
  TrendingDown,
  Minus,
  Sparkles,
  Award,
  Flame
} from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { StarRatingDisplay } from '@/components/ui/star-rating'
import {
  getDashboardStats,
  getUpcomingMeeting,
  getTopRatedBook,
  getRecentBooks,
  getFunRecords,
  getMonthlyStats,
  getRandomBook
} from '@/lib/data/dashboard'

function formatDateTime(dateString: string) {
  const date = new Date(dateString)
  return {
    date: date.toLocaleDateString('ko-KR', {
      timeZone: 'Asia/Seoul',
      month: 'long',
      day: 'numeric',
      weekday: 'short'
    }),
    time: date.toLocaleTimeString('ko-KR', {
      timeZone: 'Asia/Seoul',
      hour: '2-digit',
      minute: '2-digit'
    })
  }
}

// Stats component - loads first (fastest query)
async function StatsSection() {
  const stats = await getDashboardStats()

  return (
    <div className="mb-10">
      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-3">아고나락</p>
      <div className="text-5xl sm:text-6xl font-normal font-[family-name:var(--font-heading)] tracking-tight leading-none">
        D+{stats.daysSinceStart}
      </div>
      <p className="text-sm text-muted-foreground mt-3">2022. 3. 19 ~</p>
      <p className="text-sm text-muted-foreground mt-1">
        {stats.totalBooks}권 · {stats.totalMeetings}회 모임 · {stats.totalMembers}명
      </p>
    </div>
  )
}

// Upcoming meetings component
async function UpcomingMeetingsSection() {
  const nextMeeting = await getUpcomingMeeting()

  return (
    <div className="mb-10">
      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-3">다가오는 모임</p>
      {nextMeeting ? (
        <Card>
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div className="min-w-0 flex-1">
                <p className="text-lg font-medium font-[family-name:var(--font-heading)]">
                  {formatDateTime(nextMeeting.date).date}
                </p>
                <div className="flex items-center gap-3 mt-2 text-sm text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {formatDateTime(nextMeeting.date).time}
                  </span>
                  <span className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {nextMeeting.location || '장소 미정'}
                  </span>
                </div>
                {nextMeeting.title && (
                  <p className="text-sm text-foreground mt-2">{nextMeeting.title}</p>
                )}
                {nextMeeting.books.length > 0 && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {nextMeeting.books.map(b => b.title).join(', ')}
                  </p>
                )}
              </div>
              <Button variant="ghost" size="sm" asChild className="flex-shrink-0 text-muted-foreground">
                <Link href="/meetings">
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="text-center py-10 border rounded-lg">
          <Calendar className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground mb-3">예정된 모임이 없습니다</p>
          <Button variant="outline" size="sm" asChild>
            <Link href="/meetings">모임 추가하기</Link>
          </Button>
        </div>
      )}
    </div>
  )
}

// Top rated book component
async function TopRatedBookSection() {
  const topRatedBook = await getTopRatedBook()

  if (!topRatedBook) return null

  return (
    <div className="mb-10">
      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-3">최고 평점</p>
      <div className="flex items-center gap-3 p-3 border rounded-lg">
        <div className="min-w-0 flex-1 flex items-center gap-3">
          <div>
            <p className="text-sm font-medium text-foreground truncate">{topRatedBook.title}</p>
            <p className="text-xs text-muted-foreground">{topRatedBook.author}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0">
          <StarRatingDisplay rating={topRatedBook.rating} />
          <Avatar className="h-5 w-5" title={topRatedBook.addedBy}>
            <AvatarImage src={topRatedBook.addedByAvatarUrl || ''} alt={topRatedBook.addedBy} />
            <AvatarFallback className="bg-muted text-muted-foreground text-[8px]">
              {topRatedBook.addedBy.charAt(0)}
            </AvatarFallback>
          </Avatar>
        </div>
      </div>
    </div>
  )
}

// Fun records component (배지)
async function FunRecordsSection() {
  const records = await getFunRecords()

  if (!records.longestStreak && !records.highestRater && !records.topReviewer) {
    return null
  }

  return (
    <div className="mb-10">
      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-3">🏅 아고나락 기록실</p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {records.longestStreak && (
          <div className="border rounded-lg p-4 text-center">
            <Flame className="h-5 w-5 mx-auto mb-2 text-orange-500" />
            <p className="text-xs text-muted-foreground mb-1">가장 긴 연속 참석</p>
            <div className="flex items-center justify-center gap-2 mt-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={records.longestStreak.avatarUrl || ''} alt={records.longestStreak.nickname} />
                <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                  {records.longestStreak.nickname.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">{records.longestStreak.nickname}</p>
                <p className="text-xs text-muted-foreground">{records.longestStreak.streak}회 연속</p>
              </div>
            </div>
          </div>
        )}
        {records.highestRater && (
          <div className="border rounded-lg p-4 text-center">
            <Trophy className="h-5 w-5 mx-auto mb-2 text-yellow-500" />
            <p className="text-xs text-muted-foreground mb-1">최고 평점 폭격기</p>
            <div className="flex items-center justify-center gap-2 mt-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={records.highestRater.avatarUrl || ''} alt={records.highestRater.nickname} />
                <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                  {records.highestRater.nickname.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">{records.highestRater.nickname}</p>
                <p className="text-xs text-muted-foreground">평균 {records.highestRater.avgRating}점</p>
              </div>
            </div>
          </div>
        )}
        {records.topReviewer && (
          <div className="border rounded-lg p-4 text-center">
            <Award className="h-5 w-5 mx-auto mb-2 text-blue-500" />
            <p className="text-xs text-muted-foreground mb-1">숨은 평론가</p>
            <div className="flex items-center justify-center gap-2 mt-2">
              <Avatar className="h-6 w-6">
                <AvatarImage src={records.topReviewer.avatarUrl || ''} alt={records.topReviewer.nickname} />
                <AvatarFallback className="bg-muted text-muted-foreground text-xs">
                  {records.topReviewer.nickname.charAt(0)}
                </AvatarFallback>
              </Avatar>
              <div>
                <p className="text-sm font-medium">{records.topReviewer.nickname}</p>
                <p className="text-xs text-muted-foreground">노트 {records.topReviewer.noteCount}개</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

// Monthly stats component (이달의 통계)
async function MonthlyStatsSection() {
  const stats = await getMonthlyStats()

  const getTrendIcon = (change: number) => {
    if (change > 0) return <TrendingUp className="h-3 w-3 text-green-500" />
    if (change < 0) return <TrendingDown className="h-3 w-3 text-red-500" />
    return <Minus className="h-3 w-3 text-muted-foreground" />
  }

  const getTrendText = (change: number) => {
    if (change > 0) return `+${change}`
    if (change < 0) return `${change}`
    return '―'
  }

  return (
    <div className="mb-10">
      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-3">📌 이달의 아고나락</p>
      <div className="grid grid-cols-3 gap-3">
        <div className="border rounded-lg p-4">
          <p className="text-xs text-muted-foreground mb-1">새 책</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-semibold">{stats.newBooks.count}</p>
            <div className="flex items-center gap-1 text-xs">
              {getTrendIcon(stats.newBooks.change)}
              <span className={stats.newBooks.change > 0 ? 'text-green-500' : stats.newBooks.change < 0 ? 'text-red-500' : 'text-muted-foreground'}>
                {getTrendText(stats.newBooks.change)}
              </span>
            </div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <p className="text-xs text-muted-foreground mb-1">참석률</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-semibold">{stats.attendanceRate.rate}%</p>
            <div className="flex items-center gap-1 text-xs">
              {getTrendIcon(stats.attendanceRate.change)}
              <span className={stats.attendanceRate.change > 0 ? 'text-green-500' : stats.attendanceRate.change < 0 ? 'text-red-500' : 'text-muted-foreground'}>
                {getTrendText(stats.attendanceRate.change)}
              </span>
            </div>
          </div>
        </div>
        <div className="border rounded-lg p-4">
          <p className="text-xs text-muted-foreground mb-1">평균 평점</p>
          <div className="flex items-baseline gap-2">
            <p className="text-2xl font-semibold">{stats.avgRating.rating || '―'}</p>
            {stats.avgRating.rating > 0 && (
              <div className="flex items-center gap-1 text-xs">
                {getTrendIcon(stats.avgRating.change)}
                <span className={stats.avgRating.change > 0 ? 'text-green-500' : stats.avgRating.change < 0 ? 'text-red-500' : 'text-muted-foreground'}>
                  {getTrendText(stats.avgRating.change)}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

// Random book component (오늘의 랜덤픽)
async function RandomBookSection() {
  const randomBook = await getRandomBook()

  if (!randomBook) return null

  return (
    <div className="mb-10">
      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-3">🎲 오늘의 랜덤픽</p>
      <Link href={`/books/${randomBook.id}`}>
        <Card className="hover:border-muted-foreground/30 transition-colors">
          <CardContent className="p-5">
            <div className="flex items-center gap-4">
              <Sparkles className="h-8 w-8 text-yellow-500 flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-lg font-medium font-[family-name:var(--font-heading)] truncate">{randomBook.title}</p>
                <p className="text-sm text-muted-foreground">{randomBook.author}</p>
                <div className="flex items-center gap-2 mt-2">
                  <StarRatingDisplay rating={randomBook.rating} />
                  <span className="text-xs text-muted-foreground">·</span>
                  <div className="flex items-center gap-1">
                    <Avatar className="h-4 w-4">
                      <AvatarImage src={randomBook.addedByAvatarUrl || ''} alt={randomBook.addedBy} />
                      <AvatarFallback className="bg-muted text-muted-foreground text-[8px]">
                        {randomBook.addedBy.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="text-xs text-muted-foreground">{randomBook.addedBy}님 추천</span>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </div>
  )
}

// Recent books component
async function RecentBooksSection() {
  const recentBooks = await getRecentBooks()

  return (
    <div>
      <p className="text-xs tracking-widest uppercase text-muted-foreground mb-3">최근 추가된 책</p>
      {recentBooks.length === 0 ? (
        <div className="text-center py-10 border rounded-lg">
          <BookOpen className="mx-auto h-10 w-10 text-muted-foreground/40 mb-3" />
          <p className="text-sm text-muted-foreground mb-3">등록된 책이 없습니다</p>
          <Button variant="outline" size="sm" asChild>
            <Link href="/books">책 추가하기</Link>
          </Button>
        </div>
      ) : (
        <>
          <div className="border rounded-lg divide-y">
            {recentBooks.map((book) => (
              <Link key={book.id} href={`/books/${book.id}`} className="flex items-center gap-3 p-3 hover:bg-muted/50 transition-colors">
                {book.thumbnail ? (
                  <img
                    src={book.thumbnail}
                    alt={book.title}
                    className="h-12 w-9 rounded object-cover bg-muted flex-shrink-0"
                  />
                ) : (
                  <div className="h-12 w-9 rounded bg-muted flex-shrink-0 flex items-center justify-center">
                    <BookOpen className="h-4 w-4 text-muted-foreground/50" />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground truncate">{book.title}</p>
                  <p className="text-xs text-muted-foreground">{book.author}</p>
                </div>
                <div className="flex-shrink-0 hidden sm:flex items-center gap-2">
                  <p className="text-xs text-muted-foreground">
                    {book.genres.slice(0, 2).join(' · ')}
                  </p>
                  <Avatar className="h-5 w-5" title={book.addedBy}>
                    <AvatarImage src={book.addedByAvatarUrl || ''} alt={book.addedBy} />
                    <AvatarFallback className="bg-muted text-muted-foreground text-[8px]">
                      {book.addedBy.charAt(0)}
                    </AvatarFallback>
                  </Avatar>
                </div>
              </Link>
            ))}
          </div>
          <div className="text-center mt-4">
            <Button variant="outline" size="sm" asChild>
              <Link href="/books">모든 책 보기</Link>
            </Button>
          </div>
        </>
      )}
    </div>
  )
}

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center py-8">
      <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
    </div>
  )
}

export const revalidate = 60 // 60초 동안 캐시

export default function Home() {
  return (
    <div className="min-h-screen bg-background pb-16 sm:pb-0">
      <Navbar />

      <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        {/* D+ 히어로 - 가장 빠름 */}
        <Suspense fallback={<LoadingFallback />}>
          <StatsSection />
        </Suspense>

        {/* 다가오는 모임 */}
        <Suspense fallback={<LoadingFallback />}>
          <UpcomingMeetingsSection />
        </Suspense>

        {/* 최고 평점 */}
        <Suspense fallback={<LoadingFallback />}>
          <TopRatedBookSection />
        </Suspense>

        {/* 이달의 통계 */}
        <Suspense fallback={<LoadingFallback />}>
          <MonthlyStatsSection />
        </Suspense>

        {/* 재미있는 기록 */}
        <Suspense fallback={<LoadingFallback />}>
          <FunRecordsSection />
        </Suspense>

        {/* 오늘의 랜덤픽 */}
        <Suspense fallback={<LoadingFallback />}>
          <RandomBookSection />
        </Suspense>

        {/* 최근 추가된 책 */}
        <Suspense fallback={<LoadingFallback />}>
          <RecentBooksSection />
        </Suspense>
      </div>
    </div>
  )
}
