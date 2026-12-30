// Planches botaniques : chaque espèce a son propre dessin (pétales nervurés, étamines, bractées, port).
// Un pétale est l'image d'un rectangle (t, u) : t va de l'onglet à la pointe, u d'un bord à l'autre.
// Les nervures et les plis suivent donc toujours la forme, sans masque ni filtre (rapide à rastériser).
import type { Flower } from '../data/flowers'
import { rng, shade, mix, f1 } from './draw'

type Pt = [number, number]
type Stop = [number, string]

let UID = 0
const nextId = (): string => `b${(UID++).toString(36)}`

export interface PetalShape {
  /** longueur et demi-largeur */
  l: number
  w: number
  /** position du ventre (0 à 1), largeur relative à l'onglet et à la pointe */
  belly?: number
  base?: number
  tip?: number
  /** arrondi de la pointe, échancrure, froissé du bord */
  round?: number
  notch?: number
  frill?: number
  /** courbure latérale */
  bend?: number
  veins?: number
  fold?: number
}

/** Courbe fermée lissée (quadratiques aux milieux) : compacte et sans angle. */
function smooth(pts: Pt[]): string {
  const n = pts.length
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
  const s = mid(pts[n - 1], pts[0])
  let d = `M${f1(s[0])} ${f1(s[1])}`
  for (let i = 0; i < n; i++) {
    const m = mid(pts[i], pts[(i + 1) % n])
    d += `Q${f1(pts[i][0])} ${f1(pts[i][1])} ${f1(m[0])} ${f1(m[1])}`
  }
  return d + 'Z'
}

class Pen {
  defs = ''
  out = ''
  layer = 0
  readonly r: number
  readonly rnd: () => number
  /** 0 : miniature, 1 : carte, 2 : grande planche */
  readonly lod: number
  constructor(r: number, seed: number) {
    this.r = r
    this.rnd = rng(seed * 977 + 13)
    this.lod = r >= 70 ? 2 : r >= 24 ? 1 : 0
  }
  j(a: number): number { return (this.rnd() - 0.5) * 2 * a }

  /** Dégradé radial centré sur l'origine locale : cœur vers pointe. */
  grad(R: number, stops: Stop[]): string {
    const id = nextId()
    this.defs += `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="${f1(R)}">${stops.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join('')}</radialGradient>`
    return `url(#${id})`
  }
  /** Trois teintes voisines d'un même dégradé : deux pétales ne sont jamais identiques. */
  grads(R: number, stops: Stop[], v = 0.09): string[] {
    return [0, v, -v].map((a) => this.grad(R, stops.map(([o, c]) => [o, shade(c, a)])))
  }

  shape(p: PetalShape): { d: string; veins: string; fold: string } {
    const { l, w, belly = 0.6, base = 0.18, tip = 0.4, round = 0.14, notch = 0, frill = 0, bend = 0, fold = 0 } = p
    const width = (t: number) => w * (t < belly
      ? base + (1 - base) * Math.pow(Math.sin((Math.PI / 2) * (t / belly)), 0.9)
      : tip + (1 - tip) * Math.pow(Math.max(0, Math.cos((Math.PI / 2) * ((t - belly) / (1 - belly)))), 0.8))
    const edge = (u: number) => 1 - round * u * u - notch * Math.exp(-(u * u) / 0.05)
    const at = (t: number, u: number): Pt => [u * width(t) + bend * l * t * t, -l * t * (1 + (edge(u) - 1) * t)]
    const side = this.lod === 2 ? [0, 0.14, 0.34, 0.54, 0.74, 0.9] : [0, 0.22, 0.5, 0.8]
    const tn = this.lod === 2 ? (frill ? 9 : 6) : frill ? 5 : 3
    const wob = w * 0.035
    const pts: Pt[] = side.map((t) => { const q = at(t, -1); return [q[0] + (t ? this.j(wob) : 0), q[1]] })
    for (let i = 0; i <= tn; i++) {
      const u = -1 + (2 * i) / tn
      const q = at(1, u * 0.96)
      pts.push([q[0] + this.j(wob), q[1] + (i % 2 ? 1 : -1) * frill * l * (0.5 + this.rnd() * 0.6)])
    }
    for (const t of [...side].reverse()) { const q = at(t, 1); pts.push([q[0] + (t ? this.j(wob) : 0), q[1]]) }
    let veins = ''
    const n = p.veins ?? (this.lod === 2 ? 5 : this.lod === 1 ? 2 : 0)
    for (let i = 0; i < n; i++) {
      const u = n === 1 ? 0 : -0.72 + (1.44 * i) / (n - 1)
      const e = 0.72 + this.rnd() * 0.2
      const a = at(0.1, u * 0.5), b = at(0.5, u), c = at(e, u * 0.95)
      veins += `M${f1(a[0])} ${f1(a[1])}Q${f1(b[0])} ${f1(b[1])} ${f1(c[0])} ${f1(c[1])}`
    }
    let fd = ''
    if (fold) {
      const s = this.rnd() > 0.5 ? 1 : -1
      const q: Pt[] = [at(0.05, 0), at(0.4, s * 0.25), at(0.92, s * 0.35), at(0.95, s * 0.95), at(0.7, s), at(0.35, s)]
      fd = smooth(q)
    }
    return { d: smooth(pts), veins, fold: fd }
  }

  /** Un pétale posé à l'angle `rot`, décalé de `y0` depuis le centre. */
  petal(p: PetalShape, fill: string, line: string, rot = 0, x = 0, y = 0, y0 = 0): void {
    const s = this.shape(p)
    const lw = this.lod === 2 ? 0.8 : 0.45
    const tf = `${x || y ? `translate(${f1(x)} ${f1(y)})` : ''}rotate(${f1(rot)})${y0 ? `translate(0 ${f1(-y0)})` : ''}`
    this.out += `<g transform="${tf}"><g class="petal" data-l="${this.layer}"><path d="${s.d}" fill="${fill}" stroke="${line}" stroke-opacity=".55" stroke-width="${lw}"/>` +
      (s.fold ? `<path d="${s.fold}" fill="${line}" opacity=".13"/>` : '') +
      (s.veins ? `<path d="${s.veins}" fill="none" stroke="${line}" stroke-opacity=".3" stroke-width="${lw * 0.8}" stroke-linecap="round"/>` : '') + '</g></g>'
  }
  whorl(n: number, p: PetalShape, fills: string[], line: string, rot = 0, o: { jr?: number; jl?: number; y0?: number } = {}): void {
    // Un pétale sur deux d'abord : le recouvrement alterne, comme dans une vraie corolle.
    const order = [...Array(n).keys()].sort((a, b) => (a % 2) - (b % 2))
    for (const i of order) {
      const k = 1 + this.j(o.jl ?? 0.05)
      this.petal({ ...p, l: p.l * k, w: p.w * (1 + this.j(0.06)), bend: (p.bend ?? 0) + this.j(0.05) }, fills[Math.floor(this.rnd() * fills.length)], line, rot + (360 / n) * i + this.j(o.jr ?? 4), 0, 0, o.y0 ?? 0)
    }
    this.layer++
  }
  /** Points ronds en un seul tracé (extrémités arrondies de segments nuls). */
  dots(pts: Pt[], size: number, color: string, op = 1): void {
    if (!pts.length) return
    this.out += `<path d="${pts.map(([x, y]) => `M${f1(x)} ${f1(y)}h.01`).join('')}" stroke="${color}" stroke-width="${f1(size)}" stroke-linecap="round" fill="none"${op < 1 ? ` opacity="${op}"` : ''}/>`
  }
  line(d: string, color: string, w: number, op = 1): void {
    this.out += `<path d="${d}" stroke="${color}" stroke-width="${f1(w)}" stroke-linecap="round" stroke-linejoin="round" fill="none"${op < 1 ? ` opacity="${op}"` : ''}/>`
  }
  /** Cœur de composée : fleurons rangés en spirale de Fermat. */
  disc(R: number, dark: string, mid: string, light: string, n = 60, cy = 0): void {
    const g = this.grad(R, [[0, mid], [0.75, dark], [1, shade(dark, -0.2)]])
    this.out += `<g class="core"><circle cy="${f1(cy)}" r="${f1(R)}" fill="${g}"/>`
    const N = this.lod === 2 ? n : this.lod === 1 ? Math.round(n * 0.45) : Math.round(n * 0.22)
    const A: Pt[] = [], B: Pt[] = []
    for (let i = 0; i < N; i++) {
      const a = i * 2.39996, d = Math.sqrt((i + 0.5) / N) * R * 0.95
      ;(d > R * 0.62 ? B : A).push([Math.cos(a) * d, Math.sin(a) * d + cy])
    }
    const s = (R * 1.5) / Math.sqrt(N)
    this.dots(A, s * 0.7, mid)
    this.dots(B, s * 0.8, light)
    this.dots(B.map(([x, y]) => [x + s * 0.12, y + s * 0.18]), s * 0.35, shade(dark, -0.25), 0.7)
    this.out += '</g>'
  }
  stamens(n: number, r0: number, r1: number, stem: string, tip: string, size: number): void {
    let d = ''
    const T: Pt[] = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + this.j(0.12), R = r1 * (0.78 + this.rnd() * 0.3)
      const x = Math.cos(a) * R, y = Math.sin(a) * R
      d += `M${f1(Math.cos(a) * r0)} ${f1(Math.sin(a) * r0)}L${f1(x)} ${f1(y)}`
      T.push([x, y])
    }
    this.out += '<g class="core">'
    this.line(d, stem, Math.max(0.4, size * 0.3), 0.8)
    this.dots(T, size, tip)
    this.dots(T.map(([x, y]) => [x - size * 0.15, y - size * 0.18]), size * 0.35, shade(tip, 0.4), 0.8)
    this.out += '</g>'
  }
  /** Fleuron réutilisable (lilas, hortensia, phlox…) : dessiné une fois, posé avec <use>. */
  floret(n: number, r: number, c: string, eye: string, p: Partial<PetalShape> = {}): string {
    const id = nextId()
    const sub = new Pen(r * (this.lod === 2 ? 1.6 : 1), Math.floor(this.rnd() * 9999))
    const g = this.grad(r, [[0, shade(c, -0.18)], [0.45, c], [1, shade(c, 0.2)]])
    const o: PetalShape = { l: r, w: r * (n === 4 ? 0.62 : 0.46), belly: 0.62, base: 0.2, tip: 0.5, round: 0.18, veins: this.lod === 2 ? 3 : 0, ...p }
    const rot = this.rnd() * 60
    for (let i = 0; i < n; i++) sub.petal(o, g, shade(c, -0.42), rot + (360 / n) * i + sub.j(5))
    this.defs += sub.defs + `<g id="${id}">${sub.out.replace(/ class="petal" data-l="0"/g, '')}<circle r="${f1(r * 0.13)}" fill="${eye}"/></g>`
    return id
  }
  use(id: string, x: number, y: number, rot = 0, s = 1, sy = s): void {
    this.out += `<g transform="translate(${f1(x)} ${f1(y)})"><g class="petal" data-l="${this.layer}"><use href="#${id}" transform="rotate(${f1(rot)})scale(${s.toFixed(2)} ${sy.toFixed(2)})"/></g></g>`
  }
  berry(x: number, y: number, r: number, c: string): void {
    this.out += `<g transform="translate(${f1(x)} ${f1(y)})"><g class="petal" data-l="${this.layer}"><circle r="${f1(r)}" fill="${shade(c, -0.28)}"/><circle cx="${f1(-r * 0.1)}" cy="${f1(-r * 0.1)}" r="${f1(r * 0.86)}" fill="${c}"/><circle cx="${f1(-r * 0.28)}" cy="${f1(-r * 0.3)}" r="${f1(r * 0.42)}" fill="${shade(c, 0.24)}" opacity=".7"/><path d="M${f1(-r * 0.45)} ${f1(-r * 0.42)}q${f1(r * 0.12)} ${f1(-r * 0.2)} ${f1(r * 0.32)} ${f1(-r * 0.18)}" stroke="#fff" stroke-width="${f1(r * 0.16)}" stroke-linecap="round" fill="none" opacity=".75"/><path d="M${f1(r * 0.28)} ${f1(r * 0.42)}l${f1(r * 0.22)} ${f1(r * 0.12)}m${f1(-r * 0.16)} ${f1(r * 0.08)}l${f1(r * 0.08)} ${f1(-r * 0.26)}" stroke="${shade(c, -0.65)}" stroke-width="${f1(r * 0.12)}" stroke-linecap="round"/></g></g>`
  }
  leaf(kind: LeafKind, l: number, c: string, rot = 0, x = 0, y = 0): void {
    this.out += `<g transform="translate(${f1(x)} ${f1(y)})rotate(${f1(rot)})"><g class="petal" data-l="${this.layer}">${leafArt(kind, l, c, Math.floor(this.rnd() * 999), this.lod)}</g></g>`
  }
}

