import type { Metadata } from 'next'
import { MeetingsScreen } from '@/components/library/meetings-screen'

export const metadata: Metadata = { title: '모임' }

export default function MeetingsPage() {
  return <MeetingsScreen />
}
