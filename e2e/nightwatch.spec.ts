import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'

const fixture = 'NightWatch synthetic test fixture 42!'
const hash = createHash('sha1').update(fixture).digest('hex').toUpperCase()

test('analyzes with the internet blocked, imports locally, exports safe metadata and clears', async ({
  page,
}) => {
  const unexpected: string[] = []
  const pageErrors: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  await page.route('**/*', (route) => {
    if (new URL(route.request().url()).origin === 'http://127.0.0.1:4173')
      return route.continue()
    unexpected.push(new URL(route.request().url()).origin)
    return route.abort()
  })
  await page.goto('/')
  await page.getByLabel('Import dataset').setInputFiles({
    name: 'synthetic.txt',
    mimeType: 'text/plain',
    buffer: Buffer.from(`${hash}:17\n`),
  })
  await expect(page.getByText(/1 unique hashes loaded/)).toBeVisible()
  await page.waitForLoadState('networkidle')
  await page.context().setOffline(true)
  const field = page.getByLabel('Password to analyze')
  await field.fill(fixture)
  await expect(page.getByRole('meter')).toHaveAttribute(
    'aria-valuenow',
    /[0-4]/,
  )
  await expect(page.getByText('EXPOSED', { exact: true })).toBeVisible()
  await expect(page.getByText('17 occurrences')).toBeVisible()
  await expect(page.getByText(/Do not use this password/)).toBeVisible()
  const exportEvent = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export JSON' }).click()
  const exported = await readFile((await (await exportEvent).path())!, 'utf8')
  expect(exported).not.toContain(fixture)
  expect(exported).not.toContain(hash)
  expect(JSON.parse(exported).breach.local).toBe('exposed')
  await page.getByRole('button', { name: 'Clear dataset' }).click()
  await expect(page.getByText('EXPOSED', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(field).toHaveValue('')
  await expect(page.getByRole('meter')).toHaveCount(0)
  const storage = await page.evaluate(() => ({
    local: localStorage.length,
    session: sessionStorage.length,
    cookies: document.cookie,
  }))
  expect(storage).toEqual({ local: 0, session: 0, cookies: '' })
  expect(unexpected).toEqual([])
  expect(pageErrors).toEqual([])
})

test('updates strength after typing and clears a pending result without submitting', async ({
  page,
}) => {
  await page.goto('/')
  const field = page.getByLabel('Password to analyze')
  const meter = page.getByRole('meter')
  await field.pressSequentially('password')
  await expect(meter).toHaveAttribute('aria-valuenow', '0')
  await field.fill('dahlia otter siphon raindrop')
  await expect(meter).toHaveAttribute('aria-valuenow', '4')
  await field.fill(fixture)
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(page.getByText('AWAITING INPUT')).toBeVisible()
  await expect(meter).toHaveCount(0)
})

test('requires explicit consent and initiation, then invalidates online results on edit', async ({
  page,
}) => {
  const requests: string[] = []
  await page.route('https://api.pwnedpasswords.com/**', async (route) => {
    requests.push(route.request().url())
    expect(route.request().headers()['add-padding']).toBe('true')
    await route.fulfill({
      headers: { 'Access-Control-Allow-Origin': '*' },
      body: `${hash.slice(5)}:23\r\n`,
    })
  })
  await page.goto('/')
  const field = page.getByLabel('Password to analyze')
  const check = page.getByRole('button', { name: 'Check HIBP' })
  await field.fill(fixture)
  await field.press('Enter')
  await expect(page.getByText('ANALYSIS COMPLETE')).toBeVisible()
  await expect(check).toBeDisabled()
  await page.getByRole('checkbox', { name: 'Enable online check' }).check()
  await expect(check).toBeEnabled()
  expect(requests).toEqual([])
  await check.click()
  await expect(page.getByText('23 occurrences')).toBeVisible()
  expect(requests).toEqual([
    `https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`,
  ])
  await field.fill('Different synthetic input')
  await expect(page.getByText('23 occurrences')).toHaveCount(0)
  await expect(check).toBeEnabled()
  expect(requests).toHaveLength(1)
})

test('reports an online failure as unavailable', async ({ page }) => {
  await page.route('https://api.pwnedpasswords.com/**', (route) =>
    route.abort(),
  )
  await page.goto('/')
  await page.getByLabel('Password to analyze').fill(fixture)
  await page.getByRole('button', { name: 'Analyze Password' }).click()
  await page.getByRole('checkbox', { name: 'Enable online check' }).check()
  await page.getByRole('button', { name: 'Check HIBP' }).click()
  await expect(
    page.getByText(/The HIBP response could not be verified/),
  ).toBeVisible()
  await expect(page.getByText('NOT FOUND', { exact: true })).toHaveCount(0)
})

for (const width of [320, 768, 1440]) {
  test(`fits the ${width}px viewport and opens accessible settings`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width)
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('dialog', { name: 'Settings' })).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  })
}

