// Random-number helpers ported from PICP.vb / CVE Test Form.vb.
// The source of randomness is injectable so tests can use a fixed seed.

/** Returns a number in [0, 1), like Math.random or .NET Random.NextDouble. */
export type Rng = () => number

export const defaultRng: Rng = Math.random

/** Small seeded generator (mulberry32) for repeatable tests. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Uniform double between the two bounds, given in either order.
 * Fix: the original swapped reversed bounds through an Integer variable, which cut
 * the larger bound down to a whole number.
 */
export function randomDouble(rng: Rng, lower: number, upper: number): number {
  const lo = Math.min(lower, upper)
  const hi = Math.max(lower, upper)
  return rng() * (hi - lo) + lo
}

/** Uniform integer from lower to upper inclusive, bounds in either order. */
export function randomInt(rng: Rng, lower: number, upper: number): number {
  const lo = Math.min(lower, upper)
  const hi = Math.max(lower, upper)
  return lo + Math.floor(rng() * (hi - lo + 1))
}

/** Returns 1 or -1 with equal probability. */
export function randomSign(rng: Rng): 1 | -1 {
  return rng() < 0.5 ? 1 : -1
}

/** Unbiased Fisher-Yates shuffle of items[from..end], in place. */
export function shuffleFrom<T>(rng: Rng, items: T[], from: number): T[] {
  for (let i = items.length - 1; i > from; i--) {
    const j = randomInt(rng, from, i)
    ;[items[i], items[j]] = [items[j], items[i]]
  }
  return items
}
