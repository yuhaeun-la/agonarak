import type { Metadata } from 'next'
import { PhotosScreen } from '@/components/library/photos-screen'
import { getPhotos } from '@/lib/data/photos'

export const metadata: Metadata = { title: '사진' }

export default async function GalleryPage() {
  return <PhotosScreen photos={await getPhotos()} />
}
