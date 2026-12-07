import { useEffect, useState } from 'react'

interface InstallPrompt extends Event {
  prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export function InstallControls() {
  const [prompt, setPrompt] = useState<InstallPrompt>()
  const [offline, setOffline] = useState(false)
  const [installed, setInstalled] = useState(
    () => matchMedia('(display-mode: standalone)').matches,
  )

  useEffect(() => {
    let mounted = true
    function savePrompt(event: Event) {
      event.preventDefault()
      setPrompt(event as InstallPrompt)
    }
    function saveInstalled() {
      setInstalled(true)
      setPrompt(undefined)
    }
    window.addEventListener('beforeinstallprompt', savePrompt)
    window.addEventListener('appinstalled', saveInstalled)
    if (import.meta.env.PROD && 'serviceWorker' in navigator) {
      void navigator.serviceWorker.ready.then(() => {
        if (mounted) setOffline(true)
      })
    }
    return () => {
      mounted = false
      window.removeEventListener('beforeinstallprompt', savePrompt)
      window.removeEventListener('appinstalled', saveInstalled)
    }
  }, [])

  async function install() {
    if (!prompt) return
    setPrompt(undefined)
    try {
      const result = await prompt.prompt()
      if (result.outcome === 'accepted') setInstalled(true)
    } catch {
      // The browser menu remains available if a deferred prompt expires.
    }
  }

  return (
    <div className="install-controls">
      <h3>Install and use offline</h3>
      <p role="status">
        {offline
          ? 'Offline assets ready.'
          : 'Offline mode becomes ready after the production app caches its assets.'}
      </p>
      {installed ? (
        <p>NightWatch is installed.</p>
      ) : prompt ? (
        <button className="button secondary" onClick={install}>
          Install NightWatch
        </button>
      ) : (
        <p>
          Use your browser’s Install or Add to Home Screen option when
          available.
        </p>
      )}
    </div>
  )
}
