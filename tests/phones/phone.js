// Pretend phones: each one is its own browser with its own name, chips and signal.
import { existsSync } from 'node:fs'
import { chromium } from 'playwright'
import { APP_PORT } from './servers'
import { laughter } from './laughter'

const URL = `http://127.0.0.1:${APP_PORT}`
const READY = '/opt/pw-browsers/chromium' // Claude's cloud machine has one already
let browser
const fakeMic = () => ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', `--use-file-for-fake-audio-capture=${laughter()}`]
export const openBrowser = async () => { browser = await chromium.launch({ args: fakeMic(), ...(existsSync(READY) ? { executablePath: READY } : {}) }) }
export const closeBrowser = () => browser.close()
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export async function phone(name, { width = 390, height = 844, saved = {}, path = '/', slowSaves = 0, house = true } = {}) {
  const context = await browser.newContext({ viewport: { width, height } })
  // Already in a house of their own, unless the test's about picking one.
  if (house && name) saved = { 'tech-deck-my-house': JSON.stringify({ id: Math.random().toString(36).slice(2, 10), name }), ...saved }
  await context.addInitScript(([n, extra]) => {
    if (localStorage.getItem('set-up')) return
    localStorage.setItem('set-up', '1')
    if (n) localStorage.setItem('windy-player-name', n)
    for (const k in extra) localStorage.setItem(k, extra[k])
  }, [name, saved])
  const page = await context.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))

  // The signal: slowSaves(ms) holds back every change this phone makes to the room.
  let hold = slowSaves
  await page.routeWebSocket(/:1153/, (ws) => {
    const server = ws.connectToServer()
    ws.onMessage((m) => {
      if (hold && /"type":201/.test(m)) setTimeout(() => server.send(m), hold)
      else server.send(m)
    })
  })
  await page.goto(URL + path)

  const button = (text) => page.locator('button', { hasText: text })
  return {
    name, page, errors, button,
    slowSaves: (ms) => { hold = ms },
    text: async () => (await page.locator('#root').innerText()).replace(/\s*\n\s*/g, ' | '),
    saved: (key) => page.evaluate((k) => localStorage.getItem(k), key),
    async create() {
      await button('Create Game').click()
      return (await page.locator('.room-code').textContent()).trim()
    },
    async join(code) {
      await button('Join Game').click()
      await page.fill('.code-input', code)
      await page.locator('.join-form-buttons .join-btn').click()
      await page.waitForSelector('.lobby, .game-board, .pause-screen')
    },
    async pick(game, shelf = 'Card games') {
      await page.locator('.kind-tab', { hasText: shelf }).click()
      await page.locator('.mode-btn', { hasText: game }).click()
    },
    start: () => button('Start Game').click(),
    async leave() {
      await page.locator('.leave-btn').click()
      await page.locator('.leave-btn.confirm').click()
    },
  }
}

// Everybody into one room, and the game started.
export async function table(game, names, { shelf, ...options } = {}) {
  const phones = []
  for (const n of names) phones.push(await phone(n, options))
  const code = await phones[0].create()
  for (const p of phones.slice(1)) await p.join(code)
  await phones[0].page.waitForFunction((n) => document.querySelectorAll('.player-item').length === n, names.length)
  await phones[0].pick(game, shelf)
  await phones[0].start()
  for (const p of phones) await p.page.waitForSelector('.game-board')
  return { phones, code }
}