/* ------------------------------------------------------------------ feuilles */

export type LeafKind = 'lance' | 'strap' | 'ovate' | 'tooth' | 'lobed' | 'thread' | 'holly' | 'ivy' | 'round' | 'fern'

/** Feuille qui part de (0, 0) vers le haut, longueur `l`. */
export function leafArt(kind: LeafKind, l: number, c: string, seed = 1, lod = 1): string {
  const pen = new Pen(lod === 2 ? 100 : lod === 1 ? 30 : 10, seed + 3)
  const ink = shade(c, -0.42)
  const lw = lod === 2 ? 0.9 : 0.5
  const two = (d: string, half: string, veins: string) => `<path d="${d}" fill="${c}" stroke="${ink}" stroke-opacity=".5" stroke-width="${lw}"/><path d="${half}" fill="${shade(c, -0.22)}" opacity=".45"/><path d="${veins}" fill="none" stroke="${shade(c, 0.34)}" stroke-width="${lw}" stroke-linecap="round" opacity=".75"/>`
  const blade = (w: number, belly: number, steps: number, tooth: number, bend: number): string => {
    const W = (t: number) => w * Math.pow(Math.sin(Math.PI * Math.pow(t, Math.log(0.5) / Math.log(belly))), 0.85)
    const X = (t: number) => bend * l * t * t
    const L: Pt[] = [], R: Pt[] = []
    for (let i = 1; i < steps; i++) {
      const t = i / steps
      const k = 1 + pen.j(0.05)
      const z = tooth && i % 2 ? 1 - tooth : 1
      L.push([X(t) - W(t) * k * z, -l * t]); R.push([X(t) + W(t) * k * z, -l * t])
    }
    const path = (pts: Pt[]) => tooth
      ? pts.map(([x, y]) => `L${f1(x)} ${f1(y)}`).join('')
      : pts.map((p, i) => { const q = pts[i + 1] ?? [X(1), -l]; return `Q${f1(p[0])} ${f1(p[1])} ${f1((p[0] + q[0]) / 2)} ${f1((p[1] + q[1]) / 2)}` }).join('')
    const tipP = `${f1(X(1))} ${f1(-l)}`
    const mid = `M0 0Q${f1(X(0.3))} ${f1(-l * 0.5)} ${tipP}`
    let v = mid
    const nv = lod === 2 ? 6 : lod === 1 ? 3 : 0
    for (let i = 1; i <= nv; i++) {
      const t = i / (nv + 1.4), e = Math.min(0.96, t + 0.17)
      for (const s of [-1, 1]) v += `M${f1(X(t))} ${f1(-l * t)}Q${f1(X(t) + s * W(t) * 0.5)} ${f1(-l * (t + 0.03))} ${f1(X(e) + s * W(e) * 0.8)} ${f1(-l * e)}`
    }
    return two(`M0 0${path(L)}L${tipP}${path([...R].reverse()).replace(`${tipP}`, tipP)}L0 0Z`, `M0 0${path(R)}L${tipP}Q${f1(X(0.3))} ${f1(-l * 0.5)} 0 0Z`, v)
  }
  switch (kind) {
    case 'lance': return blade(l * 0.15, 0.42, 6, 0, 0.12)
    case 'strap': return blade(l * 0.085, 0.4, 6, 0, 0.22)
    case 'ovate': return blade(l * 0.27, 0.4, 7, 0, 0.08)
    case 'tooth': return blade(l * 0.27, 0.42, lod === 2 ? 17 : 11, 0.18, 0.06)
    case 'round': {
      const s = pen.shape({ l, w: l * 0.47, belly: 0.52, base: 0.3, tip: 0.55, round: 0.2, veins: lod ? 4 : 0 })
      return `<path d="${s.d}" fill="${c}" stroke="${ink}" stroke-opacity=".5" stroke-width="${lw}"/><path d="M0 0L0 ${f1(-l * 0.9)}${s.veins}" fill="none" stroke="${shade(c, 0.4)}" stroke-width="${lw}" opacity=".7"/>`
    }
    case 'holly': {
      const spine = (s: number) => {
        let d = '', px = 0, py = 0
        const n = 4
        for (let i = 1; i <= n; i++) {
          const t = i / (n + 0.6)
          const x = s * l * 0.33 * Math.sin(Math.PI * Math.min(1, t * 0.94 + 0.05)) ** 0.7 * (1 + pen.j(0.08)), y = -l * t
          d += `Q${f1((px + x) / 2 - s * l * 0.1)} ${f1((py + y) / 2 - l * 0.015)} ${f1(x)} ${f1(y - l * 0.02)}`
          px = x; py = y - l * 0.02
        }
        return d + `Q${f1(px * 0.25)} ${f1((py - l) / 2 + l * 0.02)} 0 ${f1(-l)}`
      }
      const R = spine(1)
      let v = `M0 0L0 ${f1(-l * 0.95)}`
      if (lod) for (const t of [0.2, 0.38, 0.56, 0.72]) v += `M0 ${f1(-l * t)}Q${f1(-l * 0.1)} ${f1(-l * (t + 0.03))} ${f1(-l * 0.2)} ${f1(-l * (t + 0.1))}M0 ${f1(-l * t)}Q${f1(l * 0.1)} ${f1(-l * (t + 0.03))} ${f1(l * 0.2)} ${f1(-l * (t + 0.1))}`
      return two(`M0 0${spine(-1)}L0 0Z`, `M0 0${R}L0 0Z`, '').replace(/<path d="" [^>]*>/, '') +
        `<path d="M0 0${R}L0 0Z" fill="${shade(c, -0.18)}" stroke="${ink}" stroke-opacity=".5" stroke-width="${lw}"/><path d="${v}" fill="none" stroke="${shade(c, 0.45)}" stroke-width="${lw * 1.2}" stroke-linecap="round" opacity=".8"/><path d="M${f1(-l * 0.13)} ${f1(-l * 0.3)}Q${f1(-l * 0.2)} ${f1(-l * 0.5)} ${f1(-l * 0.1)} ${f1(-l * 0.72)}" stroke="#fff" stroke-width="${f1(l * 0.035)}" fill="none" stroke-linecap="round" opacity=".28"/>`
    }
    case 'ivy': {
      const P: Pt[] = [[0, 0], [-0.16, 0.06], [-0.44, -0.12], [-0.3, -0.3], [-0.42, -0.62], [-0.16, -0.58], [0, -1], [0.16, -0.58], [0.42, -0.62], [0.3, -0.3], [0.44, -0.12], [0.16, 0.06]]
      const d = P.map(([x, y], i) => `${i ? 'L' : 'M'}${f1(x * l)} ${f1(y * l)}`).join('') + 'Z'
      return `<path d="${d}" fill="${c}" stroke="${ink}" stroke-width="${lw * 3}" stroke-linejoin="round" stroke-opacity=".6"/><path d="${d}" fill="${c}"/><path d="M0 0L0 ${f1(-l * 0.9)}M0 0L${f1(-l * 0.36)} ${f1(-l * 0.54)}M0 0L${f1(l * 0.36)} ${f1(-l * 0.54)}M0 0L${f1(-l * 0.36)} ${f1(-l * 0.12)}M0 0L${f1(l * 0.36)} ${f1(-l * 0.12)}" stroke="${shade(c, 0.45)}" stroke-width="${lw * 1.2}" opacity=".8"/>`
    }
    case 'lobed': {
      // Feuille découpée (pivoine, anémone, renoncule) : trois folioles, chacune fendue.
      const one = (a: number, k: number, y: number) => `<g transform="translate(0 ${f1(y)})rotate(${a})">${leafArt('lance', l * k, shade(c, pen.j(0.08)), seed + a, lod)}</g>`
      return `<path d="M0 0L0 ${f1(-l * 0.5)}" stroke="${ink}" stroke-width="${lw * 2}"/>${one(-62, 0.5, -l * 0.3)}${one(58, 0.5, -l * 0.3)}${one(-30, 0.6, -l * 0.38)}${one(28, 0.58, -l * 0.38)}${one(-2, 0.62, -l * 0.4)}`
    }
    case 'thread': {
      let d = `M0 0Q${f1(l * 0.05)} ${f1(-l * 0.5)} 0 ${f1(-l)}`
      const n = lod === 2 ? 8 : 5
      for (let i = 1; i <= n; i++) {
        const y = -l * (i / (n + 1)), k = l * 0.4 * (1 - (i / (n + 1)) * 0.6)
        for (const s of [-1, 1]) d += `M${f1(l * 0.02)} ${f1(y)}q${f1(s * k * 0.4)} ${f1(-k * 0.15)} ${f1(s * k)} ${f1(-k * 0.75)}M${f1(s * k * 0.42)} ${f1(y - k * 0.24)}q${f1(s * k * 0.3)} ${f1(k * 0.02)} ${f1(s * k * 0.55)} ${f1(-k * 0.08)}`
      }
      return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${f1(Math.max(0.7, l * 0.016))}" stroke-linecap="round"/>`
    }
    case 'fern': {
      let s = `<path d="M0 0Q${f1(l * 0.1)} ${f1(-l * 0.5)} ${f1(l * 0.03)} ${f1(-l)}" fill="none" stroke="${ink}" stroke-width="${f1(l * 0.014)}"/>`
      const n = lod === 2 ? 17 : lod === 1 ? 12 : 8
      for (let i = 0; i < n; i++) {
        const t = 0.1 + (i / n) * 0.88
        const x = 2 * (1 - t) * t * l * 0.1 + t * t * l * 0.03
        const k = l * 0.36 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)), 0.8) + l * 0.03
        for (const sd of [-1, 1]) {
          const m = lod === 2 ? 6 : 4
          let d = 'M0 0'
          const w = k * 0.085
          for (let q = 1; q <= m; q++) { const y = -k * (q / m), z = w * (1 - q / (m + 0.6)); d += `Q${f1(-z * 1.5)} ${f1(y + k / m / 2)} ${f1(-z * 0.7)} ${f1(y)}` }
          for (let q = m; q >= 1; q--) { const y = -k * ((q - 1) / m), z = w * (1 - (q - 1) / (m + 0.6)); d += `Q${f1(z * 1.5)} ${f1(y - k / m / 2)} ${f1(z * 0.7)} ${f1(y)}` }
          s += `<path transform="translate(${f1(x)} ${f1(-l * t)})rotate(${f1(sd * (72 - t * 34) + pen.j(4))})" d="${d}Z" fill="${shade(c, sd > 0 ? -0.12 : pen.j(0.08))}"/>`
        }
      }
      return s
    }
  }
}

