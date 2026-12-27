import { describe, it, expect } from 'vitest'
import { filterPosts } from './filterPosts'
import type { Post } from '../types/post'

function makePost(overrides: Partial<Post> & Pick<Post, 'slug'>): Post {
  return {
    title: 'Default Title',
    date: '2026-01-01',
    excerpt: 'Default excerpt.',
    tags: [],
    ...overrides,
  }
}

describe('filterPosts', () => {
  it('filters by title match (case-insensitive) (AC-13)', () => {
    const posts = [
      makePost({ slug: 'ts', title: 'TypeScript Tips' }),
      makePost({ slug: 'react', title: 'React Patterns' }),
    ]
    const result = filterPosts(posts, 'typescript')
    expect(result).toHaveLength(1)
    expect(result[0]!.slug).toBe('ts')
  })

  it('filters by tag match', () => {
    const posts = [
      makePost({ slug: 'ts', title: 'Post A', tags: ['typescript', 'react'] }),
      makePost({ slug: 'go', title: 'Post B', tags: ['golang'] }),
    ]
    const result = filterPosts(posts, 'golang')
    expect(result).toHaveLength(1)
    expect(result[0]!.slug).toBe('go')
  })

  it('filters by excerpt match', () => {
    const posts = [
      makePost({ slug: 'a', excerpt: 'All about hooks in React.' }),
      makePost({ slug: 'b', excerpt: 'Understanding closures.' }),
    ]
    const result = filterPosts(posts, 'hooks')
    expect(result).toHaveLength(1)
    expect(result[0]!.slug).toBe('a')
  })

  it('does NOT throw on regex special characters in keyword (EC-6)', () => {
    const posts = [makePost({ slug: 'a', title: 'Some post' })]
    expect(() => filterPosts(posts, '(')).not.toThrow()
    expect(() => filterPosts(posts, '.')).not.toThrow()
    expect(() => filterPosts(posts, '*')).not.toThrow()
    expect(() => filterPosts(posts, '[test]')).not.toThrow()
    expect(() => filterPosts(posts, '(?:group)')).not.toThrow()
  })

  it('returns all posts when keyword is empty string', () => {
    const posts = [makePost({ slug: 'a' }), makePost({ slug: 'b' })]
    const result = filterPosts(posts, '')
    expect(result).toHaveLength(2)
  })

  it('returns empty array when no post matches (AC-14)', () => {
    const posts = [makePost({ slug: 'a', title: 'React Patterns' })]
    const result = filterPosts(posts, 'golang')
    expect(result).toHaveLength(0)
  })

  it('is case-insensitive — matches uppercase keyword against lowercase content', () => {
    const posts = [makePost({ slug: 'a', title: 'react tutorial' })]
    const result = filterPosts(posts, 'REACT')
    expect(result).toHaveLength(1)
  })
})
