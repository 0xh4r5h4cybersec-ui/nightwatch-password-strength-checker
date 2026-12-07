import { useCallback, useEffect, useRef, useState } from 'react'
import { sha1 } from '../features/breach/hashUtils'
import { checkHibp } from '../features/breach/hibpChecker'
import { MAX_DATASET_BYTES } from '../features/breach/localDataset'
import type { BreachResult } from '../features/breach/localDataset'
import { MAX_PASSWORD_LENGTH } from '../features/strength/limits'
import type { Analysis } from '../features/strength/strengthAnalyzer'

type DatasetMessage =
  | { size: number }
  | { progress: number }
  | { error: string }
  | { id: number; result: BreachResult }

export function usePasswordAnalysis() {
  const [password, setPassword] = useState('')
  const [analysis, setAnalysis] = useState<Analysis>()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [dataset, setDataset] = useState({
    size: 0,
    progress: 0,
    busy: false,
    error: '',
  })
  const [local, setLocal] = useState<BreachResult>()
  const [online, setOnline] = useState<BreachResult>()
  const [onlineBusy, setOnlineBusy] = useState(false)
  const strengthWorker = useRef<Worker | null>(null)
  const datasetWorker = useRef<Worker | null>(null)
  const onlineRequest = useRef<AbortController | null>(null)
  const revision = useRef(0)
  const strengthInFlight = useRef(false)
  const pendingAnalysis = useRef<number | undefined>(undefined)

  useEffect(() => {
    try {
      const worker = new Worker(
        new URL('../workers/strengthWorker.ts', import.meta.url),
        { type: 'module' },
      )
      strengthWorker.current = worker
      worker.onmessage = ({
        data,
      }: MessageEvent<{ id: number; result: Analysis | null }>) => {
        strengthInFlight.current = false
        if (data.id !== revision.current) return
        setBusy(false)
        setAnalysis(data.result ?? undefined)
        if (!data.result) setError('Password analysis could not be completed.')
      }
      worker.onerror = () => {
        worker.terminate()
        strengthWorker.current = null
        strengthInFlight.current = false
        setBusy(false)
        setError('The strength worker could not run.')
      }
    } catch {
      strengthWorker.current = null
    }
    return () => {
      strengthWorker.current?.terminate()
      datasetWorker.current?.terminate()
      onlineRequest.current?.abort()
    }
  }, [])

  function cancelOnline() {
    onlineRequest.current?.abort()
    onlineRequest.current = null
    setOnline(undefined)
    setOnlineBusy(false)
  }

  function updatePassword(value: string) {
    revision.current++
    window.clearTimeout(pendingAnalysis.current)
    cancelOnline()
    setBusy(Boolean(value) && value.length <= MAX_PASSWORD_LENGTH)
    setPassword(value.length <= MAX_PASSWORD_LENGTH ? value : '')
    setAnalysis(undefined)
    setLocal(undefined)
    setError(
      value.length > MAX_PASSWORD_LENGTH
        ? 'The input exceeds the 256 UTF-16 code unit limit.'
        : '',
    )
  }

  const analyze = useCallback(
    function runAnalysis() {
      window.clearTimeout(pendingAnalysis.current)
      if (!password) return
      const worker = strengthWorker.current
      if (!worker) {
        setBusy(false)
        setError(
          'The strength worker is unavailable. Reload the page to retry.',
        )
        return
      }
      if (strengthInFlight.current) {
        pendingAnalysis.current = window.setTimeout(runAnalysis, 120)
        return
      }
      const id = revision.current
      strengthInFlight.current = true
      setError('')
      setBusy(true)
      worker.postMessage({ password, id })
      if (dataset.size) datasetWorker.current?.postMessage({ password, id })
    },
    [password, dataset.size],
  )

  useEffect(() => {
    if (!password) return
    pendingAnalysis.current = window.setTimeout(analyze, 120)
    return () => window.clearTimeout(pendingAnalysis.current)
  }, [analyze, password])

  function clearDataset() {
    datasetWorker.current?.terminate()
    datasetWorker.current = null
    setLocal(undefined)
    setDataset({ size: 0, progress: 0, busy: false, error: '' })
  }

  function importDataset(file: File) {
    clearDataset()
    if (!file.size || file.size > MAX_DATASET_BYTES) {
      setDataset({
        size: 0,
        progress: 0,
        busy: false,
        error: 'Choose a nonempty text file up to 64 MiB.',
      })
      return
    }
    function fail(message: string) {
      clearDataset()
      setDataset({ size: 0, progress: 0, busy: false, error: message })
    }
    try {
      const worker = new Worker(
        new URL('../workers/datasetWorker.ts', import.meta.url),
        { type: 'module' },
      )
      datasetWorker.current = worker
      setDataset({ size: 0, progress: 0, busy: true, error: '' })
      worker.onerror = () => {
        if (datasetWorker.current === worker) fail('The dataset worker failed.')
      }
      worker.onmessage = ({ data }: MessageEvent<DatasetMessage>) => {
        if (datasetWorker.current !== worker) return
        if ('size' in data)
          setDataset({ size: data.size, progress: 100, busy: false, error: '' })
        if ('progress' in data)
          setDataset((current) => ({ ...current, progress: data.progress }))
        if ('error' in data) fail(data.error)
        if ('id' in data && data.id === revision.current) setLocal(data.result)
      }
      worker.postMessage({ file })
    } catch {
      fail('The dataset worker could not be started.')
    }
  }

  async function loadGeneratedPassword(produce: () => Promise<string>) {
    const id = revision.current
    const value = await produce()
    if (id !== revision.current) return false
    updatePassword(value)
    return true
  }

  async function checkOnline() {
    if (!password || !analysis || onlineBusy) return
    const controller = new AbortController()
    onlineRequest.current = controller
    setOnline(undefined)
    setOnlineBusy(true)
    try {
      const hash = await sha1(password)
      if (controller.signal.aborted) return
      const result = await checkHibp(hash, controller.signal)
      if (!controller.signal.aborted) setOnline(result)
    } catch {
      if (!controller.signal.aborted)
        setOnline({
          status: 'unavailable',
          reason: 'Local hashing requires HTTPS or localhost.',
        })
    } finally {
      if (onlineRequest.current === controller) {
        onlineRequest.current = null
        setOnlineBusy(false)
      }
    }
  }

  return {
    password,
    updatePassword,
    analysis,
    analyze,
    busy,
    error,
    dataset,
    importDataset,
    clearDataset,
    local,
    online,
    onlineBusy,
    checkOnline,
    loadGeneratedPassword,
    cancelOnline,
  }
}
