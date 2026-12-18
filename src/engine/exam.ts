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
    count: 5,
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

export const PLATE_COUNT = KIND_ORDER.reduce((n, k) => n + PLATE_KINDS[k].count, 0) // 35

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
}

/** Tallies the answers by plate type (the results dialog in the original). */
export function scoreExam(plates: Pick<ExamPlate, 'kind' | 'correctAnswer'>[], answers: number[]): ResultRow[] {
  return KIND_ORDER.map((kind) => {
    const info = PLATE_KINDS[kind]
    let normal = 0
    let abnormal = 0
    plates.forEach((p, i) => {
      if (p.kind !== kind) return
      if (answers[i] === p.correctAnswer) normal++
      else abnormal++
    })
    return { kind, label: info.label, total: info.count, normal, abnormal, flagged: abnormal > info.flagAbove }
  })
}
