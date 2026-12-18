// Pseudoisochromatic plate generator, ported from PICP.vb.
//
// A plate is a grid of coloured dots (two digit cells side by side, each 40x60 dots)
// drawn at 400x300 pixels. Every dot takes one of four colours depending on whether it
// belongs to the "normal" number, the "anomalous" number, both, or neither, plus random
// luminance noise so the digits can't be found by brightness alone.

import {
  type Cone,
  type RGB,
  type YSP,
  angleInRange,
  lmsToRgb,
  maxSat,
  normalizeAngle,
  phaseShift,
  pushConeToLimit,
  rgbToLms,
  rgbToYuv,
  roundHalfEven,
  coneRange,
  yspToYuv,
  yuvToRgb,
} from './color'
import { DIGIT_HEIGHT, DIGIT_MASKS, DIGIT_WIDTH } from './digits'
import { type Rng, randomDouble, randomInt, randomSign } from './random'

// Geometry (PICP constants)
export const PLATE_WIDTH = 400
export const PLATE_HEIGHT = 300
export const GRID_COLS = DIGIT_WIDTH * 2 // 80
export const GRID_ROWS = DIGIT_HEIGHT // 60
const DOT_X_RATIO = (PLATE_WIDTH * 0.5) / DIGIT_WIDTH // 5 px per dot horizontally
const DOT_Y_RATIO = PLATE_HEIGHT / DIGIT_HEIGHT // 5 px per dot vertically

/**
 * Pixel rectangle of the dot at grid cell (x, y) on the 400x300 plate. Each dot leaves
 * a 1-pixel black gap on its right and bottom edges.
 * Fix: the original computed the vertical extent with dotXRatio. Both ratios are 5,
 * so the output is unchanged, but the geometry is now correct if either changes.
 */
export function dotRect(x: number, y: number) {
  const x0 = roundHalfEven(x * DOT_X_RATIO)
  const x1 = roundHalfEven((x + 1) * DOT_X_RATIO) - 1
  const y0 = roundHalfEven(y * DOT_Y_RATIO)
  const y1 = roundHalfEven((y + 1) * DOT_Y_RATIO) - 1
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 }
}

/** Fraction of each dot's cell taken by the black gap on its right and bottom (1 px in 5). */
const GAP_FRACTION = 1 / DOT_X_RATIO

export interface PlateLayout {
  /** Size of one dot's cell (dot plus gap), in device pixels. */
  pitch: number
  /** Width of the black gap after each dot, in device pixels. */
  gap: number
  /** Canvas size in device pixels: a whole number of cells. */
  width: number
  height: number
}

/**
 * Lays the plate out at the largest size that fits `maxWidth` device pixels with every
 * cell the same whole number of pixels, so all dots, and all the black gaps between
 * them, come out exactly the same size. (Scaling the 400x300 plate by a fractional
 * amount makes some gaps round to 1 pixel and others to 2.)
 */
export function plateLayout(maxWidth: number): PlateLayout {
  const pitch = Math.max(2, Math.floor(maxWidth / GRID_COLS))
  const gap = Math.max(1, Math.round(pitch * GAP_FRACTION))
  return { pitch, gap, width: pitch * GRID_COLS, height: pitch * GRID_ROWS }
}

// Plate parameters. The original passed these through SetParm(index, value); each test
// type now has a typed record with the same meaning and units.

interface Common {
  /** Luminance noise added to each dot, +/- steps (0..255). */
  lumaNoise: number
}
interface ColorRange {
  /** Hue range for the background colour, phase angle in degrees. */
  colorLower: number
  colorUpper: number
}
interface LumaSatRange {
  /** Luminance range, steps 0..255. */
  lumaLower: number
  lumaUpper: number
  /** Saturation range, percent of the maximum allowed for the chosen hue and luminance. */
  satLower: number
  satUpper: number
}

export type PlateParams =
  /** Test 1, Control: everyone sees it (phaseDiff 120) or no one does (phaseDiff 0). */
  | ({ type: 'control'; phaseDiff: number } & Common & ColorRange)
  /** Test 2, luminance discrimination threshold (grey plates). */
  | ({ type: 'luminance'; lumaLower: number; lumaUpper: number; lumaDiff: number } & Common)
  /** Tests 3-5, protan / deutan / tritan detection. anomPhaseDiff: degrees, 0..180. */
  | ({ type: 'protan' | 'deutan' | 'tritan'; anomPhaseDiff: number } & Common & ColorRange & LumaSatRange)
  /** Test 6, cone excitation discrimination: shift one cone by excitationDiff percent. */
  | ({ type: 'exDisc'; cone: Cone; excitationDiff: number } & Common & ColorRange & LumaSatRange)
  /** Test 7, hue discrimination threshold. */
  | ({ type: 'phDisc'; phaseDiff: number } & Common & ColorRange & LumaSatRange)

const DICHROMAT_CONE: Record<'protan' | 'deutan' | 'tritan', Cone> = {
  protan: 'L',
  deutan: 'M',
  tritan: 'S',
}

export interface PlateColors {
  background: RGB
  normal: RGB
  anomalous: RGB
  both: RGB
}

