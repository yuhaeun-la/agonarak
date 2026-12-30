/** 모임은 한국 시간으로 잡고 DB 에는 UTC 로 저장한다. 서버(Vercel)의 시간대는 UTC 다. */
export function toKst(iso: string) {
  const shifted = new Date(Date.parse(iso) + 9 * 60 * 60 * 1000).toISOString()
  return { date: shifted.slice(0, 10), time: shifted.slice(11, 16) }
}

export const fromKst = (date: string, time: string) => new Date(`${date}T${time}:00+09:00`)

/** 2022년 3월 19일에 시작했다. */
export const daysSinceStart = (now: Date) => Math.floor((now.getTime() - fromKst('2022-03-19', '00:00').getTime()) / 86400000)

export const monthDay = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8, 10))}일`

export const fullDate = (date: string) => `${date.slice(2, 4)}년 ${monthDay(date)}`

export const weekday = (date: string) => `${'일월화수목금토'[new Date(`${date}T00:00:00Z`).getUTCDay()]}요일`

export function clock(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return `${hour < 12 ? '오전' : '오후'} ${hour % 12 || 12}시${minute ? ` ${minute}분` : ''}`
}
