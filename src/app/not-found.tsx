import Link from 'next/link'
import { SiteHeader } from '@/components/library/site-header'
import styles from '@/components/library/library.module.css'

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <div className={`${styles.wrap} ${styles.page}`}>
        <h1>없는 화면이에요</h1>
        <p>
          <Link href="/" className={styles.textButton}>
            책장으로
          </Link>
        </p>
      </div>
      <div className={styles.foot} />
    </>
  )
}
