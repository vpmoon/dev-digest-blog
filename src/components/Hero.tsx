import styles from './Hero.module.css'

export function Hero() {
  return (
    <section className={styles.hero} data-testid="hero-section">
      <div className={styles.inner}>
        <h2 className={styles.tagline}>Stay sharp.</h2>
        <p className={styles.description}>Your daily digest of developer news.</p>
      </div>
    </section>
  )
}
