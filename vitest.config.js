import { readFileSync } from 'node:fs'
import { defineConfig } from 'vitest/config'

// npm test: the rules, with a pretend Liveblocks (tests/fake-liveblocks.js). No browser, no internet.
const fake = readFileSync(new URL('./tests/fake-liveblocks.js', import.meta.url), 'utf8')

export default defineConfig({
  plugins: [{ name: 'fake-liveblocks', enforce: 'pre', load: (id) => (id.endsWith('src/liveblocks.config.js') ? fake : null) }],
  test: { include: ['tests/rules/**/*.test.js'] },
})
