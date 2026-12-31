// 🏠 Making a house, and everybody (and the telly) picking it.
import process from 'node:process'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { closeBrowser, openBrowser, phone } from './phone'

beforeAll(openBrowser)
afterAll(closeBrowser)
const shot = (p, name) => process.env.SHOTS && p.page.waitForTimeout(600).then(() => p.page.screenshot({ path: `${process.env.SHOTS}/${name}.png` }))
const SMALL = { width: 320, height: 568, house: false }

test.concurrent('somebody makes a house, and everyone else joins it', async () => {
  const jon = await phone('Jon', SMALL)
  await jon.button('Make a new house').waitFor()
  expect(await jon.button('Create Game').count()).toBe(0) // no house, no game: that's what used to make spare houses
  await jon.button('Make a new house').click()
  await jon.page.fill('.name-input', 'Windy')
  await shot(jon, 'house-make')
  await jon.button("Make Windy's house").click()
  await jon.button('Create Game').waitFor()
  await shot(jon, 'house-home')

  // The telly's switched on before there's a game: pick the house, then it follows by itself.
  const tv = await phone(null, { width: 1280, height: 720, path: '/tv' })
  await tv.button("Windy's house").first().waitFor()
  await shot(tv, 'house-tv')
  await tv.button("Windy's house").first().click()
  await tv.page.getByText('pop up here by itself').waitFor()

  // Kate tries to make the same one again.
  const kate = await phone('Kate', SMALL)
  await kate.button("Windy's house").waitFor()
  await kate.button('Make a new house').click()
  await kate.page.fill('.name-input', 'windy')
  await kate.button("Join Windy's house").click()
  await kate.button('Create Game').waitFor()

  const code = await jon.create()
  await tv.page.locator('.tv-code', { hasText: code }).waitFor()
  const sam = await phone('Sam', SMALL)
  await sam.button("Windy's house").waitFor()
  await shot(sam, 'house-pick')
  await sam.button("Windy's house").click()
  for (const p of [sam, kate]) {
    await p.button('Join Game').click()
    await p.page.locator('.latest-room', { hasText: code }).click()
    await p.page.waitForSelector('.room-code')
  }
  const houses = await Promise.all([jon, sam, kate, tv].map((p) => p.saved('tech-deck-my-house')))
  expect(new Set(houses).size).toBe(1)
  for (const p of [jon, sam, kate, tv]) expect(p.errors).toEqual([])
})

test.concurrent('a room code still works without a house, and changing your mind keeps the one you had', async () => {
  const jon = await phone('Jon')
  const mine = await jon.saved('tech-deck-my-house')
  await jon.button('Change house').click()
  await jon.button('Back').click()
  expect(await jon.saved('tech-deck-my-house')).toBe(mine)
  const code = await jon.create()
  const sam = await phone('Sam', SMALL)
  await sam.button('Got a room code').click()
  await sam.page.fill('.code-input', code)
  await sam.page.locator('.join-form-buttons .join-btn').click()
  await sam.page.waitForSelector('.room-code')
  await expect.poll(() => sam.saved('tech-deck-my-house')).toBe(mine)
})
