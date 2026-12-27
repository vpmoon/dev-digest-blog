# Blog Homepage

Spec: `docs/specs/homepage/SPEC-blog-homepage-2026-12-27-1447.md`  
Status: approved  
Execution mode: single-agent

---

## Goal

Deliver a browsable, searchable static homepage for DevDigest — a React + Vite + TypeScript SPA served from MDX files in `src/posts/`. The repo is currently empty (no scaffold), so setup is included. The homepage surfaces a featured post, a paginated post list, client-side search, and URL-driven pagination. Post detail pages and all backend concerns are out of scope.

---

## Non-goals

- Post detail page content or layout.
- Author profile pages and tag index pages.
- Navigation links in the header beyond the site title.
- CMS, backend API, or any runtime server-side data fetching.
- Authentication, analytics, light/dark theme toggle.
- SEO/Open Graph meta tags.
- Cover image fallback (card adapts layout when no image — EC-4).

---

## Requirements

- REQ-1: The homepage renders a `<header>` element containing the text "DevDigest" on every page (including paginated pages).
- REQ-2: The homepage renders a hero section below the header with a tagline and a site description paragraph.
- REQ-3: When at least one post exists, a visually distinct featured card is rendered above the post list, selecting the post with `featured: true` in frontmatter; when no post has `featured: true`, the most recent post by date is used instead; when multiple posts have `featured: true`, the most recent among them is chosen.
- REQ-4: The featured card displays title, date, excerpt, and tags, includes `data-testid="featured-post"`, and links both the title and card body to `/posts/<slug>`.
- REQ-5: The post list shows at most 10 items per page, excludes the featured post, and is ordered by date descending.
- REQ-6: Each post list item displays title (linked to `/posts/<slug>`), publication date, excerpt truncated to ≤150 characters, and all tags.
- REQ-7: When the total non-featured post count exceeds 10, pagination controls render links to `/page/<n>`; the active page has `aria-current="page"`.
- REQ-8: Navigating to `/page/<n>` renders the correct slice; navigating to an out-of-range page renders "No posts found".
- REQ-9: A search input with an accessible label filters the post list in real time (case-insensitive match across title, excerpt, tags); when active, pagination is hidden and all matches across all pages are shown.
- REQ-10: Clearing the search input restores the paginated view.
- REQ-11: When no posts match the search, "No posts found" is displayed.
- REQ-12: When `src/posts/` is empty or no valid frontmatter files exist, the hero section renders and a "No posts yet" message is shown without throwing.
- REQ-13: All post data is derived exclusively from static MDX/MD files at build time; no runtime HTTP requests are made for post content.
- REQ-14: A missing or malformed required frontmatter field (`title`, `date`, `slug`) in any single post skips that post and emits a build-time warning without crashing.
- REQ-15: The search keyword is treated as a plain literal string; regex special characters are escaped or `String.prototype.includes` is used to avoid runtime errors.

---

## Contracts

### `src/types/post.ts` (new file — shared shape used by all components)

```ts
export interface Post {
  slug: string;
  title: string;
  date: string;         // ISO 8601 date string, e.g. "2026-12-27"
  excerpt: string;      // already truncated to ≤150 chars by the loader
  tags: string[];
  featured?: boolean;
  cover?: string;       // relative path or URL; optional
}
```

### `src/lib/loadPosts.ts` — return shape

```ts
// Returns Post[] sorted by date descending; invalid files are skipped with console.warn.
export function loadPosts(): Post[]
```

### `src/lib/selectFeatured.ts` — return shape

```ts
// Pure function — no side effects.
export function selectFeatured(posts: Post[]): {
  featured: Post | null;
  rest: Post[];
}
```

### `src/lib/paginatePosts.ts` — return shape

```ts
export function paginatePosts(posts: Post[], page: number, pageSize: number): {
  items: Post[];
  totalPages: number;
  currentPage: number;
}
```

### `src/lib/filterPosts.ts` — return shape

```ts
// Uses String.prototype.includes after toLowerCase on both sides.
// Never constructs a RegExp from user input.
export function filterPosts(posts: Post[], keyword: string): Post[]
```

