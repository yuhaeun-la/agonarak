import { Suspense } from 'react'
import { MembersContent } from './members-content'
import { getMembers } from '@/lib/data/members'
import { Skeleton } from '@/components/ui/skeleton'

// 멤버 데이터를 가져오는 서버 컴포넌트
async function MembersData() {
  const members = await getMembers()
  return <MembersContent initialMembers={members} />
}

// 로딩 폴백
function MembersLoadingFallback() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-start justify-between mb-8">
        <div>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-24" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="mb-6">
        <Skeleton className="h-10 w-80" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="p-5 border rounded-lg">
            <div className="flex flex-col items-center text-center">
              <Skeleton className="h-14 w-14 rounded-full mb-3" />
              <Skeleton className="h-4 w-20 mb-2" />
              <Skeleton className="h-3 w-16" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// Suspense로 감싼 래퍼
export function MembersWrapper() {
  return (
    <Suspense fallback={<MembersLoadingFallback />}>
      <MembersData />
    </Suspense>
  )
}
