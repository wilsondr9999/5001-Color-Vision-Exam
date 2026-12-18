// The exam screen, ported from CVE Test Form.vb, with the original's results dialog,
// About box and message boxes, behind a first-visit license agreement.

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { APP_INFO } from './appInfo'
import { Dialog } from './components/Dialog'
import { LicenseDialog } from './components/LicenseDialog'
import { PlateCanvas } from './components/PlateCanvas'
import { ReadMe } from './components/ReadMe'
import {
  type ExamPlate,
  NO_NUMBER,
  PLATE_COUNT,
  RESULTS_DISCLAIMER,
  SLOW_FACTOR,
  type ResultRow,
  buildSequence,
  createExamPlate,
  formatSeconds,
  interpretResults,
  scoreExam,
} from './engine/exam'
import { EXAMPLE_NUMBERS, examplePlate } from './engine/plate'
import { defaultRng, seededRng } from './engine/random'
import { readConsent, recordConsent } from './license'

type State =
  | { phase: 'idle' }
  | { phase: 'instructions' }
  | { phase: 'exam'; plates: ExamPlate[]; answers: number[]; seconds: number[] }
  | { phase: 'results'; rows: ResultRow[]; completedAt: Date }

function newExam(): ExamPlate[] {
  return buildSequence(defaultRng).map((kind) => createExamPlate(defaultRng, kind))
}

/** The instructions' example plate. Fixed seed, so it looks the same every time. */
const EXAMPLE_PLATE = examplePlate(seededRng(2026))

/** Keyboard shortcut for "I Cannot See a Number". */
const NO_NUMBER_KEY = 'N'

