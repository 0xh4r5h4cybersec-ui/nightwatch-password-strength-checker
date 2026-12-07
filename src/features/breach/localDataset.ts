import { SHA1 } from './hashUtils'

export const MAX_DATASET_BYTES = 64 * 1024 * 1024
const MAX_LINE_LENGTH = 4096

export type BreachResult =
  | { status: 'exposed'; count: number | null }
  | { status: 'not-found' }
  | { status: 'unavailable'; reason: string }

function addEntry(
  entries: Map<string, number | null>,
  raw: string,
  lineNumber: number,
) {
  if (raw.length > MAX_LINE_LENGTH)
    throw new Error(`Dataset line ${lineNumber} exceeds 4,096 characters.`)
  const line = raw.trim()
  if (!line) return
  const match = /^([a-f0-9]{40})(?::([0-9]+))?$/i.exec(line)
  const count = match?.[2] === undefined ? null : Number(match[2])
  if (
    !match ||
    (count !== null && (!Number.isSafeInteger(count) || count < 1))
  ) {
    throw new Error(`Invalid dataset entry on line ${lineNumber}.`)
  }
  const hash = match[1].toUpperCase()
  entries.set(hash, Math.max(entries.get(hash) ?? 0, count ?? 0) || null)
}

export function parseDataset(source: string) {
  const entries = new Map<string, number | null>()
  for (const [index, raw] of source.split('\n').entries())
    addEntry(entries, raw, index + 1)
  if (!entries.size) throw new Error('The dataset contains no entries.')
  return entries
}

export async function streamDataset(
  file: Blob,
  onProgress: (percent: number) => void,
) {
  if (!file.size || file.size > MAX_DATASET_BYTES)
    throw new Error('Choose a nonempty text file up to 64 MiB.')
  const entries = new Map<string, number | null>()
  const decoder = new TextDecoder('utf-8', { fatal: true })
  const reader = file.stream().getReader()
  let remainder = ''
  let lineNumber = 1
  let bytes = 0
  let reported = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      let text: string
      try {
        text = remainder + decoder.decode(value, { stream: !done })
      } catch {
        throw new Error('The dataset could not be read as UTF-8 text.')
      }
      let offset = 0
      for (
        let newline = text.indexOf('\n');
        newline !== -1;
        newline = text.indexOf('\n', offset)
      ) {
        addEntry(entries, text.slice(offset, newline), lineNumber++)
        offset = newline + 1
      }
      remainder = text.slice(offset)
      if (remainder.length > MAX_LINE_LENGTH)
        throw new Error(`Dataset line ${lineNumber} exceeds 4,096 characters.`)
      if (done) break
      bytes += value.byteLength
      const percent = Math.floor((bytes / file.size) * 100)
      if (percent > reported) {
        reported = percent
        onProgress(percent)
      }
    }
    addEntry(entries, remainder, lineNumber)
    if (!entries.size) throw new Error('The dataset contains no entries.')
    return entries
  } finally {
    await reader.cancel().catch(() => undefined)
    reader.releaseLock()
  }
}

export function lookupDataset(
  entries: ReadonlyMap<string, number | null>,
  hash: string,
): BreachResult {
  if (!SHA1.test(hash) || !entries.size)
    return {
      status: 'unavailable',
      reason: 'A valid hash and dataset are required.',
    }
  const count = entries.get(hash.toUpperCase())
  return count === undefined
    ? { status: 'not-found' }
    : { status: 'exposed', count }
}
