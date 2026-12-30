import { expect, it } from 'vitest'
import { clock, daysSinceStart, fromKst, fullDate, monthDay, toKst, weekday } from './dates'

it('한국 시간으로 적은 모임이 저장했다 읽어도 같은 날짜와 시간이다', () => {
  expect(fromKst('2026-12-28', '20:00').toISOString()).toBe('2026-12-28T11:00:00.000Z')
  expect(toKst('2026-12-28T11:00:00.000Z')).toEqual({ date: '2026-12-28', time: '20:00' })
  expect(toKst(fromKst('2027-01-01', '07:30').toISOString())).toEqual({ date: '2027-01-01', time: '07:30' })
})

it('날짜와 시간을 한국어로 적는다', () => {
  expect([monthDay('2026-12-08'), fullDate('2026-12-08'), weekday('2026-12-28')]).toEqual(['12월 8일', '26년 12월 8일', '월요일'])
  expect(['00:00', '09:05', '12:30', '20:00'].map(clock)).toEqual(['오전 12시', '오전 9시 5분', '오후 12시 30분', '오후 8시'])
})

it('시작한 날부터 며칠인지 한국 자정을 기준으로 센다', () => {
  expect(daysSinceStart(fromKst('2022-03-20', '00:00'))).toBe(1)
  expect(daysSinceStart(fromKst('2022-03-19', '23:59'))).toBe(0)
})
