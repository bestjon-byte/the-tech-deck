// Every multiplayer bug we've found gets a test here, so it can't come back.
import process from 'node:process'
import { afterAll, beforeAll, expect, test } from 'vitest'
import { closeBrowser, openBrowser, phone, sleep, table } from './phone'

beforeAll(openBrowser)
afterAll(closeBrowser)

// Two phones setting the same room up used to wipe each other's cards.
test.concurrent('cards survive someone else opening the room before it has saved', async () => {
  const jon = await phone('Jon', { slowSaves: 4000 })
  const code = await jon.create()
  const sam = await phone('Sam', { slowSaves: 5000 })
  await sam.join(code)
  await jon.page.locator('.player-item', { hasText: 'Sam' }).waitFor()
  await jon.pick('Sevens')
  await jon.start()
  await sam.page.waitForSelector('.game-board')
  await sleep(7000)
  expect(await sam.page.locator('.hand .card').count()).toBe(26)
  expect(await jon.page.locator('.hand .card').count()).toBe(26)
})

test.concurrent('a TV can open the room first, and the host\'s pick sticks', async () => {
  const jon = await phone('Jon', { slowSaves: 4000 })
  const code = await jon.create()
  await jon.pick('Sevens')
  const tv = await phone(null, { width: 1280, height: 720, path: `/?tv=${code}`, slowSaves: 5000 })
  const sam = await phone('Sam')
  await sam.join(code)
  await jon.page.locator('.player-item', { hasText: 'Sam' }).waitFor()
  await jon.start()
  await sam.page.waitForSelector('.game-board')
  await sleep(7000)
  expect(await sam.page.locator('.hand .card').count()).toBe(26)
  expect(await tv.text()).toContain('Sevens')
  expect(tv.errors).toEqual([])
})

test.concurrent.each([320, 390])('every talking game can be picked on a %ipx phone', async (width) => {
  const jon = await phone('Jon', { width })
  await jon.create()
  for (const g of ['Dodgy Note', 'Imposter', 'Joshage', 'Dial It In']) {
    await jon.pick(g, 'Talking games')
    await expect.poll(() => jon.page.locator('.mode-btn.active').innerText()).toContain(g)
  }
}, 20000)

test.concurrent('a second Jon has to pick another name', async () => {
  const jon = await phone('Jon')
  const code = await jon.create()
  const other = await phone('jon')
  await other.join(code)
  await other.page.getByText('already a').waitFor({ timeout: 5000 })
  await other.page.fill('input', 'Jonny')
  await other.button('Join as').click()
  await jon.page.locator('.player-item', { hasText: 'Jonny' }).waitFor()
  await jon.pick('Go Fish')
  await jon.start()
  await other.page.waitForSelector('.game-board')
  expect(await other.text()).toContain('Jon')
  expect(await jon.page.locator('.opponents [data-seat]').count()).toBe(1)
})

test.concurrent('leaving poker takes you off the table', async () => {
  const { phones: [jon, sam, kate] } = await table('Hold', ['Jon', 'Sam', 'Kate'])
  await sam.leave()
  await jon.page.locator('[data-seat="Sam"]', { hasText: 'left' }).waitFor({ timeout: 10000 })
  // Jon and Kate play on by folding: the turn must never land on Sam.
  for (let i = 0; i < 12; i++) {
    expect(await jon.page.locator('.turn-banner').innerText()).not.toContain('Sam')
    for (const p of [jon, kate]) {
      const fold = p.page.locator('.poker-btn.fold')
      if (await fold.count()) await fold.click({ timeout: 500 }).catch(() => {})
    }
    await sleep(700)
  }
  expect(await jon.text()).not.toContain('Hand 1 ·') // they really did play on
})

test.concurrent('going back to a poker table can\'t wipe chips you won somewhere else', async () => {
  const { phones: [jon, sam], code } = await table('Hold', ['Jon', 'Sam'])
  for (let i = 0; i < 4; i++) for (const p of [jon, sam]) {
    const fold = p.page.locator('.poker-btn.fold')
    if (await fold.count()) await fold.click({ timeout: 500 }).catch(() => {})
    await sleep(300)
  }
  await sam.page.reload()
  await sam.page.evaluate(() => localStorage.setItem('tech-deck-bank', '5000'))
  await sam.page.reload()
  await sam.button(`Rejoin ${code}`).click()
  await sam.page.waitForSelector('.game-board')
  for (let i = 0; i < 6; i++) for (const p of [jon, sam]) {
    const fold = p.page.locator('.poker-btn.fold')
    if (await fold.count()) await fold.click({ timeout: 500 }).catch(() => {})
    await sleep(500)
  }
  expect(Number(await sam.saved('tech-deck-bank'))).toBeGreaterThan(4900)
})

test.concurrent('Big Two won\'t start with one player', async () => {
  const jon = await phone('Jon')
  await jon.create()
  await jon.pick('Big Two')
  await jon.page.getByText('needs at least 2').waitFor({ timeout: 4000 })
  expect(await jon.button('Start Game').isDisabled()).toBe(true)
})

