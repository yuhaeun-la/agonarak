import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { MemberScreen } from '@/components/library/member-screen'
import { getMembers } from '@/lib/data/members'

interface Props {
  params: Promise<{ id: string }>
}

const findMember = async ({ params }: Props) => {
  const { id } = await params
  return (await getMembers()).find((member) => member.id === id)
}

export async function generateStaticParams() {
  return (await getMembers()).map(({ id }) => ({ id }))
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await findMember(props))?.name }
}

export default async function MemberPage(props: Props) {
  const member = await findMember(props)
  if (!member) notFound()
  return <MemberScreen id={member.id} />
}
