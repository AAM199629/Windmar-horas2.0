import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
    include: ['src/tests/unit/**/*.test.ts', 'src/tests/api/**/*.test.ts'],
    exclude: ['src/tests/e2e/**'],
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
  },
})
