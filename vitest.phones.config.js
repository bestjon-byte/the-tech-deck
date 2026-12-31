import { defineConfig } from 'vitest/config'

// npm run test:phones: the real app on several pretend phones (tests/phones/).
export default defineConfig({
  test: {
    include: ['tests/phones/**/*.test.js'],
    globalSetup: 'tests/phones/servers.js',
    testTimeout: 60000,
    hookTimeout: 60000,
    maxConcurrency: 5,
  },
})
