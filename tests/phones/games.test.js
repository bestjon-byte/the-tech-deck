// Every game, opened on three phones and the TV: does it start, fit, and not crash?
//   SHOTS=folder npm run test:phones    saves a picture of each one
import process from 'node:process'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { closeBrowser, openBrowser, phone, sleep } from './phone'

beforeAll(openBrowser)
afterAll(closeBrowser)

const SHELVES = [
  ['Card games', ['Free Play', 'Go Fish', 'Crazy Eights', 'Black Jack', 'Snap', 'Old Maid']],
  ['Card games', ['Sevens', 'Knockout Whist', 'Shithead', 'Big Two', 'Hold', 'Stat Attack']],
  ['Talking games', ['Imposter', 'Dial It In', 'Scribble', 'Joshage', 'Gobbledygook', 'Dodgy Note']],
]

test.concurrent.each(SHELVES)('%s: %j', async (shelf, games) => {
  const jon = await phone('Jon')
  const code = await jon.create()
  const others = [await phone('Sam', { width: 320, height: 568 }), await phone('Kate')]
  for (const p of others) await p.join(code)
  const tv = await phone(null, { width: 1280, height: 720, path: `/?tv=${code}` })
  const all = [jon, ...others]
  await jon.page.waitForFunction(() => document.querySelectorAll('.player-item').length === 3)
  for (const game of games) {
    await jon.pick(game, shelf)
    await jon.start()
    for (const p of all) await p.page.waitForSelector('.game-board')
    await sleep(500)
    for (const p of all) {
      const over = await p.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
      expect(over, `${game} is wider than ${p.name}'s phone`).toBeLessThanOrEqual(0)
      if (process.env.SHOTS) await p.page.screenshot({ path: `${process.env.SHOTS}/${game}-${p.name}.png` })
    }
    if (process.env.SHOTS) await tv.page.screenshot({ path: `${process.env.SHOTS}/${game}-tv.png` })
    expect(await tv.text()).toContain('Kate')
    for (const p of [...all, tv]) expect(p.errors, `${game} on ${p.name ?? 'the TV'}`).toEqual([])
    // ⏸️ then "End this game" (twice) takes everyone back to the lobby.
    await jon.page.locator('.pause-btn').click()
    await jon.button('End this game').click()
    await jon.button('Sure?').click()
    for (const p of all) await p.page.waitForSelector('.room-code')
  }
})

test.concurrent('a phone that reloads gets its own cards back', async () => {
  const jon = await phone('Jon')
  const code = await jon.create()
  const sam = await phone('Sam')
  await sam.join(code)
  await jon.page.waitForFunction(() => document.querySelectorAll('.player-item').length === 2)
  await jon.pick('Sevens')
  await jon.start()
  await sam.page.waitForSelector('.game-board')
  const mine = () => sam.page.locator('.hand .card').allInnerTexts()
  const before = await mine()
  expect(before).toHaveLength(26)
  await sam.page.reload()
  await sam.button(`Rejoin ${code}`).click()
  await sam.page.waitForSelector('.hand .card')
  expect(await mine()).toEqual(before)
  expect(await sam.page.getByText('already a').count()).toBe(0)
})
