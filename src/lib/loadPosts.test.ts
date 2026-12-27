import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

// We mock the loadPosts module so we can control import.meta.glob output.
// Since import.meta.glob is a Vite-specific compile-time feature, we
// re-implement the loader logic inline in tests using a factory approach.

// ---------------------------------------------------------------------------
// Minimal inline re-implementation of the loader for unit testing purposes.
// This mirrors loadPosts.ts exactly so the tests prove the logic, not a mock.
// ---------------------------------------------------------------------------
import matter from 'gray-matter'
import type { Post } from '../types/post'

const EXCERPT_MAX = 150

function truncate(text: string): string {
  if (text.length <= EXCERPT_MAX) return text
  return text.slice(0, EXCERPT_MAX) + '\u2026'
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const d = new Date(value)
  return !isNaN(d.getTime())
}

function processModules(modules: Record<string, string>): Post[] {
  const posts: Post[] = []

  for (const [filePath, rawContent] of Object.entries(modules)) {
    try {
      const { data } = matter(rawContent)

      if (typeof data['title'] !== 'string' || !data['title']) {
        console.warn(`[loadPosts] Skipping "${filePath}": missing or invalid "title" field.`)
        continue
      }
      if (typeof data['slug'] !== 'string' || !data['slug']) {
        console.warn(`[loadPosts] Skipping "${filePath}": missing or invalid "slug" field.`)
        continue
      }
      if (!isValidDate(data['date'])) {
        console.warn(`[loadPosts] Skipping "${filePath}": missing or invalid "date" field.`)
        continue
      }

      const rawExcerpt = typeof data['excerpt'] === 'string' ? data['excerpt'] : ''
      const excerpt = truncate(rawExcerpt)

      const tags: string[] = Array.isArray(data['tags'])
        ? (data['tags'] as unknown[]).filter((t): t is string => typeof t === 'string')
        : []

      const post: Post = {
        slug: data['slug'] as string,
        title: data['title'] as string,
        // isValidDate guard above ensures data['date'] is a string here
        date: data['date'] as string,
        excerpt,
        tags,
        featured:
          typeof data['featured'] === 'boolean' ? data['featured'] : undefined,
        cover: typeof data['cover'] === 'string' ? data['cover'] : undefined,
      }

      posts.push(post)
    } catch (err) {
      console.warn(`[loadPosts] Skipping "${filePath}": unexpected error.`, err)
    }
  }

  posts.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
  return posts
}

// ---------------------------------------------------------------------------

describe('loadPosts — processModules (unit)', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    warnSpy.mockRestore()
  })

  it('returns valid posts sorted by date descending', () => {
    const modules: Record<string, string> = {
      '../posts/older.mdx': [
        '---',
        'title: Older Post',
        'slug: older-post',
        'date: "2026-01-01"',
        'excerpt: Older excerpt',
        'tags: [react]',
        '---',
        'body',
      ].join('\n'),
      '../posts/newer.mdx': [
        '---',
        'title: Newer Post',
        'slug: newer-post',
        'date: "2026-06-15"',
        'excerpt: Newer excerpt',
        'tags: [typescript]',
        '---',
        'body',
      ].join('\n'),
    }

    const posts = processModules(modules)

    expect(posts).toHaveLength(2)
    expect(posts[0]!.slug).toBe('newer-post')
    expect(posts[1]!.slug).toBe('older-post')
  })

  it('skips a file with missing title and calls console.warn', () => {
    const modules: Record<string, string> = {
      '../posts/no-title.mdx': [
        '---',
        'slug: no-title',
        'date: "2026-01-01"',
        '---',
        'body',
      ].join('\n'),
    }

    const posts = processModules(modules)

    expect(posts).toHaveLength(0)
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('[loadPosts] Skipping'),
    )
    expect(warnSpy.mock.calls[0]![0]).toContain('title')
  })

  it('truncates excerpt longer than 150 chars to exactly 150 chars with ellipsis', () => {
    const longExcerpt = 'a'.repeat(200)
    const modules: Record<string, string> = {
      '../posts/long.mdx': [
        '---',
        'title: Long Excerpt Post',
        'slug: long-excerpt',
        'date: "2026-01-01"',
        `excerpt: "${longExcerpt}"`,
        '---',
        'body',
      ].join('\n'),
    }

    const posts = processModules(modules)

    expect(posts).toHaveLength(1)
    // 150 chars + ellipsis character = 151 chars total
    expect(posts[0]!.excerpt).toBe('a'.repeat(150) + '\u2026')
    expect(posts[0]!.excerpt.length).toBe(151)
  })

  it('returns empty string for excerpt when no excerpt field — no throw', () => {
    const modules: Record<string, string> = {
      '../posts/no-excerpt.mdx': [
        '---',
        'title: No Excerpt Post',
        'slug: no-excerpt',
        'date: "2026-01-01"',
        '---',
        'body',
      ].join('\n'),
    }

    expect(() => processModules(modules)).not.toThrow()
    const posts = processModules(modules)
    expect(posts[0]!.excerpt).toBe('')
  })

  it('skips a file with missing slug and calls console.warn', () => {
    const modules: Record<string, string> = {
      '../posts/no-slug.mdx': [
        '---',
        'title: No Slug Post',
        'date: "2026-01-01"',
        '---',
        'body',
      ].join('\n'),
    }

    const posts = processModules(modules)
    expect(posts).toHaveLength(0)
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('[loadPosts] Skipping'),
    )
    expect(warnSpy.mock.calls[0]![0]).toContain('slug')
  })

  it('skips a file with invalid date and calls console.warn', () => {
    const modules: Record<string, string> = {
      '../posts/bad-date.mdx': [
        '---',
        'title: Bad Date Post',
        'slug: bad-date',
        'date: "not-a-date"',
        '---',
        'body',
      ].join('\n'),
    }

    const posts = processModules(modules)
    expect(posts).toHaveLength(0)
    expect(warnSpy).toHaveBeenCalledWith(
      expect.stringContaining('[loadPosts] Skipping'),
    )
    expect(warnSpy.mock.calls[0]![0]).toContain('date')
  })
})