---

## Implementation steps

Strict-mode reminder: if a step contradicts a loaded skill, STOP and report — do not silently pick one.

---

### S1 — Scaffold: Vite + React + TypeScript project

- **Requirement:** REQ-13 (static-only build pipeline is the foundation for all data loading)
- **Depends on:** None
- **File(s):**
  - `package.json`
  - `vite.config.ts`
  - `tsconfig.json`
  - `tsconfig.node.json`
  - `index.html`
  - `src/main.tsx`
  - `src/App.tsx` (placeholder, replaced in S6)
  - `.gitignore` (update to add `node_modules`, `dist`)
- **Change:** Run `npm create vite@latest . -- --template react-ts` (or reproduce its output by hand) to establish the standard Vite + React + TypeScript scaffold. Confirm `"strict": true` in `tsconfig.json`. Do not add any post-loading logic yet.
- **Skills:** `engineering-paved-path:typescript-expert`
- **Tests:** None at this step — the scaffold has no behavior yet.
- **Acceptance:** `npm run build` exits 0 and produces a `dist/index.html`. `npm run typecheck` (or `tsc --noEmit`) is clean.
- **Red-flag check:** `tsconfig.json` must NOT have `"strict": false` or be missing the `strict` flag entirely.

---

### S2 — Install runtime and dev dependencies

- **Requirement:** REQ-13, REQ-5 (React Router required for `/page/:n` routing)
- **Depends on:** S1
- **File(s):** `package.json`
- **Change:** Add exactly the following dependencies (versions as of plan date — pin or use `^` per project convention):
  - **Runtime:** `react-router-dom` (v6+), `gray-matter`
  - **Dev:** `@mdx-js/rollup` (or `vite-plugin-mdx`), `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `vitest`, `@vitejs/plugin-react`, `jsdom`
  - No additional UI or search libraries; keep the bundle minimal per NFR-1.
- **Skills:** `engineering-paved-path:react-best-practices`
- **Tests:** None.
- **Acceptance:** `npm install` exits 0, `package.json` lists all named packages, `npm run build` still exits 0.
- **Red-flag check:** Fuse.js or any other fuzzy-search library must NOT be installed (spec recommends plain `includes`; fuzzy matching is explicitly deferred).

---

### S3 — Configure Vite for MDX and Vitest

- **Requirement:** REQ-13
- **Depends on:** S2
- **File(s):**
  - `vite.config.ts`
  - `src/setupTests.ts` (new — imports `@testing-library/jest-dom`)
- **Change:** Add `@mdx-js/rollup` (or equivalent) to the Vite plugins array with `remarkFrontmatter` and `rehypeStringify` plugins so `.mdx` files in `src/posts/` are importable. Add Vitest configuration (`test.environment: 'jsdom'`, `test.setupFiles: ['./src/setupTests.ts']`). Add a `typecheck` script (`tsc --noEmit`) and a `test` script (`vitest run`) to `package.json`.
- **Skills:** `engineering-paved-path:typescript-expert`
- **Tests:** `src/setupTests.test.ts` — a trivial smoke test: `expect(1 + 1).toBe(2)` — just to confirm Vitest runs.
- **Acceptance:** `npm test` runs and the smoke test passes. `npm run typecheck` is clean.
- **Red-flag check:** The Vitest environment must NOT be `'node'` — JSDOM is required for React component tests.

---

### S4 — Define the `Post` type and post-loader utility

- **Requirement:** REQ-13, REQ-14
- **Depends on:** S3
- **File(s):**
  - `src/types/post.ts` (new)
  - `src/lib/loadPosts.ts` (new)
- **Change:** Create the `Post` interface exactly as defined in `## Contracts`. Implement `loadPosts()` using `import.meta.glob('../posts/**/*.{md,mdx}', { eager: true })` combined with `gray-matter` parsing. Required fields are `title`, `date`, `slug`. Any file missing a required field or with an unparseable `date` must be skipped and `console.warn` must be called with the file path and reason. Truncate `excerpt` to 150 characters in this layer (append `…` if truncated). Sort the result by `date` descending before returning.
- **Skills:** `engineering-paved-path:typescript-expert`, `engineering-paved-path:security`
- **Tests:** `src/lib/loadPosts.test.ts` — unit test using mocked `import.meta.glob` output:
  - Assert valid posts are returned sorted by date descending.
  - Assert a file with a missing `title` is skipped and `console.warn` is called.
  - Assert `excerpt` longer than 150 chars is truncated to exactly 150 chars with `…` appended.
  - Assert a post with no `excerpt` field returns an empty string without throwing.
