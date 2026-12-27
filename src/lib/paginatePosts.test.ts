import { describe, it, expect } from 'vitest'
import { paginatePosts } from './paginatePosts'
import type { Post } from '../types/post'

function makePosts(count: number): Post[] {
  return Array.from({ length: count }, (_, i) => ({
    slug: `post-${i + 1}`,
    title: `Post ${i + 1}`,
    date: `2026-01-${String(i + 1).padStart(2, '0')}`,
    excerpt: `Excerpt ${i + 1}`,
    tags: [],
  }))
}

describe('paginatePosts', () => {
  it('returns first 10 items on page 1 from 25 posts (AC-9)', () => {
    const posts = makePosts(25)
    const result = paginatePosts(posts, 1, 10)
    expect(result.items).toHaveLength(10)
    expect(result.items[0]!.slug).toBe('post-1')
    expect(result.totalPages).toBe(3)
    expect(result.currentPage).toBe(1)
  })

  it('returns 5 items on page 3 from 25 posts (AC-10)', () => {
    const posts = makePosts(25)
    const result = paginatePosts(posts, 3, 10)
    expect(result.items).toHaveLength(5)
    expect(result.items[0]!.slug).toBe('post-21')
    expect(result.totalPages).toBe(3)
    expect(result.currentPage).toBe(3)
  })

  it('returns empty items for out-of-range page and correct totalPages (AC-11)', () => {
    const posts = makePosts(25)
    const result = paginatePosts(posts, 999, 10)
    expect(result.items).toHaveLength(0)
    expect(result.totalPages).toBe(3)
    expect(result.currentPage).toBe(999)
  })

  it('treats page < 1 as page 1', () => {
    const posts = makePosts(10)
    const result = paginatePosts(posts, 0, 10)
    expect(result.items).toHaveLength(10)
    expect(result.currentPage).toBe(1)
  })

  it('handles empty posts array', () => {
    const result = paginatePosts([], 1, 10)
    expect(result.items).toHaveLength(0)
    expect(result.totalPages).toBe(0)
  })

  it('returns all items on page 1 when count exactly equals pageSize', () => {
    const posts = makePosts(10)
    const result = paginatePosts(posts, 1, 10)
    expect(result.items).toHaveLength(10)
    expect(result.totalPages).toBe(1)
  })
})
