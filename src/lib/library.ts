import { coverUrl, displayAuthor, displayTitle } from './book-display'
import { spineFor, titleSeed } from './book-shelf'
import { roomColor } from './color'

/** DB 에는 같은 책이 멤버마다 한 줄씩 있다. 화면에서는 제목이 같은 줄을 책 한 권으로 묶는다. */
export interface BookRow {
  id: string
  title: string
  author: string
  notes: string
  notesLikes: number
  rating: number
  thumbnail: string | null
  registeredDate: string
  createdAt: string
  genres: string[]
  addedById: string | null
}

export interface Tone {
  /** 표지에서 가장 눈에 띄는 색, #rrggbb */
  color: string
  /** 이미지의 가로 ÷ 세로 */
  ratio: number
}

export interface Look {
  /** 선반 높이에 대한 책 높이, 0.86 ~ 1 */
  height: number
  /** 책 높이에 대한 두께 */
  thickness: number
  spine: string | null
  color: string
  back: string
  room: string
  coverRatio: number
}

/** 한 멤버가 한 책에 남긴 별점과 한줄평 */
export interface Reading {
  id: string
  /** 같은 멤버가 같은 책을 여러 번 등록했으면 그 줄이 모두 들어 있다 */
  rowIds: string[]
  memberId: string | null
  rating: number
  note: string
  likes: number
}

export interface Book {
  id: string
  rowIds: string[]
  title: string
  fullTitle: string
  author: string
  dates: string[]
  genres: string[]
  host: string | null
  /** DB 에 저장된 주소. 화면에는 더 큰 cover 를 쓴다. */
  thumbnail: string | null
  cover: string | null
  readings: Reading[]
  look: Look
}

export interface Member {
  id: string
  name: string
  avatar: string | null
  leader: boolean
  active: boolean
}

export interface Meeting {
  id: string
  /** 제목의 "52차"에서 읽은 차수 */
  number: number | null
  title: string
  /** 한국 시간 기준 YYYY-MM-DD, HH:MM */
  date: string
  time: string
  place: string
  memo: string
  attendees: string[]
}

export interface Library {
  books: Book[]
  members: Member[]
  meetings: Meeting[]
  today: string
  days: number
}

export const GENRES = [
  '문학 (소설/시/에세이)',
  '인문/사회',
  '역사',
  '철학',
  '경제/경영',
  '과학/기술',
  '자기계발',
  '예술/문화',
  '여행',
  '아동/청소년',
  '기타 (만화, 에세이집 등)',
]

export const shortGenre = (genre: string) => genre.split(' (')[0]

/**
 * 한줄평 칸에는 "예지 - 공통책 주최 // 한줄평" 처럼 표시가 같이 적혀 있다.
 * 화면에는 한줄평만 보여 주고, 저장할 때 writeNote 로 표시를 되살린다.
 */
export function parseNote(raw: string) {
  const note = raw.trim()
  const hosted = note.match(/^(\S+) - 공통책 주최\s*(?:\/\/)?\s*([\s\S]*)$/)
  if (hosted) return { mark: `${hosted[1]} - 공통책 주최`, host: hosted[1], text: hosted[2].trim() }
  if (note === '자유발표') return { mark: note, host: null, text: '' }
  return { mark: '', host: null, text: note }
}

export function writeNote(previous: string, text: string) {
  const { mark, host } = parseNote(previous)
  if (host) return text ? `${mark} // ${text}` : mark
  return text || mark
}

const SPINE_COLORS = ['#2c4f63', '#195433', '#6b1405', '#494e68', '#6d6153', '#1b3a63', '#8a4a1c', '#2a2929']

/** tone 이 없으면 제목으로 색을 정한다. 같은 제목은 늘 같은 모습이다. */
export function bookLook(fullTitle: string, tone: Tone | null, hasCover: boolean): Look {
  const seed = titleSeed(displayTitle(fullTitle) || '책')
  const spine = spineFor(fullTitle)
  const titleColor = SPINE_COLORS[Math.floor(seed * SPINE_COLORS.length)]
  return {
    height: 0.86 + seed * 0.14,
    thickness: spine?.ratio ?? 0.085 + (seed % 0.04),
    spine: spine?.url ?? null,
    color: spine && tone ? tone.color : titleColor,
    back: tone?.color ?? titleColor,
    room: roomColor(tone?.color ?? titleColor),
    coverRatio: hasCover && tone ? tone.ratio : 0.68,
  }
}

