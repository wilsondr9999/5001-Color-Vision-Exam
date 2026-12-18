import { describe, expect, it } from 'vitest'
import { KIND_ORDER, NO_NUMBER, PLATE_COUNT, type PlateKind, type ResultRow, buildSequence, createExamPlate, formatSeconds, interpretResults, scoreExam } from './exam'
import { seededRng } from './random'

describe('buildSequence', () => {
  it('has 40 plates, opening with three controls', () => {
    expect(PLATE_COUNT).toBe(40)
    for (let seed = 1; seed <= 200; seed++) {
      const seq = buildSequence(seededRng(seed))
      expect(seq.slice(0, 3)).toEqual(['controlAll', 'controlAll', 'controlAll'])
      const counts = Object.fromEntries(KIND_ORDER.map((k) => [k, seq.filter((s) => s === k).length]))
      expect(counts).toEqual({ controlAll: 10, controlNone: 5, deutan: 10, protan: 10, tritan: 5 })
    }
  })

  it('shuffles evenly: each kind appears at each shuffled position in proportion', () => {
    // Positions 3..39 hold 7 controlAll, 5 controlNone, 10 deutan, 10 protan, 5 tritan.
    const expected: Record<PlateKind, number> = { controlAll: 7 / 37, controlNone: 5 / 37, deutan: 10 / 37, protan: 10 / 37, tritan: 5 / 37 }
    const runs = 20000
    const rng = seededRng(42)
    const tally = Array.from({ length: 40 }, () => ({}) as Record<string, number>)
    for (let r = 0; r < runs; r++) {
      buildSequence(rng).forEach((k, i) => (tally[i][k] = (tally[i][k] ?? 0) + 1))
    }
    for (const pos of [3, 4, 18, 39]) {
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
  const steady = plates.map(() => 2)

  it('a perfect run has no abnormal answers and no flags', () => {
    const rows = scoreExam(plates, perfect, steady)
    expect(rows.map((r) => [r.total, r.normal, r.abnormal, r.flagged])).toEqual([
      [10, 10, 0, false],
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
    const rows = Object.fromEntries(scoreExam(plates, answers, steady).map((r) => [r.kind, r]))
    expect(rows.controlAll.flagged).toBe(true)
    expect(rows.controlNone.flagged).toBe(true)
    expect(rows.deutan).toMatchObject({ abnormal: 1, flagged: false })
    expect(rows.protan).toMatchObject({ abnormal: 2, normal: 8, flagged: true })
    expect(rows.tritan.flagged).toBe(true)
  })

  it('averages the answer time for each plate type', () => {
    // Everyone-can-see plates take 2 s; each other type takes a different, fixed time.
    const perKind: Record<PlateKind, number> = { controlAll: 2, controlNone: 3, deutan: 4.99, protan: 5, tritan: 7.25 }
    const seconds = plates.map((p) => perKind[p.kind])
    const rows = Object.fromEntries(scoreExam(plates, perfect, seconds).map((r) => [r.kind, r]))
    expect(rows.controlAll.averageSeconds).toBeCloseTo(2)
    expect(rows.tritan.averageSeconds).toBeCloseTo(7.25)
    // Slow at 2.5x the everyone-can-see average (5 s) or more; never the baseline row itself.
    expect(rows.controlAll.slow).toBe(false)
    expect(rows.controlNone.slow).toBe(false)
    expect(rows.deutan.slow).toBe(false)
    expect(rows.protan.slow).toBe(true)
    expect(rows.tritan.slow).toBe(true)
  })

  it('averages mixed times within a type', () => {
    let k = 0
    const seconds = plates.map((p) => (p.kind === 'deutan' ? [1, 2][k++ % 2] : 1))
    const deutan = scoreExam(plates, perfect, seconds).find((r) => r.kind === 'deutan')!
    expect(deutan.averageSeconds).toBeCloseTo(1.5)
  })

  it('formats times to the tenth of a second', () => {
    expect(formatSeconds(2)).toBe('2.0')
    expect(formatSeconds(3.14159)).toBe('3.1')
    expect(formatSeconds(12.96)).toBe('13.0')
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
    averageSeconds: 2,
    slow: false,
  })
  const clean = (): ResultRow[] => [row('controlAll', 10, 0, false), row('controlNone', 5, 0, false), row('deutan', 10, 1, false), row('protan', 10, 0, false), row('tritan', 5, 0, false)]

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
