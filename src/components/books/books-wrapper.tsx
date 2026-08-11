import { Suspense } from 'react'
import { BooksContent } from './books-content'
import { getAllBooks, getAllMembers } from '@/lib/data/books'
import { Skeleton } from '@/components/ui/skeleton'

// 책 데이터를 가져오는 서버 컴포넌트
async function BooksData() {
  const [books, members] = await Promise.all([
    getAllBooks(),
    getAllMembers()
  ])

  return <BooksContent initialBooks={books} initialMembers={members} />
}

// 로딩 폴백
function BooksLoadingFallback() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between mb-6">
        <Skeleton className="h-8 w-24" />
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <Skeleton className="h-10 flex-1" />
        <Skeleton className="h-10 w-40" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="space-y-3">
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ))}
      </div>
    </div>
  )
}

// Suspense로 감싼 래퍼
export function BooksWrapper() {
  return (
    <Suspense fallback={<BooksLoadingFallback />}>
      <BooksData />
    </Suspense>
  )
}
