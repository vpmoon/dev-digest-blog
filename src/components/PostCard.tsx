import type { Post } from '../types/post'
import styles from './PostCard.module.css'

interface PostCardProps {
  post: Post
}

export function PostCard({ post }: PostCardProps) {
  return (
    <article className={styles.card}>
      <h3 className={styles.title}>
        <a href={`/posts/${post.slug}`}>{post.title}</a>
      </h3>
      <time className={styles.meta} dateTime={post.date}>{post.date}</time>
      {post.excerpt && <p className={styles.excerpt}>{post.excerpt}</p>}
      {post.tags.length > 0 && (
        <ul className={styles.tags} aria-label="Tags">
          {post.tags.map((tag) => (
            <li className={styles.tag} key={tag}>{tag}</li>
          ))}
        </ul>
      )}
    </article>
  )
}