// It used to sit over the turn banner for a second after every single move.
test.concurrent('"Sending…" only shows when your signal really is slow', async () => {
  const { phones: [jon] } = await table('Free Play', ['Jon', 'Sam'])
  const strip = jon.page.locator('.connection-banner')
  await expect.poll(() => strip.count()).toBe(0)
  await jon.button('Sort').first().click({ timeout: 500 }).catch(() => {})
  await jon.page.locator('.hand .card').first().click()
  for (let i = 0; i < 12; i++) { expect(await strip.count()).toBe(0); await sleep(100) }
  jon.slowSaves(5000)
  await jon.page.locator('.hand .card').first().click()
  await strip.waitFor({ timeout: 4000 })
})

test.concurrent('only one host after someone takes over', async () => {
  const jon = await phone('Jon')
  const code = await jon.create()
  const [sam, kate] = [await phone('Sam'), await phone('Kate')]
  await sam.join(code)
  await kate.join(code)
  await sam.page.locator('.player-item', { hasText: 'Kate' }).waitFor()
  await jon.page.reload()
  await sam.button('Take over').click({ timeout: 15000 })
  await sam.button('Start Game').waitFor()
  await jon.button(`Rejoin ${code}`).click()
  await jon.page.waitForSelector('.room-code')
  await sleep(1500)
  expect(await jon.button('Start Game').count()).toBe(0)
  expect(await sam.button('Start Game').count()).toBe(1)
})

test.concurrent('when a phone goes, you can play for them until they\'re back', async () => {
  // Knockout Whist, because there's always a card you can play. In most games a
  // hand with nothing to play passes by itself, which looks the same from here.
  const { phones: [jon, sam, kate], code } = await table('Knockout Whist', ['Jon', 'Sam', 'Kate'])
  const playUntil = async (done) => {
    for (let i = 0; i < 40 && !await done(); i++) {
      for (const p of [jon, kate]) {
        if (await p.page.locator('.turn-banner', { hasText: 'Your turn' }).count()) await p.page.locator('.hand .card-highlight').first().click({ position: { x: 8, y: 30 }, timeout: 500 }).catch(() => {}) // the next card covers the rest
      }
      await sleep(300)
    }
  }
  await sam.page.goto('about:blank') // Sam's battery's gone
  const offer = kate.button('Play for Sam')
  await playUntil(() => offer.count())
  await offer.click({ timeout: 5000 })
  await jon.page.getByText('Playing for Sam').waitFor()
  await jon.page.locator('.turn-banner', { hasNotText: 'Sam' }).waitFor({ timeout: 8000 })
  // Sam's back, with the job of playing as Sam.
  await sam.page.goBack()
  await sam.button(`Rejoin ${code}`).click()
  await sam.page.waitForSelector('.hand .card')
  const samsGo = () => sam.page.locator('.turn-banner', { hasText: 'Your turn' }).count()
  await playUntil(samsGo)
  await sleep(4000)
  expect(await samsGo()).toBe(1) // nobody's played it for them
  expect(await jon.page.locator('.away-cover').count()).toBe(0)
})

// It was only on the ⏸️ pause screen, and nobody found it: Leave looked like the only way out.
test.concurrent('the host\'s Leave button can take everyone back to the room for another game', async () => {
  const { phones: [jon, sam], code } = await table('Sevens', ['Jon', 'Sam'], { width: 320, height: 568 })
  await jon.page.locator('.leave-btn').click()
  await jon.button('Keep playing').click({ timeout: 5000 })
  expect(await jon.page.locator('.modal-card').count()).toBe(0)
  expect(await sam.page.locator('.game-board').count()).toBe(1) // changing your mind does nothing
  await jon.page.locator('.leave-btn').click()
  if (process.env.SHOTS) { await sleep(500); await jon.page.screenshot({ path: `${process.env.SHOTS}/host-leave.png` }) }
  await jon.button('Pick another game').click()
  for (const p of [jon, sam]) expect((await p.page.locator('.room-code').textContent()).trim()).toBe(code)
  await jon.page.waitForFunction(() => document.querySelectorAll('.player-item').length === 2)
  await jon.pick('Go Fish')
  await jon.start()
  for (const p of [jon, sam]) await p.page.waitForSelector('.game-board')
  expect(await sam.page.locator('.hand .card').count()).toBeGreaterThan(0)
  // Or the host can go by themselves, and the game carries on for everyone else.
  await jon.page.locator('.leave-btn').click()
  await jon.button('Just me').click()
  await jon.button('Create Game').waitFor()
  await sleep(500)
  expect(await sam.page.locator('.game-board').count()).toBe(1)
  // Everybody else's Leave is still two taps, and only takes them.
  await sam.leave()
  await sam.button('Create Game').waitFor()
})
