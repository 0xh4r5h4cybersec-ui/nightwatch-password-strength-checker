import { lookupDataset, streamDataset } from '../features/breach/localDataset'
import { sha1 } from '../features/breach/hashUtils'

let entries: Awaited<ReturnType<typeof streamDataset>>
self.onmessage = async ({
  data,
}: MessageEvent<{ file: File } | { password: string; id: number }>) => {
  if ('file' in data) {
    try {
      entries = await streamDataset(data.file, (progress) =>
        self.postMessage({ progress }),
      )
      self.postMessage({ size: entries.size })
    } catch (error) {
      self.postMessage({
        error:
          error instanceof Error ? error.message : 'Dataset import failed.',
      })
    }
    return
  }
  try {
    self.postMessage({
      id: data.id,
      result: lookupDataset(entries, await sha1(data.password)),
    })
  } catch {
    self.postMessage({
      id: data.id,
      result: {
        status: 'unavailable',
        reason: 'Local hashing requires HTTPS or localhost.',
      },
    })
  }
}
