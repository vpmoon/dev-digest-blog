export interface Post {
  slug: string;
  title: string;
  date: string;         // ISO 8601 date string, e.g. "2026-12-27"
  excerpt: string;      // already truncated to ≤150 chars by the loader
  tags: string[];
  featured?: boolean;
  cover?: string;       // relative path or URL; optional
}
