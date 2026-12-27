import styles from './Header.module.css'

export function Header() {
  return (
    <header className={styles.header} data-testid="site-header">
      <div className={styles.inner}>
        <span className={styles.siteTitle}>DevDigest</span>
      </div>
    </header>
  )
}