- **Acceptance:** All `loadPosts.test.ts` assertions pass. `npm run typecheck` is clean.
- **Red-flag check:** `loadPosts()` must NOT throw when any single file has bad frontmatter — the loop must catch per-file errors, not let them propagate.

---

### S5 — Implement pure logic utilities (`selectFeatured`, `paginatePosts`, `filterPosts`)

- **Requirement:** REQ-3, REQ-5, REQ-7, REQ-8, REQ-9, REQ-15
- **Depends on:** S4
- **File(s):**
  - `src/lib/selectFeatured.ts` (new)
  - `src/lib/paginatePosts.ts` (new)
  - `src/lib/filterPosts.ts` (new)
- **Change:** Implement the three pure functions exactly matching the signatures in `## Contracts`.
  - `selectFeatured`: when multiple posts have `featured: true`, pick the most recent by `date`; fall back to most recent overall when none have `featured: true`. Returns `{ featured: Post | null, rest: Post[] }`.
  - `paginatePosts`: accepts `page` as a 1-based integer. `page < 1` is treated as 1. `page > totalPages` returns `{ items: [], totalPages, currentPage: page }`.
  - `filterPosts`: uses `String.prototype.toLowerCase().includes()` on title, excerpt, and each tag. Never constructs a `RegExp` from user input (EC-6 / REQ-15).
- **Skills:** `engineering-paved-path:typescript-expert`, `engineering-paved-path:security`
- **Tests:** `src/lib/selectFeatured.test.ts`, `src/lib/paginatePosts.test.ts`, `src/lib/filterPosts.test.ts`:
  - `selectFeatured`: no posts → `featured: null`; one post → that post is featured; `featured: true` wins over recency; multiple `featured: true` → most recent wins (EC-8).
  - `paginatePosts`: 25 posts, page 1 → 10 items; page 3 → 5 items; page 999 → 0 items, `totalPages` correct (AC-9, AC-10, AC-11).
  - `filterPosts`: keyword matching title (AC-13); keyword matching tag; keyword with regex special chars `(`, `.`, `*` does not throw (EC-6); empty keyword returns all posts; no match returns empty array (AC-14).
- **Acceptance:** All three test files pass. `npm run typecheck` is clean.
- **Red-flag check:** `filterPosts` must NOT contain `new RegExp(keyword)` — any such pattern is a bug per REQ-15.

---

### S6 — Scaffold React Router and page shell

- **Requirement:** REQ-1, REQ-2, REQ-7
- **Depends on:** S5
- **File(s):**
  - `src/main.tsx` (update — wrap app in `<BrowserRouter>`)
  - `src/App.tsx` (replace placeholder — define `<Routes>` with `"/"` and `"/page/:pageNumber"` paths both pointing to `<HomePage />`)
  - `src/pages/HomePage.tsx` (new — shell only, no data yet)
  - `src/components/Header.tsx` (new)
  - `src/components/Hero.tsx` (new)
- **Change:** Wire React Router v6 `<BrowserRouter>` in `main.tsx`. In `App.tsx`, declare two routes: `path="/"` and `path="/page/:pageNumber"`, both rendering `<HomePage />`. Implement `<Header>` with a `<header>` element containing the text "DevDigest". Implement `<Hero>` with a tagline and description paragraph (placeholder copy is acceptable; see Open questions). `<HomePage>` renders `<Header>`, `<Hero>`, and an empty `<main>` placeholder. Add `data-testid` attributes to Header and Hero root elements now, before tests are written.
- **Skills:** `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-code-structure`
- **Tests:** `src/components/Header.test.tsx`, `src/components/Hero.test.tsx`:
  - `Header`: renders a `<header>` containing the string "DevDigest" (AC-1).
  - `Hero`: renders with non-empty text nodes for tagline and description slots (AC-2).
