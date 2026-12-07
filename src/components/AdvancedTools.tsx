import { useState } from 'react'
import { Copy, Gauge, ListChecks, Shuffle } from 'lucide-react'
import {
  generatePassphrase,
  generatePassword,
} from '../features/generator/generate'
import { checkPolicy, policyRules } from '../features/policy/checkPolicy'
import type { PolicyRule } from '../features/policy/checkPolicy'
import { estimateAtRate } from '../features/strength/scenario'

type Props = {
  password: string
  guesses?: number
  onGenerate: (produce: () => Promise<string>) => Promise<boolean>
}

export function AdvancedTools({ password, guesses, onGenerate }: Props) {
  const [kind, setKind] = useState<'password' | 'passphrase'>('password')
  const [passwordLength, setPasswordLength] = useState('24')
  const [wordCount, setWordCount] = useState('6')
  const [generatorStatus, setGeneratorStatus] = useState('')
  const [generating, setGenerating] = useState(false)
  const [minimum, setMinimum] = useState('15')
  const [required, setRequired] = useState<PolicyRule[]>([])
  const [rate, setRate] = useState('100000')
  // The generation result goes straight into the masked input.
  async function generate() {
    setGenerating(true)
    setGeneratorStatus('')
    try {
      const applied = await onGenerate(async () =>
        kind === 'password'
          ? generatePassword(Number(passwordLength))
          : generatePassphrase(Number(wordCount)),
      )
      setGeneratorStatus(
        applied
          ? 'Generated and loaded into the password field.'
          : 'The input changed during generation. Generate again to replace it.',
      )
    } catch {
      setGeneratorStatus('Generation failed. Check the length and try again.')
    } finally {
      setGenerating(false)
    }
  }

  async function copy() {
    if (!password) return
    try {
      await navigator.clipboard.writeText(password)
      setGeneratorStatus(
        'Copied. Your clipboard or clipboard history may retain it.',
      )
    } catch {
      setGeneratorStatus(
        'Clipboard access failed. Check your browser permissions.',
      )
    }
  }

  const policy = checkPolicy(password, Number(minimum), required)
  const customTime =
    guesses === undefined ? null : estimateAtRate(guesses, Number(rate))
  const modeLength = kind === 'password' ? passwordLength : wordCount
  return (
    <section className="panel advanced-panel" aria-labelledby="advanced-title">
      <div className="section-heading">
        <span className="icon-box">
          <Shuffle size={20} />
        </span>
        <div>
          <h2 id="advanced-title">Password tools</h2>
          <p>
            Generate a password, check site rules, or compare guessing rates.
          </p>
        </div>
      </div>
      <div className="advanced-grid">
        <div className="subpanel">
          <h3>
            <Shuffle size={17} /> Generator
          </h3>
          <label className="tool-field">
            Generate
            <select
              value={kind}
              onChange={(event) =>
                setKind(
                  event.target.value === 'passphrase'
                    ? 'passphrase'
                    : 'password',
                )
              }
            >
              <option value="password">Random password</option>
              <option value="passphrase">Random passphrase</option>
            </select>
          </label>
          <label className="tool-field">
            {kind === 'password' ? 'Password length' : 'Passphrase word count'}
            <input
              type="number"
              step="1"
              min={kind === 'password' ? 16 : 4}
              max={kind === 'password' ? 64 : 10}
              value={modeLength}
              onChange={(event) =>
                (kind === 'password' ? setPasswordLength : setWordCount)(
                  event.target.value,
                )
              }
            />
          </label>
          <div className="breach-actions">
            <button
              className="button primary"
              disabled={generating}
              onClick={generate}
            >
              {generating ? 'Generating…' : 'Generate and analyze'}
            </button>
            <button
              className="button secondary"
              disabled={!password}
              onClick={copy}
            >
              <Copy size={15} /> Copy password
            </button>
          </div>
          <p role="status" className="tool-status">
            {generatorStatus}
          </p>
        </div>
        <div className="subpanel">
          <h3>
            <ListChecks size={17} /> Site policy
          </h3>
          <label className="tool-field">
            Minimum length{' '}
            <input
              type="number"
              min="1"
              max="256"
              step="1"
              value={minimum}
              onChange={(event) => setMinimum(event.target.value)}
            />
          </label>
          <fieldset className="policy-rules">
            <legend className="sr-only">Site password rules</legend>
            {(Object.keys(policyRules) as PolicyRule[]).map((rule) => (
              <label className="consent" key={rule}>
                <input
                  type="checkbox"
                  checked={required.includes(rule)}
                  onChange={(event) =>
                    setRequired(
                      event.target.checked
                        ? [...required, rule]
                        : required.filter((item) => item !== rule),
                    )
                  }
                />
                {policyRules[rule].label}
              </label>
            ))}
          </fieldset>
          {policy && (
            <ul className="policy-results">
              {policy.map((rule) => (
                <li key={rule.label}>
                  <span className={rule.met ? 'score-4' : 'error'}>
                    {rule.met ? 'Met' : 'Unmet'}
                  </span>{' '}
                  · {rule.label}
                </li>
              ))}
            </ul>
          )}
          <p>Policy compliance is separate from guessing resistance.</p>
        </div>
        <div className="subpanel">
          <h3>
            <Gauge size={17} /> Custom attack scenario
          </h3>
          <label className="tool-field">
            Guesses per second{' '}
            <input
              type="number"
              min="0.01"
              max="1e15"
              step="any"
              value={rate}
              onChange={(event) => setRate(event.target.value)}
            />
          </label>
          <strong className="metric score-4">{customTime ?? '—'}</strong>
          <p>
            {guesses === undefined
              ? 'Enter a password to see the estimate.'
              : customTime
                ? 'Uses the estimator’s guess count at your chosen rate. Real attack speeds vary.'
                : 'Enter a rate from 0.01 to 1 quadrillion guesses per second.'}
          </p>
        </div>
      </div>
    </section>
  )
}
