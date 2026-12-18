// Colour-space utilities ported from PICP.vb (the "Utility Functions" region).
//
// Warning (from the original): the YUV space here is not ITU.601 YCbCr. YCbCr clamps
// Y to 16-235, which loses information when converting back and forth. Here Y uses
// the full 0-255 range.
//
// Colour spaces:
//   RGB - 0..255 per channel, kept as doubles until the final pixel is written
//   YUV - Y 0..255, U and V -127..128
//   YSP - YUV in polar form: Y luminance, S saturation (radius), P phase angle in degrees
//   LMS - long/medium/short cone excitation (Viénot, Brettel & Mollon), gamma 2.2

export interface RGB { R: number; G: number; B: number }
export interface YUV { Y: number; U: number; V: number }
export interface YSP { Y: number; S: number; P: number }
export interface LMS { L: number; M: number; S: number }
export type Cone = 'L' | 'M' | 'S'

const DEG = Math.PI / 180

const clamp = (v: number, lo: number, hi: number) => (v > hi ? hi : v < lo ? lo : v)

export function rgbToYuv(c: RGB): YUV {
  return {
    Y: clamp(0.299 * c.R + 0.587 * c.G + 0.114 * c.B, 0, 255),
    U: clamp(-0.169 * c.R - 0.331 * c.G + 0.5 * c.B, -127, 128),
    V: clamp(0.5 * c.R - 0.419 * c.G - 0.081 * c.B, -127, 128),
  }
}

export function yuvToRgb(c: YUV): RGB {
  return {
    R: clamp(c.Y + 1.403 * c.V, 0, 255),
    G: clamp(c.Y - 0.344 * c.U - 0.714 * c.V, 0, 255),
    B: clamp(c.Y + 1.77 * c.U, 0, 255),
  }
}

export function yspToYuv(c: YSP): YUV {
  return {
    Y: clamp(c.Y, 0, 255),
    U: clamp(c.S * Math.cos(c.P * DEG), -127, 128),
    V: clamp(c.S * Math.sin(c.P * DEG), -127, 128),
  }
}

/**
 * YUV to polar YSP. Uses atan2: the original's Atan(V/U) form returned 0 for the
 * U < 0, V = 0 and U = 0 axes. The exam itself never calls this; it is kept for
 * diagnostics, as the original kept it for its *ColorYSP display properties.
 */
export function yuvToYsp(c: YUV): YSP {
  return {
    Y: clamp(c.Y, 0, 255),
    S: Math.sqrt(c.U * c.U + c.V * c.V),
    P: Math.atan2(c.V, c.U) / DEG,
  }
}

export function rgbToLms(c: RGB): LMS {
  const r = (c.R / 255) ** 2.2
  const g = (c.G / 255) ** 2.2
  const b = (c.B / 255) ** 2.2
  return {
    L: 17.8824 * r + 43.5161 * g + 4.11935 * b,
    M: 3.45565 * r + 27.1554 * g + 3.86714 * b,
    S: 0.0299566 * r + 0.184309 * g + 1.46709 * b,
  }
}

export function lmsToRgb(c: LMS): RGB {
  const lin = (v: number) => (v <= 0 ? 1e-14 : v > 1 ? 1 : v)
  const r = lin(0.080944 * c.L - 0.130504 * c.M + 0.116721 * c.S)
  const g = lin(-0.0102485 * c.L + 0.0540194 * c.M - 0.113615 * c.S)
  const b = lin(-0.000365294 * c.L - 0.00412163 * c.M + 0.693513 * c.S)
  return { R: 255 * r ** (1 / 2.2), G: 255 * g ** (1 / 2.2), B: 255 * b ** (1 / 2.2) }
}

// Allowed range of one cone's excitation, given the other two, that keeps the colour
// inside the RGB gamut.