- **Acceptance:** Both component tests pass. `npm run typecheck` is clean. `npm run build` exits 0.
- **Red-flag check:** The route for `"/page/:pageNumber"` must NOT be a separate page component — it must share `<HomePage>` to avoid duplicating header/hero logic (AC-1 applies to paginated pages too).

---

### S7 — Implement `FeaturedPost` component

- **Requirement:** REQ-3, REQ-4
- **Depends on:** S6
- **File(s):** `src/components/FeaturedPost.tsx` (new)
- **Change:** Implement a `<FeaturedPost post={Post} />` component. It must render `data-testid="featured-post"`. It must display `post.title` (wrapped in an `<a href="/posts/${post.slug}">`) , `post.date`, `post.excerpt`, and all `post.tags`. Both the title anchor and the card body wrapper must link to `/posts/${post.slug}` (AC-5). When `post.cover` is present, render an `<img>`; when absent, omit the image element entirely — no broken-image placeholder (EC-4). When `post.tags` is empty, omit the tags section without crashing (EC-5).
- **Skills:** `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- **Tests:** `src/components/FeaturedPost.test.tsx`:
  - Renders with `data-testid="featured-post"` (AC-4).
  - Title anchor `href` equals `/posts/<slug>` (AC-5).
  - Displays title, date, excerpt, and at least one tag from mock data (AC-4).
  - No `<img>` element rendered when `cover` is undefined (EC-4).
  - No crash and no tags section when `tags` is `[]` (EC-5).
- **Acceptance:** All `FeaturedPost.test.tsx` assertions pass. `npm run typecheck` is clean.
- **Red-flag check:** The card must NOT use `dangerouslySetInnerHTML` for any post field — all fields are plain strings rendered as text content.

---

### S8 — Implement `PostCard` and `PostList` components

- **Requirement:** REQ-5, REQ-6
- **Depends on:** S6
- **File(s):**
  - `src/components/PostCard.tsx` (new)
  - `src/components/PostList.tsx` (new)
- **Change:** `<PostCard post={Post} />` renders the post title as an `<a href="/posts/${post.slug}">`, the publication date, an excerpt (already truncated by the loader — do not truncate again here), and all tags. Omit the tags section when `post.tags` is empty (EC-5). Omit the excerpt element when `post.excerpt` is an empty string (EC-3). `<PostList posts={Post[]} />` renders a list of `<PostCard>` items in order (no sorting here — sorting is done by the loader). Add `data-testid="post-list"` to the list container.
- **Skills:** `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- **Tests:** `src/components/PostList.test.tsx`:
  - Renders exactly the number of items matching the `posts` prop length (AC-6).
  - Each item shows title, date, excerpt, and tags from the mock (AC-7).
  - Each title anchor `href` equals `/posts/<slug>` (AC-8).
  - Empty `tags` array — no crash, tags section absent (EC-5).
  - Empty `excerpt` — no crash, excerpt element absent (EC-3).
- **Acceptance:** All `PostList.test.tsx` assertions pass. `npm run typecheck` is clean.
- **Red-flag check:** `PostList` must NOT sort or filter the `posts` prop — that logic belongs in the utilities, not the component.

---

### S9 — Implement `Pagination` component