/* ------------------------------------------------------------------ espèces */

type Draw = (p: Pen, c1: string, c2: string, r: number) => void
const GREEN = '#5E6F4E'
const GREEN2 = '#6B8F4E'

/** Corolles de profil : tulipe, iris. L'onglet est en bas. */
const cup: Draw = (p, c1, c2, r) => {
  const ink = shade(c1, -0.45)
  const back = p.grads(r * 1.9, [[0, mix(c2, c1, 0.3)], [0.3, shade(c1, -0.3)], [1, shade(c1, -0.14)]], 0.05)
  const mid = p.grads(r * 1.9, [[0, c2], [0.24, mix(c2, c1, 0.6)], [0.5, c1], [1, shade(c1, 0.12)]], 0.05)
  const front = p.grads(r * 1.9, [[0, c2], [0.2, mix(c2, c1, 0.65)], [0.45, c1], [0.85, shade(c1, 0.1)], [1, shade(c1, 0.3)]], 0.04)
  const y = r * 0.95
  const s: PetalShape = { l: r * 1.85, w: r * 0.5, belly: 0.42, base: 0.42, tip: 0.1, round: 0.04, frill: 0.012, veins: p.lod === 2 ? 7 : 3 }
  p.petal({ ...s, l: r * 1.78 }, back[0], ink, -8, 0, y); p.petal({ ...s, l: r * 1.74 }, back[1], ink, 9, 0, y); p.layer++
  p.petal({ ...s, w: r * 0.45, bend: 0.1 }, mid[0], ink, -15, -r * 0.08, y); p.petal({ ...s, w: r * 0.45, bend: -0.1 }, mid[2], ink, 16, r * 0.08, y); p.layer++
  p.petal({ ...s, w: r * 0.5, l: r * 1.7, fold: 1 }, front[1], ink, 1, 0, y + r * 0.02)
}

const spikeFlorets = (p: Pen, r: number, n: number, ids: string[], o: { top: number; bottom: number; w: number; taper: number; size: number; small: number; bud: string }) => {
  p.line(`M0 ${f1(r * o.bottom + r * 0.3)}Q${f1(r * 0.05)} ${f1(-r * 0.6)} 0 ${f1(-r * o.top)}`, GREEN, r * 0.07)
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1)
    const y = r * o.bottom - t * r * (o.top + o.bottom)
    const w = r * o.w * Math.pow(1 - t * o.taper, 0.9)
    const a = i * 2.4
    const x = Math.cos(a) * w
    const s = o.size + (o.small - o.size) * t
    if (t > 0.88 && o.bud) { p.dots([[x * 0.5, y]], r * 0.17 * (1.5 - t), o.bud); continue }
    p.use(ids[i % ids.length], x, y + Math.sin(a) * r * 0.05, p.j(60), s * (0.86 + 0.14 * Math.sin(a)), s)
    if (i % 5 === 4) p.layer++
  }
}

const cluster = (p: Pen, ids: string[], pts: Pt[], R: number, base = 1) => {
  // Les bords d'abord, écrasés par la perspective ; le centre par-dessus.
  const s = [...pts].sort((a, b) => Math.hypot(...b) - Math.hypot(...a))
  s.forEach(([x, y], i) => {
    const d = Math.min(1, Math.hypot(x, y) / R)
    const k = base * (1 - d * 0.22) * (0.92 + p.rnd() * 0.16)
    if (i % 6 === 5) p.layer++
    p.use(ids[Math.floor(p.rnd() * ids.length)], x, y, p.rnd() * 360, k)
  })
}
const fermat = (n: number, R: number, sy = 1, j = 0, rnd: () => number = () => 0.5): Pt[] => Array.from({ length: n }, (_, i) => {
  const a = i * 2.39996, d = Math.sqrt((i + 0.5) / n) * R
  return [Math.cos(a) * d + (rnd() - 0.5) * j, Math.sin(a) * d * sy + (rnd() - 0.5) * j] as Pt
})

/** Rameau ligneux : renvoie les points du rameau pour y poser feuilles et fruits. */
const twig = (p: Pen, r: number, color = '#6A5138'): ((t: number) => Pt) => {
  const at = (t: number): Pt => [Math.sin(t * 2.4) * r * 0.22, r * 1.05 - t * r * 2.05]
  let d = `M${at(0).map(f1).join(' ')}`
  for (let i = 1; i <= 6; i++) d += `L${at(i / 6).map(f1).join(' ')}`
  p.line(d, color, r * 0.065)
  return at
}

const rings = (p: Pen, c: { dark: string; mid: string; light: string }, spec: [number, number, number, Partial<PetalShape>?][], shape: Partial<PetalShape>, jr = 5) => {
  const ink = shade(c.mid, -0.48)
  spec.forEach(([n, k, w, extra], i) => {
    const R = p.r * k
    const t = i / Math.max(1, spec.length - 1)
    const g = p.grads(R, [[0, shade(c.dark, -0.18)], [0.52, c.dark], [0.8, mix(c.mid, c.light, t * 0.4)], [1, mix(c.light, c.mid, 0.25 + t * 0.1)]], 0.06)
    p.whorl(n, { l: R, w: p.r * w, belly: 0.66, base: 0.3, tip: 0.55, round: 0.12, ...shape, ...extra }, g, ink, i * 137.5, { jr, jl: 0.06 })
  })
}

