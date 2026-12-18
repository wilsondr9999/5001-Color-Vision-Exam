// Reference tests: the colour maths against a fixed set of known-good values
// (__fixtures__/color-reference.json), so any change to the results is caught.

import { describe, expect, it } from 'vitest'
import fixture from './__fixtures__/color-reference.json'
import {
  type Cone,
  angleInRange,
  lmsToRgb,
  maxL,
  maxM,
  maxS,
  maxSat,
  minL,
  minM,
  minS,
  normalizeAngle,
  phaseShift,
  pushConeToLimit,
  rgbToLms,
  rgbToYuv,
  roundHalfEven,
  yspToYuv,
  yuvToRgb,
} from './color'

type Num = number | string
const num = (v: Num) => (typeof v === 'number' ? v : Number(v))

/** Equal within 1e-9 relative (or 1e-12 absolute); NaN and infinities must match exactly. */
function close(actual: number, expected: Num, what: string) {
  const e = num(expected)
  if (!Number.isFinite(e)) {
    expect(Object.is(actual, e) || (Number.isNaN(e) && Number.isNaN(actual)), `${what}: ${actual} vs ${e}`).toBe(true)
    return
  }
  const tol = Math.max(1e-12, Math.abs(e) * 1e-9)
  expect(Math.abs(actual - e), `${what}: ${actual} vs ${e}`).toBeLessThanOrEqual(tol)
}
const closeAll = (actual: number[], expected: Num[], what: string) =>
  expected.forEach((e, i) => close(actual[i], e, `${what}[${i}]`))

const rgbArr = (c: { R: number; G: number; B: number }) => [c.R, c.G, c.B]
const lmsArr = (c: { L: number; M: number; S: number }) => [c.L, c.M, c.S]

describe('colour functions match the reference values', () => {
  it('RGB conversions, cone limits and cone pushes', () => {
    expect(fixture.rgb.length).toBe(1000)
    for (const row of fixture.rgb) {
      const [R, G, B] = row.in.map(num)
      const tag = `rgb(${R},${G},${B})`
      const yuv = rgbToYuv({ R, G, B })
      closeAll([yuv.Y, yuv.U, yuv.V], row.yuv, `${tag} yuv`)
      closeAll(rgbArr(yuvToRgb(yuv)), row.yuvRgb, `${tag} yuvRgb`)
      const lms = rgbToLms({ R, G, B })
      closeAll(lmsArr(lms), row.lms, `${tag} lms`)
      closeAll(rgbArr(lmsToRgb(lms)), row.lmsRgb, `${tag} lmsRgb`)
      closeAll([minL(lms), maxL(lms), minM(lms), maxM(lms), minS(lms), maxS(lms)], row.lim, `${tag} limits`)
      for (const cone of ['L', 'M', 'S'] as Cone[]) {
        closeAll(lmsArr(pushConeToLimit(lms, cone)), row.push[cone], `${tag} push ${cone}`)
      }
    }
  })

  it('YSP conversion, maximum saturation and phase shift', () => {
    expect(fixture.ysp.length).toBe(735)
    for (const row of fixture.ysp) {
      const [Y, S, P] = row.in.map(num)
      const tag = `ysp(${Y},${S},${P})`
      close(maxSat({ Y, S, P }), row.maxSat, `${tag} maxSat`)
      const yuv = yspToYuv({ Y, S, P })
      closeAll([yuv.Y, yuv.U, yuv.V], row.yuv, `${tag} yuv`)
      fixture.shifts.forEach((shift, i) => {
        const out = phaseShift({ Y, S, P }, num(shift))
        closeAll([out.Y, out.S, out.P], row.shift[i], `${tag} shift ${shift}`)
      })
    }
  })

  it('angle normalization', () => {
    for (const [input, expected] of fixture.angles) close(normalizeAngle(num(input)), expected, `angle ${input}`)
  })
})

describe('angleInRange', () => {
  it('matches a plain comparison for ranges inside -180..180', () => {
    for (let p = -180; p <= 180; p += 0.5) {
      expect(angleInRange(p, -120, -10)).toBe(p >= -120 && p <= -10)
      expect(angleInRange(p, 20, 115)).toBe(p >= 20 && p <= 115)
    }
  })

  it('handles the tritan range 131..232, which crosses 180', () => {
    expect(angleInRange(131, 131, 232)).toBe(true)
    expect(angleInRange(180, 131, 232)).toBe(true)
    expect(angleInRange(-150, 131, 232)).toBe(true) // 210 degrees
    expect(angleInRange(-128, 131, 232)).toBe(true) // 232 degrees
    expect(angleInRange(-127, 131, 232)).toBe(false)
    expect(angleInRange(130, 131, 232)).toBe(false)
    expect(angleInRange(0, 131, 232)).toBe(false)
  })
})

describe('roundHalfEven (round half to even)', () => {
  it('rounds halves to even', () => {
    expect([0.5, 1.5, 2.5, 3.5, 254.5, 2.4, 2.6].map(roundHalfEven)).toEqual([0, 2, 2, 4, 254, 2, 3])
  })
})