- **Requirement:** REQ-7, REQ-8
- **Depends on:** S6
- **File(s):** `src/components/Pagination.tsx` (new)
- **Change:** `<Pagination totalPages={number} currentPage={number} />` renders a `<nav>` with `data-testid="pagination"`. For each page from 1 to `totalPages`, render an `<a href="/page/${n}">` (or `<a href="/">` for page 1 — EC-7). The link for `currentPage` gets `aria-current="page"` (AC-10, NFR-4). Do not render the component at all (return `null`) when `totalPages <= 1`.
- **Skills:** `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- **Tests:** `src/components/Pagination.test.tsx`:
  - 25 posts → renders links to `/page/2` and `/page/3` (AC-9).
  - `currentPage=2` → page-2 link has `aria-current="page"` (AC-10, NFR-4).
  - `totalPages=1` → component returns `null` (no pagination rendered).
  - Page-1 link uses `href="/"` (EC-7).
- **Acceptance:** All `Pagination.test.tsx` assertions pass. `npm run typecheck` is clean.
- **Red-flag check:** Pagination links must NOT use React Router `<Link>` with programmatic `navigate` — they must be plain `<a>` anchors so the URL is updated and shareable (AC-9 requirement for URL-driven pagination).

---

### S10 — Implement `SearchBar` component

- **Requirement:** REQ-9, REQ-11, REQ-15
- **Depends on:** S6
- **File(s):** `src/components/SearchBar.tsx` (new)
- **Change:** `<SearchBar value={string} onChange={(v: string) => void} />` renders an `<input type="text">` with `aria-label="Search posts"` (or a paired `<label>`) and `data-testid="search-input"`. The component is controlled (value + onChange props) — no internal state. The parent (`HomePage`) owns the keyword state. Add a debounce of ~150 ms in `HomePage` (not inside `SearchBar`) when wiring `onChange` to the filter call, per spec recommendation.
- **Skills:** `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- **Tests:** `src/components/SearchBar.test.tsx`:
  - Renders an `<input>` with `aria-label="Search posts"` (AC-12, NFR-5).
  - `onChange` callback is called with the typed value (not a synthetic event object).
  - Keyboard-accessible: `Tab` focuses the input (NFR-3).
- **Acceptance:** All `SearchBar.test.tsx` assertions pass. `npm run typecheck` is clean.
- **Red-flag check:** `SearchBar` must NOT contain any filtering logic — it is a pure controlled input component; all filtering happens in `HomePage`.

---

### S11 — Wire `HomePage` with data, search, and pagination

- **Requirement:** REQ-3, REQ-5, REQ-7, REQ-8, REQ-9, REQ-10, REQ-11, REQ-12, REQ-13
- **Depends on:** S7, S8, S9, S10
- **File(s):** `src/pages/HomePage.tsx` (replace shell from S6)
- **Change:** At the top of the module, call `loadPosts()` once (module-level constant, not inside the component — data is static). Inside the component:
  1. Read `pageNumber` param from `useParams()` and parse it with `parseInt`; treat `NaN`, `0`, negative, and missing values as `1` (EC-7).
  2. Hold `keyword` in `useState('')`. Wire `SearchBar`'s `onChange` through a `~150 ms` debounced setter (use `useRef` + `useEffect` for the debounce — no extra library).
  3. When `keyword` is non-empty: call `filterPosts(allNonFeaturedPosts, keyword)`; render the full result list (no pagination); hide `<Pagination>` (AC-15).
  4. When `keyword` is empty: call `paginatePosts(rest, currentPage, 10)`; render `<PostList>` with the page slice; render `<Pagination>` when `totalPages > 1` (AC-9, AC-10).
  5. When the filtered or paginated list is empty: render "No posts found" text (AC-11, AC-14, REQ-11). When all posts (including featured) are absent: render "No posts yet" text (REQ-12, AC-18).
  6. Call `selectFeatured(loadPosts())` to get `{ featured, rest }` once at module level.
  7. Render order: `<Header>` → `<Hero>` → `<SearchBar>` → `<FeaturedPost>` (when `featured !== null`) → `<PostList>` or empty-state message → `<Pagination>` (when active).
- **Skills:** `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`, `engineering-paved-path:security`
- **Tests:** `src/pages/HomePage.test.tsx` — use `MemoryRouter` with `initialEntries` to simulate routes:
  - 15 mock posts (none `featured: true`): at `/`, list has 10 items and `[data-testid="featured-post"]` present (AC-6).
  - At `/page/2` with 25 posts: list shows posts 11–20 (0-indexed after featured removed), page-2 `aria-current="page"` (AC-10).
  - At `/page/999` with 5 posts: "No posts found" rendered (AC-11).
  - Empty posts array: "No posts yet" rendered, no JS error (AC-18, REQ-12).
  - Type "typescript" into search: only matching posts visible, pagination hidden (AC-13, AC-15).
  - Type non-matching keyword: "No posts found" rendered (AC-14).
  - Clear keyword after search: pagination reappears, first-page count restored (AC-16).
  - Posts with `featured: true`: correct post is in `[data-testid="featured-post"]` (AC-3).
  - Multiple `featured: true`: most recent is featured (EC-8).
  - Regex special chars in search input: no thrown error (EC-6).
