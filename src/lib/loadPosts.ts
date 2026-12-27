/// <reference types="vite/client" />
import matter from 'gray-matter'
import type { Post } from '../types/post'

const EXCERPT_MAX_LENGTH = 150

function truncateExcerpt(text: string): string {
  if (text.length <= EXCERPT_MAX_LENGTH) return text
  return text.slice(0, EXCERPT_MAX_LENGTH) + '\u2026'
}

function isValidDateString(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const d = new Date(value)
  return !isNaN(d.getTime())
}

/**
 * Loads all posts from src/posts/**\/*.{md,mdx} at build time via Vite's
 * import.meta.glob. Invalid files are skipped with a console.warn.
 * Returns Post[] sorted by date descending.
 */
export function loadPosts(): Post[] {
  // import.meta.glob with query: '?raw' gives us the raw file content as strings
  const modules = import.meta.glob('../posts/**/*.{md,mdx}', {
    eager: true,
    query: '?raw',
    import: 'default',
  }) as Record<string, string>

  const posts: Post[] = []

  for (const [filePath, rawContent] of Object.entries(modules)) {
    try {
      const { data } = matter(rawContent)

      // Validate required fields
      if (typeof data['title'] !== 'string' || !data['title']) {
        console.warn(`[loadPosts] Skipping "${filePath}": missing or invalid "title" field.`)
        continue
      }
      if (typeof data['slug'] !== 'string' || !data['slug']) {
        console.warn(`[loadPosts] Skipping "${filePath}": missing or invalid "slug" field.`)
        continue
      }
      if (!isValidDateString(data['date'])) {
        console.warn(`[loadPosts] Skipping "${filePath}": missing or invalid "date" field.`)
        continue
      }

      const rawExcerpt = typeof data['excerpt'] === 'string' ? data['excerpt'] : ''
      const excerpt = truncateExcerpt(rawExcerpt)

      const tags: string[] = Array.isArray(data['tags'])
        ? (data['tags'] as unknown[]).filter((t): t is string => typeof t === 'string')
        : []

      const post: Post = {
        slug: data['slug'] as string,
        title: data['title'] as string,
        // isValidDateString guard above ensures data['date'] is a string here
        date: data['date'] as string,
        excerpt,
        tags,
        featured: typeof data['featured'] === 'boolean' ? data['featured'] : undefined,
        cover: typeof data['cover'] === 'string' ? data['cover'] : undefined,
      }

      posts.push(post)
    } catch (err) {
      console.warn(`[loadPosts] Skipping "${filePath}": unexpected error.`, err)
    }
  }

  // Sort by date descending
  posts.sort((a, b) => {
    const da = new Date(a.date).getTime()
    const db = new Date(b.date).getTime()
    return db - da
  })

  return posts
}