const SPECIES: Record<string, Draw> = {
  pivoine: (p, c1, c2, r) => {
    const c = { dark: shade(c1, -0.26), mid: c1, light: mix(c1, c2, 0.8) }
    rings(p, c, [[8, 1, 0.42], [8, 0.9, 0.4], [9, 0.78, 0.32]], { tip: 0.72, round: 0.1, frill: 0.035, notch: 0.05, fold: 1 }, 7)
    // Le cœur : une masse de pétaloïdes froissés, plus clairs, qui cachent les étamines.
    const g = p.grads(r * 0.62, [[0, shade(c1, -0.22)], [0.5, mix(c1, c2, 0.3)], [1, mix(c1, c2, 0.85)]], 0.08)
    const ink = shade(c1, -0.4)
    for (const [n, k, w] of p.lod ? [[12, 0.64, 0.17], [11, 0.52, 0.15], [9, 0.4, 0.13], [7, 0.27, 0.1]] : [[8, 0.6, 0.2], [6, 0.36, 0.15]])
      p.whorl(n, { l: r * k, w: r * w, belly: 0.72, base: 0.3, tip: 0.85, round: 0.04, frill: 0.09, notch: 0.12, fold: 1, veins: p.lod === 2 ? 3 : 0 }, g, ink, n * 23, { jr: 13, jl: 0.16 })
    p.stamens(p.lod === 2 ? 16 : 8, r * 0.02, r * 0.13, '#C99A2E', '#E9B93F', r * 0.035)
  },
  'rose-jardin': (p, c1, c2, _r) => {
    rings(p, { dark: shade(c2, -0.12), mid: c1, light: shade(c1, 0.42) }, [[5, 1, 0.58], [6, 0.9, 0.48], [6, 0.76, 0.42], [7, 0.63, 0.31], [7, 0.51, 0.25], [6, 0.4, 0.21], [5, 0.29, 0.17], [4, 0.19, 0.12], [3, 0.11, 0.08]].slice(0, p.lod ? 9 : 6) as [number, number, number][], { tip: 0.74, round: 0.13, frill: 0.012, fold: 1 }, 10)
  },
  renoncule: (p, c1, c2, r) => {
    // Pétales de papier serrés : douze rangs, chacun ombré par le suivant.
    const N = p.lod === 2 ? 12 : p.lod === 1 ? 9 : 6
    const spec = Array.from({ length: N }, (_, i) => { const k = 1 - (i / N) * 0.86; return [i < 2 ? 7 : 6, k, k * 0.6] as [number, number, number] })
    rings(p, { dark: mix(c1, c2, 0.75), mid: c1, light: shade(c1, 0.4) }, spec, { tip: 0.8, round: 0.16, frill: 0.006, veins: p.lod === 2 ? 4 : 0 }, 9)
    p.disc(r * 0.12, '#5B6B2E', '#8CA04A', '#B7C36B', 22)
  },
  dahlia: (p, c1, c2, r) => {
    const N = p.lod === 2 ? 10 : p.lod === 1 ? 7 : 5
    const spec = Array.from({ length: N }, (_, i) => { const k = 1 - (i / N) * 0.88; return [Math.max(6, Math.round(17 - i * (10 / N))), k, 0.135 * (0.55 + k * 0.5)] as [number, number, number] })
    rings(p, { dark: shade(c1, -0.35), mid: mix(c1, c2, 0.35), light: shade(c2, 0.22) }, spec, { belly: 0.62, base: 0.45, tip: 0.2, round: 0.05, veins: p.lod === 2 ? 1 : 0 }, 3)
    p.dots(fermat(p.lod === 2 ? 14 : 6, r * 0.08), r * 0.045, shade(c1, -0.3))
  },
  zinnia: (p, c1, c2, r) => {
    const N = p.lod === 2 ? 7 : p.lod === 1 ? 5 : 4
    const spec = Array.from({ length: N }, (_, i) => { const k = 1 - (i / N) * 0.66; return [16 - i, k, 0.145 * (0.62 + k * 0.42)] as [number, number, number] })
    rings(p, { dark: mix(c2, c1, 0.2), mid: c1, light: shade(c1, 0.3) }, spec, { belly: 0.7, base: 0.5, tip: 0.62, round: 0.12, notch: 0.04, veins: p.lod === 2 ? 2 : 0 }, 3)
    p.disc(r * 0.25, '#6E2A16', '#A33E1C', '#D9822B', 34)
    p.dots(Array.from({ length: 12 }, (_, i) => [Math.cos(i * 0.52) * r * 0.24, Math.sin(i * 0.52) * r * 0.24] as Pt), r * 0.065, '#F6CB3C')
  },
  chrysantheme: (p, c1, c2, _r) => {
    const N = p.lod === 2 ? 9 : p.lod === 1 ? 6 : 4
    const spec = Array.from({ length: N }, (_, i) => { const k = 1 - (i / N) * 0.84; return [Math.round(24 - i * (13 / N)), k, 0.07 * (0.7 + k * 0.4), { bend: i % 2 ? 0.1 : -0.08 }] as [number, number, number, Partial<PetalShape>] })
    rings(p, { dark: shade(c2, -0.18), mid: c1, light: shade(c1, 0.42) }, spec, { belly: 0.7, base: 0.5, tip: 0.55, round: 0.1, veins: p.lod === 2 ? 1 : 0 }, 5)
  },
  souci: (p, c1, c2, r) => {
    const N = p.lod === 2 ? 6 : 4
    const spec = Array.from({ length: N }, (_, i) => [22 - i * 2, 1 - (i / N) * 0.62, 0.085] as [number, number, number])
    rings(p, { dark: c2, mid: c1, light: shade(c1, 0.32) }, spec, { belly: 0.72, base: 0.55, tip: 0.7, round: 0.05, frill: 0.02, veins: p.lod === 2 ? 2 : 0 }, 4)
    p.disc(r * 0.23, shade(c2, -0.35), c2, '#F5C04A', 40)
  },
  anemone: (p, c1, c2, r) => {
    const g = p.grads(r, [[0, '#EFE8F2'], [0.24, '#EFE8F2'], [0.36, shade(c1, 0.12)], [0.8, c1], [1, shade(c1, 0.2)]], 0.08)
    const s: PetalShape = { l: r, w: r * 0.4, belly: 0.62, base: 0.3, tip: 0.5, round: 0.12, fold: 1, frill: 0.01, veins: p.lod === 2 ? 9 : 4 }
    p.whorl(7, s, g, shade(c1, -0.5), 0, { jr: 6 })
    p.whorl(6, { ...s, l: r * 0.84, w: r * 0.36 }, g, shade(c1, -0.5), 24, { jr: 6 })
    p.stamens(p.lod === 2 ? 44 : 22, r * 0.1, r * 0.31, '#3B3346', c2, r * 0.045)
    p.disc(r * 0.15, c2, '#3E3850', '#5C5470', 40)
  },
  cosmos: (p, c1, c2, r) => {
    const g = p.grads(r, [[0, shade(c1, -0.3)], [0.3, shade(c1, -0.06)], [0.75, c1], [1, shade(c1, 0.35)]], 0.07)
    p.whorl(8, { l: r, w: r * 0.35, belly: 0.7, base: 0.22, tip: 0.76, round: 0.05, frill: 0.035, fold: 1, veins: p.lod === 2 ? 8 : 4 }, g, shade(c1, -0.42), 0, { jr: 4 })
    p.disc(r * 0.17, '#B9791C', c2, '#F9E27C', 34)
    p.dots(Array.from({ length: 11 }, () => { const a = p.rnd() * 6.28; return [Math.cos(a) * r * 0.17, Math.sin(a) * r * 0.17] as Pt }), r * 0.03, '#5A2A1C')
  },
  nigelle: (p, c1, c2, r) => {
    // Le « cheveu de Vénus » : une collerette de bractées fines derrière la fleur.
    let d = ''
    for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283 + p.j(0.1), k = r * (0.88 + p.rnd() * 0.24), b = a + p.j(0.3); d += `M0 0Q${f1(Math.cos(a) * k * 0.5)} ${f1(Math.sin(a) * k * 0.5)} ${f1(Math.cos(b) * k)} ${f1(Math.sin(b) * k)}` + (i % 2 ? `M${f1(Math.cos(a) * k * 0.55)} ${f1(Math.sin(a) * k * 0.55)}L${f1(Math.cos(a + 0.22) * k * 0.86)} ${f1(Math.sin(a + 0.22) * k * 0.86)}` : '') }
    p.line(d, GREEN2, r * 0.018, 0.9)
    const g = p.grads(r * 0.85, [[0, '#EAF1F6'], [0.4, shade(c1, 0.25)], [1, mix(c1, c2, 0.35)]])
    const s: PetalShape = { l: r * 0.84, w: r * 0.22, belly: 0.56, base: 0.12, tip: 0.1, round: 0, veins: p.lod === 2 ? 6 : 3, fold: 1 }
    p.whorl(8, s, g, shade(c2, -0.35), 0); p.whorl(7, { ...s, l: r * 0.64, w: r * 0.18 }, g, shade(c2, -0.35), 22)
    p.stamens(p.lod ? 24 : 12, r * 0.05, r * 0.27, c2, '#43507E', r * 0.04)
    for (let i = 0; i < 5; i++) { const a = i * 1.256; p.line(`M0 0Q${f1(Math.cos(a) * r * 0.1)} ${f1(Math.sin(a) * r * 0.1)} ${f1(Math.cos(a + 0.7) * r * 0.24)} ${f1(Math.sin(a + 0.7) * r * 0.24)}`, '#A9B77A', r * 0.035) }
  },
  tournesol: (p, c1, c2, r) => {
    for (let i = 0; i < 12; i++) p.petal({ l: r * 0.98, w: r * 0.12, belly: 0.5, base: 0.6, tip: 0.05, veins: 0 }, GREEN2, shade(GREEN, -0.3), i * 30 + 9)
    const g = p.grads(r, [[0, shade(c1, -0.4)], [0.45, shade(c1, -0.16)], [0.75, c1], [1, shade(c1, 0.25)]])
    const s: PetalShape = { l: r, w: r * 0.125, belly: 0.58, base: 0.4, tip: 0.06, round: 0, veins: p.lod === 2 ? 4 : 2 }
    p.whorl(19, s, g, shade(c1, -0.45), 0, { jl: 0.09 }); p.whorl(18, { ...s, l: r * 0.9 }, g, shade(c1, -0.45), 9, { jl: 0.1 })
    p.disc(r * 0.46, c2, shade(c2, 0.14), '#A8742A', 130)
  },
  rudbeckia: (p, c1, c2, r) => {
    const g = p.grads(r, [[0, '#8A3F14'], [0.34, mix(c1, '#B4561A', 0.6)], [0.55, c1], [1, shade(c1, 0.22)]])
    p.whorl(13, { l: r, w: r * 0.17, belly: 0.6, base: 0.4, tip: 0.3, round: 0.05, notch: 0.05, veins: p.lod === 2 ? 5 : 2 }, g, shade(c1, -0.45), 0, { jr: 5, jl: 0.07 })
    p.disc(r * 0.27, shade(c2, -0.3), c2, '#8A5A2B', 70, -r * 0.05)
  },
  aster: (p, c1, c2, r) => {
    const g = p.grads(r, [[0, shade(c1, -0.2)], [0.5, c1], [1, shade(c1, 0.3)]])
    const s: PetalShape = { l: r, w: r * 0.075, belly: 0.62, base: 0.4, tip: 0.3, round: 0.03, veins: p.lod === 2 ? 1 : 0 }
    p.whorl(24, s, g, shade(c1, -0.45), 0, { jl: 0.09 }); p.whorl(20, { ...s, l: r * 0.86 }, g, shade(c1, -0.45), 8, { jl: 0.1 })
    p.disc(r * 0.24, '#A8761F', c2, '#FBE58B', 50)
  },
  ellebore: (p, c1, c2, r) => {
    const g = p.grads(r, [[0, c2], [0.2, mix(c1, c2, 0.45)], [0.55, c1], [0.88, shade(c1, 0.3)], [1, mix(c1, '#C99AA0', 0.45)]], 0.05)
    p.whorl(5, { l: r, w: r * 0.55, belly: 0.56, base: 0.34, tip: 0.24, round: 0.05, fold: 1, frill: 0.006, veins: p.lod === 2 ? 9 : 4 }, g, '#8A7C6A', 8, { jr: 4 })
    // Macules pourpres à la gorge.
    const T: Pt[] = []
    for (let i = 0; i < (p.lod === 2 ? 90 : 34); i++) { const a = p.rnd() * 6.283, d = r * (0.2 + p.rnd() * p.rnd() * 0.42); T.push([Math.cos(a) * d, Math.sin(a) * d]) }
    p.dots(T, r * 0.022, '#8E4558', 0.65)
    for (let i = 0; i < 11; i++) { const a = i * 0.571; p.out += `<ellipse class="core" cx="${f1(Math.cos(a) * r * 0.19)}" cy="${f1(Math.sin(a) * r * 0.19)}" rx="${f1(r * 0.05)}" ry="${f1(r * 0.032)}" transform="rotate(${f1(a * 57.3)} ${f1(Math.cos(a) * r * 0.19)} ${f1(Math.sin(a) * r * 0.19)})" fill="${shade(c2, -0.05)}"/>` }
    p.stamens(p.lod === 2 ? 46 : 20, r * 0.03, r * 0.27, '#D8DBB0', '#F0E3A0', r * 0.04)
    p.disc(r * 0.07, shade(c2, -0.2), c2, shade(c2, 0.4), 12)
  },
  narcisse: (p, c1, c2, r) => {
    const g = p.grads(r, [[0, shade(c1, -0.2)], [0.4, c1], [1, shade(c1, 0.45)]], 0.05)
    const s: PetalShape = { l: r, w: r * 0.36, belly: 0.5, base: 0.3, tip: 0.12, round: 0.02, fold: 1, veins: p.lod === 2 ? 6 : 3 }
    p.whorl(3, s, g, shade(c1, -0.42), 60); p.whorl(3, s, g, shade(c1, -0.42), 0)
    const ring = (R: number, fr: number, n: number): string => smooth(Array.from({ length: n }, (_, i) => { const a = (i / n) * 6.283, k = R * (1 + (i % 2 ? fr : -fr) + p.j(fr * 0.4)); return [Math.cos(a) * k, Math.sin(a) * k] as Pt }))
    const cg = p.grad(r * 0.44, [[0, shade(c2, -0.45)], [0.55, shade(c2, -0.1)], [1, shade(c2, 0.16)]])
    p.out += `<g class="core"><path d="${ring(r * 0.42, 0.055, 26)}" fill="${cg}" stroke="${shade(c2, -0.45)}" stroke-width="${f1(r * 0.012)}"/><path d="${ring(r * 0.26, 0.02, 14)}" fill="${shade(c2, -0.4)}" opacity=".55"/></g>`
    let d = ''
    for (let i = 0; i < 22; i++) { const a = i * 0.2856; d += `M${f1(Math.cos(a) * r * 0.27)} ${f1(Math.sin(a) * r * 0.27)}L${f1(Math.cos(a) * r * 0.39)} ${f1(Math.sin(a) * r * 0.39)}` }
    p.line(d, shade(c2, -0.4), r * 0.012, 0.6)
    p.stamens(6, 0, r * 0.13, '#E9D58A', '#F7E59A', r * 0.06)
  },
  tulipe: cup,
  iris: (p, c1, c2, r) => {
    const ink = shade(c1, -0.48)
    const st = p.grads(r * 1.1, [[0, shade(c1, -0.2)], [0.5, shade(c1, 0.12)], [1, shade(c1, 0.38)]], 0.05)
    const fa = p.grads(r * 1.05, [[0, c2], [0.26, '#F4E9C8'], [0.42, shade(c1, 0.1)], [1, shade(c1, -0.2)]], 0.04)
    const std: PetalShape = { l: r * 1.12, w: r * 0.4, belly: 0.6, base: 0.2, tip: 0.5, round: 0.1, frill: 0.03, notch: 0.05, fold: 1 }
    const fall: PetalShape = { l: r * 1.06, w: r * 0.4, belly: 0.68, base: 0.26, tip: 0.6, round: 0.12, frill: 0.03, veins: p.lod === 2 ? 10 : 5 }
    p.petal(std, st[2], ink, 0, 0, r * 0.1); p.layer++
    p.petal({ ...fall, bend: 0.16 }, fa[0], ink, -112, 0, r * 0.1); p.petal({ ...fall, bend: -0.16 }, fa[1], ink, 112, 0, r * 0.1); p.layer++
    p.petal({ ...std, bend: 0.14 }, st[0], ink, -24, 0, r * 0.1); p.petal({ ...std, bend: -0.14 }, st[1], ink, 24, 0, r * 0.1); p.layer++
    p.petal({ ...fall, l: r * 0.95 }, fa[2], ink, 178, 0, r * 0.05)
    p.line(`M0 ${f1(r * 0.12)}L0 ${f1(r * 0.52)}`, c2, r * 0.09); p.dots(Array.from({ length: 9 }, (_, i) => [p.j(r * 0.045), r * (0.14 + i * 0.045)] as Pt), r * 0.035, shade(c2, -0.3))
  },
  hortensia: (p, c1, c2, r) => {
    // Volume : les fleurons s'assombrissent vers le bas et la droite du dôme.
    const s = r * (p.lod === 2 ? 0.2 : 0.235)
    const mk = (c: string) => p.floret(4, s, c, shade(c2, 0.35), { w: s * 0.6, tip: 0.42, round: 0.2 })
    const tones = [
      [shade(c2, 0.12), mix(c1, c2, 0.75)].map(mk),
      [c1, mix(c1, c2, 0.4), mix(c1, '#A98BC4', 0.45)].map(mk),
      [shade(c1, -0.16), shade(mix(c1, '#A98BC4', 0.5), -0.18)].map(mk),
      [shade(c1, -0.34), shade(c1, -0.26)].map(mk),
    ]
    p.out += `<circle class="core" r="${f1(r * 0.78)}" fill="${shade(c1, -0.5)}"/>`
    const pts = fermat(p.lod === 2 ? 66 : p.lod === 1 ? 42 : 25, r * 0.86, 0.95, r * 0.06, p.rnd)
    pts.sort((a, b) => Math.hypot(...b) - Math.hypot(...a)).forEach(([x, y], i) => {
      const lit = (x * 0.45 + y * 0.9) / r + p.j(0.16)
      const set = tones[lit < -0.38 ? 0 : lit < 0.16 ? 1 : lit < 0.5 ? 2 : 3]
      if (i % 9 === 8) p.layer++
      p.use(set[Math.floor(p.rnd() * set.length)], x, y, p.rnd() * 360, (1 - (Math.hypot(x, y) / r) * 0.2) * (0.94 + p.rnd() * 0.14))
    })
  },
  phlox: (p, c1, c2, r) => {
    const ids = [c1, shade(c1, 0.16), mix(c1, c2, 0.4)].map((c) => p.floret(5, r * 0.29, c, shade(c2, -0.3), { round: 0.05, notch: 0.05 }))
    for (let i = 0; i < 5; i++) p.line(`M0 ${f1(r)}Q${f1((i - 2) * r * 0.1)} ${f1(r * 0.4)} ${f1((i - 2) * r * 0.3)} 0`, GREEN, r * 0.035)
    cluster(p, ids, fermat(p.lod === 2 ? 24 : p.lod ? 18 : 11, r * 0.85, 0.7, r * 0.1, p.rnd), r)
  },
  myosotis: (p, c1, c2, r) => {
    const pts = fermat(p.lod ? 18 : 11, r * 0.95, 0.75, r * 0.25, p.rnd)
    p.line(pts.map(([x, y]) => `M0 ${f1(r)}Q${f1(x * 0.3)} ${f1(r * 0.3)} ${f1(x)} ${f1(y)}`).join(''), GREEN2, r * 0.025)
    p.dots(pts.slice(0, 9).map(([x, y]) => [x * 1.1 + p.j(r * 0.2), y * 1.1 - r * 0.16] as Pt), r * 0.09, '#C99AC0')
    cluster(p, [c1, shade(c1, 0.2), shade(c1, -0.1)].map((c) => p.floret(5, r * 0.19, c, c2, { w: r * 0.1, tip: 0.6 })), pts, r)
  },
  sedum: (p, c1, c2, r) => {
    const pts = fermat(p.lod === 2 ? 70 : p.lod ? 42 : 22, r * 0.98, 0.48, r * 0.08, p.rnd)
    p.line([-0.7, -0.35, 0, 0.35, 0.7].map((k) => `M0 ${f1(r * 1)}Q${f1(k * r * 0.5)} ${f1(r * 0.7)} ${f1(k * r)} ${f1(r * 0.1)}`).join(''), '#8C9A6A', r * 0.06)
    p.dots(pts.map(([x, y]) => [x, y + r * 0.1] as Pt), r * 0.2, shade(c2, -0.2))
    cluster(p, [c1, shade(c1, 0.22), c2].map((c) => p.floret(5, r * 0.13, c, shade(c2, -0.3), { w: r * 0.05, belly: 0.4, tip: 0.05, round: 0 })), pts, r)
  },
  ammi: (p, c1, c2, r) => {
    const pts = fermat(p.lod === 2 ? 26 : p.lod ? 18 : 11, r * 0.95, 0.52, r * 0.06, p.rnd)
    p.line(pts.map(([x, y]) => `M0 ${f1(r * 0.95)}Q${f1(x * 0.55)} ${f1(r * 0.62)} ${f1(x)} ${f1(y + r * 0.03)}`).join(''), '#8C9A5B', r * 0.016)
    for (const [x, y] of pts) {
      const d = Math.min(1, Math.abs(x) / r)
      const q = fermat(p.lod === 2 ? 17 : p.lod ? 9 : 6, r * 0.175 * (1 - d * 0.2), 0.62, r * 0.02, p.rnd)
      p.out += `<g transform="translate(${f1(x)} ${f1(y)})"><g class="petal" data-l="${p.layer}">`
      p.dots(q.map(([a, b]) => [a, b + r * 0.03] as Pt), r * 0.075, c2)
      p.dots(q, r * 0.068, c1)
      p.dots(q.slice(0, 5), r * 0.022, '#B9C290')
      p.out += '</g></g>'
    }
  },
  gypsophile: (p, c1, c2, r) => {
    const pts = fermat(p.lod === 2 ? 40 : p.lod ? 26 : 14, r, 0.86, r * 0.22, p.rnd)
    p.line(pts.map(([x, y], i) => { const k = pts[i % 5]; return `M0 ${f1(r)}Q${f1(k[0] * 0.5)} ${f1(r * 0.35)} ${f1((k[0] + x) * 0.42)} ${f1((k[1] + y) * 0.4 + r * 0.1)}T${f1(x)} ${f1(y)}` }).join(''), '#8FA07A', r * 0.012, 0.85)
    cluster(p, [c1, c2, shade(c2, -0.08)].map((c) => p.floret(6, r * 0.1, c, shade(c2, -0.2), { w: r * 0.045, tip: 0.7, round: 0 })), pts, r)
  },
  agapanthe: (p, c1, c2, r) => {
    const n = p.lod === 2 ? 26 : p.lod ? 18 : 12
    const g = p.grads(r * 0.42, [[0, shade(c1, -0.3)], [0.5, c1], [1, c2]])
    for (let i = 0; i < n; i++) {
      const a = -200 + (220 * ((i * 7) % n)) / (n - 1) + p.j(5), rad = (a * Math.PI) / 180
      const k = r * (i % 3 === 0 ? 0.26 : 0.52) * (1 + p.j(0.12)), x = Math.cos(rad) * k, y = Math.sin(rad) * k + r * 0.12
      p.line(`M0 ${f1(r * 0.12)}Q${f1(x * 0.6)} ${f1(y * 0.5 - r * 0.05)} ${f1(x)} ${f1(y)}`, GREEN2, r * 0.022)
      for (const t of [-34, 32, -14, 13, 0]) p.petal({ l: r * 0.42, w: r * 0.058, belly: 0.66, base: 0.5, tip: 0.2, bend: t / 220, veins: 1 }, g[(i + Math.abs(t)) % 3], shade(c1, -0.45), a + 90 + t * 0.62, x, y)
      if (i % 5 === 4) p.layer++
    }
  },
  lilas: (p, c1, c2, r) => {
    const ids = [c1, shade(c1, 0.2), c2, mix(c1, c2, 0.5)].map((c) => p.floret(4, r * 0.15, c, shade(c2, -0.3), { w: r * 0.08, tip: 0.5 }))
    p.line(`M0 ${f1(r)}L0 ${f1(-r * 1.4)}`, '#7A6A4A', r * 0.05)
    const pts: Pt[] = []
    const n = p.lod === 2 ? 92 : p.lod ? 54 : 26
    for (let i = 0; i < n; i++) { const t = Math.pow(i / n, 0.86), w = r * 0.62 * Math.pow(1 - t, 0.72) + r * 0.05; pts.push([Math.cos(i * 2.4) * w * (0.35 + 0.65 * p.rnd()), r * 0.7 - t * r * 2.2 + p.j(r * 0.06)]) }
    p.dots(pts, r * 0.2, shade(c2, -0.35), 0.8)
    pts.forEach(([x, y], i) => { if (i % 9 === 8) p.layer++; p.use(ids[i % 4], x, y, p.rnd() * 90, 0.8 + p.rnd() * 0.3) })
    p.dots(Array.from({ length: 7 }, (_, i) => [p.j(r * 0.07), -r * (1.42 + i * 0.03)] as Pt), r * 0.07, shade(c2, -0.1))
  },
  jacinthe: (p, c1, c2, r) => {
    const ids = [c1, shade(c1, 0.14), mix(c1, c2, 0.5)].map((c) => p.floret(6, r * 0.27, c, shade(c2, -0.2), { w: r * 0.07, belly: 0.55, tip: 0.2, bend: 0.06, veins: p.lod ? 1 : 0 }))
    spikeFlorets(p, r, p.lod === 2 ? 40 : p.lod ? 28 : 16, ids, { top: 1.35, bottom: 0.75, w: 0.4, taper: 0.45, size: 1, small: 0.62, bud: shade(c2, 0.1) })
  },
  muscari: (p, c1, c2, r) => {
    p.line(`M0 ${f1(r * 1.1)}L0 ${f1(-r * 1.2)}`, GREEN, r * 0.07)
    const n = p.lod ? 44 : 24
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), a = i * 2.4, w = r * 0.42 * Math.sqrt(Math.max(0.03, 1 - t)), x = Math.cos(a) * w, y = r * 0.6 - t * r * 1.8, s = r * (0.155 - t * 0.07)
      p.out += `<g transform="translate(${f1(x)} ${f1(y)})rotate(${f1((x / r) * -50)})"><g class="petal" data-l="${Math.floor(i / 9)}"><ellipse rx="${f1(s)}" ry="${f1(s * 1.22)}" fill="${i % 3 ? c1 : shade(c1, 0.16)}" stroke="${c2}" stroke-width="${f1(r * 0.016)}"/><path d="M${f1(-s * 0.5)} ${f1(-s * 0.5)}q${f1(-s * 0.12)} ${f1(s * 0.5)} 0 ${f1(s)}" stroke="#fff" stroke-width="${f1(s * 0.18)}" opacity=".3" fill="none" stroke-linecap="round"/>${t < 0.75 ? `<ellipse cy="${f1(s * 1.12)}" rx="${f1(s * 0.42)}" ry="${f1(s * 0.16)}" fill="#EEF0FA"/>` : ''}</g></g>`
    }
  },
  'pied-alouette': (p, c1, c2, r) => {
    const ids = [c1, shade(c1, 0.15), mix(c1, c2, 0.6)].map((c) => p.floret(5, r * 0.32, c, '#F6F3E8', { w: r * 0.13, tip: 0.35, veins: p.lod === 2 ? 3 : 0 }))
    spikeFlorets(p, r, p.lod === 2 ? 30 : p.lod ? 22 : 13, ids, { top: 1.75, bottom: 0.8, w: 0.36, taper: 0.8, size: 1, small: 0.45, bud: mix(c1, GREEN, 0.4) })
  },
  digitale: (p, c1, c2, r) => {
    p.line(`M0 ${f1(r * 1.1)}Q${f1(r * 0.06)} ${f1(-r * 0.5)} ${f1(r * 0.02)} ${f1(-r * 1.75)}`, GREEN, r * 0.075)
    const id = nextId()
    p.defs += `<linearGradient id="${id}" x1="0" x2="1"><stop offset="0" stop-color="${shade(c1, 0.25)}"/><stop offset=".55" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`
    const n = p.lod ? 15 : 9
    for (let i = n - 1; i >= 0; i--) {
      const t = i / (n - 1), y = r * 0.55 - t * r * 2.15, sd = i % 2 ? 1 : -1, s = r * (0.62 - t * 0.42)
      p.layer = Math.floor(i / 4)
      if (t > 0.8) { p.dots([[sd * r * 0.05, y]], s * 0.5, mix(c1, GREEN2, 0.55)); continue }
      const bell = `M${f1(-s * 0.14)} 0C${f1(-s * 0.34)} ${f1(s * 0.2)} ${f1(-s * 0.3)} ${f1(s * 0.55)} ${f1(-s * 0.44)} ${f1(s * 0.86)}Q${f1(-s * 0.2)} ${f1(s * 1.06)} 0 ${f1(s * 0.98)}Q${f1(s * 0.2)} ${f1(s * 1.06)} ${f1(s * 0.44)} ${f1(s * 0.86)}C${f1(s * 0.3)} ${f1(s * 0.55)} ${f1(s * 0.34)} ${f1(s * 0.2)} ${f1(s * 0.14)} 0Z`
      p.out += `<g transform="translate(${f1(sd * r * 0.05)} ${f1(y)})rotate(${f1(-sd * (52 - t * 12))})"><g class="petal" data-l="${p.layer}"><path d="${bell}" fill="url(#${id})" stroke="${shade(c2, -0.3)}" stroke-width="${f1(r * 0.012)}"/><ellipse cy="${f1(s * 0.87)}" rx="${f1(s * 0.33)}" ry="${f1(s * 0.13)}" fill="#F7E8EC"/>`
      if (p.lod) p.dots(Array.from({ length: 6 }, (_, k) => [(k - 2.5) * s * 0.1, s * (0.84 + (k % 2) * 0.06)] as Pt), s * 0.055, '#5E1A3A')
      p.out += `<path d="M${f1(-s * 0.16)} ${f1(s * 0.06)}Q0 ${f1(-s * 0.16)} ${f1(s * 0.16)} ${f1(s * 0.06)}Z" fill="${GREEN2}"/></g></g>`
    }
  },
  lavande: (p, c1, c2, r) => {
    p.line(`M0 ${f1(r * 1.2)}Q${f1(r * 0.05)} 0 0 ${f1(-r * 1.4)}`, '#7F9070', r * 0.055)
    const g = p.grads(r * 0.36, [[0, shade(c2, -0.25)], [0.5, c2], [1, shade(c1, 0.2)]])
    const W = p.lod ? 9 : 6
    for (let k = 0; k < W; k++) {
      const t = k / (W - 1), y = r * 0.72 - t * r * 2 - (k === 0 ? -r * 0.22 : 0), s = r * (0.36 - 0.15 * t)
      p.layer = Math.floor(k / 2)
      for (const a of [-74, 72, -48, 46, -22, 20, 0]) p.petal({ l: s * (1 + p.j(0.15)), w: s * 0.2, belly: 0.55, base: 0.5, tip: 0.35, veins: 0 }, g[Math.floor(p.rnd() * 3)], shade(c2, -0.4), a + p.j(8), 0, y)
      if (p.lod) p.dots([[p.j(s * 0.8), y - s * 0.6], [p.j(s * 0.8), y - s * 0.4]], r * 0.06, shade(c1, 0.35))
    }
  },
  amarante: (p, c1, c2, r) => {
    const rope = (x0: number, y0: number, dx: number, len: number, w: number, c: string) => {
      const n = Math.round(len / (w * 0.2)), A: Pt[] = [], B: Pt[] = [], C: Pt[] = []
      for (let i = 0; i < n; i++) {
        const t = i / n, x = x0 + dx * Math.sin(t * 1.8), y = y0 + (t * t * 0.85 + t * 0.15 - 0.16 * Math.sin(t * 3.14)) * len, k = w * (1 - t * 0.5)
        for (let q = 0; q < 3; q++) { const e: Pt = [x + p.j(k * 0.46), y + p.j(k * 0.3)]; (q === 0 ? A : q === 1 ? B : C).push(e) }
      }
      p.out += `<g class="petal" data-l="${p.layer++}">`
      p.dots(A, w * 0.8, shade(c2, -0.1)); p.dots(B, w * 0.42, c); p.dots(C, w * 0.2, shade(c, 0.32), 0.85)
      p.out += '</g>'
    }
    p.line(`M0 ${f1(r * 1.1)}L0 ${f1(-r * 1)}`, '#8A4A4A', r * 0.07)
    rope(0, -r * 0.95, -r * 0.75, r * 1.75, r * 0.24, shade(c1, -0.1)); rope(0, -r * 0.95, r * 0.8, r * 1.6, r * 0.24, c1)
    rope(0, -r * 0.75, -r * 0.42, r * 1.9, r * 0.23, shade(c1, 0.08)); rope(0, -r * 0.8, r * 0.36, r * 1.5, r * 0.25, shade(c1, 0.12)); rope(0, -r * 1.05, r * 0.05, r * 1.1, r * 0.27, c1)
  },
  noisetier: (p, c1, c2, r) => {
    const at = twig(p, r * 1.25, '#7A5C3E')
    ;[0.25, 0.42, 0.55, 0.68, 0.8, 0.9].forEach((t, i) => {
      const [x, y] = at(t), sd = i % 2 ? 1 : -1, L = r * (0.75 + p.rnd() * 0.35), bx = x + sd * r * 0.34
      p.line(`M${f1(x)} ${f1(y)}Q${f1(x + sd * r * 0.2)} ${f1(y - r * 0.14)} ${f1(bx)} ${f1(y - r * 0.02)}`, '#7A5C3E', r * 0.035)
      for (const o of [0, 1]) {
        const A: Pt[] = [], B: Pt[] = [], n = p.lod === 2 ? 30 : 16, k = L * (o ? 0.5 : 0.8), xx = bx + (o ? sd * r * 0.16 : 0)
        for (let q = 0; q < n; q++) { const s = q / n; A.push([xx + Math.sin(s * 2.6) * sd * r * 0.12 + (q % 2 ? 1 : -1) * r * 0.034 * (1.1 - s), y + s * k]); B.push([xx + Math.sin(s * 2.6) * sd * r * 0.12 + (q % 2 ? -1 : 1) * r * 0.03 * (1.1 - s), y + s * k + r * 0.01]) }
        p.out += `<g class="petal" data-l="${i}">`
        p.dots(A, r * 0.12, c2); p.dots(B, r * 0.085, c1); p.dots(B, r * 0.03, shade(c1, 0.45))
        p.out += '</g>'
      }
    })
  },
  'perce-neige': (p, c1, c2, r) => {
    p.line(`M0 ${f1(r * 1.1)}C0 ${f1(-r * 0.3)} ${f1(-r * 0.12)} ${f1(-r * 1.15)} ${f1(r * 0.26)} ${f1(-r * 1.08)}Q${f1(r * 0.46)} ${f1(-r * 1)} ${f1(r * 0.42)} ${f1(-r * 0.7)}`, GREEN2, r * 0.05)
    p.petal({ l: r * 0.62, w: r * 0.09, belly: 0.4, tip: 0.05, veins: 0 }, GREEN2, GREEN, 28, 0, -r * 0.85)
    const x = r * 0.42, y = -r * 0.62
    const g = p.grads(r * 1.1, [[0, '#DDE3CF'], [0.3, c1], [1, '#FFFFFF']], 0.02), ink = '#7F8A74'
    p.petal({ l: r * 0.55, w: r * 0.24, belly: 0.6, base: 0.5, tip: 0.6, notch: 0.2, veins: 0 }, g[2], ink, 180, x, y)
    p.line(`M${f1(x - r * 0.12)} ${f1(y + r * 0.42)}Q${f1(x)} ${f1(y + r * 0.3)} ${f1(x + r * 0.12)} ${f1(y + r * 0.42)}`, c2, r * 0.07)
    const s: PetalShape = { l: r * 1.12, w: r * 0.26, belly: 0.62, base: 0.22, tip: 0.25, round: 0.05, veins: p.lod === 2 ? 5 : 2 }
    p.petal({ ...s, bend: 0.12 }, g[0], ink, 158, x, y); p.petal({ ...s, bend: -0.12 }, g[2], ink, 202, x, y); p.petal({ ...s, l: r * 1.05 }, g[0], ink, 180, x, y)
    p.out += `<ellipse cx="${f1(x)}" cy="${f1(y - r * 0.03)}" rx="${f1(r * 0.1)}" ry="${f1(r * 0.14)}" fill="${GREEN}"/>`
  },
  fritillaire: (p, c1, c2, r) => {
    p.line(`M0 ${f1(r * 1.1)}C0 0 ${f1(-r * 0.1)} ${f1(-r * 1.1)} ${f1(r * 0.16)} ${f1(-r * 1.02)}Q${f1(r * 0.3)} ${f1(-r * 0.96)} ${f1(r * 0.28)} ${f1(-r * 0.7)}`, GREEN, r * 0.06)
    const x = r * 0.28, y = -r * 0.68
    const g = p.grads(r * 1.3, [[0, shade(c1, -0.1)], [0.6, c1], [1, shade(c1, 0.15)]], 0.05)
    const s: PetalShape = { l: r * 1.3, w: r * 0.4, belly: 0.55, base: 0.55, tip: 0.25, round: 0.04, veins: 0 }
    const check = (rot: number) => { // damier : traits épais en pointillés le long des nervures
      const o = new Pen(p.r, 5), v = o.shape({ ...s, veins: 5 }).veins
      p.out += `<g transform="translate(${f1(x)} ${f1(y)})rotate(${rot})"><path d="${v}" stroke="${c2}" stroke-width="${f1(r * 0.085)}" stroke-dasharray="${f1(r * 0.085)}" fill="none" opacity=".6"/><path d="${v}" stroke="#E2C3D8" stroke-width="${f1(r * 0.06)}" stroke-dasharray="${f1(r * 0.05)} ${f1(r * 0.12)}" stroke-dashoffset="${f1(r * 0.1)}" fill="none" opacity=".5"/></g>`
    }
    p.petal({ ...s, bend: 0.08 }, g[2], shade(c2, -0.2), 163, x, y); check(163); p.petal({ ...s, bend: -0.08 }, g[2], shade(c2, -0.2), 197, x, y); check(197); p.petal(s, g[0], shade(c2, -0.2), 180, x, y); check(180)
  },
  physalis: (p, c1, c2, r) => {
    const at = twig(p, r * 1.1, '#9A8B55')
    const id = nextId()
    p.defs += `<radialGradient id="${id}" cx="38%" cy="30%" r="80%"><stop offset="0" stop-color="${shade(c1, 0.35)}"/><stop offset=".5" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></radialGradient>`
    p.leaf('ovate', r * 0.62, '#7F8F4E', -58, ...at(0.86)); p.leaf('ovate', r * 0.5, '#8D9A55', 40, ...at(0.95))
    ;[[0.22, 1, 0.5], [0.4, -1, 0.56], [0.58, 1, 0.5], [0.74, -1, 0.42], [0.88, 1, 0.34]].forEach(([t, sd, k], i) => {
      const [x, y] = at(t), s = r * k, xx = x + sd * r * 0.38
      p.line(`M${f1(x)} ${f1(y)}Q${f1(x + sd * r * 0.26)} ${f1(y - r * 0.2)} ${f1(xx)} ${f1(y)}`, '#9A8B55', r * 0.035)
      p.out += `<g transform="translate(${f1(xx)} ${f1(y)})rotate(${f1(-sd * 8)})"><g class="petal" data-l="${i}"><path d="M0 0C${f1(-s * 0.7)} ${f1(-s * 0.02)} ${f1(-s * 0.72)} ${f1(s * 0.7)} 0 ${f1(s * 1.3)}C${f1(s * 0.72)} ${f1(s * 0.7)} ${f1(s * 0.7)} ${f1(-s * 0.02)} 0 0Z" fill="url(#${id})" stroke="${shade(c2, -0.25)}" stroke-width="${f1(r * 0.015)}"/><path d="M0 0L0 ${f1(s * 1.28)}M0 0C${f1(-s * 0.38)} ${f1(s * 0.2)} ${f1(-s * 0.36)} ${f1(s * 0.75)} 0 ${f1(s * 1.28)}M0 0C${f1(s * 0.38)} ${f1(s * 0.2)} ${f1(s * 0.36)} ${f1(s * 0.75)} 0 ${f1(s * 1.28)}${p.lod ? `M${f1(-s * 0.27)} ${f1(s * 0.4)}L0 ${f1(s * 0.55)}L${f1(s * 0.27)} ${f1(s * 0.4)}M${f1(-s * 0.24)} ${f1(s * 0.75)}L0 ${f1(s * 0.86)}L${f1(s * 0.24)} ${f1(s * 0.75)}M${f1(-s * 0.52)} ${f1(s * 0.42)}L${f1(-s * 0.27)} ${f1(s * 0.52)}M${f1(s * 0.52)} ${f1(s * 0.42)}L${f1(s * 0.27)} ${f1(s * 0.52)}` : ''}" stroke="${shade(c2, -0.15)}" stroke-width="${f1(r * 0.016)}" fill="none" opacity=".65"/></g></g>`
    })
  },
  cotoneaster: (p, c1, _c2, r) => {
    const at = twig(p, r * 1.15)
    for (let i = 0; i < 9; i++) { p.layer = Math.floor(i / 3); p.leaf('ovate', r * (0.46 - i * 0.018), i % 3 ? '#55683F' : '#7A4A35', (i % 2 ? 1 : -1) * (58 - i * 3) + p.j(8), ...at(0.12 + i * 0.1)) }
    for (const t of [0.24, 0.44, 0.62, 0.8]) { const [x, y] = at(t); for (let k = 0; k < (p.lod ? 6 : 4); k++) p.berry(x + p.j(r * 0.3), y + p.j(r * 0.16), r * (0.095 + p.rnd() * 0.03), k % 3 ? c1 : shade(c1, -0.12)) }
  },
  houx: (p, c1, c2, r) => {
    const at = twig(p, r * 1.05)
    const g = [c2, shade(c2, 0.12), shade(c2, -0.12), mix(c2, '#4E6B3C', 0.5)]
    const L: [number, number, number][] = [[0.95, 6, 0.82], [0.2, -96, 0.78], [0.26, 88, 0.8], [0.44, -66, 0.94], [0.5, 62, 0.95], [0.7, -40, 0.92], [0.76, 42, 0.9], [0.12, 140, 0.6], [0.1, -142, 0.56]]
    L.forEach(([t, a, k], i) => { p.layer = Math.floor(i / 2); p.leaf('holly', r * k * 0.95, g[i % 4], a + p.j(6), ...at(t)) })
    const [x, y] = at(0.56)
    p.layer = 4
    ;[[-0.2, 0.08], [0.2, 0.12], [0, 0.22], [-0.11, -0.13], [0.13, -0.1], [0.01, 0.03], [0.3, -0.05], [-0.31, -0.06]].forEach(([a, b], i) => p.berry(x + a * r, y + b * r, r * (0.115 + (i % 3) * 0.01), i % 3 ? c1 : shade(c1, -0.1)))
  },
  eucalyptus: (p, c1, c2, r) => {
    const at = twig(p, r * 1.2, '#8A6F62')
    const n = p.lod ? 8 : 6
    for (let i = 0; i < n; i++) {
      const t = 0.08 + (i / n) * 0.86, k = r * (0.47 - t * 0.2)
      p.layer = Math.floor(i / 2)
      p.leaf('round', k, i % 2 ? c1 : mix(c1, c2, 0.45), -74 + t * 26 + p.j(8), ...at(t)); p.leaf('round', k * 0.95, i % 2 ? mix(c1, c2, 0.3) : shade(c1, 0.12), 72 - t * 24 + p.j(8), ...at(t))
    }
    p.leaf('round', r * 0.26, shade(c1, 0.15), 4, ...at(0.97))
  },
  fougere: (p, c1, c2, r) => {
    p.leaf('fern', r * 1.7, c2, -44, 0, r * 0.95); p.layer++; p.leaf('fern', r * 1.6, mix(c1, c2, 0.4), 46, 0, r * 0.95); p.layer++; p.leaf('fern', r * 2.1, c1, -2, 0, r * 0.98)
  },
  lierre: (p, c1, c2, r) => {
    const at = twig(p, r, '#7C7A50')
    p.leaf('ivy', r * 0.72, shade(c2, -0.12), -105, ...at(0.22)); p.leaf('ivy', r * 0.68, c2, 100, ...at(0.3)); p.leaf('ivy', r * 0.6, shade(c2, 0.1), -58, ...at(0.55))
    p.layer = 1
    ;([[0, -0.72, 0.42], [-0.5, -0.32, 0.34], [0.52, -0.42, 0.36]] as const).forEach(([a, b, k]) => {
      const n = p.lod ? 24 : 14, x = a * r, y = b * r
      p.line(`M${f1(x * 0.2)} ${f1(r * 0.3)}Q${f1(x * 0.4)} ${f1(y * 0.4)} ${f1(x)} ${f1(y)}`, '#8C9A5B', r * 0.04)
      const q = fermat(n, r * k), at2 = q.map(([u, v]) => [x + u, y + v] as Pt)
      p.line(at2.map(([u, v]) => `M${f1(x)} ${f1(y)}L${f1(u)} ${f1(v)}`).join(''), '#A9B27A', r * 0.022)
      p.dots(at2, r * 0.13, shade(c1, -0.2)); p.dots(at2.map(([u, v]) => [u - r * 0.01, v - r * 0.015] as Pt), r * 0.1, c1); p.dots(at2, r * 0.035, '#E9E6B8')
    })
  },
}

