import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'
import type { Member } from '@/lib/library'

/** 연락처는 모든 화면에 실려 나가지 않도록 여기서 뺀다. */
export const getMembers = unstable_cache(
  async (): Promise<Member[]> => {
    const members = await prisma.member.findMany({
      select: { id: true, nickname: true, avatarUrl: true, role: true, isActive: true },
      orderBy: { nickname: 'asc' }
    })

    return members.map((member) => ({
      id: member.id,
      name: member.nickname,
      avatar: member.avatarUrl || null,
      leader: member.role === 'LEADER',
      active: member.isActive
    }))
  },
  ['members-data'],
  {
    revalidate: 60,
    tags: ['members']
  }
)
