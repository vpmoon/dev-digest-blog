import styles from './Pagination.module.css'

interface PaginationProps {
  totalPages: number
  currentPage: number
}

export function Pagination({ totalPages, currentPage }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav className={styles.nav} data-testid="pagination" aria-label="Page navigation">
      {Array.from({ length: totalPages }, (_, i) => {
        const page = i + 1
        // Page 1 canonical URL is "/" (EC-7)
        const href = page === 1 ? '/' : `/page/${page}`
        return (
          <a
            key={page}
            href={href}
            className={styles.link}
            aria-current={page === currentPage ? 'page' : undefined}
          >
            {page}
          </a>
        )
      })}
    </nav>
  )
}
