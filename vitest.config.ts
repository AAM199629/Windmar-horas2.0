import { defineConfig } from 'vitest/config';
import { resolve } from 'path';

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: ['src/lib/**', 'src/app/api/**'],
      exclude: ['src/app/api/webhooks/**'],
      thresholds: { lines: 80, functions: 80, branches: 70 },
    },
    alias: {
      '@': resolve(__dirname, './src'),
    },
  },
});
