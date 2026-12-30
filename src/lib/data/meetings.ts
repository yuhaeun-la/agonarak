import { unstable_cache } from 'next/cache'
import { toKst } from '@/lib/dates'
import { meetingNumber, type Meeting } from '@/lib/library'
import { prisma } from '@/lib/prisma'

export const getMeetings = unstable_cache(
  async (): Promise<Meeting[]> => {
    const meetings = await prisma.meeting.findMany({
      include: { attendances: { where: { status: 'ATTENDING' }, select: { memberId: true } } },
      orderBy: { date: 'desc' }
    })

    return meetings.map((meeting) => ({
      id: meeting.id,
      number: meetingNumber(meeting.title),
      title: meeting.title,
      ...toKst(meeting.date.toISOString()),
      place: meeting.location || '',
      memo: meeting.memo?.trim() || '',
      attendees: meeting.attendances.map((attendance) => attendance.memberId)
    }))
  },
  ['meetings-data'],
  {
    revalidate: 60,
    tags: ['meetings']
  }
)
