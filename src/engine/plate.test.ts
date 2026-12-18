import { describe, expect, it } from 'vitest'
import { angleInRange, normalizeAngle, rgbToLms } from './color'
import { PLATE_KINDS } from './exam'
import { EXAMPLE_NUMBERS, GRID_COLS, GRID_ROWS, PLATE_HEIGHT, PLATE_WIDTH, dotRect, examplePlate, generateColors, generateNumbers, generatePlate, plateLayout } from './plate'
import { randomDouble, seededRng } from './random'

const SEEDS = Array.from({ length: 500 }, (_, i) => i + 1)

describe('dichromat plates', () => {
  const cases = [
    ['protan', 'L'],
    ['deutan', 'M'],
    ['tritan', 'S'],
  ] as const

  for (const [kind, cone] of cases) {
    it(`${kind}: normal number differs from the background only in the ${cone} cone`, () => {
      const others = (['L', 'M', 'S'] as const).filter((c) => c !== cone)
      let targetShift = Infinity
      for (const seed of SEEDS) {
        const { colors } = generateColors(seededRng(seed), PLATE_KINDS[kind].params)
        for (const [a, b] of [
          [colors.background, colors.normal],
          [colors.anomalous, colors.both],
        ]) {
          const la = rgbToLms(a)
          const lb = rgbToLms(b)
          // The original RGB<->LMS matrices are rounded and not exact inverses, so the
          // "unchanged" cones drift by a few parts per million.
          for (const c of others) {
            expect(Math.abs(la[c] - lb[c]), `seed ${seed} cone ${c}`).toBeLessThanOrEqual(Math.max(1e-9, la[c] * 1e-4))
          }
          targetShift = Math.min(targetShift, Math.abs(la[cone] - lb[cone]) / Math.max(la[cone], lb[cone]))
        }
      }
      // ...while the tested cone itself always moves by a large fraction.
      expect(targetShift).toBeGreaterThan(0.01)
    })

    it(`${kind}: background and anomalous hues stay inside the plate's hue range`, () => {
      const { colorLower, colorUpper } = PLATE_KINDS[kind].params as { colorLower: number; colorUpper: number }
      for (const seed of SEEDS) {
        const { hues } = generateColors(seededRng(seed), PLATE_KINDS[kind].params)
        expect(angleInRange(hues!.background, colorLower, colorUpper), `seed ${seed} background`).toBe(true)
        expect(angleInRange(hues!.anomalous, colorLower, colorUpper), `seed ${seed} anomalous ${hues!.anomalous}`).toBe(true)
        expect(Math.abs(normalizeAngle(hues!.anomalous - hues!.background))).toBeCloseTo(15, 9)
      }
    })
  }

  it('tritan: the original range test would have rejected most hues above 180', () => {
    // Documents the bug that the angleInRange fix addresses.
    const original = (p: number) => !(p < 131 || p > 232)
    let wronglyRejected = 0
    for (const seed of SEEDS) {
      const { hues } = generateColors(seededRng(seed), PLATE_KINDS.tritan.params)
      if (hues!.anomalous < 0 && !original(hues!.anomalous)) wronglyRejected++
    }
    expect(wronglyRejected).toBeGreaterThan(100)
  })
})

describe('numbers', () => {
  it('follow the original digit rules', () => {
    for (const seed of SEEDS) {
      const { numNormal, numAnomalous } = generateNumbers(seededRng(seed), 'both')
      const [d1, d2, d3, d4] = [Math.floor(numNormal / 10), numNormal % 10, Math.floor(numAnomalous / 10), numAnomalous % 10]
      expect(d1).toBeGreaterThanOrEqual(1)
      expect(d3).toBeGreaterThanOrEqual(1)
      expect(d2).not.toBe(d1)
      expect(d3).not.toBe(d1)
      expect(d4).not.toBe(d2)
      expect(d4).not.toBe(d3)
    }
    expect(generateNumbers(seededRng(1), 'normal').numAnomalous).toBe(-1)
    expect(generateNumbers(seededRng(1), 'neither')).toEqual({ numNormal: -1, numAnomalous: -1 })
  })
})

