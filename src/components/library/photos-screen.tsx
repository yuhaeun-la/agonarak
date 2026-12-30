'use client'

import { useLayoutEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { addMeetingPhoto, deleteMeetingPhoto } from '@/lib/actions/photos'
import type { Photo } from '@/lib/data/photos'
import { fullDate } from '@/lib/dates'
import { booksOn, meetingName, pastMeetings, type Meeting } from '@/lib/library'
import { LyingBook } from './book-parts'
import { useLibrary } from './library-provider'
import { Sheet } from './sheet'
import { SiteHeader } from './site-header'
import styles from './library.module.css'

const CORRECT_PASSWORD = '0319'
const STORAGE_KEY = 'gallery_auth'
/** 한 모임에 올릴 수 있는 사진 수. addMeetingPhoto 도 같은 수로 막는다. */
const MOST_PHOTOS = 5

export function PhotosScreen({ photos }: { photos: Photo[] }) {
  const [open, setOpen] = useState(false)

  useLayoutEffect(() => {
    if (sessionStorage.getItem(STORAGE_KEY) === 'true') setOpen(true)
  }, [])

  const unlock = () => {
    sessionStorage.setItem(STORAGE_KEY, 'true')
    setOpen(true)
    scrollTo({ top: 0, behavior: 'instant' })
  }

  return open ? <Albums photos={photos} /> : <Lock onUnlock={unlock} />
}

function Lock({ onUnlock }: { onUnlock: () => void }) {
  const [wrong, setWrong] = useState(false)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    if (new FormData(form).get('password') === CORRECT_PASSWORD) return onUnlock()
    form.reset()
    setWrong(true)
  }

  return (
    <div className={styles.lock}>
      <SiteHeader />
      <form onSubmit={submit}>
        <img src="/archimedes.webp" alt="" />
        <h1>사진</h1>
        <input
          type="password"
          name="password"
          aria-label="비밀번호"
          placeholder="비밀번호"
          autoComplete="off"
          required
          onChange={() => setWrong(false)}
        />
        <button className={styles.primary}>확인</button>
        <p role="alert">{wrong && '비밀번호가 달라요.'}</p>
      </form>
    </div>
  )
}

function Albums({ photos }: { photos: Photo[] }) {
  const { library } = useLibrary()
  const [extra, setExtra] = useState<string[]>([])
  const [viewing, setViewing] = useState<Photo | null>(null)
  const past = pastMeetings(library)
  const photosOf = (meeting: Meeting) => photos.filter((photo) => photo.meetingId === meeting.id)

  // 온라인 모임은 사진이 없는 게 보통이라, 사진이 있거나 직접 골랐을 때만 보여 준다.
  const shown = past.filter(
    (meeting) => meeting.place === '오프라인' || photosOf(meeting).length || extra.includes(meeting.id)
  )
  const hidden = past.filter((meeting) => !shown.includes(meeting))

  return (
    <>
      <SiteHeader />
      <div className={`${styles.wrap} ${styles.page}`}>
        <div className={styles.topRow}>
          <h1>사진</h1>
          {hidden.length > 0 && (
            <label className={styles.field}>
              <span>다른 모임</span>
              <select value="" onChange={(event) => setExtra([...extra, event.target.value])}>
                <option value="" disabled>
                  모임 선택
                </option>
                {hidden.map((meeting) => (
                  <option key={meeting.id} value={meeting.id}>
                    {meetingName(meeting)}, {fullDate(meeting.date)}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        {shown.map((meeting) => (
          <Album key={meeting.id} meeting={meeting} photos={photosOf(meeting)} onView={setViewing} />
        ))}
      </div>
      <div className={styles.foot} />
      {viewing && <Viewer photo={viewing} onClose={() => setViewing(null)} />}
    </>
  )
}

function Album({ meeting, photos, onView }: { meeting: Meeting; photos: Photo[]; onView: (photo: Photo) => void }) {
  const { library, toast } = useLibrary()
  const [uploading, setUploading] = useState(false)
  const books = booksOn(library.books, meeting.date)
  const room = MOST_PHOTOS - photos.length

  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target
    const files = [...(input.files ?? [])]
    if (!files.length) return
    if (files.length > room) {
      input.value = ''
      return toast(`${room}장까지 더 올릴 수 있어요.`)
    }

    setUploading(true)
    try {
      for (const file of files) {
        const body = new FormData()
        body.append('file', file)
        const response = await fetch('/api/photos/upload', { method: 'POST', body })
        if (!response.ok) throw new Error(`Photo upload failed: ${response.status}`)
        const { imageUrl, publicId } = await response.json()
        const saved = await addMeetingPhoto({ meetingId: meeting.id, imageUrl, publicId })
        if (saved.error) throw new Error(saved.error)
      }
      toast('사진 추가됨')
    } catch (error) {
      console.error('Photo upload error:', error)
      toast('사진을 올리지 못했어요.')
    } finally {
      input.value = ''
      setUploading(false)
    }
  }

  const tile = room > 0 && (
    <label className={styles.tile} aria-busy={uploading}>
      {uploading ? '올리는 중' : '사진 추가'}
      <input
        type="file"
        accept="image/*"
        multiple
        className={styles.srOnly}
        disabled={uploading}
        onChange={upload}
      />
    </label>
  )

  return (
    <section>
      <h2 className={styles.year}>
        {meetingName(meeting)}, {fullDate(meeting.date)}
      </h2>
      {photos.length ? (
        <div className={styles.photos}>
          {photos.map((photo, index) => (
            <button
              key={photo.id}
              type="button"
              aria-label={`${meetingName(meeting)} 사진 ${index + 1} 크게 보기`}
              onClick={() => onView(photo)}
            >
              <img src={photo.imageUrl} alt="" loading="lazy" />
            </button>
          ))}
          {tile}
        </div>
      ) : (
        <div className={styles.noPhoto}>
          {tile}
          <div className={styles.stack}>
            {books.length ? books.map((book) => <LyingBook key={book.id} book={book} />) : <p>등록된 책 없음</p>}
          </div>
        </div>
      )}
    </section>
  )
}

function Viewer({ photo, onClose }: { photo: Photo; onClose: () => void }) {
  const { toast } = useLibrary()
  const [asking, setAsking] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const remove = async () => {
    if (!asking) return setAsking(true)
    setDeleting(true)
    const result = await deleteMeetingPhoto(photo.id).catch(() => null)
    setDeleting(false)
    if (!result?.success) return toast('사진을 삭제하지 못했어요.')
    onClose()
    toast('삭제됨')
  }

  return (
    <Sheet label="사진" className={styles.lightbox} onClose={onClose}>
      <img src={photo.imageUrl} alt="모임 사진" />
      <button type="button" className={styles.textButton} disabled={deleting} onClick={remove}>
        {asking ? '한 번 더 누르면 삭제' : '사진 삭제'}
      </button>
    </Sheet>
  )
}