- **Acceptance:** All `HomePage.test.tsx` assertions pass. `npm run typecheck` is clean. `npm run build` exits 0.
- **Red-flag check:** `loadPosts()` and `selectFeatured()` must NOT be called inside the component render function — they must be called once at module scope to avoid re-parsing all MDX files on every re-render.

---

### S12 — Add sample MDX post and validate build end-to-end

- **Requirement:** REQ-13, REQ-14
- **Depends on:** S11
- **File(s):**
  - `src/posts/hello-world.mdx` (new — sample post with valid frontmatter)
  - `src/posts/bad-frontmatter.mdx` (new — missing `slug` field, to validate skip-and-warn behavior)
- **Change:** Create one valid `.mdx` post with frontmatter `{ title, date, slug, excerpt, tags, featured: true }`. Create one invalid post missing the `slug` field. Run `npm run build` and confirm: the build succeeds, the bundle does not include any `fetch`/XHR calls for post data (AC-17 / REQ-13), and a build-time `console.warn` is emitted for the bad-frontmatter file (REQ-14, NFR-6).
- **Skills:** None specific — this is a build-validation step.
- **Tests:** `src/lib/loadPosts.test.ts` already covers the skip-and-warn behavior (S4). No new test file needed.
- **Acceptance:** `npm run build` exits 0. The browser console is clean under the happy-path scenario (NFR-8). The `dist/` output contains no `fetch` or `XMLHttpRequest` calls for post content (AC-17).
- **Red-flag check:** The valid post must NOT appear twice (once as featured, once in the regular list). The `selectFeatured` / `paginatePosts` pipeline must exclude the featured post from the `rest` array.

---

### S13 — Apply base styling and accessibility polish

- **Requirement:** REQ-1, REQ-2, REQ-4 (visual differentiation of featured card), NFR-3, NFR-4, NFR-5
- **Depends on:** S12
- **File(s):**
  - `src/index.css` (update or create — global reset, font stack, base layout)
  - `src/components/FeaturedPost.module.css` (or inline styles — featured card must be visually distinct from regular cards)
  - `src/components/PostCard.module.css`
  - `src/components/Header.module.css`
  - `src/components/Hero.module.css`
  - `src/components/Pagination.module.css`
  - `src/components/SearchBar.module.css`
- **Change:** Apply a minimal stylesheet that makes the featured card visually distinct from regular post cards (larger container, border, background tint, or similar — AC-4). Ensure all interactive elements (search input, pagination links, post card links) have visible `:focus` styles for keyboard navigation (NFR-3). Ensure long post titles render without breaking layout via CSS `overflow: hidden; text-overflow: ellipsis` or `word-break: break-word` (EC-9). No design system or CSS framework dependency — keep the bundle minimal (NFR-1).
- **Skills:** `engineering-paved-path:react-best-practices`
- **Tests:** No new automated tests for styling. Manual check: Tab through all interactive elements; each receives a visible focus indicator.
- **Acceptance:** `npm run build` exits 0. `npm run typecheck` is clean. Manual keyboard navigation confirms Tab moves through search input, post title links, and pagination links in logical order.
- **Red-flag check:** CSS must NOT hard-code the featured card's height or the post list's item count — layout must be fluid and handle EC-9 (very long titles) gracefully.

---

### S14 — Final quality gate

