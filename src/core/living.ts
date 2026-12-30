// Fleurs vivantes : corolles qui s'ouvrent pétale par pétale, tiges qui poussent.
// Le dessin vient de botany.ts ; ici on ne fait que régler l'ouverture, de 0 (bouton) à 1 (pleine fleur).
import type { Flower } from '../data/flowers'
import { drawFlower, leafFor, stemAttach, stemColor, SPRIG } from './botany'
import { budArt, rng, shade } from './art'
import { $$ } from './dom'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const ss = (a: number, b: number, x: number) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const n1 = (n: number) => n.toFixed(1)

/** Prépare l'ouverture d'une corolle. Les rangs extérieurs s'ouvrent d'abord, le cœur en dernier. */
export function bloomer(root: Element): (p: number) => void {
  const ps = $$<SVGGElement>('.petal', root).map((el) => ({ el, l: Number(el.dataset.l) }))
  const ls = [...new Set(ps.map((p) => p.l))]
  const lo = Math.min(...ls), span = Math.max(1, Math.max(...ls) - lo)
  let last = -1
  return (v) => {
    const p = Math.round(clamp(v) * 160) / 160
    if (p === last) return
    last = p
    const tf = new Map(ls.map((l) => { const k = ((l - lo) / span) * 0.42; const t = ss(k, k + 0.58, p); return [l, `scale(${(0.28 + 0.72 * t).toFixed(3)} ${(0.4 + 0.6 * t).toFixed(3)})`] }))
    for (const { el, l } of ps) el.setAttribute('transform', tf.get(l)!)
  }
}

export interface StemOpts { x: number; by: number; hx: number; hy: number; r: number; seed?: number; w?: number; cls?: string; leaf?: number }

/** Une tige prête à pousser (à mettre dans un <svg>), à animer avec growStem(). */
export function livingStem(f: Flower, o: StemOpts): string {
  const seed = o.seed ?? 3
  const rnd = rng(seed * 53 + 9)
  const at = stemAttach(f.id) * o.r
  const y3 = o.hy + at, dx = o.hx - o.x, h = o.by - y3
  const b = (rnd() > 0.5 ? 1 : -1) * h * 0.05
  const pts = [[o.x, o.by], [o.x + dx * 0.05 - b, o.by - h * 0.42], [o.hx - dx * 0.1 + b, y3 + h * 0.34], [o.hx, y3]]
  const at3 = (t: number, k: 0 | 1) => { const u = 1 - t; return u * u * u * pts[0][k] + 3 * u * u * t * pts[1][k] + 3 * u * t * t * pts[2][k] + t * t * t * pts[3][k] }
  const ang = (t: number) => { const e = 0.01, a = Math.max(0, t - e), c = Math.min(1, t + e); return (Math.atan2(at3(c, 0) - at3(a, 0), at3(a, 1) - at3(c, 1)) * 180) / Math.PI }
  const d = `M${n1(pts[0][0])} ${n1(pts[0][1])}C${pts.slice(1).map((p) => `${n1(p[0])} ${n1(p[1])}`).join(' ')}`
  const c = stemColor(f.id), w = o.w ?? o.r * (SPRIG.has(f.id) ? 0.055 : 0.078)
  const strap = /strap/.test(leafKind(f.id))
  const spots: [number, number][] = strap ? [[0.12, -1], [0.16, 1], [0.24, -1]] : [[0.26, -1], [0.4, 1], [0.56, -1], [0.72, 1]]
  const leaves = spots.map(([t, sd], i) => {
    const a = leafFor(f.id, o.r * (strap ? 1.3 : 0.86) * (o.leaf ?? 1) * (1 - i * 0.08), seed + i, 2)
    return a ? `<g class="ls-leaf" data-t="${t}" data-a="${n1(ang(t) + sd * (strap ? 17 + i * 5 : 50 + rnd() * 12))}" data-s="${sd}" data-x="${n1(at3(t, 0))}" data-y="${n1(at3(t, 1))}">${a}</g>` : ''
  })
  const bud = SPRIG.has(f.id) ? `<g><path d="M0 4C-7 0 -6 -12 0 -20C6 -12 7 0 0 4Z" fill="${shade(c, 0.12)}"/></g>` : budArt(f, o.r * 0.2)
  return `<g class="ls ${o.cls ?? ''}" data-hx="${n1(o.hx)}" data-hy="${n1(o.hy)}" data-at="${n1(at)}" data-rot="${n1(SPRIG.has(f.id) ? ang(1) * 0.5 : ang(0.97) * 0.8)}">${leaves[0]}${leaves[2] ?? ''}` +
    `<path class="ls-p" d="${d}" pathLength="1" stroke="${shade(c, -0.2)}" stroke-width="${n1(w)}" fill="none" stroke-linecap="round" stroke-dasharray="1"/><path class="ls-p" d="${d}" pathLength="1" stroke="${shade(c, 0.16)}" stroke-width="${n1(w * 0.4)}" fill="none" stroke-linecap="round" stroke-dasharray="1" transform="translate(${n1(-w * 0.17)} 0)"/>` +
    `${leaves[1] ?? ''}${leaves[3] ?? ''}<g class="ls-bud">${bud}</g><g class="ls-head">${drawFlower(f, o.r, seed)}</g></g>`
}
const STRAP = ['tulipe', 'narcisse', 'jacinthe', 'muscari', 'iris', 'perce-neige', 'fritillaire', 'agapanthe', 'lavande', 'gypsophile']
const leafKind = (id: string) => (STRAP.includes(id) ? 'strap' : 'autre')

