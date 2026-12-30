'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useState, type ChangeEvent } from 'react'
import { createMemberAction, deleteMemberAction, updateMemberAction } from '@/lib/actions/members'
import { memberStats, type Member } from '@/lib/library'
import { resizeImage } from '@/lib/resizeImage'
import { Avatar } from './book-parts'
import { useLibrary } from './library-provider'
import { Chips, ConfirmDelete, Sheet, Submit, useSave } from './sheet'
import styles from './library.module.css'

export function MemberSheet({ member, onClose }: { member?: Member; onClose: () => void }) {
  const { library, toast } = useLibrary()
  const pathname = usePathname()
  const { saving, error, setError, save } = useSave()
  const [deleting, setDeleting] = useState(false)
  const [name, setName] = useState(member?.name ?? '')
  const [avatar, setAvatar] = useState(member?.avatar ?? null)
  const [leader, setLeader] = useState(member?.leader ?? false)
  const [contact, setContact] = useState(member ? undefined : '')

  // 연락처는 화면 데이터에 싣지 않고 이 창을 열었을 때만 읽는다.
  useEffect(() => {
    if (!member) return
    let open = true
    fetch('/api/members')
      .then((response) => response.json())
      .then((members: { id: string; contact: string | null }[]) => {
        const found = members.find((other) => other.id === member.id)
        if (open && found) setContact(found.contact ?? '')
      })
      .catch((error) => console.error('Failed to read contact:', error))
    return () => {
      open = false
    }
  }, [member])

  const choosePicture = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    try {
      setAvatar(await resizeImage(file, 200, 0.8))
      setError('')
    } catch {
      setError('이 사진은 쓸 수 없어요.')
    }
  }

  if (deleting && member) {
    const { read } = memberStats(library, member)
    return (
      <Sheet label="멤버 삭제" onClose={onClose}>
        <ConfirmDelete
          title={`${member.name} 삭제`}
          detail={`참석 기록이 같이 삭제되고, 되돌릴 수 없어요.${read.length ? ' 별점과 한줄평은 이름 없이 남아요.' : ''}`}
          action={() => deleteMemberAction(member.id)}
          moveTo={pathname.startsWith('/members/') ? '/members' : undefined}
          onCancel={() => setDeleting(false)}
          onDeleted={() => {
            onClose()
            toast('삭제됨')
          }}
        />
      </Sheet>
    )
  }

  const submit = () => {
    if (!name.trim()) return setError('이름을 적어 주세요.')
    const input = { name, avatar, leader, contact }
    save(
      () => (member ? updateMemberAction(member.id, input) : createMemberAction(input)),
      () => {
        onClose()
        toast(member ? '저장됨' : '멤버 추가됨')
      }
    )
  }

  return (
    <Sheet label={member ? '프로필 수정' : '멤버 추가'} onClose={onClose}>
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <h2>{member ? '프로필 수정' : '멤버 추가'}</h2>
        <label className={styles.field}>
          <span>이름</span>
          <input
            type="text"
            maxLength={12}
            autoComplete="off"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
        <div className={styles.field}>
          <span>프로필 사진</span>
          <div className={styles.picture}>
            <Avatar member={{ name, avatar }} />
            <label className={styles.textButton}>
              사진 선택
              <input type="file" accept="image/*" className={styles.srOnly} onChange={choosePicture} />
            </label>
            {avatar && (
              <button type="button" className={styles.textButton} onClick={() => setAvatar(null)}>
                사진 삭제
              </button>
            )}
          </div>
        </div>
        <fieldset className={styles.field}>
          <legend>역할</legend>
          <Chips
            options={[
              { value: 'member', label: '멤버' },
              { value: 'leader', label: '리더' },
            ]}
            selected={[leader ? 'leader' : 'member']}
            onToggle={(value) => setLeader(value === 'leader')}
          />
        </fieldset>
        <label className={styles.field}>
          <span>연락처</span>
          <input
            type="text"
            autoComplete="off"
            disabled={contact === undefined}
            value={contact ?? ''}
            onChange={(event) => setContact(event.target.value)}
          />
        </label>
        <Submit
          saving={saving}
          error={error}
          aside={
            member && (
              <button type="button" className={styles.textButton} onClick={() => setDeleting(true)}>
                멤버 삭제
              </button>
            )
          }
        >
          {member ? '저장' : '추가'}
        </Submit>
      </form>
    </Sheet>
  )
}