- **Requirement:** All REQs
- **Depends on:** S13
- **File(s):** None (read-only audit step)
- **Change:** Run the full test suite, typecheck, and build. Review all test files against the edge-cases catalog (EC-1 through EC-9) and confirm each is covered by at least one assertion.
- **Skills:** `engineering-paved-path:edge-cases`, `engineering-paved-path:uncovered-branches`, `engineering-paved-path:react-testing-library`, `engineering-paved-path:flaky-tests`
- **Tests:** `npm test` (all test files). Confirm the following edge cases each have an asserting test or verified build behavior:
  - EC-1: one post total → it's featured, list is empty.
  - EC-2: excerpt > 150 chars → truncated to 150 with `…` (covered in S4 test).
  - EC-3: no excerpt field → empty string, no crash (covered in S4, S8 tests).
  - EC-4: no cover image → no `<img>` rendered (covered in S7 test).
  - EC-5: no tags → tags section absent, no crash (covered in S7, S8 tests).
  - EC-6: regex special chars in search → no thrown error (covered in S5, S11 tests).
  - EC-7: `/page/1` behaves as `/` → covered in S9 test (page-1 link uses `href="/"`).
  - EC-8: multiple `featured: true` → most recent wins (covered in S5, S11 tests).
  - EC-9: very long title → no layout break (manual visual check in S13).
- **Acceptance:** `npm test` exits 0 with no failures. `npm run typecheck` exits 0. `npm run build` exits 0. No `console.error` output during the test run.
- **Red-flag check:** Any test using `setTimeout` with a hard-coded delay (e.g., to test the debounce) is a flaky-test risk — use `vi.useFakeTimers()` and `vi.advanceTimersByTime()` instead.

---

## Skills to invoke

- S1: `engineering-paved-path:typescript-expert`
- S2: `engineering-paved-path:react-best-practices`
- S3: `engineering-paved-path:typescript-expert`
- S4: `engineering-paved-path:typescript-expert`, `engineering-paved-path:security`
- S5: `engineering-paved-path:typescript-expert`, `engineering-paved-path:security`
- S6: `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-code-structure`
- S7: `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- S8: `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- S9: `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- S10: `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`
- S11: `engineering-paved-path:react-best-practices`, `engineering-paved-path:react-testing-library`, `engineering-paved-path:security`
- S12: (none)
- S13: `engineering-paved-path:react-best-practices`
- S14: `engineering-paved-path:edge-cases`, `engineering-paved-path:uncovered-branches`, `engineering-paved-path:react-testing-library`, `engineering-paved-path:flaky-tests`

---

## Shared-file rules

None. This is a single-package repo. No shared contracts directory exists. No cross-package boundaries.

The root `.gitignore` is owned by no step and must have `node_modules/` and `dist/` added in S1 — no other step modifies it. The `package.json` lockfile (`package-lock.json` or `pnpm-lock.yaml`) must NOT be manually edited by any step; it is managed exclusively by the package manager.

---

## Validation

**Per-step (run after each step):**
- `npm run typecheck` — alias for `tsc --noEmit` targeting `tsconfig.json`.
- `npm test -- <path-to-step-test-file>` — scope the test run to the files introduced in that step.

**Final (run once before reporting done):**
- `npm test` — full suite.
- `npm run typecheck` — full type check.
- `npm run build` — production build must exit 0.

---

## Open questions

1. **Hero copy** — final tagline and site description text are unresolved (spec open question). Placeholder copy is acceptable for the first build; implementer should use `"Your daily digest of developer news."` as the description and `"Stay sharp."` as the tagline until product confirms final copy.

2. **Date display format** — spec leaves this open (`YYYY-MM-DD` vs locale string vs relative). Default assumption: render as `YYYY-MM-DD` (the ISO string from frontmatter, formatted with a simple slice or `toISOString().slice(0,10)`). No relative-time library should be added without product sign-off.

3. **Branding colors and typography** — no design mockup provided. Implementer should use a neutral system font stack and a minimal grayscale palette. Visual QA is out of scope for this plan iteration.

4. **`/page/1` redirect** — EC-7 says `/page/1` behaves identically to `/`. The plan achieves this by rendering the same `<HomePage>` component for both routes and treating `pageNumber=1` the same as no param. No server-side redirect is needed (static SPA). If the product team wants a canonical redirect from `/page/1` → `/`, that is a follow-up task.
