import { redirect } from 'next/navigation'

/** 서재는 멤버 화면과 합쳤다. */
export default async function MemberBooksPage({ params }: { params: Promise<{ id: string }> }) {
  redirect(`/members/${(await params).id}`)
}
