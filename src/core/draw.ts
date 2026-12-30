// Outils de dessin partagés : hasard reproductible, couleurs, nombres courts.
export function rng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const toHex = (c: number[]): string => {
  const [r, g, b] = c.map((v) => Math.max(0, Math.min(255, Math.round(v))))
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

/** Éclaircit (amt > 0) ou assombrit (amt < 0) une couleur #rrggbb. */
export const shade = (hex: string, amt: number): string => toHex(rgb(hex).map((v) => (amt >= 0 ? v + (255 - v) * amt : v * (1 + amt))))

/** Mélange deux couleurs : k = 0 donne `a`, k = 1 donne `b`. */
export function mix(a: string, b: string, k: number): string {
  const x = rgb(a), y = rgb(b)
  return toHex(x.map((v, i) => v + (y[i] - v) * k))
}

export const f1 = (n: number): string => String(Math.round(n * 10) / 10)
