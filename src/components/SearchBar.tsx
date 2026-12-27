import styles from './SearchBar.module.css'

interface SearchBarProps {
  value: string
  onChange: (value: string) => void
}

export function SearchBar({ value, onChange }: SearchBarProps) {
  return (
    <div className={styles.wrapper}>
      <label className={styles.label} htmlFor="search-input">Search posts</label>
      <input
        id="search-input"
        className={styles.input}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        data-testid="search-input"
        placeholder="Search…"
      />
    </div>
  )
}
