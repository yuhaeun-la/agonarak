/** 날짜순 모임 목록에서 한 번도 빠지지 않고 이어서 참석한 가장 긴 횟수 */
export function longestStreak(meetingIds: string[], attended: Set<string>) {
  let longest = 0
  let current = 0
  for (const id of meetingIds) {
    current = attended.has(id) ? current + 1 : 0
    longest = Math.max(longest, current)
  }
  return longest
}

/** 모임별 참석자 수로 구한 참석률(%). 참석 기록이 없는 모임은 빼고, 계산할 수 없으면 null */
export function attendanceRate(attendeeCounts: number[], memberCount: number) {
  const recorded = attendeeCounts.filter((count) => count > 0)
  if (recorded.length === 0 || memberCount === 0) return null
  const attended = recorded.reduce((sum, count) => sum + count, 0)
  return Math.round((attended / (recorded.length * memberCount)) * 100)
}
