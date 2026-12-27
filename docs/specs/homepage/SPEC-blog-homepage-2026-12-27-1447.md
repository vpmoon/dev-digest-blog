# Spec: Blog Homepage
Spec ID: SPEC-blog-homepage-2026-12-27-1447
Status: approved
Supersedes: none

## Problem & user

Developers visiting DevDigest need a clear, navigable homepage that surfaces the latest
posts without requiring them to know post URLs in advance. The site is in its early stage
and has no homepage at all — there is no way to discover or browse content. This spec
defines the minimum viable homepage so that the first build delivers a browsable,
searchable post index.

## Goals / Non-goals

**Goals:**
- Render a branded header with the site title "DevDigest".
- Display a hero/intro section with a tagline and brief site description.
- Highlight the single most prominent post as a featured card above the regular list.
- List the remaining recent posts (10 per page) with title, date, excerpt, and tags.
- Support URL-driven pagination (e.g. `/page/2`).
- Provide a client-side search bar that filters the visible post list by keyword across title, excerpt, and tags.
- Link every post card/title to its detail page at `/posts/<slug>`.

**Non-goals:**
- Post detail page content or layout.
- Author profile pages.
- Tag index pages.
- Navigation links in the header (beyond the site title).
- CMS integration, backend API, or any server-side data fetching at runtime.
- Authentication or user accounts.
- Light/dark theme toggle (noted as open question).
- SEO meta tags and Open Graph tags (noted as open question).
- Analytics integration.

## User stories

- **US-1:** As a first-time visitor, I want to see a branded header and a brief description of the site so that I know what DevDigest is about before scrolling.
- **US-2:** As a returning reader, I want to see the most prominent recent post featured prominently so that I can quickly jump to the article everyone is talking about.
- **US-3:** As a reader browsing new content, I want to see a list of the latest posts with titles, dates, excerpts, and tags so that I can decide which post to read next.
- **US-4:** As a reader with more than 10 posts available, I want to paginate through the archive using URL-addressable pages so that I can share or bookmark a specific page of results.
- **US-5:** As a reader looking for a specific topic, I want to filter the post list by typing a keyword so that I see only posts whose title, excerpt, or tags match my query.
- **US-6:** As any user, I want every post card to link to the correct post detail URL so that I can read the full article.

## Acceptance criteria (EARS)

> `(shall)` marks an obligation.
> Each criterion carries a `[US-N]` trace and a `_Verify:` hint.
> EARS patterns: Ubiquitous · `WHEN` (event) · `WHILE` (state) · `IF…THEN` (unwanted) · `WHERE` (optional feature)

### Header

- **AC-1** [US-1] The system (shall) render a `<header>` element containing the text "DevDigest" as the site title on every page of the homepage (including paginated pages).  
  _Verify: component test — render `<HomePage />` and assert `header` contains the string "DevDigest"._

### Hero section

- **AC-2** [US-1] The system (shall) render a hero section below the header containing a tagline and a site description paragraph.  
  _Verify: component test — assert the hero section is present and contains non-empty text nodes for both the tagline and description slots (placeholder copy is acceptable until copy is finalised)._

### Featured post

- **AC-3** [US-2] `WHEN` at least one post exists, the system (shall) render a visually distinct featured-post card above the regular post list, using the post whose frontmatter has `featured: true`; `IF` no post has `featured: true`, the most recent post by date (shall) be used instead.  
  _Verify: unit test — given a mock post array with and without `featured: true`, assert the correct post is selected as the featured post in both cases._

- **AC-4** [US-2] The featured-post card (shall) display the post's title, date, excerpt, and tags, and (shall) be visually differentiated from regular list cards (e.g. larger card, distinct container, or `data-testid="featured-post"`).  
  _Verify: component test — assert `[data-testid="featured-post"]` renders with the featured post's title, date, excerpt, and at least one tag._

