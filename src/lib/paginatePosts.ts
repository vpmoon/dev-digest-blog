import type { Post } from '../types/post'

/**
 * Paginates a list of posts.
 * - `page` is 1-based; values < 1 are treated as 1.
 * - When `page > totalPages`, returns `{ items: [], totalPages, currentPage: page }`.
 */
export function paginatePosts(
  posts: Post[],
  page: number,
  pageSize: number,
): {
  items: Post[]
  totalPages: number
  currentPage: number
} {
  const totalPages = Math.ceil(posts.length / pageSize)
  const currentPage = Math.max(1, page)

  if (posts.length === 0 || currentPage > totalPages) {
    return { items: [], totalPages: Math.max(0, totalPages), currentPage }
  }

  const startIndex = (currentPage - 1) * pageSize
  const items = posts.slice(startIndex, startIndex + pageSize)

  return { items, totalPages, currentPage }
}
