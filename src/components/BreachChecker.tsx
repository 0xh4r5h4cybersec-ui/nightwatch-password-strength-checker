import { Database, Globe2, ShieldAlert, Upload, X } from 'lucide-react'
import type { BreachResult } from '../features/breach/localDataset'
import type { usePasswordAnalysis } from '../hooks/usePasswordAnalysis'

export function breachLabel(result?: BreachResult) {
  if (result?.status === 'exposed') return 'EXPOSED'
  if (result?.status === 'not-found') return 'NOT FOUND'
  return 'UNAVAILABLE'
}

function Status({
  result,
  pending,
  fallback,
}: {
  result?: BreachResult
  pending?: boolean
  fallback: string
}) {
  return (
    <div role="status" className="breach-status">
      <span className={`badge ${result?.status ?? ''}`}>
        {pending ? 'CHECKING' : breachLabel(result)}
      </span>
      <span>
        {pending
          ? 'Waiting for the range response.'
          : result?.status === 'exposed'
            ? result.count === null
              ? 'Match found. No count provided.'
              : `${result.count.toLocaleString()} occurrences`
            : result?.status === 'not-found'
              ? 'No match in this source.'
              : (result?.reason ?? fallback)}
      </span>
    </div>
  )
}

type Props = Pick<
  ReturnType<typeof usePasswordAnalysis>,
  | 'dataset'
  | 'importDataset'
  | 'clearDataset'
  | 'local'
  | 'online'
  | 'onlineBusy'
  | 'checkOnline'
  | 'analysis'
> & { enabled: boolean; setEnabled: (enabled: boolean) => void }

export function BreachChecker(props: Props) {
  const {
    dataset,
    importDataset,
    clearDataset,
    local,
    online,
    onlineBusy,
    checkOnline,
    analysis,
    enabled,
    setEnabled,
  } = props
  return (
    <section className="panel breach-panel" aria-labelledby="breach-title">
      <div className="section-heading">
        <span className="icon-box cyan">
          <ShieldAlert size={20} />
        </span>
        <div>
          <h2 id="breach-title">Breach exposure</h2>
          <p>
            Check the password against a local dataset or Have I Been Pwned.
          </p>
        </div>
      </div>
      <div className="breach-grid">
        <div className="subpanel">
          <h3>
            <Database size={17} /> Local dataset
          </h3>
          <p>
            Import a UTF-8 text file up to 64 MiB. Each line contains a SHA-1
            hash and an optional positive count (<code>SHA1_HASH:COUNT</code>).
          </p>
          <div className="breach-actions">
            <label className="button secondary file-button">
              <Upload size={16} /> Import dataset
              <input
                className="sr-only"
                type="file"
                accept=".txt,.csv,text/plain"
                aria-label="Import dataset"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  event.target.value = ''
                  if (file) importDataset(file)
                }}
              />
            </label>
            {(dataset.size > 0 || dataset.busy) && (
              <button className="button secondary" onClick={clearDataset}>
                <X size={16} />{' '}
                {dataset.busy ? 'Cancel import' : 'Clear dataset'}
              </button>
            )}
          </div>
          {dataset.busy && (
            <progress
              className="dataset-progress"
              aria-label="Dataset import progress"
              value={dataset.progress}
              max={100}
            />
          )}
          {dataset.error && (
            <p className="error" role="alert">
              {dataset.error}
            </p>
          )}
          <Status
            result={local}
            fallback={
              dataset.busy
                ? `Importing dataset… ${dataset.progress}%`
                : dataset.size
                  ? `${dataset.size.toLocaleString()} unique hashes loaded. Type a password to check this dataset.`
                  : 'No dataset loaded.'
            }
          />
          {dataset.size > 0 && local && (
            <p>
              {dataset.size.toLocaleString()} unique hashes loaded in memory.
            </p>
          )}
        </div>
        <div className="subpanel">
          <h3>
            <Globe2 size={17} /> Online range check
          </h3>
          <p id="hibp-consent">
            Online breach checking sends the first five characters of your
            locally generated SHA-1 hash to the HIBP service. Your original
            password and complete hash are never transmitted.
          </p>
          <div className="breach-actions">
            <label className="consent">
              <input
                type="checkbox"
                checked={enabled}
                onChange={(event) => setEnabled(event.target.checked)}
                aria-describedby="hibp-consent"
              />{' '}
              Enable online check
            </label>
            <button
              className="button secondary"
              disabled={!enabled || !analysis || onlineBusy}
              onClick={checkOnline}
            >
              Check HIBP
            </button>
          </div>
          <Status
            result={online}
            pending={onlineBusy}
            fallback={
              enabled
                ? 'Enter a password, then select Check HIBP.'
                : 'Online checking is disabled.'
            }
          />
        </div>
      </div>
      <p className="breach-note">
        A NOT FOUND result applies only to the selected dataset. It cannot
        establish whether a password has ever been compromised.
      </p>
    </section>
  )
}