test('generates masked credentials and evaluates a custom policy and attack rate', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  const field = page.getByLabel('Password to analyze')
  const pane = page
    .getByRole('heading', { name: 'Custom attack scenario' })
    .locator('..')
  await field.fill('a')
  await page.getByRole('button', { name: 'Show password' }).click()
  await page.getByRole('button', { name: 'Generate and analyze' }).click()
  await expect(field).toHaveAttribute('type', 'password')
  await expect(field).toHaveValue(/^.{24}$/)
  const current = await field.inputValue()
  await page.getByRole('button', { name: 'Copy password' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    current,
  )
  await page.evaluate(() => navigator.clipboard.writeText(''))
  await page.getByLabel('Minimum length').fill('30')
  await expect(
    page.getByText('Unmet · At least 30 Unicode code points'),
  ).toBeVisible()
  await field.fill('password')
  await page.getByLabel('Guesses per second').fill('1')
  await expect(pane.getByText('3 seconds', { exact: true })).toBeVisible()
  await page.getByLabel('Guesses per second').fill('100000')
  await expect(
    pane.getByText('Less than a second', { exact: true }),
  ).toBeVisible()
})

test('shows dataset progress and discards a canceled import', async ({
  browser,
}) => {
  const context = await browser.newContext({ serviceWorkers: 'block' })
  try {
    const page = await context.newPage()
    await page.route('**/assets/datasetWorker-*.js', (route) =>
      route.fulfill({
        contentType: 'text/javascript',
        body: 'self.onmessage = () => self.postMessage({ progress: 42 })',
      }),
    )
    await page.goto('http://127.0.0.1:4173/')
    await page.getByLabel('Import dataset').setInputFiles({
      name: 'synthetic.txt',
      mimeType: 'text/plain',
      buffer: Buffer.from(`${hash}:1`),
    })
    await expect(
      page.getByRole('progressbar', { name: 'Dataset import progress' }),
    ).toHaveAttribute('value', '42')
    await page.getByRole('button', { name: 'Cancel import' }).click()
    await expect(page.getByRole('progressbar')).toHaveCount(0)
    await expect(page.getByText('No dataset loaded.')).toBeVisible()
  } finally {
    await context.close()
  }
})

test('reloads offline and generates passphrases using only the precached app shell', async ({
  page,
  context,
}) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Settings' }).click()
  await expect(page.getByText('Offline assets ready.')).toBeVisible()
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'How secure is your password?' }),
  ).toBeVisible()
  await page
    .getByRole('combobox', { name: 'Generate', exact: true })
    .selectOption('passphrase')
  await page.getByRole('button', { name: 'Generate and analyze' }).click()
  await expect(page.getByLabel('Password to analyze')).toHaveValue(
    /^\w+(?:-\w+){5}$/,
  )
  await expect(page.getByRole('meter')).toHaveAttribute(
    'aria-valuenow',
    /[0-4]/,
  )
  const paths = await page.evaluate(async () => {
    const names = await caches.keys()
    const entries = await Promise.all(
      names.map(async (name) => (await caches.open(name)).keys()),
    )
    return entries.flat().map((request) => new URL(request.url).pathname)
  })
  expect(paths).toContain('/index.html')
  expect(
    paths.every((path) =>
      /^\/(?:index\.html|app\.webmanifest|favicon\.svg|icon-(?:192|512)\.png|assets\/[\w-]+\.(?:js|css))$/.test(
        path,
      ),
    ),
  ).toBe(true)
})
