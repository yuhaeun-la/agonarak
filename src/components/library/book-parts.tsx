'use client'

import Link from 'next/link'
import { useState, type ComponentPropsWithRef, type CSSProperties } from 'react'
import type { Book, Member, Reading } from '@/lib/library'
import { useLibrary } from './library-provider'
import styles from './library.module.css'

export function Avatar({ member, style }: { member?: Pick<Member, 'name' | 'avatar'>; style?: CSSProperties }) {
  if (member?.avatar) return <img className={styles.avatar} style={style} src={member.avatar} alt="" />
  return (
    <span className={styles.avatar} style={style} aria-hidden="true">
      {[...(member?.name ?? '')][0] ?? '?'}
    </span>
  )
}

type Shape = Pick<Book, 'title' | 'author' | 'cover' | 'look'>

/** 책등 제목의 크기. 두께를 넘지 않고, 긴 제목은 책 높이에 맞춰 작아진다. */
const titleSize = (title: string, limit: number) => Math.min(limit, 0.86 / Math.max(1, [...title].length)).toFixed(4)

function bookStyle({ title, look }: Shape) {
  return {
    '--book-height': look.height.toFixed(3),
    '--book-thickness': look.thickness.toFixed(4),
    '--book-color': look.color,
    '--book-back': look.back,
    '--title-size': titleSize(title, 0.066),
  } as CSSProperties
}

/** 선반에 꽂힌 책. href 를 주면 링크, 아니면 버튼이다. */
export function Spine({ book, href, className = '', ...rest }: { book: Shape; href?: string } & ComponentPropsWithRef<'button'>) {
  const { spine } = book.look
  const face = spine ? <img src={spine} alt="" draggable={false} /> : <b>{book.title}</b>
  const shared = {
    className: `${styles.spine} ${spine ? '' : styles.plain} ${className}`,
    style: bookStyle(book),
    'aria-label': book.title,
  }
  if (href) return <Link {...shared} href={href} prefetch={false}>{face}</Link>
  return <button type="button" {...shared} {...rest}>{face}</button>
}

/** 눕혀 쌓은 책 */
export function LyingBook({ book, onClick }: { book: Book; onClick?: () => void }) {
  const { spine, height } = book.look
  const shared = {
    className: styles.lying,
    style: { ...bookStyle(book), '--shift': `${Math.round((((height - 0.86) / 0.14) * 37 * 16) % 16)}px` } as CSSProperties,
    'aria-label': book.title,
  }
  const face = spine ? (
    <img src={spine} alt="" draggable={false} />
  ) : (
    <span className={styles.plain}>
      <b>{book.title}</b>
    </span>
  )
  if (onClick) return <button type="button" {...shared} onClick={onClick}>{face}</button>
  return <Link {...shared} href={`/books/${book.id}`} prefetch={false}>{face}</Link>
}

/** 표지가 없거나 불러오지 못하면 제목을 적은 표지를 쓴다. */
export function Cover({ book }: { book: Shape }) {
  const [broken, setBroken] = useState<string | null>(null)
  if (book.cover && book.cover !== broken) {
    return (
      <img
        // 화면이 준비되기 전에 이미 실패했으면 onError 가 오지 않는다.
        ref={(image) => {
          if (image?.complete && !image.naturalWidth) setBroken(book.cover)
        }}
        src={book.cover}
        alt=""
        draggable={false}
        onError={() => setBroken(book.cover)}
      />
    )
  }
  return (
    <div className={styles.typeCover} style={bookStyle(book)}>
      <span>{book.title}</span>
      <small>{book.author}</small>
    </div>
  )
}

/** 가만히 있을 때 책이 돌아가 있는 각도 */
export const REST = 33
const PERSPECTIVE = 1500

export const pose = (x: number, y: number, scale: number, angle: number) =>
  `translate3d(${x}px,${y}px,0) scale(${scale}) perspective(${PERSPECTIVE}px) rotateX(0deg) rotateY(${angle}deg)`

/** 책을 90도 돌리면 책등이 앞으로 나오면서 커 보이는 만큼 */
export const spineZoom = (book: HTMLElement) => PERSPECTIVE / (PERSPECTIVE - book.offsetWidth / 2)

export function Book3D({ book, className = '', ref }: { book: Shape; className?: string; ref?: React.Ref<HTMLDivElement> }) {
  const { spine, thickness, coverRatio } = book.look
  const style = {
    ...bookStyle(book),
    '--cover-ratio': coverRatio,
    '--title-size': titleSize(book.title, Math.max(thickness, 0.045) * 0.52),
    transform: pose(0, 0, 1, REST),
  } as CSSProperties
  return (
    <div ref={ref} className={`${styles.book3d} ${className}`} style={style} aria-hidden="true">
      <div className={styles.front}>
        <Cover book={book} />
      </div>
      <div className={`${styles.spineFace} ${spine ? '' : styles.plain}`}>
        {spine ? <img src={spine} alt="" /> : <b>{book.title}</b>}
      </div>
      <div className={styles.sideFace} />
      <div className={styles.topFace} />
      <div className={styles.bottomFace} />
      <div className={styles.backFace} />
    </div>
  )
}

export function ScaleLine() {
  return (
    <>
      <u>0</u>
      <u>5</u>
      {[0, 1, 2, 3, 4, 5].map((mark) => (
        <i key={mark} style={{ left: `${mark * 20}%` }} />
      ))}
    </>
  )
}

/** 0점부터 5점까지의 줄 위에 별점 준 사람을 세운다. 같은 점수는 옆으로 벌리고 숫자는 한 번만 쓴다. */
export function RatingScale({ readings, selected, onSelect }: {
  readings: Reading[]
  selected?: string
  onSelect: (reading: Reading) => void
}) {
  const { memberOf } = useLibrary()
  const rated = readings.filter((reading) => reading.rating)
  const unrated = readings.filter((reading) => !reading.rating)
  return (
    <>
      {rated.length > 0 && (
        <div className={`${styles.scale} ${selected ? styles.dimOthers : ''}`}>
          <ScaleLine />
          {rated.map((reading) => {
            const same = rated.filter((other) => other.rating === reading.rating)
            const order = same.indexOf(reading)
            const offset = (order - (same.length - 1) / 2) * 30
            const member = memberOf(reading.memberId)
            return (
              <button
                key={reading.id}
                type="button"
                className={styles.pin}
                style={{ left: `calc(${reading.rating * 20}% + ${offset}px)` }}
                aria-pressed={selected ? reading.id === selected : undefined}
                aria-label={`${member?.name ?? '이름 없음'} ${reading.rating}점`}
                onClick={() => onSelect(reading)}
              >
                <Avatar member={member} />
                <span style={{ marginLeft: -offset, visibility: order ? 'hidden' : undefined }}>{reading.rating}</span>
              </button>
            )
          })}
        </div>
      )}
      {unrated.length > 0 && (
        <div className={styles.others}>
          {unrated.map((reading) => (
            <Avatar key={reading.id} member={memberOf(reading.memberId)} />
          ))}
          <span>
            {unrated.length < 4 && `${unrated.map((r) => memberOf(r.memberId)?.name ?? '이름 없음').join(', ')} `}
            별점 없음
          </span>
        </div>
      )}
    </>
  )
}