/** Fait pousser une tige de livingStem(). v = 0 : rien ; 0,6 : bouton en haut ; 1 : fleur ouverte. */
export function growStem(g: SVGGElement): (v: number) => void {
  const paths = $$<SVGPathElement>('.ls-p', g)
  const total = paths[0].getTotalLength()
  const leaves = $$<SVGGElement>('.ls-leaf', g)
  const bud = g.querySelector<SVGGElement>('.ls-bud')!, head = g.querySelector<SVGGElement>('.ls-head')!
  const { hx, hy, at, rot } = g.dataset
  const open = bloomer(head)
  return (v) => {
    const sv = Math.sin((clamp(v / 0.64) * Math.PI) / 2)
    for (const p of paths) p.setAttribute('stroke-dashoffset', String(1 - sv))
    const a = paths[0].getPointAtLength(total * sv), b = paths[0].getPointAtLength(Math.max(0, total * sv - 8))
    bud.setAttribute('transform', `translate(${n1(a.x)} ${n1(a.y)})rotate(${n1((Math.atan2(a.x - b.x, b.y - a.y) * 180) / Math.PI)})scale(${(0.5 + 0.6 * sv).toFixed(2)})`)
    bud.setAttribute('opacity', v < 0.01 ? '0' : String(1 - clamp((v - 0.62) / 0.07)))
    for (const l of leaves) {
      const p = ss(0, 0.2, sv - Number(l.dataset.t))
      const A = Number(l.dataset.a) - Number(l.dataset.s) * 34 * (1 - p)
      l.setAttribute('transform', `translate(${l.dataset.x} ${l.dataset.y})rotate(${n1(A)})scale(${p.toFixed(3)})`)
    }
    const bv = clamp((v - 0.6) / 0.4)
    head.setAttribute('opacity', String(clamp(bv * 7)))
    head.setAttribute('transform', `translate(${hx} ${Number(hy) + Number(at)})rotate(${rot})scale(${(0.3 + 0.7 * ss(0, 0.8, bv)).toFixed(3)})translate(0 ${-Number(at)})`)
    open(bv)
  }
}

/** Une corolle seule dans son <svg>, pour la roue des mois et le voile de transition. */
export const corolle = (f: Flower, r: number, seed = 5, cls = ''): string =>
  `<svg viewBox="${-r * 1.25} ${-r * 1.25} ${r * 2.5} ${r * 2.5}" class="${cls}" aria-hidden="true" focusable="false">${drawFlower(f, r * (SPRIG.has(f.id) || f.kind === 'spike' ? 0.8 : 1), seed)}</svg>`

/** Lisière fleurie, en bas du hero : les corolles du mois, posées dans un peu d'herbe. */
export function lisiere(fs: Flower[]): string {
  const rnd = rng(77)
  let back = '', front = ''
  for (let i = 0; i < 110; i++) {
    const x = rnd() * 1600, h = 16 + rnd() * 34, l = (rnd() - 0.5) * 26, y = 98 + Math.sin(x / 210) * 9 + rnd() * 16
    const s = `<path d="M${n1(x - 2.2)} ${n1(y)}Q${n1(x + l * 0.2)} ${n1(y - h * 0.6)} ${n1(x + l)} ${n1(y - h)}Q${n1(x + l * 0.5 + 2)} ${n1(y - h * 0.5)} ${n1(x + 2.2)} ${n1(y)}Z" fill="${['#5C7046', '#6B8150', '#7E9460', '#4F6340'][i % 4]}"/>`
    if (i % 3) front += s; else back += s
  }
  const R = 20
  const kinds = fs.map((f, i) => ({ f, id: `lis-${i}`, at: stemAttach(f.id) * R }))
  const defs = kinds.map(({ f, id }, i) => `<g id="${id}">${drawFlower(f, R, i + 3)}</g>`).join('')
  // Un semis régulier mais jamais aligné : une fleur tous les 32 px environ.
  const semis = Array.from({ length: 48 }, (_, i) => ({ k: kinds[[0, 1, 2, 0, 3, 1, 4, 0, 2][i % 9] % kinds.length], x: 14 + i * 33 + (rnd() - 0.5) * 22, y: 40 + rnd() * 62, s: 0.62 + rnd() * 0.62, a: (rnd() - 0.5) * 34 })).sort((a, b) => a.y - b.y)
  const tige = (o: typeof semis[number]) => `<path d="M${n1(o.x)} ${n1(o.y)}Q${n1(o.x + o.a * 0.3)} ${n1(o.y + 34)} ${n1(o.x + o.a * 0.2)} 130" stroke="#5C7046" stroke-width="2.200" fill="none"/>`
  const tete = (o: typeof semis[number]) => `<use href="#${o.k.id}" transform="translate(${n1(o.x)} ${n1(o.y)})rotate(${n1(o.a)})scale(${o.s.toFixed(2)})translate(0 ${n1(-o.k.at)})"/>`
  const loin = semis.slice(0, 26), pres = semis.slice(26)
  return `<svg class="lisiere" viewBox="0 0 1600 170" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false"><defs>${defs}</defs>${back}${loin.map(tige).join('')}${loin.map(tete).join('')}<path d="M0 108C160 88 320 120 520 102S900 90 1100 106 1420 92 1600 108V170H0Z" fill="#5F7349"/>${front}${pres.map(tige).join('')}${pres.map(tete).join('')}<path d="M0 132C220 118 420 142 700 128S1240 124 1600 136V170H0Z" fill="#4C5E3B"/></svg>`
}
