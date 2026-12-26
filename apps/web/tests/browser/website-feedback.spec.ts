import { expect, type Page, test } from '@playwright/test'

import { signUp } from './sign-up.ts'

const SITE = 'http://harborandpine.example'
/** A browser does not let a public website load a script from localhost, so our own server gets a public name. */
const APP = 'http://screenbolt.example'

/** A client's website, with a strict security policy and styles that would break ours. */
async function openWebsite(page: Page, code: string, baseURL = '') {
  await page.route(`${APP}/**`, async (route) => {
    const response = await route.fetch({ url: route.request().url().replace(APP, baseURL) })
    await route.fulfill({ response })
  })
  await page.route(`${SITE}/**`, (route) =>
    route.fulfill({
      contentType: 'text/html',
      headers: {
        'content-security-policy': `default-src 'self' ${APP}; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: ${APP}`,
      },
      body: `<!doctype html><html><head><title>${route.request().url().includes('cabins') ? 'Cabins' : 'Trips'} | Harbor &amp; Pine</title>
        <style>* { font-family: serif } button { display: none !important } body { margin: 0; height: 2400px }
        h1 { margin: 200px 40px 20px; font-size: 80px } a { margin: 40px; padding: 18px 34px; background: #9cf }</style>
        <script async src="${APP}/feedback.js" data-site="${code}"></script></head>
        <body><h1>Slow trips<br>by the sea</h1><p>Phone 555 0134</p><a id="continue" href="/cabins">Continue</a></body></html>`,
    }),
  )
  await page.goto(`${SITE}/`)
}

async function addWebsite(page: Page, audience: 'everyone' | 'link' = 'everyone') {
  const added = await page.request.post('/api/websites', { data: { address: SITE } })
  const { data } = await added.json()
  if (audience === 'link') await page.request.patch(`/api/websites/${data.id}`, { data: { audience } })
  return data as { id: string; code: string }
}

async function comment(page: Page, target: string, words: string) {
  const box = await page.locator(target).boundingBox()
  if (!box) throw new Error(`${target} is not on the page`)
  await page.mouse.click(box.x + 60, box.y + box.height / 2)
  await page.getByRole('textbox', { name: 'What should change?' }).fill(words)
  await page.getByRole('button', { name: 'Add', exact: true }).click()
  await expect(page.getByRole('textbox', { name: 'What should change?' })).toBeHidden({ timeout: 15_000 })
}

test('a client comments on their website, and reads the answer', async ({ page, browser, baseURL }) => {
  await signUp(page, 'Dana')
  const { code } = await addWebsite(page)

  const client = await (await browser.newContext()).newPage()
  await openWebsite(client, code, baseURL)
  await client.getByRole('button', { name: 'Leave feedback' }).click()
  await comment(client, '#continue', 'Continue to where?')
  await comment(client, 'h1', 'Can this say Slow trips by boat?')

  // The comments stay in the browser while the client opens another page.
  await client.getByRole('button', { name: 'Open links' }).click()
  await client.locator('#continue').click()
  await expect(client.getByText('Your 2 comments on Home are safe.')).toBeVisible()
  await client.getByRole('button', { name: 'Review 2' }).last().click()

  await client.getByRole('button', { name: 'Send 2 comments' }).click()
  await expect(client.getByRole('alert')).toContainText('Add a name')
  await client.getByLabel('Your name').fill('Maya Lindqvist')
  await client.getByRole('button', { name: 'Send 2 comments' }).click()
  await expect(client.getByText('2 comments sent')).toBeVisible()

  const list = await (await page.request.get('/api/feedback-comments')).json()
  expect(list.data.comments).toMatchObject([
    { body: 'Can this say Slow trips by boat?', pageTitle: 'Home', status: 'new' },
    {
      body: 'Continue to where?',
      author: 'Maya Lindqvist',
      pageUrl: `${SITE}/`,
      browser: expect.stringMatching(/Chrome/),
    },
  ])
  const { id } = list.data.comments[1]
  await page.request.post(`/api/feedback-comments/${id}/replies`, { data: { body: 'How about Book a trip?' } })

  await client.reload()
  await expect(client.getByText('Dana replied to you')).toBeVisible()
  await client.getByRole('button', { name: 'See it' }).click()
  await expect(client.getByText('How about Book a trip?')).toBeVisible()
  await client.getByRole('button', { name: 'Looks good' }).click()
  await expect(client.getByRole('button', { name: 'Looks good' })).toBeHidden()
  const answered = await (await page.request.get(`/api/feedback-comments/${id}`)).json()
  expect(answered.data).toMatchObject({ comment: { status: 'done', verdict: 'good' }, replies: [{ isSeen: true }] })
})

