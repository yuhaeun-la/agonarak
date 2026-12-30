'use server'

import { updateTag } from 'next/cache'
import { prisma } from '@/lib/prisma'

export async function addMeetingPhoto(data: {
  meetingId: string
  imageUrl: string
  publicId: string
  caption?: string
  uploadedBy?: string
}) {
  try {
    // Get current photo count for this meeting
    const photoCount = await prisma.meetingPhoto.count({
      where: { meetingId: data.meetingId }
    })

    // Limit to 5 photos per meeting
    if (photoCount >= 5) {
      return { error: '한 모임에 5장까지 올릴 수 있어요.' }
    }

    const photo = await prisma.meetingPhoto.create({
      data: {
        meetingId: data.meetingId,
        imageUrl: data.imageUrl,
        publicId: data.publicId,
        caption: data.caption,
        uploadedBy: data.uploadedBy,
        order: photoCount
      }
    })

    updateTag('photos')
    return { success: true, photo }
  } catch (error) {
    console.error('Failed to add photo:', error)
    return { error: '사진을 올리지 못했어요.' }
  }
}

export async function deleteMeetingPhoto(photoId: string) {
  try {
    await prisma.meetingPhoto.delete({
      where: { id: photoId }
    })

    updateTag('photos')
    return { success: true }
  } catch (error) {
    console.error('Failed to delete photo:', error)
    return { error: '사진을 삭제하지 못했어요.' }
  }
}
