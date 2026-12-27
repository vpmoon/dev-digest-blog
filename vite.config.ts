/// <reference types="vitest" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import mdx from '@mdx-js/rollup'
import remarkFrontmatter from 'remark-frontmatter'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    // MDX must come before React plugin
    mdx({ remarkPlugins: [remarkFrontmatter] }),
    react(),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    globals: true,
  },
})
