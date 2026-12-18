// The exam screen, ported from CVE Test Form.vb, with the original's results dialog,
// About box and message boxes, behind a first-visit license agreement.

import { type FormEvent, useEffect, useRef, useState } from 'react'
import { APP_INFO } from './appInfo'
import { Dialog } from './components/Dialog'
import { LicenseDialog } from './components/LicenseDialog'
import { PlateCanvas } from './components/PlateCanvas'
import { type ExamPlate, NO_NUMBER, PLATE_COUNT, type ResultRow, buildSequence, createExamPlate, scoreExam } from './engine/exam'
import { defaultRng } from './engine/random'
import { readConsent, recordConsent } from './license'

type State =
  | { phase: 'idle' }
  | { phase: 'instructions' }
  | { phase: 'exam'; plates: ExamPlate[]; answers: number[] }
  | { phase: 'results'; rows: ResultRow[] }

function newExam(): ExamPlate[] {
  return buildSequence(defaultRng).map((kind) => createExamPlate(defaultRng, kind))
}

export default function App() {
  const [state, setState] = useState<State>({ phase: 'idle' })
  const [aboutOpen, setAboutOpen] = useState(false)
  const [licenseAccepted, setLicenseAccepted] = useState(readConsent)
  const [licenseViewOpen, setLicenseViewOpen] = useState(false)

  const exam = state.phase === 'exam' ? state : null
  const index = exam ? exam.answers.length : 0
  const current = exam ? exam.plates[index] : null

  function answer(value: number) {
    if (!exam) return
    const answers = [...exam.answers, value]
    if (answers.length < exam.plates.length) {
      setState({ ...exam, answers })
    } else {
      setState({ phase: 'results', rows: scoreExam(exam.plates, answers) })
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
        <section className="info" aria-live="polite">
          {exam ? (
            <ExamInfo platesToGo={PLATE_COUNT - index} />
          ) : (
            <PreExamInfo onStart={() => setState({ phase: 'instructions' })} disabled={state.phase !== 'idle'} />
          )}
        </section>

        <section className="exam">
          <PlateCanvas
            plate={current?.plate ?? null}
            label={current ? `Test plate ${index + 1} of ${PLATE_COUNT}` : 'No plate shown'}
          />
          {exam && <AnswerForm key={index} onAnswer={answer} />}
        </section>
      </main>

      <Dialog
        title="Exam Start"
        open={state.phase === 'instructions'}
        onClose={() => setState({ phase: 'exam', plates: newExam(), answers: [] })}
      >
        <p>
          You will be shown a series of images that have a two-digit number in them. These images are specifically designed
          to test your color vision, and are called isochromatic plates. When each plate is shown, type the two-digit
          number you see into the small text box at the bottom and click the 'I See this Number' button. If you cannot see
          a number in the plate, click the 'I Cannot See a Number' button.
        </p>
        <p>
          Note that there are several 'control' plates used. Some are such that everyone should be able to see a number,
          while some are such that nobody will see a number. Note also that there are plates that have two numbers
          superimposed over each other. Please enter whichever number appears to stand out more. If you can't tell which
          number stands out more, click the 'I Cannot See a Number' button.
        </p>
      </Dialog>

      <Dialog
        title="Exam Results"
        className="results-dialog"
        open={state.phase === 'results'}
        onClose={() => setState({ phase: 'idle' })}
      >
        {state.phase === 'results' && <ResultsTable rows={state.rows} />}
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

function ExamInfo({ platesToGo }: { platesToGo: number }) {
  return (
    <>
      <p className="plates-to-go">Plates to go: {platesToGo}</p>
      <p>
        Please type the number that you see into the small text box and click the 'I See this Number' button. If you see
        two numbers superimposed over each other, type in the number that stands out more. If you can't see a number, or
        see two numbers superimposed but can't tell which stands out more, click the 'I Cannot See a Number' button.
      </p>
    </>
  )
}

/** Answer entry for one plate. Remounted per plate (key), which clears it. */
function AnswerForm({ onAnswer }: { onAnswer: (value: number) => void }) {
  const [text, setText] = useState('')
  const [error, setError] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const submitRef = useRef<HTMLButtonElement>(null)

  useEffect(() => inputRef.current?.focus(), [])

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
    onAnswer(Number(text))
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
      <button type="button" className="no-number" onClick={() => onAnswer(NO_NUMBER)}>
        I Cannot See a Number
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

function ResultsTable({ rows }: { rows: ResultRow[] }) {
  return (
    <table className="results">
      <thead>
        <tr>
          <th scope="col"></th>
          <th scope="col">Total Plates</th>
          <th scope="col">Answers Consistent with Normal Vision</th>
          <th scope="col">Answers Consistent with Abnormal Vision</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.kind}>
            <th scope="row">{r.label}</th>
            <td>{r.total}</td>
            <td>{r.normal}</td>
            <td className={r.flagged ? 'flagged' : undefined}>{r.abnormal}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