describe('rendering', () => {
  it('produces one 8-bit colour per dot', () => {
    const plate = generatePlate(seededRng(7), PLATE_KINDS.deutan.params)
    expect(plate.dots.length).toBe(GRID_COLS * GRID_ROWS * 3)
    expect(plate.numNormal).toBeGreaterThanOrEqual(10)
    expect(plate.numAnomalous).toBeGreaterThanOrEqual(10)
  })

  it('control plates with no phase difference use one colour, plus noise', () => {
    const { colors } = generateColors(seededRng(3), PLATE_KINDS.controlNone.params)
    expect(colors.normal.R).toBeCloseTo(colors.background.R, 9)
    expect(colors.normal.G).toBeCloseTo(colors.background.G, 9)
    expect(colors.normal.B).toBeCloseTo(colors.background.B, 9)
  })

  it('every dot is 4x4 pixels inside the 400x300 plate', () => {
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const r = dotRect(x, y)
        expect([r.w, r.h]).toEqual([4, 4])
        expect(r.x + r.w).toBeLessThanOrEqual(PLATE_WIDTH)
        expect(r.y + r.h).toBeLessThanOrEqual(PLATE_HEIGHT)
      }
    }
    expect(dotRect(79, 59)).toEqual({ x: 395, y: 295, w: 4, h: 4 })
  })
})

describe('plateLayout', () => {
  it('matches the original 400x300 plate at 400 pixels: 4-pixel dots, 1-pixel gaps', () => {
    expect(plateLayout(400)).toEqual({ pitch: 5, gap: 1, width: 400, height: 300 })
  })

  it('uses whole-pixel cells that fit, keeping the 4:3 shape and the gap proportion', () => {
    for (let w = 160; w <= 4000; w++) {
      const l = plateLayout(w)
      expect(l.width).toBeLessThanOrEqual(w)
      expect(w - l.width).toBeLessThan(GRID_COLS) // no room for a larger cell
      expect(l.width).toBe(l.pitch * GRID_COLS)
      expect(l.height).toBe(l.pitch * GRID_ROWS)
      expect(Number.isInteger(l.pitch) && Number.isInteger(l.gap)).toBe(true)
      expect(l.gap).toBeGreaterThanOrEqual(1)
      expect(l.gap).toBe(Math.max(1, Math.round(l.pitch / 5)))
    }
  })

  it('examples: 1000 device pixels (800 CSS pixels at 125%) and 1600 (800 at 200%)', () => {
    expect(plateLayout(1000)).toEqual({ pitch: 12, gap: 2, width: 960, height: 720 })
    expect(plateLayout(1600)).toEqual({ pitch: 20, gap: 4, width: 1600, height: 1200 })
  })
})

describe('randomDouble', () => {
  it('keeps the fractional part of reversed bounds', () => {
    // The original cast the larger bound to Integer when swapping, so (5.7, 2.3)
    // could never return more than 5.
    expect(randomDouble(() => 0.999, 5.7, 2.3)).toBeGreaterThan(5.6)
    expect(randomDouble(() => 0, 5.7, 2.3)).toBe(2.3)
  })
})

describe('examplePlate', () => {
  it('shows 25 strongly and 38 more faintly, by brightness only', () => {
    const plate = examplePlate(seededRng(1))
    expect([plate.numNormal, plate.numAnomalous]).toEqual([EXAMPLE_NUMBERS.strong, EXAMPLE_NUMBERS.faint])
    const Y = (c: { R: number; G: number; B: number }) => 0.299 * c.R + 0.587 * c.G + 0.114 * c.B
    const { background, normal, anomalous } = plate.colors
    expect(Y(background) - Y(normal)).toBeGreaterThan(1.5 * Math.abs(Y(anomalous) - Y(background)))
  })
})
