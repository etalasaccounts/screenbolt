import { expect, type Page, test } from '@playwright/test'

test.describe('landing page on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    // The cards and the menu work only after the scripts have loaded.
    await page.waitForLoadState('networkidle')
  })

  test('a visitor goes through the cards with a swipe and with the buttons', async ({ page }) => {
    const section = page.locator('#record')
    const position = section.getByText(/^\d of 5$/)
    await expect(position).toHaveText('1 of 5')

    const card = section.getByRole('img', { name: 'A screen being recorded' })
    await card.scrollIntoViewIfNeeded()
    const box = await card.boundingBox()
    if (!box) throw new Error('The first card is not visible.')
    await page.mouse.move(box.x + 200, box.y + 100)
    await page.mouse.down()
    await page.mouse.move(box.x + 60, box.y + 100, { steps: 5 })
    await page.mouse.up()
    await expect(position).toHaveText('2 of 5')

    await section.getByRole('button', { name: 'Previous Record card' }).click()
    await expect(position).toHaveText('1 of 5')
    await section.getByRole('button', { name: 'Previous Record card' }).click()
    await expect(position).toHaveText('5 of 5')
  })

  test('the menu opens, leads to a section and closes', async ({ page }) => {
    const menu = page.getByRole('navigation', { name: 'Menu' })
    await expect(menu).toBeHidden()
    await page.getByRole('button', { name: 'Open menu' }).click()
    await menu.getByRole('link', { name: 'Pricing' }).click()
    await expect(menu).toBeHidden()
    await expect(page).toHaveURL(/#pricing$/)
    await expect(page.getByRole('heading', { name: /Start free, and pay when/ })).toBeInViewport()
  })

  test('the page does not scroll sideways', async ({ page }) => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  })
})

test('one button stops the video and the animated drawings', async ({ page }) => {
  await page.goto('/')
  const video = page.locator('video')
  const isPaused = () => video.evaluate((element: HTMLVideoElement) => element.paused)
  const filmStripState = () =>
    page
      .getByRole('img', { name: 'A strip of film' })
      .evaluate((element) => element.getAnimations({ subtree: true })[0]?.playState)
  await expect.poll(isPaused).toBe(false)

  await page.getByRole('button', { name: 'Pause animations' }).click()
  await expect.poll(isPaused).toBe(true)
  await page.getByRole('img', { name: 'A strip of film' }).scrollIntoViewIfNeeded()
  await expect.poll(filmStripState).toBe('paused')

  await page.getByRole('button', { name: 'Play animations' }).click()
  await expect.poll(isPaused).toBe(false)
})

test('the video does not start for a visitor who prefers reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play animations' })).toBeVisible()
  expect(await page.locator('video').evaluate((element: HTMLVideoElement) => element.currentTime)).toBe(0)
})

test.describe('content below the screen', () => {
  const opacityOfPlans = (page: Page) =>
    page.getByRole('heading', { name: 'Business' }).evaluate((element) => {
      const block = element.closest('.enter')
      if (!block) throw new Error('The plans do not fade in.')
      return getComputedStyle(block).opacity
    })

  test('fades in when a visitor scrolls to it', async ({ page }) => {
    await page.goto('/')
    await expect.poll(() => opacityOfPlans(page)).toBe('0')
    await page.getByRole('heading', { name: 'Business' }).scrollIntoViewIfNeeded()
    await expect.poll(() => opacityOfPlans(page)).toBe('1')
  })

  test('is always there for a visitor who prefers reduced motion', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    await page.goto('/')
    await page.waitForLoadState('networkidle')
    expect(await opacityOfPlans(page)).toBe('1')
  })
})
