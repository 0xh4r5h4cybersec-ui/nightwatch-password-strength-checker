import { useRef, useState } from 'react'
import { ArrowRight, Eye, EyeOff, KeyRound, ScanLine, X } from 'lucide-react'
import type { usePasswordAnalysis } from '../hooks/usePasswordAnalysis'

type Props = Pick<
  ReturnType<typeof usePasswordAnalysis>,
  'password' | 'updatePassword' | 'analyze' | 'error'
>

export function PasswordInput({
  password,
  updatePassword,
  analyze,
  error,
}: Props) {
  const [visible, setVisible] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  return (
    <section className="panel input-panel" aria-labelledby="input-title">
      <div className="section-heading">
        <span className="icon-box">
          <ScanLine size={20} />
        </span>
        <div>
          <h2 id="input-title">Password input</h2>
          <p>Strength updates as you type. Analysis runs in this browser.</p>
        </div>
      </div>
      <form
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault()
          analyze()
        }}
      >
        <label className="sr-only" htmlFor="password">
          Password to analyze
        </label>
        <div className="input-wrap">
          <KeyRound size={18} />
          <input
            ref={inputRef}
            id="password"
            type={visible && password ? 'text' : 'password'}
            value={password}
            onChange={(event) => {
              const value = event.target.value
              if (!value) setVisible(false)
              updatePassword(value)
            }}
            placeholder="Enter a password to analyze"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={error ? 'password-error' : undefined}
          />
          <button
            type="button"
            className="icon-button"
            aria-label={visible ? 'Hide password' : 'Show password'}
            onClick={() => setVisible(!visible)}
            disabled={!password}
          >
            {visible ? <EyeOff size={19} /> : <Eye size={19} />}
          </button>
        </div>
        {error && (
          <p className="error" id="password-error" role="alert">
            {error}
          </p>
        )}
        <div className="input-actions">
          <span className="micro count">
            {Array.from(password).length} characters
          </span>
          <button
            type="button"
            className="button secondary"
            disabled={!password && !error}
            onClick={() => {
              setVisible(false)
              updatePassword('')
              inputRef.current?.focus()
            }}
          >
            <X size={16} /> Clear
          </button>
          <button className="button primary" disabled={!password}>
            Analyze Password <ArrowRight size={17} />
          </button>
        </div>
      </form>
    </section>
  )
}