test('only people with the link see the button, until the website is hidden', async ({ page, browser, baseURL }) => {
  await signUp(page, 'Dana')
  const { id, code } = await addWebsite(page, 'link')

  const visitor = await (await browser.newContext()).newPage()
  const visit = visitor.waitForResponse('**/visit')
  await openWebsite(visitor, code, baseURL)
  await visit
  await expect(visitor.locator('[data-screenbolt]')).toHaveCount(0)

  await visitor.goto(`${SITE}/?feedback=on`)
  await expect(visitor.getByRole('button', { name: 'Leave feedback' })).toBeVisible()

  await page.request.patch(`/api/websites/${id}`, { data: { isHidden: true } })
  await visitor.goto(`${SITE}/?feedback=on`)
  await expect(visitor.getByText('This link is switched off')).toBeVisible()
})

test('the team adds a website and works through a comment', async ({ page, browser, baseURL }) => {
  await signUp(page, 'Dana')
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Feedback' }).click()

  const address = page.getByRole('textbox', { name: 'Website address' })
  await address.fill('harbor and pine')
  await page.getByRole('button', { name: 'Add website' }).click()
  await expect(page.getByRole('alert')).toContainText('doesn’t look like an address')
  await address.fill(SITE)
  await page.getByRole('button', { name: 'Add website' }).click()

  const code = await page.getByText('data-site=').textContent()
  await page.getByRole('link', { name: 'I added the code' }).click()
  await expect(page.getByRole('heading', { name: 'Looking for the button' })).toBeVisible()

  // The page notices the button by itself.
  const client = await (await browser.newContext()).newPage()
  await openWebsite(client, /data-site="(\w+)"/.exec(code ?? '')?.[1] ?? '', baseURL)
  await expect(page.getByRole('heading', { name: 'It works. Now send it' })).toBeVisible({ timeout: 15_000 })

  await client.getByRole('button', { name: 'Leave feedback' }).click()
  await comment(client, '#continue', 'Continue to where?')
  await client.getByRole('button', { name: 'Review 1' }).last().click()
  await client.getByLabel('Your name').fill('Maya Lindqvist')
  await client.getByRole('button', { name: 'Send 1 comment' }).click()
  await expect(client.getByText('1 comment sent')).toBeVisible()

  await page.reload()
  await expect(page.getByRole('link', { name: 'Feedback 1 new' })).toBeVisible()
  await page.getByRole('link', { name: /Continue to where\?/ }).click()
  await page.getByRole('button', { name: 'Doing' }).click()
  await expect(page.getByRole('button', { name: 'Doing' })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Who takes this?' }).click()
  await page.getByRole('button', { name: 'Dana (you)' }).click()
  await expect(page.getByRole('button', { name: 'You’re on it' })).toBeVisible()
  await page.getByRole('textbox', { name: 'Reply to Maya' }).fill('How about Book a trip?')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Not seen yet. Maya sees it next time they open the website.')).toBeVisible()

  // The columns load on their own. The comment is never in the old one too, however slow that one is.
  await page.route('**/api/feedback-comments?status=new*', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 1000))
    await route.continue()
  })
  await page.getByRole('link', { name: 'Harborandpine' }).click()
  await expect(page.getByRole('heading', { name: 'Doing 1' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Continue to where\?/ })).toHaveCount(1, { timeout: 500 })
  await page.getByRole('link', { name: /Continue to where\?/ }).click()
  await page.getByRole('button', { name: 'Delete comment' }).click()
  await page.getByRole('button', { name: 'Delete and block' }).click()
  await expect(page.getByRole('heading', { name: 'It works. Now send it' })).toBeVisible()
})