export interface Plate {
  /** Number a viewer with normal colour vision should see, or -1 for none. */
  numNormal: number
  /** Number a viewer with the tested deficiency should see, or -1 for none. */
  numAnomalous: number
  colors: PlateColors
  /** Final 8-bit colour of each dot, index y * GRID_COLS + x. */
  dots: Uint8ClampedArray
  /**
   * Hues (degrees) used to build a protan/deutan/tritan plate, before the random
   * colour inversion. For tests and diagnostics.
   */
  hues?: { background: number; anomalous: number }
}

const BLACK: RGB = { R: 0, G: 0, B: 0 }
const yspToRgb = (c: YSP) => yuvToRgb(yspToYuv(c))

/**
 * Shifts the background hue by +/- shift degrees (random direction), taking the other
 * direction if the first leaves the allowed hue range.
 * Fix: the range test now handles ranges that cross 180 degrees (tritan uses
 * 131..232). The original compared a hue normalized to -180..180 against those bounds
 * directly, so for any background hue above 180 it always took the other direction,
 * and the anomalous colour could land outside the tritan range.
 */
function shiftWithinRange(rng: Rng, c: YSP, shift: number, lower: number, upper: number): YSP {
  const sign = randomSign(rng)
  const shifted = phaseShift(c, sign * shift)
  return angleInRange(shifted.P, lower, upper) ? shifted : phaseShift(c, -sign * shift)
}

function backgroundColor(rng: Rng, p: ColorRange & LumaSatRange): YSP {
  const c: YSP = { Y: 0, S: 0, P: normalizeAngle(randomDouble(rng, p.colorLower, p.colorUpper)) }
  c.Y = randomDouble(rng, p.lumaLower, p.lumaUpper)
  c.S = (randomDouble(rng, p.satLower, p.satUpper) * maxSat(c)) / 100
  return c
}

type NumberGen = 'neither' | 'normal' | 'anomalous' | 'both'

/** Random two-digit numbers (PICP.GenerateNumbers). */
export function generateNumbers(rng: Rng, forWho: NumberGen): { numNormal: number; numAnomalous: number } {
  const d1 = randomInt(rng, 1, 9)
  let d2: number
  do d2 = randomInt(rng, 0, 9)
  while (d2 === d1)
  let d3: number
  do d3 = randomInt(rng, 1, 9)
  while (d3 === d1)
  let d4: number
  do d4 = randomInt(rng, 0, 9)
  while (d4 === d2 || d4 === d3)
  const first = 10 * d1 + d2
  return {
    numNormal: forWho === 'normal' || forWho === 'both' ? first : -1,
    numAnomalous: forWho === 'anomalous' ? first : forWho === 'both' ? 10 * d3 + d4 : -1,
  }
}

interface Design {
  colors: PlateColors
  numbers: NumberGen
  hues?: Plate['hues']
}

/** Chooses the plate's colours (PICP.GenerateColors). */
export function generateColors(rng: Rng, p: PlateParams): Design {
  switch (p.type) {
    case 'control': {
      // Background at luminance 128 and maximum saturation; the number is the same
      // colour shifted by phaseDiff degrees.
      const back: YSP = { Y: 128, S: 0, P: randomDouble(rng, p.colorLower, p.colorUpper) }
      back.S = maxSat(back)
      return {
        colors: {
          background: yspToRgb(back),
          normal: yspToRgb(phaseShift(back, randomSign(rng) * p.phaseDiff)),
          anomalous: BLACK,
          both: BLACK,
        },
        numbers: 'normal',
      }
    }

    case 'luminance': {
      // Grey background; the number differs only in luminance.
      const c: YSP = { Y: randomDouble(rng, p.lumaLower, p.lumaUpper), S: 0, P: 0 }
      const background = yspToRgb(c)
      c.Y += randomSign(rng) * p.lumaDiff
      return { colors: { background, normal: yspToRgb(c), anomalous: BLACK, both: BLACK }, numbers: 'normal' }
    }

    case 'protan':
    case 'deutan':
    case 'tritan': {
      // Normal number: the background with one cone's excitation moved to its limit,
      // so it differs from the background only in that cone. A viewer missing that
      // cone cannot see it.
      // Anomalous number: the background shifted in hue by anomPhaseDiff degrees,
      // visible to that viewer. "Both" is the anomalous colour with the same cone
      // shift, for dots where the two numbers overlap.
      const cone = DICHROMAT_CONE[p.type]
      const back = backgroundColor(rng, p)
      let background = yspToRgb(back)
      let normal = lmsToRgb(pushConeToLimit(rgbToLms(background), cone))
      const anomYsp = shiftWithinRange(rng, back, p.anomPhaseDiff, p.colorLower, p.colorUpper)
      let anomalous = yspToRgb(anomYsp)
      let both = lmsToRgb(pushConeToLimit(rgbToLms(anomalous), cone))
      if (randomSign(rng) === -1) {
        // Randomly invert the colours to double the number of possible plates.
        ;[background, normal] = [normal, background]
        ;[anomalous, both] = [both, anomalous]
      }
      return {
        colors: { background, normal, anomalous, both },
        numbers: 'both',
        hues: { background: back.P, anomalous: anomYsp.P },
      }
    }

    case 'exDisc': {
      // Number differs from the background by excitationDiff percent in one cone,
      // toward whichever end of that cone's range is relatively further away.
      const background = yspToRgb(backgroundColor(rng, p))
      const lms = rgbToLms(background)
      const { min, max } = coneRange(lms, p.cone)
      const v = lms[p.cone]
      if ((v - min) / min > (max - v) / v) {
        lms[p.cone] = Math.max(min, v * (1 - p.excitationDiff / 100))
      } else {
        lms[p.cone] = Math.min(max, v * (1 + p.excitationDiff / 100))
      }
      let back = background
      let normal = lmsToRgb(lms)
      if (randomSign(rng) === -1) [back, normal] = [normal, back]
      return { colors: { background: back, normal, anomalous: BLACK, both: BLACK }, numbers: 'normal' }
    }

    case 'phDisc': {
      // Two colours of equal luminance and saturation, phaseDiff degrees apart in hue.
      const c1: YSP = { Y: 0, S: 0, P: randomDouble(rng, p.colorLower, p.colorUpper) }
      const c2 = shiftWithinRange(rng, c1, p.phaseDiff, p.colorLower, p.colorUpper)
      c1.Y = randomDouble(rng, p.lumaLower, p.lumaUpper)
      c2.Y = c1.Y
      const sat = Math.min(maxSat(c1), maxSat(c2))
      c1.S = randomDouble(rng, (p.satLower * sat) / 100, (p.satUpper * sat) / 100)
      c2.S = c1.S
      return {
        colors: { background: yspToRgb(c1), normal: yspToRgb(c2), anomalous: BLACK, both: BLACK },
        numbers: 'normal',
      }
    }
  }
}