export default function App() {
  const [state, setState] = useState<State>({ phase: 'idle' })
  const [aboutOpen, setAboutOpen] = useState(false)
  const [licenseAccepted, setLicenseAccepted] = useState(readConsent)
  const [licenseViewOpen, setLicenseViewOpen] = useState(false)
  const [readMeOpen, setReadMeOpen] = useState(false)

  const exam = state.phase === 'exam' ? state : null
  const index = exam ? exam.answers.length : 0
  const current = exam ? exam.plates[index] : null

  // A dialog opened during the exam (About, Read Me, license) pauses the plate timer.
  const timerPaused = aboutOpen || readMeOpen || licenseViewOpen || !licenseAccepted

  function answer(value: number, seconds: number) {
    if (!exam) return
    const answers = [...exam.answers, value]
    const times = [...exam.seconds, seconds]
    if (answers.length < exam.plates.length) {
      setState({ ...exam, answers, seconds: times })
    } else {
      setState({ phase: 'results', rows: scoreExam(exam.plates, answers, times), completedAt: new Date() })
    }
  }

  return (
    <div className="app">
      <header className="app-header">
        <img className="title-eye" src={`${import.meta.env.BASE_URL}eye.jpg`} alt="" width={64} height={64} />
        <h1>{APP_INFO.title}</h1>
        <button onClick={() => setAboutOpen(true)}>About</button>
      </header>

      <main className="app-main">
        <section className="info">
          {exam ? (
            <ExamInfo />
          ) : (
            <PreExamInfo onStart={() => setState({ phase: 'instructions' })} disabled={state.phase !== 'idle'} />
          )}
        </section>

        <section className="exam">
          {exam && <ExamProgress current={index + 1} total={PLATE_COUNT} />}
          <PlateCanvas
            plate={current?.plate ?? null}
            label={current ? `Test plate ${index + 1} of ${PLATE_COUNT}` : 'No plate shown'}
          />
          {exam && <AnswerForm key={index} onAnswer={answer} paused={timerPaused} />}
        </section>
      </main>

      <footer className="app-footer">
        <span>
          {APP_INFO.title} {APP_INFO.version}
        </span>
        <span>{APP_INFO.copyright}</span>
        <span>
          Licensed under the GNU AGPL v3 or later ·{' '}
          <button type="button" className="link-button" onClick={() => setLicenseViewOpen(true)}>
            View license
          </button>
        </span>
        <span>
          <button type="button" className="link-button" onClick={() => setReadMeOpen(true)}>
            Read Me / FAQ
          </button>
          {' · '}
          <a href={APP_INFO.sourceUrl} target="_blank" rel="noopener noreferrer">
            Source code
          </a>
        </span>
      </footer>

      <Dialog
        title="Exam Start"
        className="instructions-dialog"
        open={state.phase === 'instructions'}
        onClose={() => setState({ phase: 'exam', plates: newExam(), answers: [], seconds: [] })}
      >
        <p>
          You will be shown a series of images that have a two-digit number in them. These images are specifically designed
          to test your color vision, and are called isochromatic plates. When each plate is shown, type the two-digit
          number you see into the small text box at the bottom and click the 'I See this Number' button. If you cannot see
          a number in the plate, click the 'I Cannot See a Number' button, or press the <kbd>{NO_NUMBER_KEY}</kbd> key.
        </p>
        <p>
          Note that there are several 'control' plates used. Some are such that everyone should be able to see a number,
          while some are such that nobody will see a number. Note also that there are plates that have two numbers
          superimposed over each other. Please enter whichever number appears to stand out more. If you can't tell which
          number stands out more, click the 'I Cannot See a Number' button.
        </p>
        <figure className="example">
          <PlateCanvas plate={EXAMPLE_PLATE} maxWidth={400} label="Example plate with two superimposed numbers" />
          <figcaption>
            Example: this plate has two numbers superimposed. {EXAMPLE_NUMBERS.strong} stands out much more than the faint{' '}
            {EXAMPLE_NUMBERS.faint}, so you would enter {EXAMPLE_NUMBERS.strong}.
          </figcaption>
        </figure>
      </Dialog>

      <Dialog
        title="Exam Results"
        className="results-dialog"
        open={state.phase === 'results'}
        onClose={() => setState({ phase: 'idle' })}
        actions={state.phase === 'results' && <SavePdfButton rows={state.rows} completedAt={state.completedAt} />}
      >
        {state.phase === 'results' && <Results rows={state.rows} />}
      </Dialog>

      <Dialog title={`About ${APP_INFO.title}`} className="about-dialog" open={aboutOpen} onClose={() => setAboutOpen(false)}>
        <div className="about">
          <img src={`${import.meta.env.BASE_URL}cve-logo.png`} alt="" width={120} height={262} />
          <div>
            <p className="about-product">{APP_INFO.title}</p>
            <p>Version {APP_INFO.version}</p>
            <p>{APP_INFO.copyright}</p>
            <p>{APP_INFO.company}</p>
            <p className="about-description">{APP_INFO.description}</p>
            <p className="about-description">{APP_INFO.licenseNotice}</p>
            <p className="about-source">
              Source code:{' '}
              <a href={APP_INFO.sourceUrl} target="_blank" rel="noopener noreferrer">
                {APP_INFO.sourceUrl.replace(/^https:\/\//, '')}
              </a>
            </p>
            <button type="button" onClick={() => setLicenseViewOpen(true)}>
              View License
            </button>
          </div>
        </div>
      </Dialog>

      <Dialog
        title="Read Me / FAQ"
        className="readme-dialog"
        open={readMeOpen}
        onClose={() => setReadMeOpen(false)}
        closeLabel="Close"
      >
        <ReadMe />
      </Dialog>

      <LicenseDialog open={licenseViewOpen} mode="view" onDone={() => setLicenseViewOpen(false)} />

      <LicenseDialog
        open={!licenseAccepted}
        mode="accept"
        onDone={() => {
          recordConsent()
          setLicenseAccepted(true)
        }}
      />
    </div>
  )
}

function PreExamInfo({ onStart, disabled }: { onStart: () => void; disabled: boolean }) {
  return (
    <>
      {/* Shown only on small or touch-only screens (see .device-warning in index.css). */}
      <p className="device-warning" role="note">
        <strong>This screen may not be accurate enough.</strong> The exam needs a good-quality monitor; on a phone or
        tablet the results may not be meaningful.
      </p>
      <p>
        This exam will test your color vision. It is designed to find those individuals who may have a color vision
        abnormality or color vision deficiency. It does not detect all subtleties of color vision abnormalities, nor does
        it detect the degree of the abnormality. Click 'About' for more information. Click the 'Start Exam' button below
        to start the color vision exam.
      </p>
      <h2>Before you start</h2>
      <ul>
        <li>Use a good-quality monitor, calibrated if possible. Phones, projectors and TVs are not accurate enough.</li>
        <li>Turn off night-light and blue-light filters (Windows Night Light, macOS Night Shift and True Tone).</li>
        <li>Turn off browser extensions that change page colors, such as dark-mode extensions.</li>
        <li>Sit at a normal viewing distance, in ordinary room lighting.</li>
      </ul>
      <button className="primary start-button" onClick={onStart} disabled={disabled}>
        Start Exam
      </button>
    </>
  )
}

function ExamInfo() {
  return (
    <>
      <h2 className="info-title">How to answer</h2>
      <p>
        Please type the number that you see into the small text box and click the 'I See this Number' button. If you see
        two numbers superimposed over each other, type in the number that stands out more. If you can't see a number, or
        see two numbers superimposed but can't tell which stands out more, click the 'I Cannot See a Number' button.
      </p>
      <p className="shortcuts">
        Keyboard: type two digits and press <kbd>Enter</kbd>, or press <kbd>{NO_NUMBER_KEY}</kbd> if you cannot see a
        number.
      </p>
    </>
  )
}

function ExamProgress({ current, total }: { current: number; total: number }) {
  return (
    <div className="progress">
      <div className="progress-label" aria-live="polite">
        Plate {current} of {total}
      </div>
      <div
        className="progress-track"
        role="progressbar"
        aria-label="Exam progress"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
      >
        <div className="progress-fill" style={{ width: `${(current / total) * 100}%` }} />
      </div>
    </div>
  )
}

/**
 * Times one plate, from when it is shown until it is answered, leaving out any time while
 * `paused` is set or the page is hidden (another tab, minimized window).
 */
function usePlateTimer(paused: boolean): () => number {
  const timer = useRef({ start: 0, pausedAt: null as number | null, pausedTotal: 0 })
  const [hidden, setHidden] = useState(() => document.hidden)
  const stopped = paused || hidden

  useEffect(() => {
    timer.current.start = performance.now()
    const onVisibility = () => setHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    const t = timer.current
    const now = performance.now()
    if (stopped && t.pausedAt === null) t.pausedAt = now
    if (!stopped && t.pausedAt !== null) {
      t.pausedTotal += now - t.pausedAt
      t.pausedAt = null
    }
  }, [stopped])

  return () => {
    const t = timer.current
    const now = performance.now()
    const pausedNow = t.pausedAt === null ? 0 : now - t.pausedAt
    return Math.max(0, now - t.start - t.pausedTotal - pausedNow) / 1000
  }
}

/** Answer entry for one plate. Remounted per plate (key), which clears it and restarts its timer. */
function AnswerForm({ onAnswer, paused }: { onAnswer: (value: number, seconds: number) => void; paused: boolean }) {
  const [text, setText] = useState('')
  const [error, setError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)
  const elapsed = usePlateTimer(paused)
  const finish = (value: number) => onAnswer(value, elapsed())

  useEffect(() => inputRef.current?.focus(), [])

  // The N key answers "I Cannot See a Number", unless a dialog (such as About) is open.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toUpperCase() !== NO_NUMBER_KEY || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (document.querySelector('dialog[open]')) return
      e.preventDefault()
      finish(NO_NUMBER)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  function change(value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 2)
    setText(digits)
    setError(false)
    // As in the original, a complete answer moves focus to the submit button.
    if (digits.length === 2) submitRef.current?.focus()
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    if (text.length < 2) {
      setError(true)
      setText('')
      inputRef.current?.focus()
      return
    }
    finish(Number(text))
  }

  return (
    <form className="answer" onSubmit={submit} noValidate>
      <label className="visually-hidden" htmlFor="answer">
        Number you see
      </label>
      <input
        id="answer"
        ref={inputRef}
        value={text}
        onChange={(e) => change(e.target.value)}
        inputMode="numeric"
        autoComplete="off"
        maxLength={2}
        aria-invalid={error}
        aria-describedby={error ? 'answer-error' : undefined}
      />
      <button ref={submitRef} type="submit" className="primary">
        I See this Number
      </button>
      <button
        type="button"
        className="no-number"
        onClick={() => finish(NO_NUMBER)}
        aria-keyshortcuts={NO_NUMBER_KEY}
      >
        I Cannot See a Number <kbd aria-hidden="true">{NO_NUMBER_KEY}</kbd>
      </button>
      {error && (
        <p id="answer-error" className="answer-error" role="alert">
          Please enter the two-digit number that you see into the small text box before clicking on the "I See This
          Number" button.
        </p>
      )}
    </form>
  )
}

/** Saves the results as a PDF. jsPDF is loaded only when this is first clicked. */
function SavePdfButton({ rows, completedAt }: { rows: ResultRow[]; completedAt: Date }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function save() {
    setBusy(true)
    setFailed(false)
    try {
      const { buildResultsPdf, resultsFileName } = await import('./report/resultsPdf')
      buildResultsPdf(rows, completedAt).save(resultsFileName(completedAt))
    } catch (e) {
      console.error(e)
      setFailed(true)
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      {failed && (
        <span className="dialog-actions-error" role="alert">
          The PDF couldn’t be made. Please try again.
        </span>
      )}
      <button type="button" onClick={save} disabled={busy}>
        {busy ? 'Saving…' : 'Save as PDF'}
      </button>
    </>
  )
}

function Results({ rows }: { rows: ResultRow[] }) {
  const { headline, findings, unreliable } = interpretResults(rows)
  const anySlow = rows.some((r) => r.slow)
  return (
    <>
      <table className="results">
        <thead>
          <tr>
            <th scope="col"></th>
            <th scope="col">Total Plates</th>
            <th scope="col">Answers Consistent with Normal Vision</th>
            <th scope="col">Answers Consistent with Abnormal Vision</th>
            <th scope="col">Average Time per Plate (seconds)</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.kind}>
              <th scope="row">{r.label}</th>
              <td>{r.total}</td>
              <td>{r.normal}</td>
              <td>
                {r.flagged ? (
                  <span className="flag-badge" title="Outside the normal range">
                    {r.abnormal}
                    <span className="visually-hidden"> (outside the normal range)</span>
                  </span>
                ) : (
                  r.abnormal
                )}
              </td>
              <td>
                {r.slow ? (
                  <span className="flag-badge" title={`${SLOW_FACTOR} times or more the time for plates everyone can see`}>
                    {formatSeconds(r.averageSeconds)}
                    <span className="visually-hidden"> (much slower than the plates everyone can see)</span>
                  </span>
                ) : (
                  formatSeconds(r.averageSeconds)
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="interpretation">
        <p className="interpretation-headline">{headline}</p>
        {(findings.length > 0 || anySlow) && (
          <p className="interpretation-key">
            Numbers in an <span className="flag-badge flag-badge-sample">orange box</span> are outside the normal range.
          </p>
        )}
        {findings.length > 0 && (
          <ul>
            {findings.map((f) => (
              <li key={f.kind}>{f.text}</li>
            ))}
          </ul>
        )}
        {anySlow && (
          <p>
            An average time in an orange box is {SLOW_FACTOR} times or more your average time for the plates everyone can
            see. Taking much longer on one type of plate can mean those plates were harder for you to see, even where your
            answers were right.
          </p>
        )}
        {unreliable && findings.length > 1 && (
          <p>Because some control plates were missed, consider taking the exam again before relying on these results.</p>
        )}
        <p className="disclaimer">{RESULTS_DISCLAIMER}</p>
      </div>
    </>
  )
}
