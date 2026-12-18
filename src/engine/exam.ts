// Exam sequencing and scoring, ported from CVE Test Form.vb.

import { type Plate, type PlateParams, generatePlate } from './plate'
import { type Rng, shuffleFrom } from './random'

export type PlateKind = 'controlAll' | 'controlNone' | 'deutan' | 'protan' | 'tritan'

interface KindInfo {
  label: string
  count: number
  /** The row is flagged when abnormal answers exceed this. */
  flagAbove: number
  params: PlateParams
}

const DETECTION = { lumaNoise: 25, lumaLower: 128, lumaUpper: 128, satLower: 100, satUpper: 100, anomPhaseDiff: 15 }

/** Plate types in exam and results-table order, with the original's parameters. */
export const PLATE_KINDS: Record<PlateKind, KindInfo> = {
  controlAll: {
    label: 'Control Plates - Everybody Can See',
    // 10 (the original had 5), for a steadier baseline answer time.
    count: 10,
    flagAbove: 0,
    params: { type: 'control', lumaNoise: 25, colorLower: -180, colorUpper: 180, phaseDiff: 120 },
  },
  controlNone: {
    label: 'Control Plates - Nobody Can See',
    count: 5,
    flagAbove: 0,
    params: { type: 'control', lumaNoise: 25, colorLower: -180, colorUpper: 180, phaseDiff: 0 },
  },
  deutan: {
    label: 'Deuteranope/Deuteranomalous Detection Plates',
    count: 10,
    flagAbove: 1,
    params: { type: 'deutan', colorLower: 20, colorUpper: 115, ...DETECTION },
  },
  protan: {
    label: 'Protanope/Protanomalous Detection Plates',
    count: 10,
    flagAbove: 1,
    params: { type: 'protan', colorLower: -120, colorUpper: -10, ...DETECTION },
  },
  tritan: {
    label: 'Tritanope Detection Plates',
    count: 5,
    flagAbove: 0,
    params: { type: 'tritan', colorLower: 131, colorUpper: 232, ...DETECTION },
  },
}

export const KIND_ORDER: PlateKind[] = ['controlAll', 'controlNone', 'deutan', 'protan', 'tritan']

/** Number of "everyone can see" plates that always open the exam. */
export const LEADING_CONTROLS = 3

export const PLATE_COUNT = KIND_ORDER.reduce((n, k) => n + PLATE_KINDS[k].count, 0) // 40

/** Answer value for "I cannot see a number", and the correct answer on "nobody" plates. */
export const NO_NUMBER = -1

/**
 * The order of plates for one exam: the first three are always "everyone can see"
 * controls, and the rest are shuffled.
 * Fix: uses an unbiased Fisher-Yates shuffle; the original's repeated random swaps
 * made some orders more likely than others.
 */
export function buildSequence(rng: Rng): PlateKind[] {
  const kinds = KIND_ORDER.flatMap((k) => Array<PlateKind>(PLATE_KINDS[k].count).fill(k))
  return shuffleFrom(rng, kinds, LEADING_CONTROLS)
}

export interface ExamPlate {
  kind: PlateKind
  plate: Plate
  /** What someone with normal colour vision should answer. */
  correctAnswer: number
}

export function createExamPlate(rng: Rng, kind: PlateKind): ExamPlate {
  const plate = generatePlate(rng, PLATE_KINDS[kind].params)
  // A "nobody" plate still draws a number, in the background colour; no one can see it.
  const correctAnswer = kind === 'controlNone' ? NO_NUMBER : plate.numNormal
  return { kind, plate, correctAnswer }
}

export interface ResultRow {
  kind: PlateKind
  label: string
  total: number
  /** Answers consistent with normal vision. */
  normal: number
  /** Answers consistent with abnormal vision. */
  abnormal: number
  flagged: boolean
  /** Average time taken to answer a plate of this type, in seconds. */
  averageSeconds: number
  /**
   * True when the average time is SLOW_FACTOR or more times the average for the
   * "everyone can see" control plates. Never set on that row itself.
   */
  slow: boolean
}

/** A plate type is highlighted as slow at this multiple of the "everyone can see" average time. */
export const SLOW_FACTOR = 2.5

