'use server'

import { Prisma } from '@prisma/client'
import { updateTag } from 'next/cache'
import { prisma } from '@/lib/prisma'
import type { ActionResult } from './books'

export interface MemberInput {
  name: string
  leader: boolean
  avatar: string | null
  /** 화면이 연락처를 아직 못 읽었으면 undefined 이고, 저장된 연락처를 그대로 둔다. */
  contact?: string
}

async function run(failure: string, work: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await work()
    updateTag('members')
    return { success: true }
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      return { success: false, error: '이미 있는 이름이에요.' }
    }
    console.error(failure, error)
    return { success: false, error: failure }
  }
}

const toData = (input: MemberInput) => ({
  nickname: input.name.trim(),
  role: input.leader ? ('LEADER' as const) : ('MEMBER' as const),
  avatarUrl: input.avatar,
  contact: input.contact?.trim()
})

export async function createMemberAction(input: MemberInput) {
  if (!input.name.trim()) return { success: false, error: '이름이 있어야 해요.' } satisfies ActionResult
  return run('멤버를 추가하지 못했어요.', async () => {
    const club = (await prisma.club.findFirst()) ?? (await prisma.club.create({ data: { name: '아고나락' } }))
    await prisma.member.create({ data: { ...toData(input), clubId: club.id } })
  })
}

export async function updateMemberAction(id: string, input: MemberInput) {
  if (!input.name.trim()) return { success: false, error: '이름이 있어야 해요.' } satisfies ActionResult
  return run('프로필을 저장하지 못했어요.', () => prisma.member.update({ where: { id }, data: toData(input) }))
}

/** 책과 한줄평은 이름 없이 남고, 참석 기록은 함께 지워진다. */
export async function deleteMemberAction(id: string) {
  return run('멤버를 삭제하지 못했어요.', async () => {
    await prisma.member.delete({ where: { id } })
    updateTag('books')
    updateTag('meetings')
  })
}