/** 처음 나온 순서를 지키며 묶는다. */
export function groupBy<T>(items: T[], keyOf: (item: T) => string) {
  const groups = new Map<string, T[]>()
  for (const item of items) groups.set(keyOf(item), [...(groups.get(keyOf(item)) ?? []), item])
  return [...groups]
}

function groupReadings(rows: BookRow[]): Reading[] {
  // 멤버가 지워진 줄은 서로 다른 사람일 수 있어 묶지 않고, 남긴 말이 없으면 뺀다.
  const kept = rows.filter((row) => row.addedById || row.rating || parseNote(row.notes).text)
  return groupBy(kept, (row) => row.addedById ?? row.id).map(([, own]) => {
    const main = own.find((row) => parseNote(row.notes).text) ?? own.find((row) => row.rating) ?? own[0]
    return {
      id: main.id,
      rowIds: own.map((row) => row.id),
      memberId: main.addedById,
      rating: main.rating,
      note: parseNote(main.notes).text,
      likes: main.notesLikes,
    }
  })
}

/** 최근에 읽은 책이 앞에 온다. */
export function groupBooks(rows: BookRow[], tones: Map<string, Tone | null> = new Map()): Book[] {
  const recentFirst = [...rows].sort((a, b) => b.registeredDate.localeCompare(a.registeredDate))
  return groupBy(recentFirst, (row) => row.title.trim()).map(([fullTitle, group]) => {
    const oldest = group.reduce((a, b) => (b.createdAt < a.createdAt ? b : a))
    const thumbnail = group.find((row) => row.thumbnail)?.thumbnail ?? null
    const cover = thumbnail && coverUrl(thumbnail)
    const source = cover ?? spineFor(fullTitle)?.url
    return {
      id: oldest.id,
      rowIds: group.map((row) => row.id),
      title: displayTitle(fullTitle),
      fullTitle,
      author: group[0].author === '.' ? '' : displayAuthor(group[0].author),
      dates: [...new Set(group.map((row) => row.registeredDate.slice(0, 10)))],
      genres: [...new Set(group.flatMap((row) => row.genres))],
      host: group.map((row) => parseNote(row.notes).host).find(Boolean) ?? null,
      thumbnail,
      cover,
      readings: groupReadings(group),
      look: bookLook(fullTitle, (source && tones.get(source)) || null, Boolean(cover)),
    }
  })
}

/** 색을 뽑을 이미지. 표지가 없으면 책등을 쓴다. */
export function toneSources(rows: BookRow[]) {
  const urls = rows.map((row) => (row.thumbnail ? coverUrl(row.thumbnail) : spineFor(row.title)?.url))
  return [...new Set(urls.filter((url) => url !== undefined))]
}

export const findBook = (books: Book[], id: string) => books.find((book) => book.rowIds.includes(id))

export const booksOn = (books: Book[], date: string) => books.filter((book) => book.dates.includes(date))

export function meetingNumber(title: string) {
  const match = title.match(/(\d+)차/)
  return match ? Number(match[1]) : null
}

export const meetingName = (meeting: Meeting) => (meeting.number ? `${meeting.number}차` : meeting.title)

/** 오늘 열리는 모임까지 "다음 모임"으로 본다. meetings 는 최근 순이다. */
export const nextMeeting = (library: Library) => library.meetings.findLast((meeting) => meeting.date >= library.today)

export const pastMeetings = (library: Library) => library.meetings.filter((meeting) => meeting.date <= library.today)

export const nextNumber = (library: Library) => Math.max(0, ...library.meetings.map((meeting) => meeting.number ?? 0)) + 1

export interface MemberBook {
  book: Book
  reading: Reading
}

export function memberStats(library: Library, member: Member) {
  const read = library.books.flatMap((book): MemberBook[] => {
    const reading = book.readings.find((r) => r.memberId === member.id)
    return reading ? [{ book, reading }] : []
  })
  const rated = read.filter((item) => item.reading.rating)
  const recorded = pastMeetings(library).filter((meeting) => meeting.attendees.length)
  return {
    member,
    read,
    average: rated.length ? rated.reduce((sum, item) => sum + item.reading.rating, 0) / rated.length : null,
    quotes: read
      .filter((item) => item.reading.note)
      .sort((a, b) => b.reading.likes - a.reading.likes || b.reading.note.length - a.reading.note.length),
    recorded: recorded.length,
    attended: recorded.filter((meeting) => meeting.attendees.includes(member.id)).length,
  }
}

/** 지금 쓰는 멤버와, 나갔지만 기록이 남은 멤버 */
export const shownMembers = (library: Library) =>
  library.members.filter(
    (member) => member.active || library.books.some((book) => book.readings.some((r) => r.memberId === member.id))
  )
