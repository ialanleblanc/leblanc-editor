import { defineConfig } from 'vitest/config';

const JSDOM_INCLUDE = [
  'packages/core/src/**/*.test.ts',
  'packages/blocks/src/**/*.test.ts',
  'packages/ui/src/**/*.test.ts',
  'apps/studio/src/**/*.test.ts',
];

export default defineConfig({
  test: {
    passWithNoTests: true,
    coverage: {
      provider: 'v8',
      include: ['packages/core/src/**/*.ts'],
      exclude: ['packages/core/src/**/*.test.ts'],
      thresholds: {
        statements: 85,
        branches: 85,
        functions: 85,
        lines: 85,
      },
    },
    projects: [
      {
        extends: true,
        test: {
          name: 'jsdom',
          environment: 'jsdom',
          include: JSDOM_INCLUDE,
        },
      },
      {
        extends: true,
        test: {
          name: 'node',
          environment: 'node',
          include: ['packages/*/src/**/*.test.ts', 'apps/*/src/**/*.test.ts'],
          exclude: [...JSDOM_INCLUDE, '**/node_modules/**'],
        },
      },
    ],
  },
});
