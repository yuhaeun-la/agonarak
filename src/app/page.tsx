import Link from 'next/link'
import { Suspense, type ReactNode } from 'react'
import { ArrowRight, BookOpen } from 'lucide-react'
import { Navbar } from '@/components/layout/navbar'
import { BookRow } from '@/components/dashboard/book-row'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { StarRatingDisplay } from '@/components/ui/star-rating'
import { coverUrl, displayAuthor, displayTitle } from '@/lib/book-display'
import {
  getDashboardStats,
  getFunRecords,
  getMonthlyStats,
  getRandomBook,
  getRecentBooks,
  getShelfBooks,
  getTopRatedBook,
  getUpcomingMeeting
} from '@/lib/data/dashboard'

export const revalidate = 60 // 60초 동안 캐시

const container = 'mx-auto max-w-5xl px-4 sm:px-6'
const heroHeight = 'h-[480px] sm:h-[680px] lg:h-[min(78svh,800px)] lg:min-h-[520px]'

function formatMeetingDate(dateString: string) {
  const date = new Date(dateString)
  return {
    date: date.toLocaleDateString('ko-KR', {
      timeZone: 'Asia/Seoul',
      month: 'long',
      day: 'numeric',
      weekday: 'long'
    }),
    time: date.toLocaleTimeString('ko-KR', {
      timeZone: 'Asia/Seoul',
      hour: 'numeric',
      minute: '2-digit'
    })
  }
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="text-lg font-semibold tracking-tight">{children}</h2>
}

function Face({ name, url, className }: { name: string; url: string | null; className?: string }) {
  return (
    <Avatar className={className} title={name}>
      <AvatarImage src={url || ''} alt={name} className="object-cover" />
      <AvatarFallback className="bg-muted text-muted-foreground text-xs">{name.charAt(0)}</AvatarFallback>
    </Avatar>
  )
}

function Cover({ title, thumbnail }: { title: string; thumbnail: string | null }) {
  return (
    <div className="aspect-[2/3] w-full overflow-hidden rounded-sm bg-muted shadow-[0_4px_16px_rgb(0_0_0/0.12)]">
      {thumbnail ? (
        <img src={coverUrl(thumbnail)} alt="" loading="lazy" className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full flex-col justify-between p-3 text-muted-foreground">
          <span className="line-clamp-4 text-sm font-medium">{displayTitle(title)}</span>
          <BookOpen className="h-4 w-4" aria-hidden="true" />
        </div>
      )}
    </div>
  )
}

async function Hero() {
  const [stats, books] = await Promise.all([getDashboardStats(), getShelfBooks()])

  return (
    <header className={`relative overflow-clip bg-[#0a0a0a] text-white ${heroHeight}`}>
      <div className={`${container} pt-8 sm:pt-10 lg:flex lg:items-end lg:justify-between`}>
        <h1 className="font-display -ml-[0.04em] text-[26vw] sm:text-[23vw] lg:text-[min(19vw,16rem)] leading-[0.85] tracking-[-0.03em] tabular-nums">
          <span className="sr-only">아고나락, 모임을 시작한 지 </span>
          D+{stats.daysSinceStart}
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/70 lg:mt-0 lg:pb-3 lg:text-right">
          2022년 3월 19일부터
          <br />
          책 {stats.totalBooks}권, 모임 {stats.totalMeetings}회, 멤버 {stats.totalMembers}명
        </p>
      </div>
      {books.length > 0 && <BookRow books={books} />}
    </header>
  )
}

