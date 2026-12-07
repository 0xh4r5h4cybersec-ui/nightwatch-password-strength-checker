import { analyzeStrength } from '../features/strength/strengthAnalyzer'

self.onmessage = ({ data }: MessageEvent<{ password: string; id: number }>) => {
  try {
    self.postMessage({ id: data.id, result: analyzeStrength(data.password) })
  } catch {
    self.postMessage({ id: data.id, result: null })
  }
}
