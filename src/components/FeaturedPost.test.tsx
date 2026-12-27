import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { FeaturedPost } from './FeaturedPost'
import type { Post } from '../types/post'

const mockPost: Post = {
  slug: 'hello-world',
  title: 'Hello World',
  date: '2026-12-01',
  excerpt: 'An introduction to our blog.',
  tags: ['typescript', 'react'],
  featured: true,
}

describe('FeaturedPost', () => {
  it('renders with data-testid="featured-post" (AC-4)', () => {
    render(<FeaturedPost post={mockPost} />)
    expect(screen.getByTestId('featured-post')).toBeInTheDocument()
  })

  it('title anchor href equals /posts/<slug> (AC-5)', () => {
    render(<FeaturedPost post={mockPost} />)
    const titleLink = screen.getByRole('heading', { level: 2 }).querySelector('a')
    expect(titleLink).toHaveAttribute('href', '/posts/hello-world')
  })

  it('displays title, date, excerpt, and at least one tag (AC-4)', () => {
    render(<FeaturedPost post={mockPost} />)
    expect(screen.getByRole('heading', { level: 2 })).toHaveTextContent('Hello World')
    expect(screen.getByText('2026-12-01')).toBeInTheDocument()
    expect(screen.getByText('An introduction to our blog.')).toBeInTheDocument()
    expect(screen.getByText('typescript')).toBeInTheDocument()
  })

  it('does NOT render an <img> element when cover is undefined (EC-4)', () => {
    const postWithoutCover: Post = { ...mockPost, cover: undefined }
    render(<FeaturedPost post={postWithoutCover} />)
    expect(screen.queryByRole('img')).not.toBeInTheDocument()
  })

  it('renders an <img> when cover is provided', () => {
    const postWithCover: Post = { ...mockPost, cover: '/images/cover.jpg' }
    render(<FeaturedPost post={postWithCover} />)
    expect(screen.getByRole('img')).toHaveAttribute('src', '/images/cover.jpg')
  })

  it('no crash and no tags list when tags is [] (EC-5)', () => {
    const postNoTags: Post = { ...mockPost, tags: [] }
    expect(() => render(<FeaturedPost post={postNoTags} />)).not.toThrow()
    expect(screen.queryByRole('list')).not.toBeInTheDocument()
  })
})
