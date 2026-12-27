import type { Post } from '../types/post'
import styles from './FeaturedPost.module.css'

interface FeaturedPostProps {
  post: Post
}

export function FeaturedPost({ post }: FeaturedPostProps) {
  const href = `/posts/${post.slug}`
  return (
    <article className={styles.card} data-testid="featured-post">
      {post.cover && (
        <img className={styles.cover} src={post.cover} alt={post.title} />
      )}
      <h2 className={styles.title}>
        <a href={href}>{post.title}</a>
      </h2>
      <time className={styles.meta} dateTime={post.date}>{post.date}</time>
      {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
      {post.tags.length > 0 && (
        <ul className={styles.tags} aria-label="Tags">
          {post.tags.map((tag) => (
            <li className={styles.tag} key={tag}>{tag}</li>
          ))}
        </ul>
      )}
      <a className={styles.readMore} href={href} aria-label={`Read more about ${post.title}`}>Read more</a>
    </article>
  )
}
