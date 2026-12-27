import type { Post } from '../types/post'

/**
 * Filters posts by a keyword using plain string matching.
 * - Case-insensitive match across title, excerpt, and each tag.
 * - Uses String.prototype.includes — NEVER constructs a RegExp from user input
 *   to avoid ReDoS (REQ-15 / EC-6).
 * - Empty keyword returns all posts.
 */
export function filterPosts(posts: Post[], keyword: string): Post[] {
  if (keyword === '') return posts

  const lower = keyword.toLowerCase()

  return posts.filter((post) => {
    if (post.title.toLowerCase().includes(lower)) return true
    if (post.excerpt.toLowerCase().includes(lower)) return true
    if (post.tags.some((tag) => tag.toLowerCase().includes(lower))) return true
    return false
  })
}
