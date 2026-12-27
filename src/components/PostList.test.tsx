import { render, screen, within } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { PostList } from './PostList'
import type { Post } from '../types/post'

function makePost(slug: string, overrides: Partial<Post> = {}): Post {
  return {
    slug,
    title: `Title for ${slug}`,
    date: '2026-01-01',
    excerpt: `Excerpt for ${slug}`,
    tags: ['tag1', 'tag2'],
    ...overrides,
  }
}

describe('PostList', () => {
  it('renders exactly the number of items matching the posts prop length (AC-6)', () => {
    const posts = [makePost('a'), makePost('b'), makePost('c')]
    render(<PostList posts={posts} />)
    const list = screen.getByTestId('post-list')
    const items = within(list).getAllByRole('article')
    expect(items).toHaveLength(3)
  })

  it('each item shows title, date, excerpt, and tags from mock (AC-7)', () => {
    const posts = [makePost('my-post')]
    render(<PostList posts={posts} />)
    expect(screen.getByRole('heading', { name: /title for my-post/i })).toBeInTheDocument()
    expect(screen.getByText('2026-01-01')).toBeInTheDocument()
    expect(screen.getByText('Excerpt for my-post')).toBeInTheDocument()
    expect(screen.getByText('tag1')).toBeInTheDocument()
    expect(screen.getByText('tag2')).toBeInTheDocument()
  })

  it('each title anchor href equals /posts/<slug> (AC-8)', () => {
    const posts = [makePost('my-slug')]
    render(<PostList posts={posts} />)
    const link = screen.getByRole('link', { name: /title for my-slug/i })
    expect(link).toHaveAttribute('href', '/posts/my-slug')
  })

  it('no crash and tags section absent when tags is [] (EC-5)', () => {
    const posts = [makePost('no-tags', { tags: [] })]
    expect(() => render(<PostList posts={posts} />)).not.toThrow()
    expect(screen.queryByRole('list', { name: /tags/i })).not.toBeInTheDocument()
  })

  it('no crash and excerpt element absent when excerpt is empty string (EC-3)', () => {
    const posts = [makePost('no-excerpt', { excerpt: '' })]
    expect(() => render(<PostList posts={posts} />)).not.toThrow()
    expect(screen.queryByText('Excerpt for no-excerpt')).not.toBeInTheDocument()
  })

  it('renders an empty list with no items when posts is empty', () => {
    render(<PostList posts={[]} />)
    const list = screen.getByTestId('post-list')
    expect(within(list).queryAllByRole('article')).toHaveLength(0)
  })
})
