import { unstable_cache } from 'next/cache'
import { prisma } from '@/lib/prisma'

export interface Photo {
  id: string
  meetingId: string
  imageUrl: string
}

export const getPhotos = unstable_cache(
  async (): Promise<Photo[]> =>
    prisma.meetingPhoto.findMany({
      select: { id: true, meetingId: true, imageUrl: true },
      orderBy: { order: 'asc' }
    }),
  ['photos-data'],
  {
    revalidate: 60,
    tags: ['photos']
  }
)
