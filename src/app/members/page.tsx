import type { Metadata } from 'next'
import { MembersScreen } from '@/components/library/members-screen'

export const metadata: Metadata = { title: '멤버' }

export default function MembersPage() {
  return <MembersScreen />
}
