import { afterEach, expect, it, vi } from 'vitest'
import { checkHibp } from '../src/features/breach/hibpChecker'
import { sha1 } from '../src/features/breach/hashUtils'

const signal = new AbortController().signal
afterEach(() => vi.unstubAllGlobals())

it('transmits only a padded five-character prefix without credentials or referrer', async () => {
  const fixture = 'Synthetic NightWatch range fixture'
  const hash = await sha1(fixture)
  const fetchMock = vi
    .fn()
    .mockResolvedValue(new Response(`${hash.slice(5)}:52\r\n`))
  vi.stubGlobal('fetch', fetchMock)
  expect(await checkHibp(hash, signal)).toEqual({
    status: 'exposed',
    count: 52,
  })
  const [url, options] = fetchMock.mock.calls[0]
  expect(url).toBe(`https://api.pwnedpasswords.com/range/${hash.slice(0, 5)}`)
  expect(url).not.toContain(hash)
  expect(url).not.toContain(fixture)
  expect(options).toMatchObject({
    headers: { 'Add-Padding': 'true' },
    cache: 'no-store',
    credentials: 'omit',
    redirect: 'error',
    referrerPolicy: 'no-referrer',
  })
  expect(options).not.toHaveProperty('body')
})
it.each(['0'.repeat(35) + ':0', 'F'.repeat(35) + ':2'])(
  'reports not found for a non-match or padding',
  async (body) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(body)))
    expect(await checkHibp('0'.repeat(40), signal)).toEqual({
      status: 'not-found',
    })
  },
)
it.each([
  new Response('', { status: 503 }),
  new Response(''),
  new Response('not a range'),
])('marks failed or malformed responses unavailable', async (response) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response))
  expect((await checkHibp('0'.repeat(40), signal)).status).toBe('unavailable')
})
it('marks network failures unavailable', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn().mockRejectedValue(new TypeError('Network failure')),
  )
  expect((await checkHibp('0'.repeat(40), signal)).status).toBe('unavailable')
})
it('handles timeout while consuming the body', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url, options: RequestInit) => ({
      ok: true,
      text: () =>
        new Promise((_, reject) =>
          options.signal!.addEventListener(
            'abort',
            () => reject(options.signal!.reason),
            { once: true },
          ),
        ),
    })),
  )
  expect(await checkHibp('0'.repeat(40), signal, 10)).toMatchObject({
    status: 'unavailable',
    reason: expect.stringContaining('timed out'),
  })
})
it('makes no request for invalid hashes or pre-aborted checks', async () => {
  const fetchMock = vi.fn()
  vi.stubGlobal('fetch', fetchMock)
  expect((await checkHibp('invalid', signal)).status).toBe('unavailable')
  expect((await checkHibp('0'.repeat(40), AbortSignal.abort())).status).toBe(
    'unavailable',
  )
  expect(fetchMock).not.toHaveBeenCalled()
})
