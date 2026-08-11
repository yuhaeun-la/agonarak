import React from 'react'
import { Navbar } from '@/components/layout/navbar'
import { MeetingsWrapper } from '@/components/meetings/meetings-wrapper'

export const revalidate = 60 // 60초 캐싱

export default function MeetingsPage() {
  return (
    <div className="min-h-screen bg-background pb-16 sm:pb-0">
      <Navbar />
      <MeetingsWrapper />
    </div>
  )
}