/** Fleurs vues de face : légère inclinaison, pour qu'aucune ne regarde le lecteur bien en face. */
const FACE = new Set(['pivoine', 'rose-jardin', 'renoncule', 'dahlia', 'zinnia', 'chrysantheme', 'souci', 'anemone', 'cosmos', 'nigelle', 'tournesol', 'rudbeckia', 'aster', 'ellebore', 'narcisse'])

/** Gabarit naturel : un tournesol n'a pas la taille d'un muscari. */
const NATURAL: Record<string, number> = { hortensia: 1.42, tournesol: 1.3, pivoine: 1.28, dahlia: 1.12, 'rose-jardin': 1.02, chrysantheme: 1, agapanthe: 1.2, ammi: 1.18, gypsophile: 1.1, lilas: 1.12, renoncule: 0.94, muscari: 0.6, 'perce-neige': 0.72, myosotis: 0.82, aster: 0.78, souci: 0.86, lavande: 0.78, houx: 1.25, eucalyptus: 1.3, fougere: 1.35, lierre: 1.1, cotoneaster: 1.15, physalis: 1.12, noisetier: 1.05, amarante: 1.08, tulipe: 0.84, fritillaire: 0.8 }
export const naturalSize = (id: string): number => NATURAL[id] ?? 0.95

