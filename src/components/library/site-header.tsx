'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useLibrary } from './library-provider'
import styles from './library.module.css'

const NAV = [
  { href: '/', label: '책장', section: '/books' },
  { href: '/meetings', label: '모임', section: '/meetings' },
  { href: '/members', label: '멤버', section: '/members' },
  { href: '/gallery', label: '사진', section: '/gallery' },
]

function NavLinks() {
  const pathname = usePathname()
  return NAV.map(({ href, label, section }) => (
    <Link
      key={href}
      href={href}
      aria-current={pathname === href || pathname.startsWith(section) ? 'page' : undefined}
    >
      {label}
    </Link>
  ))
}

export function SiteHeader({ onFind }: { onFind?: () => void }) {
  const { library } = useLibrary()
  return (
    <header className={styles.header}>
      <Link href="/" className={styles.brand}>
        <img src="/archimedes.webp" alt="" />
        아고나락
      </Link>
      <nav aria-label="메뉴">
        <NavLinks />
      </nav>
      {onFind ? (
        <button type="button" className={styles.find} onClick={onFind}>
          찾기
        </button>
      ) : (
        <Link href="/#find" className={styles.find}>
          찾기
        </Link>
      )}
      <span className={styles.days}>D+{library.days}</span>
    </header>
  )
}

export function TabBar() {
  return (
    <nav className={styles.tabs} aria-label="아래 메뉴">
      <NavLinks />
    </nav>
  )
}
