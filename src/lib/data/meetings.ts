import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'

export const getMeetings = unstable_cache(
  async () => {
    const meetings = await prisma.meeting.findMany({
      include: {
        attendances: {
          include: {
            member: {
              select: {
                id: true,
                nickname: true,
                avatarUrl: true
              }
            }
          }
        }
      },
      orderBy: {
        date: 'desc'
      }
    })

    return meetings.map(meeting => ({
      id: meeting.id,
      title: meeting.title,
      date: meeting.date.toISOString(),
      location: meeting.location || '',
      memo: meeting.memo || '',
      createdAt: meeting.createdAt.toISOString(),
      attendances: meeting.attendances.map((att) => ({
        member: att.member,
        status: att.status
      }))
    }))
  },
  ['meetings-data'],
  {
    revalidate: 60,
    tags: ['meetings']
  }
)
