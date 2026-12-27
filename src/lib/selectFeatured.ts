import type { Post } from '../types/post'

/**
 * Selects the featured post from a list.
 * - Posts with `featured: true` take priority; when multiple exist, the most
 *   recent by date is chosen.
 * - Falls back to the most recent post overall when no post has `featured: true`.
 * - Returns the remaining posts (excluding the featured one) as `rest`.
 * - Pure function — no side effects.
 */
export function selectFeatured(posts: Post[]): {
  featured: Post | null
  rest: Post[]
} {
  if (posts.length === 0) {
    return { featured: null, rest: [] }
  }

  const flagged = posts.filter((p) => p.featured === true)

  let featured: Post

  if (flagged.length > 0) {
    // Pick the most recent among flagged posts
    featured = flagged.reduce((best, current) => {
      return new Date(current.date).getTime() > new Date(best.date).getTime()
        ? current
        : best
    })
  } else {
    // Fall back to the most recent post overall
    // Posts are assumed to arrive sorted by date descending from loadPosts()
    featured = posts[0]!
  }

  const rest = posts.filter((p) => p !== featured)

  return { featured, rest }
}
