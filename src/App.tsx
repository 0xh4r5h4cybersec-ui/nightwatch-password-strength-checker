import { useRef, useState } from 'react'
import {
  ArrowUpRight,
  Download,
  GitFork,
  LockKeyhole,
  Radio,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { InstallControls } from './components/InstallControls'
import { AdvancedTools } from './components/AdvancedTools'
import { PasswordInput } from './components/PasswordInput'
import { Results } from './components/Results'
import { BreachChecker } from './components/BreachChecker'
import { usePasswordAnalysis } from './hooks/usePasswordAnalysis'
import { recommend } from './features/recommendations/recommendationEngine'

const repository = import.meta.env.VITE_REPOSITORY_URL

export default function App() {
  const model = usePasswordAnalysis()
  const [maskVersion, setMaskVersion] = useState(0)
  const [enabled, setEnabled] = useState(false)
  const settings = useRef<HTMLDialogElement>(null)
  const { analysis, local, online } = model
  const tips = analysis ? recommend(analysis, local, online) : []

  function changeConsent(value: boolean) {
    setEnabled(value)
    if (!value) model.cancelOnline()
  }

  function exportReport() {
    if (!analysis) return
    const report = {
      version: '1.0.0',
      score: analysis.score,
      passwordLength: analysis.length,
      patterns: analysis.patterns,
      crackTimes: {
        onlineThrottled: analysis.times[0],
        onlineUnthrottled: analysis.times[1],
        offlineSlowHash: analysis.times[2],
        offlineFastHash: analysis.times[3],
      },
      breach: {
        local: local?.status ?? 'unavailable',
        hibp: online?.status ?? 'unavailable',
      },
      recommendations: tips,
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'nightwatch-report.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <header className="topbar">
        <div className="shell topbar-inner">
          <div className="brand">
            <img src="./favicon.svg" width="44" height="44" alt="" />
            <div>
              <strong>
                Night<span>Watch</span>
              </strong>
              <small>PASSWORD SECURITY ANALYZER</small>
            </div>
          </div>
          <div className="header-tools">
            <span className="header-status">
              <i /> LOCAL ANALYSIS ACTIVE
            </span>
            <span className="header-privacy">
              <LockKeyhole size={14} /> NO PASSWORD STORAGE
            </span>
            <button
              className="icon-button settings"
              aria-label="Settings"
              onClick={() => settings.current?.showModal()}
            >
              <Settings size={19} />
            </button>
          </div>
        </div>
      </header>
      <main className="shell">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-copy">
            <div className="eyebrow">
              <Radio size={15} /> PASSWORD SECURITY ANALYZER
            </div>
            <h1 id="hero-title">
              How secure is
              <br className="desktop-break" /> your <em>password?</em>
            </h1>
            <p>
              Analyze password strength, identify security weaknesses, and check
              exposure against known compromised-password datasets.
            </p>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" />
            <div className="orbit orbit-two" />
            <div className="orbit orbit-three" />
            <div className="axis axis-x" />
            <div className="axis axis-y" />
            <div className="shield">
              <div className="shield-fill" />
            </div>
            <LockKeyhole className="shield-lock" size={48} strokeWidth={1.35} />
            <span className="art-label art-top">LOCAL PROCESSING</span>
            <span className="art-label art-bottom">OFFLINE READY</span>
          </div>
        </section>
        <PasswordInput key={maskVersion} {...model} />
        <Results analysis={analysis} busy={model.busy} tips={tips} />
        <AdvancedTools
          password={model.password}
          guesses={analysis?.guesses}
          onGenerate={async (produce) => {
            const applied = await model.loadGeneratedPassword(produce)
            if (applied) setMaskVersion((version) => version + 1)
            return applied
          }}
        />
        <BreachChecker
          {...model}
          enabled={enabled}
          setEnabled={changeConsent}
        />
        {analysis && (
          <div className="export-row">
            <span>Export includes analysis metadata only.</span>
            <button className="button secondary" onClick={exportReport}>
              <Download size={16} /> Export JSON
            </button>
          </div>
        )}
      </main>
      <footer className="footer">
        <div className="shell footer-inner">
          <div className="footer-brand">
            <ShieldCheck size={22} />{' '}
            <div>
              <strong>NightWatch</strong>
              <p>Your password. Your privacy. Your security.</p>
            </div>
          </div>
          <div className="footer-meta">
            <span>Built with React, zxcvbn-ts and Web Crypto</span>
            {repository ? (
              <a href={repository} target="_blank" rel="noreferrer">
                <GitFork size={15} /> GitHub <ArrowUpRight size={12} />
              </a>
            ) : (
              <span>
                <GitFork size={15} /> GitHub · repository pending
              </span>
            )}
            <span className="micro">v1.0.0</span>
          </div>
        </div>
      </footer>
      <dialog
        ref={settings}
        aria-labelledby="settings-title"
        className="panel dialog"
      >
        <div className="dialog-heading">
          <h2 id="settings-title">Settings</h2>
          <form method="dialog">
            <button className="icon-button" aria-label="Close settings">
              <X size={20} />
            </button>
          </form>
        </div>
        <p>
          Online breach checking sends the first five characters of your locally
          generated SHA-1 hash to the HIBP service. Your original password and
          complete hash are never transmitted.
        </p>
        <label className="consent">
          <input
            type="checkbox"
            checked={enabled}
            onChange={(event) => changeConsent(event.target.checked)}
          />{' '}
          Enable online check
        </label>
        <p>
          This setting lasts until the page reloads. Initiate an online check
          with the Check HIBP button in Breach exposure.
        </p>
        <InstallControls />
      </dialog>
    </>
  )
}
