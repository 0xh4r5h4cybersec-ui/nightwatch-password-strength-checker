import { SHA1 } from './hashUtils'
import type { BreachResult } from './localDataset'

export async function checkHibp(
  hash: string,
  signal: AbortSignal,
  timeoutMs = 8000,
): Promise<BreachResult> {
  if (!SHA1.test(hash))
    return {
      status: 'unavailable',
      reason: 'The local hash could not be validated.',
    }
  const timeout = AbortSignal.timeout(timeoutMs)
  const requestSignal = AbortSignal.any([signal, timeout])
  const upper = hash.toUpperCase()
  try {
    requestSignal.throwIfAborted()
    // The URL contains only the prefix. Redirects and credentials are disabled.
    const response = await fetch(
      `https://api.pwnedpasswords.com/range/${upper.slice(0, 5)}`,
      {
        headers: { 'Add-Padding': 'true' },
        cache: 'no-store',
        credentials: 'omit',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal: requestSignal,
      },
    )
    if (!response.ok) throw new Error('Range request failed.')
    const lines = (await response.text()).trim().split(/\r?\n/)
    const seen = new Set<string>()
    let count = 0
    for (const line of lines) {
      const match = /^([A-F0-9]{35}):([0-9]+)$/.exec(line)
      if (
        !match ||
        seen.has(match[1]) ||
        !Number.isSafeInteger(Number(match[2]))
      )
        throw new Error('Invalid range response.')
      seen.add(match[1])
      if (match[1] === upper.slice(5)) count = Number(match[2])
    }
    return count > 0 ? { status: 'exposed', count } : { status: 'not-found' }
  } catch {
    return {
      status: 'unavailable',
      reason: timeout.aborted
        ? 'The HIBP request timed out.'
        : 'The HIBP response could not be verified. Check your network or browser restrictions.',
    }
  }
}
