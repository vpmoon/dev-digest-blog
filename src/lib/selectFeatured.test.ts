import { describe, it, expect } from 'vitest'
import { selectFeatured } from './selectFeatured'
import type { Post } from '../types/post'

function makePost(overrides: Partial<Post> & Pick<Post, 'slug' | 'date'>): Post {
  return {
    title: `Post ${overrides.slug}`,
    excerpt: 'An excerpt.',
    tags: [],
    ...overrides,
  }
}

describe('selectFeatured', () => {
  it('returns featured: null when posts array is empty', () => {
    const result = selectFeatured([])
    expect(result.featured).toBeNull()
    expect(result.rest).toHaveLength(0)
  })

  it('returns the single post as featured when only one post exists', () => {
    const post = makePost({ slug: 'only', date: '2026-01-01' })
    const result = selectFeatured([post])
    expect(result.featured).toBe(post)
    expect(result.rest).toHaveLength(0)
  })

  it('selects the post with featured: true over a more recent non-featured post', () => {
    const older = makePost({ slug: 'older', date: '2026-01-01', featured: true })
    const newer = makePost({ slug: 'newer', date: '2026-06-01' })
    const result = selectFeatured([newer, older])
    expect(result.featured).toBe(older)
    expect(result.rest).toContain(newer)
    expect(result.rest).not.toContain(older)
  })

  it('selects the most recent post when no post has featured: true', () => {
    const a = makePost({ slug: 'a', date: '2026-03-01' })
    const b = makePost({ slug: 'b', date: '2026-01-01' })
    const c = makePost({ slug: 'c', date: '2025-12-01' })
    // sorted descending as loadPosts() would return them
    const result = selectFeatured([a, b, c])
    expect(result.featured).toBe(a)
    expect(result.rest).toHaveLength(2)
  })

  it('when multiple posts have featured: true, selects the most recent among them (EC-8)', () => {
    const older = makePost({ slug: 'older-featured', date: '2026-01-01', featured: true })
    const newer = makePost({ slug: 'newer-featured', date: '2026-06-15', featured: true })
    const unrelated = makePost({ slug: 'unrelated', date: '2026-07-01' })
    const result = selectFeatured([unrelated, newer, older])
    expect(result.featured).toBe(newer)
    expect(result.rest).toContain(older)
    expect(result.rest).toContain(unrelated)
  })

  it('rest does not include the selected featured post', () => {
    const featured = makePost({ slug: 'feat', date: '2026-01-01', featured: true })
    const a = makePost({ slug: 'a', date: '2025-11-01' })
    const b = makePost({ slug: 'b', date: '2025-10-01' })
    const result = selectFeatured([featured, a, b])
    expect(result.rest).not.toContain(featured)
    expect(result.rest).toHaveLength(2)
  })
})
