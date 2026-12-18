import { describe, expect, it } from 'vitest'
import { KIND_ORDER, NO_NUMBER, PLATE_COUNT, type PlateKind, type ResultRow, buildSequence, createExamPlate, interpretResults, scoreExam } from './exam'
import { seededRng } from './random'

describe('buildSequence', () => {
  it('has 35 plates in the original mix, opening with three controls', () => {
    expect(PLATE_COUNT).toBe(35)
    for (let seed = 1; seed <= 200; seed++) {
      const seq = buildSequence(seededRng(seed))
      expect(seq.slice(0, 3)).toEqual(['controlAll', 'controlAll', 'controlAll'])
      const counts = Object.fromEntries(KIND_ORDER.map((k) => [k, seq.filter((s) => s === k).length]))
      expect(counts).toEqual({ controlAll: 5, controlNone: 5, deutan: 10, protan: 10, tritan: 5 })
    }
  })

  it('shuffles evenly: each kind appears at each shuffled position in proportion', () => {
    // Positions 3..34 hold 2 controlAll, 5 controlNone, 10 deutan, 10 protan, 5 tritan.
    const expected: Record<PlateKind, number> = { controlAll: 2 / 32, controlNone: 5 / 32, deutan: 10 / 32, protan: 10 / 32, tritan: 5 / 32 }
    const runs = 20000
    const rng = seededRng(42)
    const tally = Array.from({ length: 35 }, () => ({}) as Record<string, number>)
    for (let r = 0; r < runs; r++) {
      buildSequence(rng).forEach((k, i) => (tally[i][k] = (tally[i][k] ?? 0) + 1))
    }
    for (const pos of [3, 4, 18, 34]) {
      for (const k of KIND_ORDER) {
        expect((tally[pos][k] ?? 0) / runs, `position ${pos} ${k}`).toBeCloseTo(expected[k], 1)
      }
    }
  })
})

describe('createExamPlate', () => {
  it('expects "no number" on nobody-can-see plates', () => {
    expect(createExamPlate(seededRng(1), 'controlNone').correctAnswer).toBe(NO_NUMBER)
    const all = createExamPlate(seededRng(1), 'controlAll')
    expect(all.correctAnswer).toBe(all.plate.numNormal)
  })
})

describe('scoreExam', () => {
  const plates = buildSequence(seededRng(5)).map((kind, i) => ({ kind, correctAnswer: kind === 'controlNone' ? NO_NUMBER : 10 + i }))
  const perfect = plates.map((p) => p.correctAnswer)

  it('a perfect run has no abnormal answers and no flags', () => {
    const rows = scoreExam(plates, perfect)
    expect(rows.map((r) => [r.total, r.normal, r.abnormal, r.flagged])).toEqual([
      [5, 5, 0, false],
      [5, 5, 0, false],
      [10, 10, 0, false],
      [10, 10, 0, false],
      [5, 5, 0, false],
    ])
  })

  it('flags controls and tritan at 1 miss, deutan and protan at 2', () => {
    const answers = [...perfect]
    const missFirst = (kind: PlateKind, n: number) => {
      let left = n
      plates.forEach((p, i) => {
        if (p.kind === kind && left > 0) {
          answers[i] = p.correctAnswer === NO_NUMBER ? 12 : NO_NUMBER
          left--
        }
      })
    }
    missFirst('controlAll', 1)
    missFirst('controlNone', 1)
    missFirst('deutan', 1)
    missFirst('protan', 2)
    missFirst('tritan', 1)
    const rows = Object.fromEntries(scoreExam(plates, answers).map((r) => [r.kind, r]))
    expect(rows.controlAll.flagged).toBe(true)
    expect(rows.controlNone.flagged).toBe(true)
    expect(rows.deutan).toMatchObject({ abnormal: 1, flagged: false })
    expect(rows.protan).toMatchObject({ abnormal: 2, normal: 8, flagged: true })
    expect(rows.tritan.flagged).toBe(true)
  })
})

describe('interpretResults', () => {
  const row = (kind: PlateKind, total: number, abnormal: number, flagged: boolean): ResultRow => ({
    kind,
    label: kind,
    total,
    normal: total - abnormal,
    abnormal,
    flagged,
  })
  const clean = (): ResultRow[] => [row('controlAll', 5, 0, false), row('controlNone', 5, 0, false), row('deutan', 10, 1, false), row('protan', 10, 0, false), row('tritan', 5, 0, false)]

  it('reports normal vision when nothing is flagged', () => {
    const r = interpretResults(clean())
    expect(r.headline).toMatch(/consistent with normal/)
    expect(r.findings).toEqual([])
    expect(r.unreliable).toBe(false)
  })

  it('explains each flagged detection row', () => {
    const rows = clean()
    rows[3] = row('protan', 10, 7, true)
    const r = interpretResults(rows)
    expect(r.headline).toMatch(/possible color vision abnormality/)
    expect(r.findings.map((f) => f.kind)).toEqual(['protan'])
    expect(r.findings[0].text).toMatch(/^7 of 10 protan/)
    expect(r.findings[0].text).toMatch(/long-wavelength \(red\)/)
  })

  it('marks results unreliable when a control row is flagged', () => {
    const rows = clean()
    rows[1] = row('controlNone', 5, 2, true)
    const r = interpretResults(rows)
    expect(r.unreliable).toBe(true)
    expect(r.headline).toMatch(/unreliable/)
    expect(r.findings[0].text).toMatch(/2 of 5 plates where nobody/)
  })
})
