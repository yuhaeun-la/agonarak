import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath, revalidateTag } from 'next/cache'
import { prisma } from '@/lib/prisma'

// PUT - 멤버 수정
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const body = await request.json()
    const { nickname, role, contact, avatarUrl } = body
    const { id } = await params

    // 입력 검증
    if (!nickname) {
      return NextResponse.json(
        { error: 'Nickname is required' },
        { status: 400 }
      )
    }

    const member = await prisma.member.update({
      where: { id },
      data: {
        nickname,
        role: role || 'MEMBER',
        contact: contact || '',
        avatarUrl: avatarUrl !== undefined ? (avatarUrl || null) : undefined
      }
    })

    // 캐시 무효화
    revalidatePath('/api/members')
    revalidatePath('/members')
    revalidateTag('members', '')
    revalidateTag('dashboard', '')

    return NextResponse.json(member)
  } catch (error: unknown) {
    console.error('Failed to update member:', error)
    
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 }
      )
    }
    
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2002') {
      return NextResponse.json(
        { error: 'Nickname already exists in this club' },
        { status: 409 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to update member' },
      { status: 500 }
    )
  }
}

// DELETE - 멤버 삭제
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params

    await prisma.member.delete({
      where: { id }
    })

    // 캐시 무효화
    revalidatePath('/api/members')
    revalidatePath('/members')
    revalidateTag('members', '')
    revalidateTag('dashboard', '')

    return NextResponse.json({ message: 'Member deleted successfully' })
  } catch (error: unknown) {
    console.error('Failed to delete member:', error)
    
    if (error && typeof error === 'object' && 'code' in error && error.code === 'P2025') {
      return NextResponse.json(
        { error: 'Member not found' },
        { status: 404 }
      )
    }
    
    return NextResponse.json(
      { error: 'Failed to delete member' },
      { status: 500 }
    )
  }
}
