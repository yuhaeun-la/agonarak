'use server'

import { updateTag } from 'next/cache'
import { fromKst } from '@/lib/dates'
import { prisma } from '@/lib/prisma'
import type { ActionResult } from './books'

export interface MeetingInput {
  title: string
  date: string
  time: string
  place: string
  memo: string
  attendees: string[]
}

async function run(failure: string, work: () => Promise<unknown>): Promise<ActionResult> {
  try {
    await work()
    updateTag('meetings')
    return { success: true }
  } catch (error) {
    console.error(failure, error)
    return { success: false, error: failure }
  }
}

const toData = (input: MeetingInput) => ({
  title: input.title.trim() || '모임',
  date: fromKst(input.date, input.time),
  location: input.place.trim(),
  memo: input.memo.trim()
})

const toAttendances = (input: MeetingInput) =>
  input.attendees.map((memberId) => ({ memberId, status: 'ATTENDING' as const }))

export async function createMeetingAction(input: MeetingInput) {
  return run('모임을 저장하지 못했어요.', async () => {
    const club = (await prisma.club.findFirst()) ?? (await prisma.club.create({ data: { name: '아고나락' } }))
    await prisma.meeting.create({
      data: { ...toData(input), clubId: club.id, attendances: { create: toAttendances(input) } }
    })
  })
}

export async function updateMeetingAction(id: string, input: MeetingInput) {
  return run('모임을 저장하지 못했어요.', () =>
    prisma.meeting.update({
      where: { id },
      data: { ...toData(input), attendances: { deleteMany: {}, create: toAttendances(input) } }
    })
  )
}

export async function deleteMeetingAction(id: string) {
  return run('모임을 삭제하지 못했어요.', () => prisma.meeting.delete({ where: { id } }))
}
