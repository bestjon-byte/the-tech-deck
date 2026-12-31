// The talking games with the most screens, played by three people through a whole round
// (all the way to the winner for Scribble Whispers).
import process from 'node:process'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { closeBrowser, openBrowser, sleep, table } from './phone'

beforeAll(openBrowser)
afterAll(closeBrowser)

const NAMES = ['Jon', 'Sam', 'Kate']
const tap = (p, what) => p.page.locator(`${what}:not([disabled])`).last().click({ timeout: 250 }).then(() => true, () => false)

// Keep doing whatever's on each phone's screen until `done` shows up on the first one.
async function playUntil(game, done, go) {
  const { phones } = await table(game, NAMES, { shelf: 'Talking games' })
  const [first] = phones
  const seen = new Set()
  const end = Date.now() + 50000
  while (!await first.page.locator(done).count()) {
    if (Date.now() > end) throw new Error(`${game} got stuck: ${(await first.text()).slice(0, 400)}`)
    await Promise.all(phones.map(go))
    for (const t of await first.page.locator('.talk-title').allInnerTexts()) seen.add(t)
    await sleep(100)
  }
  if (process.env.SHOTS) for (const p of phones) await p.page.screenshot({ path: `${process.env.SHOTS}/${game}-end-${p.name}.png` })
  for (const p of phones) expect(p.errors).toEqual([])
  return phones
}

test.concurrent('Joshage: a topic, three fibs, a vote, the truth, and on to the next', async () => {
  const typed = new Set()
  await playUntil('Joshage', '.talk-round:has-text("Question 2")', async (p) => {
    await tap(p, '.jo-topic')
    const box = p.page.locator('.talk-main input, .talk-main textarea').first()
    if (!typed.has(p) && await box.count()) { await box.fill(`${p.name} the walrus`); typed.add(p) }
    await tap(p, 'button:has-text("That\'s my fib")')
    if (await p.page.locator('.jo-like').count()) await p.page.locator('.jo-like').first().locator('xpath=preceding-sibling::button').click({ timeout: 250 }).catch(() => {})
    await tap(p, 'button.create-btn:has-text("▶")')
  })
})

test.concurrent('Scribble Whispers: write, draw, guess, the show with everyone\'s microphones, and a winner', async () => {
  let heard = 0 // what the first page scored, once all three phones are listening
  await playUntil('Scribble', '.winner-screen', async (p) => {
    await tap(p, '.scrib-idea:not(.dice)')
    const box = p.page.locator('.talk-main input').first()
    if (await box.count() && !await box.inputValue({ timeout: 250 }).catch(() => 'gone')) await box.fill('a cat on a bus', { timeout: 250 }).catch(() => {})
    const pad = await p.page.locator('.scrib-pad svg').first().boundingBox({ timeout: 100 }).catch(() => null)
    if (pad) {
      const { mouse } = p.page
      await mouse.move(pad.x + 40, pad.y + 40)
      await mouse.down()
      await mouse.move(pad.x + 150, pad.y + 120, { steps: 5 })
      await mouse.up()
    }
    await tap(p, 'button:has-text("pass it on")')
    await tap(p, 'button:has-text("Pass it on")')
    await tap(p, '.scrib-react')
    if (await p.page.locator('.laugh-box').count() && !heard) { // don't turn the page till they're all on
      await tap(p, '.laugh-start')
      const score = p.page.locator('.scrib-noise').first()
      if (await p.page.locator('.laugh-meter', { hasText: '3 phones' }).count() && await score.count()) {
        await sleep(5000) // one whole go round of the laughing
        heard = Number((await score.innerText()).replace(/\D/g, ''))
      }
      if (heard && process.env.SHOTS) await p.page.screenshot({ path: `${process.env.SHOTS}/laugh-${p.name}.png` })
      return
    }
    await tap(p, '.talk-phase button.create-btn')
  })
  expect(heard).toBeGreaterThan(40) // a good laugh, 40 dB louder than the room
  expect(heard).toBeLessThan(75)
})

test.concurrent('Dodgy Note: magnets, reading them out, the vote, and on to the next', async () => {
  await playUntil('Dodgy Note', 'button:has-text("Next round")', async (p) => {
    if (await p.page.locator('.dn-fridge .dn-mag.used').count() < 3) await p.page.locator('.dn-fridge .dn-mag:not(.used)').first().click({ timeout: 250 }).catch(() => {})
    else await tap(p, '.dn-btn.go:has-text("Stick it up")')
    await tap(p, 'button:has-text("Next note")')
    await tap(p, 'button:has-text("Time to vote")')
    await tap(p, '.dn-pick')
  })
})
