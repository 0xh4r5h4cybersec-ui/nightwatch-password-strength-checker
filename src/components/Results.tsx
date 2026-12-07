import {
  Activity,
  BookOpen,
  Clock3,
  Fingerprint,
  Lightbulb,
  Ruler,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { Analysis } from '../features/strength/strengthAnalyzer'
import { patterns } from '../features/strength/patterns'

const labels = ['Very Weak', 'Weak', 'Fair', 'Strong', 'Very Strong']
const scenarios = [
  ['Online · throttled', '100 guesses/hour'],
  ['Online · unthrottled', '10 guesses/sec'],
  ['Offline · slow hash', '10,000 guesses/sec'],
  ['Offline · fast hash', '10 billion guesses/sec'],
]

function Card({
  icon: Icon,
  title,
  children,
}: {
  icon: LucideIcon
  title: string
  children: React.ReactNode
}) {
  return (
    <article className="panel result-card">
      <h3>
        <Icon size={17} />
        {title}
      </h3>
      {children}
    </article>
  )
}

export function Results({
  analysis,
  busy,
  tips,
}: {
  analysis?: Analysis
  busy: boolean
  tips: string[]
}) {
  const score = analysis?.score
  return (
    <section className="results" aria-labelledby="results-title">
      <div className="results-heading">
        <h2 id="results-title">Analysis results</h2>
        <span className="micro">
          <i />{' '}
          {busy
            ? 'ANALYZING'
            : analysis
              ? 'ANALYSIS COMPLETE'
              : 'AWAITING INPUT'}
        </span>
      </div>
      <div className="result-grid">
        <Card icon={Activity} title="Password strength">
          <strong className={`metric score-${score ?? 'pending'}`}>
            {score === undefined ? '—' : labels[score]}
          </strong>
          <div
            className={`meter score-${score ?? 'pending'}`}
            {...(score === undefined
              ? { 'aria-hidden': true }
              : {
                  role: 'meter',
                  'aria-label': 'Strength score',
                  'aria-valuemin': 0,
                  'aria-valuemax': 4,
                  'aria-valuenow': score,
                  'aria-valuetext': `${labels[score]}, ${score} out of 4`,
                })}
          >
            {labels.map((label, index) => (
              <span
                aria-hidden="true"
                key={label}
                className={
                  score !== undefined && index <= score ? 'filled' : ''
                }
              />
            ))}
          </div>
          <p>
            {analysis
              ? `Score ${score}/4 · ${analysis.warning || (analysis.score >= 3 ? 'Higher estimated guessing resistance.' : 'The estimator predicts a lower guessing cost.')}`
              : 'Five levels of estimated guessing resistance.'}
          </p>
        </Card>
        <Card icon={Ruler} title="Password length">
          <strong className="metric">{analysis?.length ?? '—'}</strong>
          <p>
            {analysis
              ? `Unicode code points · ${analysis.characterTypes}/4 character groups`
              : 'Unicode code points and character diversity.'}
          </p>
        </Card>
        <Card icon={BookOpen} title="Common password">
          <strong
            className={`metric ${analysis?.commonPassword ? 'error' : ''}`}
          >
            {analysis
              ? analysis.commonPassword
                ? 'Pattern detected'
                : 'No match detected'
              : '—'}
          </strong>
          <p>
            {analysis?.commonPassword
              ? 'A common-password dictionary entry matched all or part of the input.'
              : 'Uses the estimator’s common-password dictionary.'}
          </p>
        </Card>
        <Card icon={Clock3} title="Estimated crack time">
          {analysis ? (
            <dl className="times">
              {scenarios.map(([name, rate], i) => (
                <div key={name}>
                  <dt>
                    {name}
                    <small>{rate}</small>
                  </dt>
                  <dd>{analysis.times[i]}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <>
              <strong className="metric">—</strong>
              <p>Online guessing and offline hash attacks.</p>
            </>
          )}
          {analysis && (
            <p>
              Approximate estimates for fixed guessing rates. Real attacks vary.
            </p>
          )}
        </Card>
        <Card icon={Fingerprint} title="Predictability">
          {analysis ? (
            analysis.patterns.length ? (
              <ul className="pattern-list">
                {analysis.patterns.map((pattern) => (
                  <li key={pattern}>
                    <strong>{patterns[pattern][0]}</strong>
                    <span>
                      {patterns[pattern][1]} {patterns[pattern][2]}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No predictable pattern contributed to the estimate.</p>
            )
          ) : (
            <>
              <strong className="metric">—</strong>
              <p>
                Dictionary, keyboard, date, sequence and repetition patterns.
              </p>
            </>
          )}
        </Card>
        <Card icon={Lightbulb} title="Security recommendations">
          {tips.length ? (
            <ul className="pattern-list">
              {tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          ) : (
            <>
              <strong className="metric">—</strong>
              <p>Recommendations based on the analysis and breach checks.</p>
            </>
          )}
        </Card>
      </div>
    </section>
  )
}