/** Tête de fleur centrée sur (0, 0), rayon `r`. `face` = 1 : de face ; sinon inclinée selon la graine. */
export function drawFlower(f: Flower, r: number, seed = 1, face?: number): string {
  const p = new Pen(r, seed)
  ;(SPECIES[f.id] ?? SPECIES.cosmos)(p, f.teintes[0], f.teintes[1], r)
  const tilt = FACE.has(f.id) ? face ?? 0.78 + rng(seed * 31 + 1)() * 0.18 : 1
  const turn = FACE.has(f.id) && face === undefined ? (rng(seed * 7 + 2)() - 0.5) * 36 : 0
  return `<defs>${p.defs}</defs>${tilt < 1 ? `<g transform="rotate(${f1(turn)})scale(1 ${tilt.toFixed(2)})">${p.out}</g>` : p.out}`
}

/** Feuillage propre à chaque espèce : [forme, longueur relative, couleur]. */
const FOLIAGE: Record<string, [LeafKind, number, string]> = {
  pivoine: ['lobed', 1.25, '#4F6B3F'], anemone: ['lobed', 0.9, GREEN2], renoncule: ['lobed', 0.95, GREEN2], ellebore: ['lobed', 1.1, '#4F6446'],
  tulipe: ['strap', 1.9, '#6F8A66'], narcisse: ['strap', 2, '#6E8B62'], jacinthe: ['strap', 1.7, '#5F7F4B'], muscari: ['strap', 1.6, '#6B8A52'], iris: ['strap', 2, '#67825E'], 'perce-neige': ['strap', 1.5, '#7C9163'], fritillaire: ['strap', 1.3, '#7A8F6E'], agapanthe: ['strap', 1.7, GREEN],
  cosmos: ['thread', 1.2, GREEN2], nigelle: ['thread', 1.1, GREEN2], ammi: ['thread', 1.2, GREEN2], lavande: ['strap', 0.9, '#8C9C82'], gypsophile: ['strap', 0.8, '#8FA07A'], 'pied-alouette': ['thread', 1, GREEN2],
  dahlia: ['tooth', 1.1, '#4C6640'], zinnia: ['ovate', 0.95, GREEN2], chrysantheme: ['tooth', 1, '#5B7048'], 'rose-jardin': ['tooth', 0.9, '#4C6B42'], hortensia: ['tooth', 1.3, '#57793F'], tournesol: ['ovate', 1.35, '#648040'], rudbeckia: ['ovate', 1, '#62793F'], aster: ['lance', 0.9, GREEN], souci: ['lance', 0.95, '#7A9A54'],
  phlox: ['lance', 1, GREEN2], myosotis: ['lance', 0.9, '#7E9A66'], sedum: ['round', 0.6, '#8DA080'], lilas: ['ovate', 1.1, '#5E8048'], digitale: ['tooth', 1.1, '#6B8453'], amarante: ['ovate', 1, '#7A5A48'],
}
/** Rameaux qui portent déjà leurs feuilles : pas de feuillage ajouté sur la tige. */
export const SPRIG = new Set(['houx', 'eucalyptus', 'fougere', 'lierre', 'cotoneaster', 'physalis', 'noisetier'])

export function leafFor(id: string, r: number, seed = 1, lod = 1): string {
  if (SPRIG.has(id)) return id === 'houx' ? leafArt('holly', r * 0.8, '#35523A', seed, lod) : ''
  const [k, s, c] = FOLIAGE[id] ?? ['lance', 1, GREEN]
  return leafArt(k, r * s, shade(c, (rng(seed + 9)() - 0.5) * 0.14), seed, lod)
}
export const stemColor = (id: string): string => (id === 'houx' || id === 'cotoneaster' ? '#6A5138' : id === 'noisetier' ? '#7A5C3E' : id === 'eucalyptus' ? '#8A6F62' : id === 'amarante' ? '#8A4A4A' : FOLIAGE[id] ? shade(FOLIAGE[id][2], -0.08) : GREEN)
/** Bas du dessin de la tête (là où la tige s'attache), en fraction de r. */
export const stemAttach = (id: string): number => (SPRIG.has(id) ? 0.98 : ['tulipe', 'digitale', 'amarante', 'perce-neige', 'fritillaire', 'jacinthe', 'muscari', 'pied-alouette', 'lavande', 'lilas', 'sedum', 'ammi', 'phlox', 'myosotis', 'gypsophile'].includes(id) ? 0.92 : 0.1)
