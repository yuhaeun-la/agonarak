import { describe, expect, it } from 'vitest'
import { attendanceRate, longestStreak } from './attendance'

describe('longestStreak', () => {
  it('중간에 빠지면 연속 기록이 끊긴다', () => {
    expect(longestStreak(['1', '2', '3', '4', '5'], new Set(['1', '2', '4', '5']))).toBe(2)
  })
  it('가장 긴 구간을 고른다', () => {
    expect(longestStreak(['1', '2', '3', '4', '5'], new Set(['1', '3', '4', '5']))).toBe(3)
  })
  it('참석한 적이 없으면 0이다', () => {
    expect(longestStreak(['1', '2'], new Set())).toBe(0)
  })
})

describe('attendanceRate', () => {
  it('참석자 수를 전체 멤버 수로 나눈다', () => {
    expect(attendanceRate([4, 5], 5)).toBe(90)
  })
  it('참석 기록이 없는 모임은 빼고 계산한다', () => {
    expect(attendanceRate([4, 0], 5)).toBe(80)
  })
  it('계산할 모임이 없으면 null이다', () => {
    expect(attendanceRate([], 5)).toBeNull()
    expect(attendanceRate([0], 5)).toBeNull()
    expect(attendanceRate([3], 0)).toBeNull()
  })
})
