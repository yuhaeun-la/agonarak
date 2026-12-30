import { daysSinceStart, toKst } from '@/lib/dates'
import { groupBooks, toneSources, type Library } from '@/lib/library'
import { getAllBooks } from './books'
import { getTones } from './cover-tone'
import { getMeetings } from './meetings'
import { getMembers } from './members'

/** 모든 화면이 함께 쓰는 데이터. 루트 레이아웃에서 한 번 읽는다. */
export async function getLibrary(): Promise<Library> {
  const [rows, members, meetings] = await Promise.all([getAllBooks(), getMembers(), getMeetings()])
  const tones = await getTones(toneSources(rows))
  const now = new Date()

  return {
    books: groupBooks(rows, tones),
    members,
    meetings,
    today: toKst(now.toISOString()).date,
    days: daysSinceStart(now)
  }
}