- **AC-5** [US-6] The featured-post card title and card body (shall) each be wrapped in an anchor element linking to `/posts/<slug>`.  
  _Verify: component test — assert the anchor `href` on `[data-testid="featured-post"]` equals `/posts/<slug>` for the selected featured post._

### Post list

- **AC-6** [US-3] `WHEN` the homepage loads at `/`, the system (shall) render a post list containing at most 10 items, excluding the featured post, ordered by date descending.  
  _Verify: component test — provide 15 mock posts (none `featured: true`), render the page, assert the list contains exactly 10 items and the featured card is a separate element._

- **AC-7** [US-3] Each post list item (shall) display the post's title, publication date (formatted as `YYYY-MM-DD` or a human-readable locale string — see Open questions), excerpt (truncated to ≤150 characters if the source value exceeds that length), and all associated tags.  
  _Verify: component test — assert each list item renders title, date, excerpt, and tag elements matching the mock data._

- **AC-8** [US-6] Each post list item title (shall) be an anchor element with `href="/posts/<slug>"`.  
  _Verify: component test — assert each `<a>` href in the list matches the slug of the corresponding mock post._

### Pagination

- **AC-9** [US-4] `WHEN` the total number of posts (excluding the featured post) exceeds 10, the system (shall) render pagination controls that link to `/page/<n>` for each page.  
  _Verify: component test — provide 25 mock posts, render at `/`, assert pagination controls render links to `/page/2` and `/page/3`._

- **AC-10** [US-4] `WHEN` the user navigates to `/page/<n>`, the system (shall) render the correct slice of posts for that page and highlight the active page in the pagination controls.  
  _Verify: component test — render at `/page/2` with 25 mock posts; assert the list shows posts 11–20 (0-indexed after the featured post is removed) and the page-2 control has an `aria-current="page"` attribute._

- **AC-11** [US-4] `IF` the user navigates to a page number that exceeds the total page count, the system (shall) render an empty list and display a "No posts found" message rather than crashing.  
  _Verify: component test — render at `/page/999` with 5 mock posts; assert "No posts found" text is present._

### Search

- **AC-12** [US-5] The system (shall) render a search input above the post list with an accessible `<label>` or `aria-label` describing its purpose (e.g. "Search posts").  
  _Verify: component test — assert an `<input>` element is present with a matching label text or `aria-label="Search posts"`._

- **AC-13** [US-5] `WHEN` the user types a keyword into the search input, the system (shall) filter the post list in real time to show only posts whose title, excerpt, or tags contain the keyword (case-insensitive).  
  _Verify: component test — provide 5 mock posts with distinct titles; type "typescript" into the search input; assert only posts matching "typescript" appear in the list._

- **AC-14** [US-5] `WHEN` the search input is non-empty and no posts match the keyword, the system (shall) display a "No posts found" message in place of the post list.  
  _Verify: component test — type a keyword that matches no mock post; assert "No posts found" text renders and the list is empty._

- **AC-15** [US-5] `WHEN` the search input is non-empty, pagination (shall) be hidden or disabled, and all matching posts across all pages (shall) be shown without paging.  
  _Verify: component test — provide 25 mock posts all matching a keyword; type that keyword; assert pagination controls are not rendered and all 25 matching posts appear._

- **AC-16** [US-5] `WHEN` the user clears the search input, the system (shall) restore the paginated post list to its previous state.  
  _Verify: component test — type a keyword then clear the input; assert pagination controls reappear and the first-page post count is restored._

### Data loading

- **AC-17** [US-3] The system (shall) derive all post data exclusively from static Markdown/MDX files located under `src/posts/` at build time; no runtime HTTP requests (shall) be made for post data on the homepage.  
  _Verify: integration test — build the project; assert the network tab (or Vite bundle output) contains no fetch/XHR calls for post content on the homepage route._

