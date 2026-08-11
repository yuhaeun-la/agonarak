import React from 'react'
import { Navbar } from '@/components/layout/navbar'
import { MembersWrapper } from '@/components/members/members-wrapper'

export const revalidate = 60 // 60초 캐싱

export default function MembersPage() {
  return (
    <div className="min-h-screen bg-background pb-16 sm:pb-0">
      <Navbar />
      <MembersWrapper />
    </div>
  )
}
