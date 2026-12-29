import spines from './book-spines.json'

export interface ShelfBook {
  id: string
  title: string
  author: string
  registeredDate: string
}

export interface Spine {
  url: string
  /** 책등 이미지의 가로 ÷ 세로 */
  ratio: number
}

const SPINES: Record<string, Spine> = spines

/** 알라딘 책등 이미지. 목록에 없는 책은 undefined 이고 색 책등으로 그린다. */
export function spineFor(title: string): Spine | undefined {
  return SPINES[title.trim()]
}

/** 제목으로 만든 0 이상 1 미만의 고정 값. 같은 책은 늘 같은 높이와 색을 갖는다. */
export function titleSeed(title: string) {
  let hash = 0
  for (const char of title) hash = (hash * 31 + char.codePointAt(0)!) % 9973
  return hash / 9973
}

/** 등록 연도별 선반. 같은 제목은 가장 최근 등록 한 권만 꽂는다. 최근 연도, 최근 등록 순. */
export function shelvesByYear<T extends ShelfBook>(books: T[]) {
  const seen = new Set<string>()
  const shelves = new Map<string, T[]>()
  const recentFirst = [...books].sort((a, b) => b.registeredDate.localeCompare(a.registeredDate))
  for (const book of recentFirst) {
    const title = book.title.trim()
    if (seen.has(title)) continue
    seen.add(title)
    const year = book.registeredDate.slice(0, 4)
    shelves.set(year, [...(shelves.get(year) ?? []), book])
  }
  return [...shelves].map(([year, items]) => ({ year, books: items }))
}
