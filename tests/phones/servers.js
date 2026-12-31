// Starts what the pretend phones need: Liveblocks' own local server (so no real
// room is ever touched) and the app, pointed at it. Needs bun (https://bun.sh).
//   APP=/path/to/another/checkout  tests a different copy of the app (handy for
//   checking that a new test really does fail on the old code)
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import process from 'node:process'
import { createServer } from 'vite'

const LIVEBLOCKS = 'http://localhost:1153'
export const APP_PORT = 5199

export default async function () {
  const lb = spawn('npx', ['-y', 'liveblocks@2', 'dev', '--no-persist', '--no-check', '--port', '1153'], { stdio: 'ignore', detached: true })
  const stop = () => { try { process.kill(-lb.pid) } catch { /* already gone */ } }
  process.on('exit', stop)
  for (let i = 0; ; i++) {
    if (await fetch(LIVEBLOCKS).then(() => true, () => false)) break
    if (i > 120) { stop(); throw new Error('The local Liveblocks server didn\'t start. Is bun installed? https://bun.sh') }
    await new Promise((r) => setTimeout(r, 500))
  }
  const root = resolve(process.env.APP ?? '.')
  const app = await createServer({
    root,
    configFile: resolve(root, 'vite.config.js'),
    server: { port: APP_PORT, strictPort: true, host: '127.0.0.1', hmr: false, watch: null },
    plugins: [{
      name: 'local-liveblocks',
      enforce: 'pre',
      transform(code, id) {
        if (!id.split('?')[0].endsWith('src/liveblocks.config.js')) return null
        // (Copies from before Dec 31 2026 had the key in an environment variable.)
        const local = code.replace(/publicApiKey: [\w.]+/, `publicApiKey: 'pk_localdev', baseUrl: '${LIVEBLOCKS}'`)
        // Never fall through to the real account: it has a monthly allowance.
        if (local === code) throw new Error('Couldn\'t point the app at the local Liveblocks server. Has liveblocks.config.js changed?')
        return local
      },
    }],
    logLevel: 'error',
  })
  await app.listen()
  await app.warmupRequest('/src/main.jsx')
  return async () => { await app.close(); stop() }
}