async function NextMeeting() {
  const meeting = await getUpcomingMeeting()
  const when = meeting && formatMeetingDate(meeting.date)

  return (
    <section className="border-b bg-card">
      <div className={`${container} flex flex-col gap-5 py-8 sm:flex-row sm:items-center sm:justify-between sm:py-10`}>
        {meeting && when ? (
          <div className="min-w-0">
            <h2 className="text-sm text-muted-foreground">다음 모임</h2>
            <p className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
              {when.date} {when.time}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {[meeting.title, meeting.location || '장소 미정', ...meeting.books.map((book) => displayTitle(book.title))]
                .filter(Boolean)
                .join(', ')}
            </p>
          </div>
        ) : (
          <div>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">다음 모임을 아직 안 정했어요</h2>
            <p className="mt-2 text-sm text-muted-foreground">날짜를 정하면 여기에 바로 보여요.</p>
          </div>
        )}
        <Button asChild size="lg" className="self-start sm:self-auto">
          <Link href="/meetings">
            {meeting ? '모임 보기' : '모임 잡기'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
    </section>
  )
}

async function TodaysBook() {
  const book = await getRandomBook()
  if (!book) return null

  return (
    <section>
      <SectionTitle>오늘 다시 꺼낸 책</SectionTitle>
      <Link href={`/books/${book.id}`} className="group mt-5 flex gap-5 sm:gap-7">
        <div className="w-28 flex-shrink-0 transition-transform duration-300 group-hover:-translate-y-1 sm:w-40">
          <Cover title={book.title} thumbnail={book.thumbnail} />
        </div>
        <div className="flex min-w-0 flex-col">
          <p className="text-xl font-semibold leading-snug tracking-tight sm:text-2xl">{displayTitle(book.title)}</p>
          <p className="mt-1 text-sm text-muted-foreground">{displayAuthor(book.author)}</p>
          {book.notes && <p className="mt-4 line-clamp-4 text-base leading-relaxed">“{book.notes}”</p>}
          <div className="mt-auto flex items-center gap-2 pt-4 text-sm text-muted-foreground">
            <Face name={book.addedBy} url={book.addedByAvatarUrl} className="h-6 w-6" />
            <span>{book.addedBy}</span>
            <span className="sr-only">별점 {book.rating}점</span>
            <StarRatingDisplay rating={book.rating} />
          </div>
        </div>
      </Link>
    </section>
  )
}

function changeText(change: number | null, unit: string) {
  if (change === null) return null
  if (change === 0) return '지난달과 같아요'
  return `지난달보다 ${Math.abs(change)}${unit} ${change > 0 ? '늘었어요' : '줄었어요'}`
}

async function ThisMonth() {
  const stats = await getMonthlyStats()
  const rows = [
    { label: '새로 등록한 책', ...stats.newBooks, unit: '권', changeUnit: '권', empty: '' },
    { label: '모임 참석률', ...stats.attendanceRate, unit: '%', changeUnit: '%p', empty: '아직 모임 기록이 없어요' },
    { label: '평균 별점', ...stats.avgRating, unit: '점', changeUnit: '점', empty: '아직 별점이 없어요' }
  ]

  return (
    <section>
      <SectionTitle>이번 달</SectionTitle>
      <dl className="mt-5 divide-y border-y">
        {rows.map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4 py-4">
            <dt className="text-sm">
              {row.label}
              <span className="mt-0.5 block text-xs text-muted-foreground">
                {row.value === null ? row.empty : changeText(row.change, row.changeUnit)}
              </span>
            </dt>
            <dd className="font-display text-4xl leading-none tabular-nums">
              {row.value === null ? (
                <span className="text-muted-foreground" aria-label="기록 없음">–</span>
              ) : (
                <>
                  {row.value}
                  <span className="ml-0.5 font-sans text-sm text-muted-foreground">{row.unit}</span>
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

async function Records() {
  const [records, topBook] = await Promise.all([getFunRecords(), getTopRatedBook()])
  const people = [
    records.longestStreak && {
      label: '가장 오래 연속 참석',
      ...records.longestStreak,
      value: records.longestStreak.streak,
      unit: '회'
    },
    records.highestRater && {
      label: '별점이 가장 후한 사람',
      ...records.highestRater,
      value: records.highestRater.avgRating,
      unit: '점'
    },
    records.topReviewer && {
      label: '한줄평을 가장 많이 쓴 사람',
      ...records.topReviewer,
      value: records.topReviewer.noteCount,
      unit: '개'
    }
  ].filter((record) => record !== null)

  if (people.length === 0 && !topBook) return null

  return (
    <section>
      <SectionTitle>기록실</SectionTitle>
      <ul className="mt-5 grid grid-cols-2 gap-x-5 gap-y-8 sm:gap-x-8 lg:grid-cols-4">
        {people.map((record) => (
          <li key={record.label} className="flex flex-col border-t border-foreground pt-4">
            <p className="text-sm text-muted-foreground">{record.label}</p>
            <p className="mt-3 font-display text-5xl leading-none tabular-nums">
              {record.value}
              <span className="ml-0.5 font-sans text-sm text-muted-foreground">{record.unit}</span>
            </p>
            <div className="mt-4 flex items-center gap-2 text-sm font-medium">
              <Face name={record.nickname} url={record.avatarUrl} className="h-7 w-7" />
              {record.nickname}
            </div>
          </li>
        ))}
        {topBook && (
          <li className="flex flex-col border-t border-foreground pt-4">
            <p className="text-sm text-muted-foreground">별점이 가장 높은 책</p>
            <p className="mt-3 font-display text-5xl leading-none tabular-nums">
              {topBook.rating}
              <span className="ml-0.5 font-sans text-sm text-muted-foreground">점</span>
            </p>
            <Link
              href={`/books/${topBook.id}`}
              className="mt-4 line-clamp-2 text-sm font-medium leading-7 underline-offset-4 hover:underline"
            >
              {displayTitle(topBook.title)}
            </Link>
          </li>
        )}
      </ul>
    </section>
  )
}

async function RecentBooks() {
  const books = await getRecentBooks()

  return (
    <section>
      <div className="flex items-center justify-between">
        <SectionTitle>최근에 들어온 책</SectionTitle>
        <Button asChild variant="ghost" size="sm" className="-mr-3">
          <Link href="/books">
            {books.length > 0 ? '모두 보기' : '책 추가하기'}
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Button>
      </div>
      {books.length === 0 ? (
        <p className="mt-4 text-sm text-muted-foreground">아직 등록한 책이 없어요. 첫 책을 추가해 보세요.</p>
      ) : (
        <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-7 sm:gap-x-5 lg:grid-cols-6">
          {books.map((book) => (
            <li key={book.id}>
              <Link href={`/books/${book.id}`} className="group block">
                <div className="transition-transform duration-300 group-hover:-translate-y-1">
                  <Cover title={book.title} thumbnail={book.thumbnail} />
                </div>
                <p className="mt-3 line-clamp-2 text-sm font-medium leading-snug">{displayTitle(book.title)}</p>
                <p className="mt-1 truncate text-xs text-muted-foreground">{displayAuthor(book.author)}</p>
              </Link>
              <div className="mt-2 flex -space-x-1.5">
                {book.readers.map((reader) => (
                  <Face
                    key={reader.id}
                    name={reader.nickname}
                    url={reader.avatarUrl}
                    className="h-6 w-6 ring-2 ring-background"
                  />
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export default function Home() {
  return (
    <div className="min-h-screen bg-background pb-16 sm:pb-0">
      <Navbar />
      <main>
        <Suspense fallback={<div className={`bg-[#0a0a0a] ${heroHeight}`} />}>
          <Hero />
        </Suspense>
        <Suspense fallback={<div className="h-40 border-b bg-card" />}>
          <NextMeeting />
        </Suspense>

        <div className={`${container} space-y-16 py-12 sm:space-y-24 sm:py-20`}>
          <div className="grid gap-16 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
            <Suspense fallback={<Skeleton className="h-72" />}>
              <TodaysBook />
            </Suspense>
            <Suspense fallback={<Skeleton className="h-72" />}>
              <ThisMonth />
            </Suspense>
          </div>
          <Suspense fallback={<Skeleton className="h-48" />}>
            <Records />
          </Suspense>
          <Suspense fallback={<Skeleton className="h-72" />}>
            <RecentBooks />
          </Suspense>
        </div>
      </main>
    </div>
  )
}
