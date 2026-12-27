/**
 * HomePage integration tests.
 *
 * Strategy: loadPosts() runs at module scope in HomePage.tsx. To control
 * the data it returns per test, we use vi.resetModules() + dynamic import()
 * in each test, combined with vi.mock() for the loadPosts module.
 *
 * The vi.mock factory reads from `mockPostsStore` which is updated per test
 * via `setMockPosts()` before the dynamic import.
 *
 * Debounce timing: vi.useFakeTimers() + vi.advanceTimersByTime() per plan S14.
 */
import { render, screen, within, act, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import type { Post } from '../types/post'
import type { FC } from 'react'

// ---------------------------------------------------------------------------
// Shared mock store — vi.mock factory closes over this variable
// ---------------------------------------------------------------------------
let mockPostsStore: Post[] = []

vi.mock('../lib/loadPosts', () => ({
  loadPosts: () => mockPostsStore,
}))

function setMockPosts(posts: Post[]) {
  mockPostsStore = posts
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------
function makePost(overrides: Partial<Post> & Pick<Post, 'slug' | 'date'>): Post {
  return {
    title: `Post ${overrides.slug}`,
    excerpt: `Excerpt for ${overrides.slug}`,
    tags: [],
    ...overrides,
  }
}

function makePosts(count: number): Post[] {
  // sorted descending by date (newest first)
  return Array.from({ length: count }, (_, i) => ({
    slug: `post-${i + 1}`,
    title: `Post ${i + 1}`,
    date: `2026-${String(Math.floor(i / 28) + 1).padStart(2, '0')}-${String((i % 28) + 1).padStart(2, '0')}`,
    excerpt: `Excerpt for post-${i + 1}`,
    tags: ['react'],
  }))
}

// Dynamically imports HomePage after resetModules so module-scope code
// re-executes with the updated mockPostsStore
async function loadHomePageFresh(): Promise<FC> {
  vi.resetModules()
  const mod = await import('../pages/HomePage')
  return mod.HomePage
}

function renderAt(HomePage: FC, path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/page/:pageNumber" element={<HomePage />} />
      </Routes>
    </MemoryRouter>,
  )
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------
describe('HomePage', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('15 posts (none featured): at "/" renders 10 list items and 1 featured post (AC-6)', async () => {
    setMockPosts(makePosts(15))
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/')
    expect(screen.getByTestId('featured-post')).toBeInTheDocument()
    // 15 posts - 1 featured = 14 non-featured; page 1 = 10
    const list = screen.getByTestId('post-list')
    expect(within(list).getAllByRole('article')).toHaveLength(10)
  })

  it('at /page/2 with 25 posts: shows 10 items on page 2, pagination active on page 2 (AC-10)', async () => {
    setMockPosts(makePosts(25))
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/page/2')
    // 25 - 1 featured = 24 non-featured; page 2 of 10 = 10 items
    const list = screen.getByTestId('post-list')
    expect(within(list).getAllByRole('article')).toHaveLength(10)
    const nav = screen.getByTestId('pagination')
    const page2Link = within(nav).getByRole('link', { name: '2' })
    expect(page2Link).toHaveAttribute('aria-current', 'page')
  })

  it('at /page/999 with 5 posts: "No posts found" rendered (AC-11)', async () => {
    setMockPosts(makePosts(5))
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/page/999')
    expect(screen.getByText('No posts found')).toBeInTheDocument()
  })

  it('empty posts array: "No posts yet" rendered, no JS error (AC-18, REQ-12)', async () => {
    setMockPosts([])
    const HomePage = await loadHomePageFresh()
    expect(() => renderAt(HomePage, '/')).not.toThrow()
    expect(screen.getByText('No posts yet')).toBeInTheDocument()
  })

  it('type "typescript" into search: matching post visible, pagination hidden (AC-13, AC-15)', async () => {
    const posts = [
      makePost({ slug: 'ts-post', date: '2026-05-01', title: 'TypeScript Tips', excerpt: 'About typescript', tags: [] }),
      makePost({ slug: 'react-post', date: '2026-04-01', title: 'React Patterns', excerpt: 'About react', tags: [] }),
      // Add enough posts to show pagination (needs >10 non-featured)
      ...Array.from({ length: 12 }, (_, i) =>
        makePost({ slug: `extra-${i}`, date: `2026-01-${String(i + 1).padStart(2, '0')}`, title: `Extra ${i}`, excerpt: `Generic excerpt ${i}`, tags: [] }),
      ),
    ]
    setMockPosts(posts)
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/')

    // Use fireEvent.change to set the search input value directly, then
    // advance fake timers to trigger the debounce (per plan S14 guidance)
    vi.useFakeTimers()
    const input = screen.getByLabelText('Search posts')
    act(() => {
      fireEvent.change(input, { target: { value: 'typescript' } })
      vi.advanceTimersByTime(200)
    })

    expect(screen.getByText('TypeScript Tips')).toBeInTheDocument()
    expect(screen.queryByTestId('pagination')).not.toBeInTheDocument()
  })

  it('non-matching keyword: "No posts found" rendered (AC-14)', async () => {
    setMockPosts([makePost({ slug: 'react-post', date: '2026-01-01', title: 'React Post', excerpt: 'react excerpt', tags: [] })])
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/')

    vi.useFakeTimers()
    const input = screen.getByLabelText('Search posts')
    act(() => {
      fireEvent.change(input, { target: { value: 'golang' } })
      vi.advanceTimersByTime(200)
    })

    expect(screen.getByText('No posts found')).toBeInTheDocument()
  })

  it('posts with featured: true — correct post appears in featured slot (AC-3)', async () => {
    const posts = [
      makePost({ slug: 'regular', date: '2026-06-01', title: 'Regular Post' }),
      makePost({ slug: 'featured-post', date: '2026-01-01', title: 'The Featured One', featured: true }),
    ]
    setMockPosts(posts)
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/')
    const featuredCard = screen.getByTestId('featured-post')
    expect(within(featuredCard).getByRole('heading', { level: 2 })).toHaveTextContent('The Featured One')
  })

  it('multiple featured: true — most recent is featured (EC-8)', async () => {
    const posts = [
      makePost({ slug: 'old-feat', date: '2026-01-01', title: 'Old Featured', featured: true }),
      makePost({ slug: 'new-feat', date: '2026-06-15', title: 'New Featured', featured: true }),
      makePost({ slug: 'regular', date: '2026-05-01', title: 'Regular' }),
    ]
    setMockPosts(posts)
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/')
    const featuredCard = screen.getByTestId('featured-post')
    expect(within(featuredCard).getByRole('heading', { level: 2 })).toHaveTextContent('New Featured')
  })

  it('regex special chars in search input: no thrown error (EC-6)', async () => {
    setMockPosts([makePost({ slug: 'a', date: '2026-01-01', title: 'A Post', excerpt: 'some content', tags: [] })])
    const HomePage = await loadHomePageFresh()
    renderAt(HomePage, '/')

    vi.useFakeTimers()
    const input = screen.getByLabelText('Search posts')

    // Use fireEvent.change to set regex special chars directly (userEvent.type treats
    // "[" as a key descriptor, so fireEvent is the correct tool here)
    expect(() => {
      act(() => {
        fireEvent.change(input, { target: { value: '(.*[' } })
        vi.advanceTimersByTime(200)
      })
    }).not.toThrow()

    // Should show "No posts found" (no match for the regex chars)
    expect(screen.getByText('No posts found')).toBeInTheDocument()
  })
})
