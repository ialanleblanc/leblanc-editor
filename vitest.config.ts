import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['packages/*/src/**/*.test.ts', 'apps/*/src/**/*.test.ts'],
    passWithNoTests: true,
    environment: 'node',
    environmentMatchGlobs: [
      ['packages/core/**', 'jsdom'],
      ['packages/blocks/**', 'jsdom'],
      ['packages/ui/**', 'jsdom'],
      ['apps/studio/**', 'jsdom'],
    ],
  },
});