export function minL(c: LMS): number {
  return Math.max(
    0,
    12.3542 * (0.130504 * c.M - 0.116721 * c.S),
    -97.5753 * (1 - 0.0540194 * c.M + 0.113615 * c.S),
    -2737.52 * (1 + 0.00412163 * c.M - 0.693513 * c.S),
  )
}
export function maxL(c: LMS): number {
  return Math.min(
    1e9,
    -97.5753 * (-0.0540194 * c.M + 0.113615 * c.S),
    -2737.52 * (0.00412163 * c.M - 0.693513 * c.S),
    12.3542 * (1 + 0.130504 * c.M - 0.116721 * c.S),
  )
}
export function minM(c: LMS): number {
  return Math.max(
    0,
    18.5119 * (0.0102485 * c.L + 0.113615 * c.S),
    -7.6626 * (1 - 0.080944 * c.L - 0.116721 * c.S),
    -242.622 * (1 + 0.000365294 * c.L - 0.693513 * c.S),
  )
}
export function maxM(c: LMS): number {
  return Math.min(
    1e9,
    -7.6626 * (-0.080944 * c.L - 0.116721 * c.S),
    -242.622 * (0.000365294 * c.L - 0.693513 * c.S),
    18.5119 * (1 + 0.0102485 * c.L + 0.113615 * c.S),
  )
}
export function minS(c: LMS): number {
  return Math.max(
    0,
    8.56744 * (-0.080944 * c.L + 0.130504 * c.M),
    1.44193 * (0.000365294 * c.L + 0.00412163 * c.M),
    -8.80165 * (1 + 0.0102485 * c.L - 0.0540194 * c.M),
  )
}
export function maxS(c: LMS): number {
  return Math.min(
    1e9,
    -8.80165 * (0.0102485 * c.L - 0.0540194 * c.M),
    8.56744 * (1 - 0.080944 * c.L + 0.130504 * c.M),
    1.44193 * (1 + 0.000365294 * c.L + 0.00412163 * c.M),
  )
}

const CONE_LIMITS: Record<Cone, [(c: LMS) => number, (c: LMS) => number]> = {
  L: [minL, maxL],
  M: [minM, maxM],
  S: [minS, maxS],
}

export function coneRange(c: LMS, cone: Cone): { min: number; max: number } {
  const [lo, hi] = CONE_LIMITS[cone]
  return { min: lo(c), max: hi(c) }
}

/**
 * Moves one cone's excitation to whichever end of its allowed range is relatively
 * further away, leaving the other two cones unchanged. The result lies on the same
 * dichromat confusion line as the input, so a viewer lacking that cone cannot tell
 * the two colours apart. (The repeated block in PICP.GenerateColors.)
 */
export function pushConeToLimit(c: LMS, cone: Cone): LMS {
  const { min, max } = coneRange(c, cone)
  const v = c[cone]
  const out = { ...c }
  out[cone] = (v - min) / min > (max - v) / v ? min : max
  return out
}

/** Maximum saturation for a given luminance and phase that stays inside the RGB gamut. */
export function maxSat(c: YSP): number {
  const s = Math.sin(c.P * DEG)
  const co = Math.cos(c.P * DEG)
  const rLimitL = -c.Y / (1.403 * s)
  const rLimitH = (255 - c.Y) / (1.403 * s)
  const bLimitL = -c.Y / (1.77 * co)
  const bLimitH = (255 - c.Y) / (1.77 * co)
  const gLimitL = c.Y / (0.344 * co + 0.714 * s)
  const gLimitH = (c.Y - 255) / (0.344 * co + 0.714 * s)
  const P = c.P
  if (P >= 0 && P <= 90) return Math.min(255, rLimitH, bLimitH, gLimitL) // quadrant 1
  if (P > 90 && P <= 180) return Math.min(255, rLimitH, bLimitL) // quadrant 2: green never limits
  if (P < 0 && P >= -90) return Math.min(255, rLimitL, bLimitH) // quadrant 4: green never limits
  if (P < -90 && P >= -180) return Math.min(255, rLimitL, bLimitL, gLimitH) // quadrant 3
  return 255
}

/** Normalizes an angle in degrees to -180..180. */
export function normalizeAngle(angle: number): number {
  let a = angle
  if (Math.abs(a) > 360) a = (a / 360 - Math.floor(a / 360)) * 360
  if (a > 180) a -= 360
  if (a < -180) a += 360
  return a
}

/** Shifts a colour's phase by `shift` degrees, clamping saturation back into gamut. */
export function phaseShift(c: YSP, shift: number): YSP {
  const out: YSP = { Y: c.Y, S: c.S, P: normalizeAngle(c.P + normalizeAngle(shift)) }
  const limit = maxSat(out)
  if (out.S > limit) out.S = limit
  return out
}

/**
 * True when `angle` lies on the arc from `lower` to `upper` degrees, going
 * counter-clockwise. Handles arcs that cross ±180 (for example 131..232).
 *
 * Replaces the original `P < lower Or P > upper` test, which compared an angle
 * normalized to -180..180 against bounds that need not be: for the tritan range
 * 131..232 every hue above 180 failed it. See the tritan fix in plate.ts.
 */
export function angleInRange(angle: number, lower: number, upper: number): boolean {
  const span = upper - lower
  if (span >= 360) return true
  const offset = (((angle - lower) % 360) + 360) % 360
  return offset <= span
}

/** VB.Net CInt: rounds to the nearest integer, halves to even. */
export function roundHalfEven(v: number): number {
  const f = Math.floor(v)
  const d = v - f
  if (d > 0.5) return f + 1
  if (d < 0.5) return f
  return f % 2 === 0 ? f : f + 1
}