/**
 * Tallies the answers by plate type (the results dialog in the original), with the
 * average answer time for each type. `seconds[i]` is the time taken to answer plate i.
 */
export function scoreExam(
  plates: Pick<ExamPlate, 'kind' | 'correctAnswer'>[],
  answers: number[],
  seconds: number[],
): ResultRow[] {
  const rows = KIND_ORDER.map((kind) => {
    const info = PLATE_KINDS[kind]
    let normal = 0
    let abnormal = 0
    let time = 0
    let timed = 0
    plates.forEach((p, i) => {
      if (p.kind !== kind) return
      if (answers[i] === p.correctAnswer) normal++
      else abnormal++
      if (Number.isFinite(seconds[i])) {
        time += seconds[i]
        timed++
      }
    })
    const averageSeconds = timed > 0 ? time / timed : 0
    return { kind, label: info.label, total: info.count, normal, abnormal, flagged: abnormal > info.flagAbove, averageSeconds, slow: false }
  })
  const baseline = rows.find((r) => r.kind === 'controlAll')!.averageSeconds
  if (baseline > 0) {
    for (const r of rows) r.slow = r.kind !== 'controlAll' && r.averageSeconds >= SLOW_FACTOR * baseline
  }
  return rows
}

/** Formats an average time to the tenth of a second, as shown in the results. */
export function formatSeconds(seconds: number): string {
  return seconds.toFixed(1)
}

export interface Interpretation {
  /** One-line summary shown above the details. */
  headline: string
  /** One explanation per flagged row, in results-table order. */
  findings: { kind: PlateKind; text: string }[]
  /** True when a control row is flagged, so the other rows may not be reliable. */
  unreliable: boolean
}

/**
 * Explains the results in plain language, following the original Read Me's "How do I
 * interpret the results?" section. Only flagged rows produce a finding.
 */
export function interpretResults(rows: ResultRow[]): Interpretation {
  const findings: Interpretation['findings'] = []
  for (const r of rows) {
    if (!r.flagged) continue
    const n = r.abnormal
    switch (r.kind) {
      case 'controlAll':
        findings.push({
          kind: r.kind,
          text: `You missed ${n} of ${r.total} plates that everyone can see. A miss on these usually means a typing slip or pressing the wrong button; consider taking the exam again.`,
        })
        break
      case 'controlNone':
        findings.push({
          kind: r.kind,
          text: `You entered a number on ${n} of ${r.total} plates where nobody can see one. This suggests guessing, or "trying too hard" to see a number, which makes the other results less reliable.`,
        })
        break
      case 'deutan':
        findings.push({
          kind: r.kind,
          text: `${n} of ${r.total} deutan plate answers were consistent with abnormal vision. This is consistent with deuteranomaly or deuteranopia: weak, shifted or missing medium-wavelength (green) receptors.`,
        })
        break
      case 'protan':
        findings.push({
          kind: r.kind,
          text: `${n} of ${r.total} protan plate answers were consistent with abnormal vision. This is consistent with protanomaly or protanopia: weak, shifted or missing long-wavelength (red) receptors.`,
        })
        break
      case 'tritan':
        findings.push({
          kind: r.kind,
          text: `${n} of ${r.total} tritan plate answers were consistent with abnormal vision. This is consistent with tritanopia, missing short-wavelength (blue) receptors, which is very rare.`,
        })
        break
    }
  }
  const unreliable = findings.some((f) => f.kind === 'controlAll' || f.kind === 'controlNone')
  const detection = findings.some((f) => f.kind === 'deutan' || f.kind === 'protan' || f.kind === 'tritan')
  const headline = detection
    ? 'Your answers suggest a possible color vision abnormality or deficiency.'
    : unreliable
      ? 'Your answers to the control plates make these results unreliable.'
      : 'Your answers are consistent with normal color vision.'
  return { headline, findings, unreliable }
}

/** Shown with every result. */
export const RESULTS_DISCLAIMER =
  'This exam is a screening only. It cannot measure how strong an abnormality is, and its accuracy depends on your monitor. See an optometrist or ophthalmologist for a full color vision evaluation.'