// Dot categories. Normal + Anomalous = Both, as in the original's spotColor enum.
const BACKGROUND = 0
const NORMAL = 1
const ANOMALOUS = 2

function drawNumber(grid: Uint8Array, num: number, category: number) {
  if (num < 0) return
  const digits = [Math.floor(num / 10), num % 10]
  digits.forEach((digit, pos) => {
    const mask = DIGIT_MASKS[digit]
    const xOffset = pos * DIGIT_WIDTH
    for (let y = 0; y < DIGIT_HEIGHT; y++) {
      for (let x = 0; x < DIGIT_WIDTH; x++) {
        if (mask[y * DIGIT_WIDTH + x]) grid[y * GRID_COLS + x + xOffset] += category
      }
    }
  })
}

/** Draws the numbers into the dot grid and colours every dot, adding luminance noise. */
export function renderDots(
  rng: Rng,
  colors: PlateColors,
  numNormal: number,
  numAnomalous: number,
  lumaNoise: number,
): Uint8ClampedArray {
  const grid = new Uint8Array(GRID_COLS * GRID_ROWS).fill(BACKGROUND)
  drawNumber(grid, numNormal, NORMAL)
  drawNumber(grid, numAnomalous, ANOMALOUS)

  const palette = [colors.background, colors.normal, colors.anomalous, colors.both]
  const dots = new Uint8ClampedArray(GRID_COLS * GRID_ROWS * 3)
  for (let i = 0; i < grid.length; i++) {
    const yuv = rgbToYuv(palette[grid[i]])
    yuv.Y = Math.min(255, Math.max(0, yuv.Y + randomDouble(rng, -lumaNoise, lumaNoise)))
    const rgb = yuvToRgb(yuv)
    dots[i * 3] = roundHalfEven(rgb.R)
    dots[i * 3 + 1] = roundHalfEven(rgb.G)
    dots[i * 3 + 2] = roundHalfEven(rgb.B)
  }
  return dots
}

/** Generates a complete plate: colours, numbers and the final dot colours with noise. */
export function generatePlate(rng: Rng, params: PlateParams): Plate {
  const design = generateColors(rng, params)
  const { numNormal, numAnomalous } = generateNumbers(rng, design.numbers)
  const { colors } = design
  const dots = renderDots(rng, colors, numNormal, numAnomalous, params.lumaNoise)
  return { numNormal, numAnomalous, colors, dots, hues: design.hues }
}

/** The numbers in the instructions' example plate: 25 stands out, 38 is faint. */
export const EXAMPLE_NUMBERS = { strong: 25, faint: 38 }

/**
 * A fixed example of a two-number plate for the instructions. Unlike the exam plates,
 * its numbers differ from the background in brightness only, in a single hue, so
 * everyone sees it the same way whatever their colour vision: 25 is much darker than the
 * background and stands out; 38 is lighter than the background, and less distinct.
 */
export function examplePlate(rng: Rng): Plate {
  const tone = (Y: number) => yspToRgb({ Y, S: 28, P: -15 })
  const colors: PlateColors = {
    background: tone(150),
    normal: tone(55),
    anomalous: tone(210),
    both: tone(92),
  }
  const { strong, faint } = EXAMPLE_NUMBERS
  return { numNormal: strong, numAnomalous: faint, colors, dots: renderDots(rng, colors, strong, faint, 8) }
}
