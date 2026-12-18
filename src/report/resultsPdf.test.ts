import { describe, expect, it } from 'vitest'
import { KIND_ORDER, PLATE_KINDS, type ResultRow } from '../engine/exam'
import { buildResultsPdf, resultsFileName } from './resultsPdf'

function rows(overrides: Partial<Record<(typeof KIND_ORDER)[number], Partial<ResultRow>>> = {}): ResultRow[] {
  return KIND_ORDER.map((kind) => {
    const total = PLATE_KINDS[kind].count
    return { kind, label: PLATE_KINDS[kind].label, total, normal: total, abnormal: 0, flagged: false, averageSeconds: 2, slow: false, ...overrides[kind] }
  })
}

const WHEN = new Date(2026, 11, 18, 15, 30)

/** The page text, from an uncompressed PDF. */
function pdfText(r: ResultRow[]): string {
  return buildResultsPdf(r, WHEN, { compress: false }).output()
}

describe('results PDF', () => {
  it('names the file by the exam date', () => {
    expect(resultsFileName(WHEN)).toBe('Color Vision Exam Results 2026-12-18.pdf')
  })

  it('has the table rows and the normal-vision headline', () => {
    const text = pdfText(rows())
    for (const k of KIND_ORDER) expect(text).toContain(PLATE_KINDS[k].label)
    expect(text).toContain('Your answers are consistent with normal color vision.')
    expect(text).toContain('2.0')
    expect(text).not.toContain('outside the normal range.')
  })

  it('marks flagged counts and slow times, and explains them', () => {
    const text = pdfText(rows({ protan: { normal: 6, abnormal: 4, flagged: true, averageSeconds: 5.04, slow: true } }))
    expect(text).toContain('(4 *)')
    expect(text).toContain('(5.0 *)')
    expect(text).toContain('outside the normal range.')
    expect(text).toContain('possible color vision abnormality')
  })

  it('makes a valid PDF', () => {
    const bytes = new Uint8Array(buildResultsPdf(rows(), WHEN).output('arraybuffer'))
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe('%PDF-')
  })
})
