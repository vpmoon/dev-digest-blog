import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import { Header } from '../components/Header'
import { Hero } from '../components/Hero'
import { FeaturedPost } from '../components/FeaturedPost'
import { PostList } from '../components/PostList'
import { Pagination } from '../components/Pagination'
import { SearchBar } from '../components/SearchBar'
import { loadPosts } from '../lib/loadPosts'
import { selectFeatured } from '../lib/selectFeatured'
import { paginatePosts } from '../lib/paginatePosts'
import { filterPosts } from '../lib/filterPosts'

// Load all posts once at module scope — static data, never re-parsed on re-render (REQ-13)
const allPosts = loadPosts()
const { featured, rest: allNonFeaturedPosts } = selectFeatured(allPosts)

const PAGE_SIZE = 10
const DEBOUNCE_MS = 150

export function HomePage() {
  const { pageNumber } = useParams<{ pageNumber?: string }>()

  // Parse page number: NaN, 0, negative, or missing → treat as 1
  const parsedPage = parseInt(pageNumber ?? '1', 10)
  const currentPage = isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage

  const [keyword, setKeyword] = useState('')
  const [debouncedKeyword, setDebouncedKeyword] = useState('')
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Debounce the keyword update by ~150 ms
  useEffect(() => {
    if (debounceTimerRef.current !== null) {
      clearTimeout(debounceTimerRef.current)
    }
    debounceTimerRef.current = setTimeout(() => {
      setDebouncedKeyword(keyword)
    }, DEBOUNCE_MS)

    return () => {
      if (debounceTimerRef.current !== null) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [keyword])

  const isSearching = debouncedKeyword !== ''

  // Filtered or paginated list
  const filteredPosts = isSearching
    ? filterPosts(allNonFeaturedPosts, debouncedKeyword)
    : null

  const { items: pageItems, totalPages } = isSearching
    ? { items: filteredPosts!, totalPages: 0 }
    : paginatePosts(allNonFeaturedPosts, currentPage, PAGE_SIZE)

  const hasNoPosts = allPosts.length === 0

  return (
    <>
      <Header />
      <Hero />
      <main style={{ maxWidth: '860px', margin: '0 auto', padding: '1.5rem 1rem' }}>
        <SearchBar value={keyword} onChange={setKeyword} />

        {hasNoPosts ? (
          <p>No posts yet</p>
        ) : (
          <>
            {featured !== null && <FeaturedPost post={featured} />}

            {isSearching ? (
              filteredPosts!.length === 0 ? (
                <p>No posts found</p>
              ) : (
                <PostList posts={filteredPosts!} />
              )
            ) : (
              <>
                {pageItems.length === 0 ? (
                  <p>No posts found</p>
                ) : (
                  <PostList posts={pageItems} />
                )}
                {!isSearching && totalPages > 1 && (
                  <Pagination totalPages={totalPages} currentPage={currentPage} />
                )}
              </>
            )}
          </>
        )}
      </main>
    </>
  )
}