- **AC-18** [US-3] `IF` the `src/posts/` directory is empty or contains no valid frontmatter files, the system (shall) render the hero section and an empty post list with a "No posts yet" message, without throwing a runtime error.  
  _Verify: component test — provide an empty post array; assert "No posts yet" text renders and no JavaScript error is thrown._

## Edge cases

> Each entry references the AC it refines. Format: condition → expected behavior.

- **EC-1** [AC-3] Only one post exists in the repo → that post becomes the featured post; the regular post list is empty; "No posts yet" or equivalent is shown for the list area.
- **EC-2** [AC-7] An excerpt in frontmatter is longer than 150 characters → the rendered excerpt is truncated to 150 characters (trailing ellipsis recommended).
- **EC-3** [AC-7] A post has no excerpt field in frontmatter → the system renders an empty excerpt or omits the excerpt element without crashing.
- **EC-4** [AC-4, AC-7] A post has no cover image → the card renders without an image element; no broken-image placeholder is shown.
- **EC-5** [AC-7] A post has no tags field or an empty tags array → the tags section of the card is omitted or renders as empty without crashing.
- **EC-6** [AC-13] The search keyword contains regex special characters (e.g. `(`, `.`, `*`) → the filter uses literal string matching or safely escapes the input before any regex operation; no runtime error is thrown.
- **EC-7** [AC-10] `/page/1` is requested explicitly → behaves identically to `/` (first page of results).
- **EC-8** [AC-3] Multiple posts have `featured: true` → the system selects the most recent among them as the single featured post; the others appear in the regular list.
- **EC-9** [AC-7] A post title is very long (>120 characters) → the title renders without breaking the card layout (CSS handles overflow — truncation with ellipsis or wrapping, implementer's choice).

## Non-functional requirements

- **NFR-1 (Performance):** The homepage (at `/`) (shall) achieve a Lighthouse Performance score of ≥ 80 on a standard desktop profile. All post data is static — no blocking network requests at runtime.
- **NFR-2 (Performance):** Client-side search filtering (shall) produce visible results within 100 ms of the user's last keystroke for a dataset of up to 500 posts on a mid-range device.
- **NFR-3 (Accessibility):** All interactive elements (search input, pagination links, post card links) (shall) be reachable and operable via keyboard alone (Tab / Enter / Space).
- **NFR-4 (Accessibility):** The active pagination page (shall) be indicated with `aria-current="page"` on the corresponding control.
- **NFR-5 (Accessibility):** The search input (shall) have a programmatically associated label (via `<label for>` or `aria-label`) so that screen readers announce the input's purpose.
- **NFR-6 (Reliability):** A missing or malformed frontmatter field in any single post file (shall) not crash the build or the homepage render; the affected post (shall) be skipped or rendered with defaults, and a build-time warning (shall) be emitted.
- **NFR-7 (Data limits):** The pagination logic (shall) correctly handle up to 1 000 post files without build-time memory errors or runtime list-rendering errors.
- **NFR-8 (Reliability):** The homepage (shall) render without JavaScript errors in the browser console under the happy-path scenario (posts present, valid frontmatter).

## Inputs and provenance

| Input | Source | Trusted? | Validation |
|-------|--------|----------|------------|
| Post frontmatter (`title`, `date`, `author`, `excerpt`, `tags`, `slug`, `cover`, `featured`) | Static `.md`/`.mdx` files in `src/posts/` at build time | Yes (repo-controlled) | Required fields: `title`, `date`, `slug`. Missing required field → skip post + build warning. `date` must parse to a valid `Date`. `excerpt` truncated to 150 chars if over limit. |
| Search keyword | User input via browser text field | No | Treated as a plain string; must be escaped before any regex use; not persisted, not sent to any server. |
| URL page parameter (`/page/<n>`) | Browser URL / React Router param | No | Must parse to a positive integer; non-integer or out-of-range values → render empty list + "No posts found" message. |

## Untrusted inputs

- **Search keyword (user-typed text):** Entered freely by the visitor. It is used only as an in-memory filter predicate and is never sent to a server or injected into the DOM as raw HTML. Risk: if a regex is constructed from it without escaping, special characters could cause a runtime error. Mitigation: escape the string before constructing any `RegExp`, or use `String.prototype.includes` for literal matching.
- **URL page parameter:** Extracted from the browser URL by the router. A visitor can craft any value (e.g. `/page/abc`, `/page/-1`, `/page/9999`). Mitigation: parse with `parseInt`; treat `NaN`, zero, and negative values as page 1; treat values beyond the last page as an empty result with a "No posts found" message.

## Recommendations

- Use `vite-plugin-mdx` (or `@mdx-js/rollup`) together with a frontmatter parser (e.g. `gray-matter`) so that all post metadata is bundled as a typed JSON manifest at build time — this avoids per-request filesystem reads and keeps the data layer simple.
- Define a `Post` TypeScript interface (or Zod schema) for frontmatter fields early; validate against it during the build import step so that field-type errors surface at build time rather than at runtime.
- For client-side search, a simple `Array.prototype.filter` with `String.prototype.toLowerCase().includes()` is sufficient for ≤500 posts and avoids adding a search library dependency. Revisit with a library (e.g. Fuse.js) only if fuzzy matching becomes a requirement.
- Use React Router v6 `<Routes>` with paths `/` and `/page/:pageNumber` to handle pagination without a custom URL parser.
- Debounce the search input handler by ~150 ms to avoid re-rendering on every keystroke before the user finishes typing.
- Assign `data-testid` attributes to the featured post card, the post list container, the search input, and pagination controls from the start — this makes component tests less brittle than querying by CSS class.

## Traceability matrix

| User story | Acceptance criteria | Edge cases |
|------------|---------------------|------------|
| US-1 | AC-1, AC-2 | — |
| US-2 | AC-3, AC-4, AC-5 | EC-1, EC-4, EC-8 |
| US-3 | AC-6, AC-7, AC-17, AC-18 | EC-2, EC-3, EC-4, EC-5, EC-9 |
| US-4 | AC-9, AC-10, AC-11 | EC-7 |
| US-5 | AC-12, AC-13, AC-14, AC-15, AC-16 | EC-6 |
| US-6 | AC-5, AC-8 | — |

## Open questions

- [ ] Hero copy: what is the final tagline and site description text? — owner: content/product — resolve before first public launch.
- [ ] Date display format: should post dates render as `YYYY-MM-DD`, a locale string (e.g. "December 27, 2026"), or a relative string (e.g. "3 days ago")? — owner: design/product — target: before homepage goes live.
- [ ] Branding colors and typography: no design mockup was provided. What color palette and typefaces should be used? — owner: design — target: before visual QA.
- [ ] Light/dark theme: is a theme toggle in scope for the first release? — owner: product — [P2 — assumed: single theme only for v1].
- [ ] Accessibility baseline: WCAG 2.1 AA is assumed. Should the target be AAA, or is AA sufficient? — owner: product/accessibility — [P2 — assumed: AA].
- [ ] SEO/Open Graph meta tags: should the homepage `<head>` include `<title>`, `<meta description>`, and OG tags generated from the featured post or a static description? — owner: product — [P2 — assumed: out of scope for this spec].
- [ ] Analytics: is any analytics script (e.g. Plausible, Fathom, Google Analytics) required at launch? — owner: product — [P3].
- [ ] Cover image on featured card: should the featured card always show a cover image? If a post has no cover image, should a default/fallback image be shown, or should the card adapt its layout? — owner: design — [P2 — assumed: no fallback image; card adapts layout per EC-4].
- [ ] Excerpt source: if no `excerpt` field exists in frontmatter, should the system auto-generate one from the first N words of the post body, or omit it entirely? — owner: product — [P2 — assumed: omit/render empty per EC-3].
