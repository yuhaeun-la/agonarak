import { Suspense } from 'react'
import { MeetingsContent } from './meetings-content'
import { getMeetings } from '@/lib/data/meetings'
import { getMembers } from '@/lib/data/members'
import { Skeleton } from '@/components/ui/skeleton'

// 미팅 데이터를 가져오는 서버 컴포넌트
async function MeetingsData() {
  const [meetings, members] = await Promise.all([
    getMeetings(),
    getMembers()
  ])

  return <MeetingsContent initialMeetings={meetings} initialMembers={members} />
}

// 로딩 폴백
function MeetingsLoadingFallback() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-start justify-between mb-8">
        <div>
          <Skeleton className="h-8 w-32 mb-2" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-9 w-28" />
      </div>
      <div className="mb-8">
        <Skeleton className="h-10 w-80" />
      </div>
      <div className="space-y-4">
        <Skeleton className="h-48 w-full" />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <Skeleton key={i} className="h-40 w-full" />
          ))}
        </div>
      </div>
    </div>
  )
}

// Suspense로 감싼 래퍼
export function MeetingsWrapper() {
  return (
    <Suspense fallback={<MeetingsLoadingFallback />}>
      <MeetingsData />
    </Suspense>
  )
}
