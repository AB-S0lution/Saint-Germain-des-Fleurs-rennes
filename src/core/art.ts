// Compositions originales en SVG : tiges, bouquets, vases, couronnes et scènes.
// Le dessin de chaque espèce est dans botany.ts ; ici on les assemble comme le ferait un fleuriste.
import { flowerById, type Flower } from '../data/flowers'
import { drawFlower, leafArt, leafFor, naturalSize, stemAttach, stemColor, SPRIG } from './botany'
import { rng, shade, mix, f1 } from './draw'

export { rng, shade }

let UID = 0
const uid = (p: string): string => `${p}${(UID++).toString(36)}`

const blobs = new Map<string, string>()
/** Sert un dessin SVG statique comme <img> : il est rastérisé une fois au lieu d'être repeint
 *  avec ses centaines de pétales à chaque image de défilement (téléphones surtout).
 *  `key` évite de redessiner la même planche quand un filtre reconstruit la grille. */
export function svgImg(svg: string | (() => string), cls = '', alt = '', key = ''): string {
  let src = key ? blobs.get(key) : undefined
  if (!src) {
    const s = (typeof svg === 'string' ? svg : svg()).replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
    src = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }))
    if (key) blobs.set(key, src)
  }
  return `<img class="svg-img ${cls}" src="${src}" alt="${alt}" decoding="async" draggable="false">`
}

export function flowerHead(f: Flower, r: number, seed = 1, face?: number): string {
  return drawFlower(f, r, seed, face)
}

/** Tige à deux tons (corps et reflet), tracée le long d'une courbe. */
const stemPath = (d: string, c: string, w: number): string =>
  `<path d="${d}" stroke="${shade(c, -0.2)}" stroke-width="${f1(w)}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${shade(c, 0.16)}" stroke-width="${f1(w * 0.42)}" fill="none" stroke-linecap="round" transform="translate(${f1(-w * 0.16)} 0)"/>`

const place = (x: number, y: number, rot: number, inner: string): string => `<g transform="translate(${f1(x)} ${f1(y)})rotate(${f1(rot)})">${inner}</g>`

/** Une tige entière : tête, tige, feuillage de l'espèce. Sert au banc, aux index et aux grandes planches. */
function stemDrawing(f: Flower, seed: number, w: number, h: number, r: number): string {
  const rnd = rng(seed * 71 + 5)
  const lod = r > 60 ? 2 : 1
  const cx = w / 2
  const hy = f.kind === 'spike' || SPRIG.has(f.id) ? r * 1.95 : f.id === 'perce-neige' ? r * 1.36 : r * 1.22
  const lean = (rnd() - 0.5) * w * 0.1
  const hx = cx + lean
  const at = stemAttach(f.id) * r
  const by = h - 3
  const bend = (rnd() > 0.5 ? 1 : -1) * w * 0.05
  const c = stemColor(f.id)
  const P = (t: number): [number, number, number] => {
    // Bézier cubique, du pied à la tête
    const x0 = cx - bend, y0 = by, x3 = hx, y3 = hy + at
    const x1 = cx - bend * 2.6, y1 = by - (by - y3) * 0.35, x2 = hx + bend * 1.6, y2 = by - (by - y3) * 0.7
    const u = 1 - t
    const x = u * u * u * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3
    const y = u * u * u * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3
    const dx = 3 * u * u * (x1 - x0) + 6 * u * t * (x2 - x1) + 3 * t * t * (x3 - x2)
    const dy = 3 * u * u * (y1 - y0) + 6 * u * t * (y2 - y1) + 3 * t * t * (y3 - y2)
    return [x, y, (Math.atan2(dx, -dy) * 180) / Math.PI]
  }
  const p0 = P(0), p1 = P(0.33), p2 = P(0.66), p3 = P(1)
  const d = `M${f1(p0[0])} ${f1(p0[1])}C${f1(p1[0])} ${f1(p1[1])} ${f1(p2[0])} ${f1(p2[1])} ${f1(p3[0])} ${f1(p3[1])}`
  const strap = ['tulipe', 'narcisse', 'jacinthe', 'muscari', 'iris', 'perce-neige', 'fritillaire', 'agapanthe', 'lavande'].includes(f.id)
  let back = '', front = ''
  const spots = strap ? [[0.03, -1], [0.05, 1], [0.1, -1]] : lod === 2 ? [[0.16, -1], [0.3, 1], [0.48, -1], [0.66, 1]] : [[0.24, -1], [0.5, 1]]
  spots.forEach(([t, sd], i) => {
    const [x, y, a] = P(t)
    const leaf = leafFor(f.id, r * (strap ? 1.15 : 0.92) * (1 - i * 0.07), seed + i, lod)
    if (!leaf) return
    const g = place(x, y, a + sd * (strap ? 16 + i * 6 : 48 + rnd() * 16), leaf)
    if (i % 2) front += g; else back += g
  })
  // Grandes planches : un bouton secondaire sur une ramification.
  let bud = ''
  if (lod === 2 && !strap && !SPRIG.has(f.id) && f.kind !== 'spike') {
    const [x, y] = P(0.58)
    const s = seed % 2 ? 1 : -1, bx = x + s * r * 0.72, byy = y - r * 0.95
    bud = `<path d="M${f1(x)} ${f1(y)}Q${f1(x + s * r * 0.55)} ${f1(y - r * 0.2)} ${f1(bx)} ${f1(byy)}" stroke="${shade(c, -0.12)}" stroke-width="${f1(r * 0.045)}" fill="none" stroke-linecap="round"/>` + place(bx, byy, s * 14, budArt(f, r * 0.26))
  }
  return back + stemPath(d, c, r * (f.id === 'tournesol' || f.id === 'hortensia' ? 0.12 : ['perce-neige', 'ammi', 'gypsophile', 'myosotis'].includes(f.id) ? 0.058 : 0.085)) + bud + front +
    // La tête pivote autour de son point d'attache, pas de son centre : elle reste sur la tige.
    place(hx, hy + at, SPRIG.has(f.id) ? 0 : p3[2] * 0.7, `<g transform="translate(0 ${f1(-at)})">${flowerHead(f, r, seed)}</g>`)
}

/** Bouton fermé : sépales verts, pointe de couleur. */
export function budArt(f: Flower, r: number): string {
  const c = f.teintes[0]
  return `<path d="M0 ${f1(r * 0.6)}C${f1(-r)} ${f1(r * 0.4)} ${f1(-r * 0.8)} ${f1(-r * 0.7)} 0 ${f1(-r * 1.25)}C${f1(r * 0.8)} ${f1(-r * 0.7)} ${f1(r)} ${f1(r * 0.4)} 0 ${f1(r * 0.6)}Z" fill="${c}"/><path d="M0 ${f1(-r * 1.2)}C${f1(-r * 0.35)} ${f1(-r * 0.4)} ${f1(-r * 0.2)} ${f1(r * 0.1)} 0 ${f1(r * 0.4)}C${f1(r * 0.5)} ${f1(-r * 0.1)} ${f1(r * 0.4)} ${f1(-r * 0.7)} 0 ${f1(-r * 1.2)}Z" fill="${shade(c, 0.22)}" opacity=".7"/>` +
    [-34, 34, 0].map((a) => `<path transform="translate(0 ${f1(r * 0.62)})rotate(${a})" d="M0 0C${f1(-r * 0.5)} ${f1(-r * 0.3)} ${f1(-r * 0.3)} ${f1(-r * 0.9)} 0 ${f1(-r * 1.25)}C${f1(r * 0.3)} ${f1(-r * 0.9)} ${f1(r * 0.5)} ${f1(-r * 0.3)} 0 0Z" fill="${a ? '#5E7A45' : '#76935A'}"/>`).join('')
}

/** Petite tige (index, banc du composeur). */
export function stemIcon(f: Flower, seed: number): string {
  return `<svg viewBox="0 0 120 220" aria-hidden="true" focusable="false" class="stem-icon">${stemDrawing(f, seed, 120, 220, f.kind === 'spike' ? 30 : SPRIG.has(f.id) ? 36 : 38)}</svg>`
}
/** Image de tige, mise en cache par espèce. */
export const stemImg = (f: Flower, seed: number, cls = ''): string => svgImg(() => stemIcon(f, seed), `stem-icon ${cls}`, '', `s-${f.id}-${seed}`)

/** Grande planche botanique (en-têtes de page, fiches). */
export function stemPlate(f: Flower, seed = 3): string {
  const r = f.kind === 'spike' ? 78 : SPRIG.has(f.id) ? 92 : 100
  return `<svg viewBox="0 0 320 600" aria-hidden="true" focusable="false" class="stem-plate">${stemDrawing(f, seed, 320, 600, r)}</svg>`
}
export const plateImg = (f: Flower, seed = 3, cls = '', alt = ''): string => svgImg(() => stemPlate(f, seed), `stem-plate ${cls}`, alt, `p-${f.id}-${seed}`)

/* ------------------------------------------------------------------ bouquets */

interface Head { f: Flower; x: number; y: number; r: number; rot: number; key: string; v: number; back: boolean }

/** Range les têtes en dôme (spirale de Fermat). L'ordre d'arrivée fixe la place : ajouter une tige ne bouscule pas les autres. */
function arrange(list: Flower[], cx: number, cy: number, reach: number, bindY: number, seed: number, size: number): Head[] {
  const rnd = rng(seed * 31 + 7)
  const n = Math.max(1, list.length)
  const step = size * 0.86
  const k = Math.min(1, reach / (step * Math.sqrt(n)))
  const counters: Record<string, number> = {}
  const a0 = rnd() * 6.28
  return list.map((f, i) => {
    const back = SPRIG.has(f.id) || f.id === 'gypsophile' || f.id === 'ammi'
    const spike = f.kind === 'spike'
    const a = a0 + i * 2.39996
    const d = step * Math.sqrt(i + 0.35) * k * (back ? 1.16 : 1)
    const j = rng(seed * 17 + i * 101)
    const r = size * naturalSize(f.id) * (0.9 + j() * 0.2) * (0.35 + 0.65 * k) * (spike ? 0.72 : 1)
    const x = cx + Math.cos(a) * d + (j() - 0.5) * 7
    const y = cy + Math.sin(a) * d * 0.74 + (j() - 0.5) * 7 - (back ? r * 0.42 : spike ? r * 0.75 : 0)
    const lean = (Math.atan2(x - cx, bindY - y) * 180) / Math.PI
    const c = (counters[f.id] = (counters[f.id] ?? 0) + 1)
    return { f, x, y, r, rot: lean * (back ? 1.15 : 0.8) + (j() - 0.5) * 10, key: `${f.id}-${c}`, v: c % 2, back }
  })
}

/** Dessine chaque tête via <use> : deux variantes par espèce, réutilisées. */
function headsSVG(heads: Head[], seed: number, newest?: string): { defs: string; body: string } {
  const ids = new Map<string, string>()
  let defs = ''
  const R = 34
  for (const h of heads) {
    const k = `${h.f.id}-${h.v}`
    if (ids.has(k)) continue
    const id = uid('h')
    ids.set(k, id)
    defs += `<g id="${id}">${drawFlower(h.f, R, seed + h.v * 13 + h.f.id.length)}</g>`
  }
  const order = [...heads].sort((a, b) => Number(b.back) - Number(a.back) || a.y - b.y)
  const body = order.map((h) => `<g class="bq-head${newest === h.key ? ' is-new' : ''}" data-key="${h.key}" data-x="${f1(h.x)}" data-y="${f1(h.y)}" transform="translate(${f1(h.x)} ${f1(h.y)})"><g class="bq-in"><use href="#${ids.get(`${h.f.id}-${h.v}`)}" transform="rotate(${f1(h.rot)})scale(${(h.r / R).toFixed(2)})"/></g></g>`).join('')
  return { defs, body }
}

export interface BouquetOpts {
  seed?: number
  /** papier d'emballage et lien */
  wrap?: string
  lien?: string
  /** liste de [id de fleur, nombre de tiges], dans l'ordre où on les pose */
  tiges: [string, number][]
  /** clé de la tête à marquer comme nouvelle */
  newest?: string
}

/** Bouquet lié à la main dans du papier. Les têtes ont la classe `.bq-head` et data-key pour l'animation. */
export function bouquetSVG(o: BouquetOpts): string {
  const seed = o.seed ?? 3
  const rnd = rng(seed * 13 + 1)
  const wrap = o.wrap ?? '#C9A27E'
  const lien = o.lien ?? '#D9C08F'
  const list = o.tiges.flatMap(([id, n]) => Array.from({ length: n }, () => flowerById(id)))
  // Les grandes têtes au centre, les feuillages au bord : seulement si l'ordre n'est pas imposé tige à tige.
  const imposed = o.tiges.every(([, n]) => n === 1) && o.tiges.length > 1
  if (!imposed && list.length > 3) {
    const lead = list.filter((f) => !SPRIG.has(f.id))
    const mixd: Flower[] = []
    const q = [...lead].map((f, i) => ({ f, k: ((i * 0.61803) % 1) })).sort((a, b) => a.k - b.k).map((x) => x.f)
    mixd.push(...q, ...list.filter((f) => SPRIG.has(f.id)))
    list.splice(0, list.length, ...mixd)
  }
  const n = list.length
  const cx = 160, bindY = 292
  const heads = arrange(list, cx, 142, 100, bindY, seed, 37)
  const sp = Math.min(1, 0.5 + n * 0.055)
  // Tiges : de la tête au lien, puis elles se croisent et ressortent sous le papier.
  let stems = '', feet = ''
  heads.forEach((h, i) => {
    const c = stemColor(h.f.id)
    stems += `<path d="M${f1(h.x)} ${f1(h.y + h.r * 0.3)}Q${f1(cx + (h.x - cx) * 0.55)} ${f1(h.y + (bindY - h.y) * 0.6)} ${f1(cx + (h.x - cx) * 0.08)} ${bindY}" stroke="${shade(c, -0.1)}" stroke-width="2.4" fill="none"/>`
    if (i < 14) { const fx = cx - (h.x - cx) * 0.3 + (rnd() - 0.5) * 8, fy = 376 + rnd() * 14; feet += `<path d="M${f1(cx + (h.x - cx) * 0.06)} ${bindY}L${f1(fx)} ${f1(fy)}" stroke="${shade(c, (rnd() - 0.6) * 0.3)}" stroke-width="3.4"/><path d="M${f1(fx - 1.6)} ${f1(fy)}l3.2 -1" stroke="#D5DDB0" stroke-width="1.6"/>` }
  })
  // Feuilles de garniture au ras du papier.
  const base = list.find((f) => !SPRIG.has(f.id)) ?? list[0]
  let garn = ''
  if (base) for (const [a, k] of [[-64, 1], [60, 1], [-44, 1.15], [42, 1.1], [-22, 1.05], [24, 1.1]]) {
    const leaf = SPRIG.has(base.id) ? leafArt('ovate', 46 * k, '#5E7A4A', seed + a) : leafFor(base.id, 40 * k, seed + a)
    garn += place(cx + a * 0.8 * sp, 232 - Math.abs(a) * 0.18, a * 0.95, leaf)
  }
  const cw = 104 * sp, top = 214
  const g1 = uid('w'), g2 = uid('w')
  const dk = shade(wrap, -0.24), lt = shade(wrap, 0.2)
  const back = `<path d="M${f1(cx - 24)} ${bindY}C${f1(cx - 70 * sp)} 250 ${f1(cx - 112 * sp)} 196 ${f1(cx - 126 * sp)} 142L${f1(cx - 92 * sp)} 126L${f1(cx - 58 * sp)} 134L${f1(cx - 20 * sp)} 108L${f1(cx + 26 * sp)} 122L${f1(cx + 66 * sp)} 104L${f1(cx + 122 * sp)} 138C${f1(cx + 110 * sp)} 196 ${f1(cx + 72 * sp)} 250 ${f1(cx + 24)} ${bindY}Z" fill="${shade(wrap, -0.14)}"/><path d="M${f1(cx - 58 * sp)} 134L${f1(cx - 14)} ${bindY - 20}M${f1(cx + 26 * sp)} 122L${f1(cx + 6)} ${bindY - 24}M${f1(cx + 66 * sp)} 104L${f1(cx + 15)} ${bindY - 20}" stroke="${dk}" stroke-width="1" opacity=".5" fill="none"/>`
  const skirt = `<path d="M${cx - 21} ${bindY}C${cx - 28} 312 ${cx - 40} 330 ${cx - 50} 348L${cx - 26} 356L${cx - 8} 347L${cx + 14} 358L${cx + 32} 346L${cx + 50} 350C${cx + 38} 328 ${cx + 28} 310 ${cx + 21} ${bindY}Z" fill="url(#${g2})"/><path d="M${cx - 10} ${bindY}L${cx - 26} 354M${cx} ${bindY}L${cx - 8} 346M${cx + 7} ${bindY}L${cx + 14} 356M${cx + 13} ${bindY}L${cx + 32} 345" stroke="${dk}" stroke-width="1" opacity=".55"/>`
  const R = `M${f1(cx + cw)} ${top - 6}L${f1(cx + cw * 0.72)} ${top - 1}L${f1(cx + cw * 0.36)} ${top + 9}L${f1(cx - cw * 0.12)} ${top + 34}C${f1(cx - cw * 0.16)} 262 ${cx - 14} 280 ${cx - 14} ${bindY}L${cx + 22} ${bindY}C${f1(cx + cw * 0.5)} 270 ${f1(cx + cw * 0.86)} 244 ${f1(cx + cw)} ${top - 6}Z`
  const L = `M${f1(cx - cw)} ${top - 2}L${f1(cx - cw * 0.66)} ${top + 1}L${f1(cx - cw * 0.3)} ${top + 14}L${f1(cx + cw * 0.3)} ${top + 47}C${f1(cx + cw * 0.22)} 276 ${cx + 15} 284 ${cx + 15} ${bindY}L${cx - 22} ${bindY}C${f1(cx - cw * 0.52)} 272 ${f1(cx - cw * 0.88)} 246 ${f1(cx - cw)} ${top - 2}Z`
  const front = `<path d="${R}" fill="url(#${g1})"/><path d="M${f1(cx + cw * 0.72)} ${top - 1}L${cx + 17} ${bindY - 6}M${f1(cx + cw * 0.36)} ${top + 9}L${cx + 11} ${bindY - 10}" stroke="${dk}" stroke-width="1" opacity=".5"/><path d="${L}" fill="${shade(wrap, -0.42)}" opacity=".22" transform="translate(3 4)"/><path d="${L}" fill="url(#${g2})"/><path d="M${f1(cx - cw * 0.66)} ${top + 1}L${cx - 16} ${bindY - 5}M${f1(cx - cw * 0.3)} ${top + 14}L${cx - 8} ${bindY - 8}M${f1(cx + cw * 0.04)} ${top + 33}L${cx + 3} ${bindY - 12}" stroke="${dk}" stroke-width="1" opacity=".5"/><path d="M${f1(cx - cw)} ${top - 2}L${f1(cx - cw * 0.66)} ${top + 1}L${f1(cx - cw * 0.3)} ${top + 14}L${f1(cx + cw * 0.3)} ${top + 47}" stroke="${lt}" stroke-width="1.6" fill="none" opacity=".9"/>`
  const ld = shade(lien, -0.38)
  const tie = `<g class="bq-tie"><path d="M${cx - 22} ${bindY - 4}Q${cx} ${bindY + 3} ${cx + 22} ${bindY - 4}M${cx - 21} ${bindY}Q${cx} ${bindY + 7} ${cx + 21} ${bindY}M${cx - 21} ${bindY + 4}Q${cx} ${bindY + 11} ${cx + 21} ${bindY + 4}" stroke="${ld}" stroke-width="3.6" fill="none"/><path d="M${cx - 22} ${bindY - 4}Q${cx} ${bindY + 3} ${cx + 22} ${bindY - 4}M${cx - 21} ${bindY}Q${cx} ${bindY + 7} ${cx + 21} ${bindY}M${cx - 21} ${bindY + 4}Q${cx} ${bindY + 11} ${cx + 21} ${bindY + 4}" stroke="${lien}" stroke-width="2.2" fill="none"/>` +
    [ld, lien].map((c, i) => `<path d="M${cx + 4} ${bindY + 3}C${cx - 20} ${bindY - 20} ${cx - 34} ${bindY - 2} ${cx - 22} ${bindY + 8}C${cx - 14} ${bindY + 13} ${cx - 4} ${bindY + 8} ${cx + 4} ${bindY + 3}C${cx + 26} ${bindY - 18} ${cx + 40} ${bindY - 2} ${cx + 29} ${bindY + 8}C${cx + 20} ${bindY + 13} ${cx + 10} ${bindY + 8} ${cx + 4} ${bindY + 3}C${cx - 2} ${bindY + 20} ${cx - 12} ${bindY + 32} ${cx - 16} ${bindY + 46}M${cx + 4} ${bindY + 3}C${cx + 10} ${bindY + 18} ${cx + 12} ${bindY + 34} ${cx + 20} ${bindY + 42}" stroke="${c}" stroke-width="${i ? 1.8 : 3}" fill="none" stroke-linecap="round"/>`).join('') + '</g>'
  const hs = headsSVG(heads, seed, o.newest)
  return `<svg viewBox="0 0 320 400" role="img" aria-label="Bouquet dessiné" class="bq-svg" preserveAspectRatio="xMidYMax meet"><defs><linearGradient id="${g1}"><stop offset="0" stop-color="${dk}"/><stop offset=".45" stop-color="${shade(wrap, -0.06)}"/><stop offset="1" stop-color="${shade(wrap, 0.1)}"/></linearGradient><linearGradient id="${g2}"><stop offset="0" stop-color="${shade(wrap, 0.14)}"/><stop offset=".6" stop-color="${wrap}"/><stop offset="1" stop-color="${shade(wrap, -0.16)}"/></linearGradient>${hs.defs}</defs>${feet}${back}${stems}${garn}<g class="bq-heads">${hs.body}</g>${skirt}${front}${tie}</svg>`
}

/* ------------------------------------------------------------------ vases */

const GLASS = new Set(['bouteille', 'verre', 'bocal'])

/** Vase posé dans une pièce (galerie « Chez vous ! »). */
export function vaseSVG(fleurs: string[], vase: string, ratio: 'portrait' | 'carre' | 'paysage', seed: number, lieu = ''): string {
  const w = ratio === 'paysage' ? 420 : 320
  const h = ratio === 'portrait' ? 420 : 320
  const rnd = rng(seed * 53 + 5)
  const [wall, wood] = [['#E6DECD', '#A9835C'], ['#C9D2C2', '#8C7458'], ['#DCCFCB', '#94705A'], ['#C4CDD8', '#87735F'], ['#E3CDB4', '#7E5B42'], ['#54604F', '#A98A63'], ['#77505A', '#B58F6C']][seed % 7]
  const dark = seed % 7 >= 5
  const fy = h * 0.8
  const vw = { bouteille: 30, verre: 40, bocal: 62, cruche: 66, pichet: 56 }[vase] ?? 56
  const vh = { bouteille: 104, verre: 62, bocal: 72, cruche: 92, pichet: 82 }[vase] ?? 80
  const cx = w * (0.42 + rnd() * 0.16)
  const vy = fy - vh + 8
  const mouth = { bouteille: 7, verre: vw / 2, bocal: vw / 2 - 6, cruche: vw * 0.3, pichet: vw * 0.36 }[vase] ?? 20
  const glaze = ['#E9E2D2', '#8FA3A0', '#B8674A', '#3F4E63', '#D4B483'][seed % 5]
  const glass = GLASS.has(vase)
  const body = vase === 'bouteille' ? `M${cx - 7} ${vy}H${cx + 7}V${vy + 26}C${cx + 9} ${vy + 38} ${cx + vw / 2} ${vy + 40} ${cx + vw / 2} ${vy + 56}V${vy + vh - 6}Q${cx + vw / 2} ${vy + vh} ${cx + vw / 2 - 6} ${vy + vh}H${cx - vw / 2 + 6}Q${cx - vw / 2} ${vy + vh} ${cx - vw / 2} ${vy + vh - 6}V${vy + 56}C${cx - vw / 2} ${vy + 40} ${cx - 9} ${vy + 38} ${cx - 7} ${vy + 26}Z`
    : vase === 'verre' ? `M${cx - vw / 2} ${vy}H${cx + vw / 2}L${cx + vw / 2 - 5} ${vy + vh - 3}Q${cx} ${vy + vh + 3} ${cx - vw / 2 + 5} ${vy + vh - 3}Z`
    : vase === 'bocal' ? `M${cx - vw / 2 + 6} ${vy}H${cx + vw / 2 - 6}V${vy + 10}Q${cx + vw / 2} ${vy + 14} ${cx + vw / 2} ${vy + 24}V${vy + vh - 8}Q${cx + vw / 2} ${vy + vh} ${cx + vw / 2 - 9} ${vy + vh}H${cx - vw / 2 + 9}Q${cx - vw / 2} ${vy + vh} ${cx - vw / 2} ${vy + vh - 8}V${vy + 24}Q${cx - vw / 2} ${vy + 14} ${cx - vw / 2 + 6} ${vy + 10}Z`
    : `M${f1(cx - mouth)} ${vy}Q${cx} ${vy + 5} ${f1(cx + mouth)} ${vy}C${f1(cx + mouth * 0.8)} ${vy + 16} ${cx + vw * 0.56} ${vy + vh * 0.34} ${cx + vw * 0.52} ${vy + vh * 0.62}C${cx + vw * 0.48} ${vy + vh * 0.86} ${cx + vw * 0.34} ${vy + vh} ${cx + vw * 0.28} ${vy + vh}H${cx - vw * 0.28}C${cx - vw * 0.34} ${vy + vh} ${cx - vw * 0.48} ${vy + vh * 0.86} ${cx - vw * 0.52} ${vy + vh * 0.62}C${cx - vw * 0.56} ${vy + vh * 0.34} ${f1(cx - mouth * 0.8)} ${vy + 16} ${f1(cx - mouth)} ${vy}Z`
  const fl = fleurs.map(flowerById)
  const n = vase === 'bouteille' ? 3 : vase === 'verre' ? 5 : ratio === 'paysage' ? 9 : 8
  const list = Array.from({ length: n }, (_, i) => fl[i % fl.length])
  const size = vase === 'verre' ? 27 : 32
  const heads = arrange(list, cx, vy - h * (vase === 'bouteille' ? 0.24 : 0.2), vase === 'bouteille' ? 44 : 78, vy + 20, seed, size)
  const stems = heads.map((q, i) => { const tx = cx + ((i / Math.max(1, n - 1)) - 0.5) * mouth * 1.5; return `<path d="M${f1(q.x)} ${f1(q.y)}Q${f1(tx + (q.x - cx) * 0.4)} ${f1((q.y + vy) / 2 + 8)} ${f1(tx)} ${vy + 2}${glass ? `L${f1(cx - (tx - cx) * 0.8)} ${vy + vh - 8}` : ''}" stroke="${shade(stemColor(q.f.id), -0.06)}" stroke-width="2.6" fill="none"/>` }).join('')
  const garn = fl[0] && !SPRIG.has(fl[0].id) ? [-58, 52, -30, 34].map((a, i) => place(cx + a * 0.14, vy - 2, a, leafFor(fl[0].id, 34 - i * 2, seed + i))).join('') : ''
  const hs = headsSVG(heads, seed)
  const gid = uid('v'), wid = uid('v'), sid = uid('v')
  const lightC = dark ? '#F3E6CB' : '#FFF9EC'
  // Décor : chaque lieu a son détail, et la même lumière du matin vient de gauche.
  const ink = dark ? '#1E2320' : '#4A4036'
  const decor: Record<string, string> = {
    'rebord de fenêtre': `<g><rect x="${w * 0.12}" y="${-10}" width="${w * 0.76}" height="${fy + 10}" fill="${dark ? '#C6D2D2' : '#E9F0EE'}"/><path d="M${w * 0.12} ${h * 0.6}Q${w * 0.3} ${h * 0.5} ${w * 0.5} ${h * 0.58}T${w * 0.88} ${h * 0.55}V${fy}H${w * 0.12}Z" fill="#A9BCA0" opacity=".7"/><path d="M${w * 0.12} ${h * 0.68}Q${w * 0.4} ${h * 0.6} ${w * 0.88} ${h * 0.68}V${fy}H${w * 0.12}Z" fill="#8AA17E" opacity=".7"/><path d="M${w * 0.5} -10V${fy}M${w * 0.12} ${h * 0.34}H${w * 0.88}" stroke="#F8F4E9" stroke-width="7"/><path d="M${w * 0.12} -10V${fy}H${w * 0.88}V-10" fill="none" stroke="#F8F4E9" stroke-width="12"/><path d="M0 -5H${w * 0.2}C${w * 0.18} ${h * 0.3} ${w * 0.1} ${h * 0.5} ${w * 0.05} ${fy}H0Z" fill="#FBF6EA" opacity=".92"/><path d="M${w * 0.06} 0C${w * 0.07} ${h * 0.3} ${w * 0.03} ${h * 0.6} ${w * 0.02} ${fy}M${w * 0.13} 0C${w * 0.13} ${h * 0.3} ${w * 0.08} ${h * 0.5} ${w * 0.04} ${fy}" stroke="#D8CDB6" stroke-width="1.5" fill="none"/></g>`,
    cheminée: `<rect x="${w * 0.6}" y="${h * 0.08}" width="${w * 0.27}" height="${h * 0.4}" fill="${shade(wall, -0.1)}" stroke="#A98A55" stroke-width="5"/><path d="M${w * 0.63} ${h * 0.4}L${w * 0.72} ${h * 0.26}L${w * 0.77} ${h * 0.33}L${w * 0.81} ${h * 0.29}L${w * 0.84} ${h * 0.4}Z" fill="${shade(wall, -0.26)}"/><rect x="${w * 0.08}" y="${fy - 38}" width="11" height="38" fill="#F3EBD6"/><path d="M${w * 0.08 + 5.5} ${fy - 38}v-6" stroke="#4A4036" stroke-width="1.6"/><rect x="${w * 0.08 - 5}" y="${fy - 5}" width="21" height="6" rx="2" fill="#A98A55"/>`,
    étagère: `<path d="M0 ${h * 0.16}H${w}" stroke="${wood}" stroke-width="10"/><path d="M0 ${h * 0.16 + 6}H${w}" stroke="${ink}" stroke-width="3" opacity=".18"/>${['#7A2E3A', '#C9A27E', '#5E6F4E', '#E9E2D2', '#6C7FB0'].map((c, i) => `<rect x="${w * 0.7 + i * 15}" y="${fy - 58 - ((i * 13) % 20)}" width="13" height="${58 + ((i * 13) % 20)}" fill="${shade(c, dark ? 0 : -0.06)}"/><path d="M${w * 0.7 + i * 15 + 3} ${fy - 46}h7" stroke="#fff" stroke-width="1.4" opacity=".45"/>`).join('')}`,
    commode: `<circle cx="${w * 0.78}" cy="${h * 0.26}" r="${h * 0.16}" fill="${shade(wall, dark ? 0.14 : 0.3)}" stroke="#A98A55" stroke-width="5"/><path d="M${w * 0.7} ${h * 0.3}L${w * 0.8} ${h * 0.17}M${w * 0.76} ${h * 0.33}L${w * 0.85} ${h * 0.21}" stroke="#fff" stroke-width="3" opacity=".5"/>`,
    entrée: `<path d="M${w * 0.68} ${h * 0.14}H${w * 0.95}" stroke="${wood}" stroke-width="9" stroke-linecap="round"/><path d="M${w * 0.75} ${h * 0.14}v12M${w * 0.88} ${h * 0.14}v12" stroke="${ink}" stroke-width="3.5" stroke-linecap="round"/><path d="M${w * 0.75} ${h * 0.18}C${w * 0.69} ${h * 0.24} ${w * 0.68} ${h * 0.42} ${w * 0.69} ${h * 0.56}H${w * 0.82}C${w * 0.82} ${h * 0.4} ${w * 0.81} ${h * 0.24} ${w * 0.75} ${h * 0.18}Z" fill="#C8842F" opacity=".85"/><path d="M${w * 0.755} ${h * 0.2}V${h * 0.55}" stroke="#8C5519" stroke-width="1.5"/>`,
    table: `<ellipse cx="${w * 0.8}" cy="${fy + 18}" rx="25" ry="7" fill="#F6F0E2"/><path d="M${w * 0.8 - 15} ${fy - 4}H${w * 0.8 + 15}Q${w * 0.8 + 13} ${fy + 17} ${w * 0.8} ${fy + 17}Q${w * 0.8 - 13} ${fy + 17} ${w * 0.8 - 15} ${fy - 4}Z" fill="#F6F0E2"/><ellipse cx="${w * 0.8}" cy="${fy - 4}" rx="15" ry="4" fill="#6A4327"/><path d="M${w * 0.8 + 14} ${fy}q10 1 7 8t-10 4" stroke="#F6F0E2" stroke-width="3" fill="none"/>`,
  }
  const grain = Array.from({ length: 5 }, (_, i) => `M0 ${f1(fy + 12 + i * ((h - fy) / 5))}Q${f1(w * 0.3)} ${f1(fy + 9 + i * ((h - fy) / 5) + rnd() * 6)} ${f1(w * 0.6)} ${f1(fy + 12 + i * ((h - fy) / 5))}T${w} ${f1(fy + 11 + i * ((h - fy) / 5))}`).join('')
  const vaseArt = glass
    ? `<path d="${body}" fill="#DDEBE8" opacity=".42"/><clipPath id="${wid}"><path d="${body}"/></clipPath><g clip-path="url(#${wid})"><rect x="${cx - 60}" y="${vy + vh * 0.42}" width="120" height="${vh}" fill="#9FC0BE" opacity=".38"/><ellipse cx="${cx}" cy="${vy + vh * 0.42}" rx="${vw / 2}" ry="3" fill="#F4FBF9" opacity=".7"/></g><path d="${body}" fill="none" stroke="#7F9A98" stroke-width="1.6" opacity=".75"/><path d="M${cx - vw * 0.34} ${vy + vh * 0.5}V${vy + vh - 12}" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".65"/>`
    : `${vase === 'cruche' || vase === 'pichet' ? `<path d="M${f1(cx + mouth * 0.85)} ${vy + 9}C${cx + vw * 0.95} ${vy + 4} ${cx + vw * 0.95} ${vy + vh * 0.6} ${cx + vw * 0.5} ${vy + vh * 0.6}" stroke="${shade(glaze, -0.18)}" stroke-width="7.5" fill="none" stroke-linecap="round"/>` : ''}<path d="${body}" fill="url(#${gid})"/><path d="M${cx - vw * 0.51} ${vy + vh * 0.66}Q${cx} ${vy + vh * 0.76} ${cx + vw * 0.51} ${vy + vh * 0.66}" stroke="${shade(glaze, -0.3)}" stroke-width="1.5" fill="none" opacity=".5"/><path d="M${cx - vw * 0.3} ${vy + vh * 0.34}Q${cx - vw * 0.38} ${vy + vh * 0.5} ${cx - vw * 0.33} ${vy + vh * 0.7}" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".4"/><ellipse cx="${cx}" cy="${vy}" rx="${f1(mouth)}" ry="4" fill="${shade(glaze, -0.45)}"/>`
  const drawer = lieu === 'commode' ? `<path d="M0 ${fy + 26}H${w}" stroke="${ink}" stroke-width="2" opacity=".35"/><circle cx="${w * 0.25}" cy="${fy + 48}" r="5" fill="#A98A55"/><circle cx="${w * 0.75}" cy="${fy + 48}" r="5" fill="#A98A55"/>` : ''
  return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="Bouquet dans un vase" class="vase-svg" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="${gid}"><stop offset="0" stop-color="${shade(glaze, 0.12)}"/><stop offset=".55" stop-color="${glaze}"/><stop offset="1" stop-color="${shade(glaze, -0.32)}"/></linearGradient><linearGradient id="${sid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${lightC}" stop-opacity="${dark ? 0.24 : 0.75}"/><stop offset=".7" stop-color="${lightC}" stop-opacity="0"/></linearGradient>${hs.defs}</defs><rect width="${w}" height="${h}" fill="${wall}"/>${decor[lieu] ?? ''}<path d="M0 0H${w * 0.42}L${w * 0.95} ${fy}H${w * 0.3}Z" fill="url(#${sid})"/><rect y="${fy}" width="${w}" height="${h - fy}" fill="${wood}"/><path d="${grain}" stroke="${shade(wood, -0.25)}" stroke-width="1.2" fill="none" opacity=".45"/>${drawer}<path d="M0 ${fy}H${w}" stroke="${shade(wood, 0.35)}" stroke-width="2.5"/><path d="M${cx - vw * 0.3} ${vy + vh - 1}L${cx + vw * 1.7} ${vy + vh + 12}L${cx + vw * 0.7} ${vy + vh + 14}Z" fill="${ink}" opacity=".22"/><ellipse cx="${cx + 4}" cy="${vy + vh}" rx="${vw * 0.55}" ry="5" fill="${ink}" opacity=".3"/>${lieu === 'table' ? decor.table : ''}${glass ? '' : ''}${stems}${garn}${vaseArt}${hs.body}</svg>`
}

/** Couronne : cercle de saule tressé, fleurs et feuillage sur les deux tiers, bois nu en haut. */
export function wreathSVG(fleurs: string[], seed: number, base: string): string {
  const rnd = rng(seed * 17 + 3)
  const R = 92, C = 150
  const bark = ['#8A6B4C', '#6A5038', '#A5835E', '#7A5C40']
  let ring = ''
  for (let i = 0; i < 9; i++) {
    const n = 26, k = R + (rnd() - 0.5) * 13, ph = rnd() * 6.28, am = 2 + rnd() * 3.5
    let d = ''
    for (let j = 0; j <= n; j++) { const a = (j / n) * 6.2832 + ph, q = k + Math.sin(a * 5 + i * 1.3) * am; d += `${j ? 'L' : 'M'}${f1(C + Math.cos(a) * q)} ${f1(C + Math.sin(a) * q)}` }
    ring += `<path d="${d}" stroke="${bark[i % 4]}" stroke-width="${f1(1.6 + rnd() * 1.8)}" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`
  }
  const fl = fleurs.map(flowerById)
  const heads: Head[] = []
  let leaves = ''
  const span = 250, start = 90 - span / 2 + (seed % 3) * 12
  for (let i = 0; i < 30; i++) {
    const t = i / 29, a = ((start + t * span) * Math.PI) / 180, side = i % 2 ? 1 : -1
    const x = C + Math.cos(a) * (R + side * 6), y = C + Math.sin(a) * (R + side * 6)
    leaves += place(x, y, (a * 180) / Math.PI + (side > 0 ? 62 : 200) + rnd() * 26, leafArt(i % 3 ? 'ovate' : 'lance', 27 + rnd() * 13, mix(['#7C8A66', '#93A083', '#6B7850'][i % 3], base, 0.12), i + seed))
  }
  const N = 17
  for (let i = 0; i < N; i++) {
    const t = (i + 0.5) / N, a = ((start + 10 + t * (span - 20)) * Math.PI) / 180, f = fl[i % fl.length]
    const mid = 1 - Math.abs(t - 0.5) * 0.9
    const q = R + (rnd() - 0.5) * 17
    heads.push({ f, x: C + Math.cos(a) * q, y: C + Math.sin(a) * q, r: 21 * naturalSize(f.id) * (0.6 + mid * 0.5) * (f.kind === 'spike' ? 0.8 : 1), rot: (a * 180) / Math.PI + 90 + (rnd() - 0.5) * 50, key: `${f.id}-${i}`, v: i % 2, back: SPRIG.has(f.id) })
  }
  const hs = headsSVG(heads, seed)
  return `<svg viewBox="0 0 300 300" role="img" aria-label="Couronne séchée" class="wreath-svg"><defs>${hs.defs}</defs><path d="M150 2C146 20 152 36 150 62" stroke="${shade(base, -0.2)}" stroke-width="3" fill="none"/>${ring}${leaves}${hs.body}</svg>`
}

/** Marque de la boutique : une tige et un bouton. */
export function markSVG(): string {
  return `<svg viewBox="0 0 32 40" aria-hidden="true" focusable="false" class="mark"><path d="M16 38.5C15 29 17.4 23 16 15" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M15.8 29C10 28.4 6 23.6 5.6 17.6C11.6 19.4 15.4 23.4 15.8 29Z" fill="currentColor" opacity=".6"/><path d="M16.2 24.5C21 24 24.6 20.4 25.4 15.6C20.6 16.8 17 20 16.2 24.5Z" fill="currentColor" opacity=".4"/><path d="M16 15.6C9.4 14.6 7.6 8 10.6 3.4C12.6 4.4 14 5.6 14.6 7.2C14.8 4.8 15.3 3 16.4 1.2C17.6 3 18 4.8 18 7.2C18.8 5.6 20 4.4 21.8 3.6C24.4 8.4 22.6 14.6 16 15.6Z" fill="var(--saison)"/></svg>`
}

/* ------------------------------------------------------------------ scènes */

/** Camionnette aux portes ouvertes : elle roule le long de « La route ». */
export function vanSVG(v: Flower): string {
  const wheel = (x: number) => `<g class="wheel-g" transform="translate(${x} 96)"><g class="wheel-r"><circle r="13" fill="#2F2D2A"/><circle r="6.5" fill="#CFC7B6"/><path d="M0 -6V6M-6 0H6" stroke="#6B645A" stroke-width="1.6"/></g></g>`
  const load = [[26, 40, 15], [46, 32, 17], [67, 38, 15], [37, 50, 13], [58, 50, 14], [14, 52, 12]].map(([x, y, r], i) => place(x, y, (i - 2) * 9, flowerHead(v, r * naturalSize(v.id) * (v.kind === 'spike' || SPRIG.has(v.id) ? 0.75 : 0.9), i + 4))).join('')
  return `<svg viewBox="0 0 170 112" class="van" aria-hidden="true" focusable="false"><g class="van-body">${load}<path d="M6 60H84V92H12Q6 92 6 86Z" fill="#C9A27E"/><path d="M6 60H84V66H6Z" fill="#E0C19F"/><path d="M22 66V92M44 66V92M66 66V92" stroke="#A47F5B" stroke-width="1.6"/><path d="M84 34Q84 28 90 28H118Q126 28 131 35L145 56L158 61Q164 63 164 70V88Q164 92 160 92H84Z" fill="#5E6F4E"/><path d="M100 36H117Q122 36 125 41L134 56H100Z" fill="#DCE8E6"/><path d="M106 54L116 38M113 55L122 41" stroke="#fff" stroke-width="2.4" opacity=".7"/><path d="M96 30V92M96 62H140" stroke="#47553A" stroke-width="1.5"/><path d="M102 67h9" stroke="#E8E0CF" stroke-width="2.5" stroke-linecap="round"/><circle cx="159" cy="72" r="4" fill="#FBE7A8"/><path d="M84 88H166V94H84Z" fill="#3B4630"/></g>${wheel(34)}${wheel(136)}</svg>`
}

/** Scènes de « La route ». */
export function sceneSVG(id: string, v: Flower): string {
  const idA = uid('s'), idB = uid('s')
  const R = 30
  const defs = `<defs><g id="${idA}">${flowerHead(v, R, 5)}</g><g id="${idB}">${flowerHead(v, R, 9)}</g></defs>`
  const nat = naturalSize(v.id) * (v.kind === 'spike' || SPRIG.has(v.id) ? 0.8 : 1)
  const fl = (x: number, y: number, r: number, rot = 0, i = 0) => `<use href="#${i % 2 ? idA : idB}" transform="translate(${f1(x)} ${f1(y)})rotate(${f1(rot)})scale(${((r * nat) / R).toFixed(2)})"/>`
  const bucket = (x: number, y: number, s: number, i: number) => {
    const c = ['#9DA7A6', '#8C9796', '#B3BBB8'][i % 3]
    return `<g transform="translate(${x} ${y})scale(${s})">${[-9, 0, 9, -5, 6].map((dx, k) => `<path d="M${dx * 0.4} -2Q${dx * 0.7} -16 ${dx} ${-24 - (k % 3) * 6}" stroke="#5E7A4A" stroke-width="1.8" fill="none"/>`).join('')}${fl(-11, -26, 9, -14, i)}${fl(11, -27, 9, 13, i + 1)}${fl(0, -35, 10, 0, i)}${fl(-5, -21, 8, -6, i + 1)}${fl(6, -20, 8, 8, i)}<path d="M-13 -8H13L10 18Q0 21 -10 18Z" fill="${c}"/><path d="M-13 -8H13L12.4 -3H-12.4Z" fill="${shade(c, 0.3)}"/><path d="M-11.5 5Q0 8 11.5 5" stroke="${shade(c, -0.3)}" stroke-width="1.2" fill="none"/><path d="M-8 -2L-6.5 15" stroke="#fff" stroke-width="2" opacity=".4"/></g>`
  }
  const wrap = (label: string, inner: string) => `<svg viewBox="0 0 360 240" class="scene" role="img" aria-label="${label}">${defs}${inner}</svg>`
  const slate = (x: number, y: number, t: string) => `<g transform="translate(${x} ${y})rotate(-3)"><rect x="-15" y="-8" width="30" height="16" rx="1.5" fill="#33373A" stroke="#A47F5B" stroke-width="2"/><path d="${t}" stroke="#EFE8DA" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`
  switch (id) {
    case 'ferme': {
      let rows = ''
      for (let k = 0; k < 4; k++) for (let i = 0; i < 9 - k; i++) {
        const y = 150 + k * 25, s = 6 + k * 4.4, x = 180 + (i - (8 - k) / 2) * (36 + k * 13) + (k % 2) * 9
        rows += `<path d="M${f1(x)} ${f1(y + s * 1.8)}Q${f1(x + 2)} ${f1(y + s)} ${f1(x)} ${f1(y)}" stroke="#5E7A4A" stroke-width="${f1(1 + k * 0.5)}" fill="none"/>${place(x, y + s * 1.6, -46, leafArt('lance', s * 1.1, '#6B8F4E', i))}${place(x, y + s * 1.5, 48, leafArt('lance', s, '#5E7A4A', i + 3))}${fl(x, y, s, ((i * 37) % 24) - 12, i + k)}`
      }
      return wrap('Un champ de fleurs, la mer et un moulin au loin', `<path d="M0 104H360V122H0Z" fill="#8FB0B8"/><path d="M20 109h34M90 113h46M230 109h40M300 114h38" stroke="#D5E5E6" stroke-width="1.6" stroke-linecap="round"/><path d="M0 104Q30 92 66 104Z" fill="#7B8F86"/><path d="M0 124Q90 108 180 119T360 114V240H0Z" fill="#8DA374"/><path d="M0 142Q100 128 200 138T360 132V240H0Z" fill="#74905E"/><g transform="translate(296 118)"><path d="M-11 0L-8 -42H8L11 0Z" fill="#D9CFBC"/><path d="M2 0L3 -42H8L11 0Z" fill="#B5A992"/><path d="M-11 -41L0 -57L11 -41Z" fill="#4A4E52"/><rect x="-3" y="-13" width="6" height="13" fill="#5A4430"/><g class="sails" style="transform-origin:0px -45px"><path d="M0 -45L22 -67M0 -45L-22 -23M0 -45L22 -23M0 -45L-22 -67" stroke="#5A4430" stroke-width="2.2"/><path d="M4 -46L20 -64L25 -59L9 -43ZM-4 -44L-20 -26L-25 -31L-9 -47ZM1 -41L18 -23L23 -28L6 -44ZM-1 -49L-18 -67L-23 -62L-6 -46Z" fill="#F3EBD9" opacity=".92"/></g></g><clipPath id="${idA}c"><path d="M0 124H360V240H0Z"/></clipPath><g clip-path="url(#${idA}c)">${rows}</g>`)
    }
    case 'route':
      return wrap('Des seaux de fleurs à l’arrière d’une camionnette', `<path d="M0 214H360" stroke="#2F2D2A" stroke-width="2" opacity=".4"/><ellipse cx="180" cy="214" rx="150" ry="7" fill="#2F2D2A" opacity=".16"/><path d="M62 38Q62 26 76 26H284Q298 26 298 38V196H62Z" fill="#5E6F4E"/><path d="M80 44H280V186H80Z" fill="#33392B"/><path d="M80 186H280L272 168H88Z" fill="#6A5038"/><path d="M80 98H280" stroke="#8A6B4C" stroke-width="5"/><path d="M62 38L22 50V206L62 196Z" fill="#6F825D"/><path d="M30 62L55 54V102L30 108Z" fill="#DCE8E6"/><path d="M298 38L338 50V206L298 196Z" fill="#4B5A3E"/><path d="M330 62L305 54V102L330 108Z" fill="#C3D2D0"/>${[106, 144, 182, 220, 256].map((x, i) => bucket(x, 82, 0.62, i)).join('')}${[108, 156, 204, 252].map((x, i) => bucket(x, 158, 1.02, i + 1)).join('')}<rect x="62" y="196" width="236" height="12" rx="3" fill="#2F2D2A"/><rect x="156" y="198" width="48" height="8" rx="1" fill="#F6F0E2"/><circle cx="96" cy="210" r="11" fill="#1F1E1C"/><circle cx="264" cy="210" r="11" fill="#1F1E1C"/>`)
    case 'boutique':
      return wrap('La devanture de la boutique et le clocher de l’église', `<path d="M262 66L286 8L310 66Z" fill="#5B6470"/><path d="M286 8V-3M281 1h10" stroke="#5B6470" stroke-width="2.4"/><rect x="264" y="64" width="44" height="150" fill="#B3AB9C"/><path d="M279 90q7 -12 14 0v20h-14Z" fill="#4A4E52"/><path d="M264 128h44M264 160h44" stroke="#978F80" stroke-width="1.5"/><rect x="34" y="28" width="220" height="186" fill="#E7DECB"/><path d="M34 28L52 214M34 90H254M96 28L70 90M160 28L186 90M228 28L206 90" stroke="#8C4A3A" stroke-width="5" opacity=".85" fill="none"/><path d="M34 28H254" stroke="#8C4A3A" stroke-width="7"/><rect x="108" y="40" width="38" height="42" fill="#5D6B72" stroke="#F6F0E2" stroke-width="5"/><path d="M127 40V82" stroke="#F6F0E2" stroke-width="3"/><rect x="42" y="98" width="204" height="116" fill="#4B5A3E"/><rect x="42" y="98" width="204" height="19" fill="#3E4B33"/><text x="144" y="112" text-anchor="middle" font-family="Georgia, serif" font-size="12.5" fill="#F3EBD9" letter-spacing=".4">Saint Germain des Fleurs</text><rect x="52" y="123" width="112" height="70" fill="#2C342B"/><path d="M52 123H164V193H52Z" fill="#F7E3B0" opacity=".32"/><path d="M52 160H164" stroke="#8A6B4C" stroke-width="3"/>${[68, 92, 116, 146].map((x, i) => bucket(x, 151, 0.52, i)).join('')}${[74, 106, 140].map((x, i) => bucket(x, 185, 0.6, i + 1)).join('')}<path d="M52 123H164V193H52Z" fill="none" stroke="#6F825D" stroke-width="4"/><path d="M108 123V193" stroke="#6F825D" stroke-width="3"/><rect x="176" y="123" width="58" height="91" fill="#5F7250"/><rect x="183" y="130" width="44" height="52" fill="#F7E3B0" opacity=".45"/><circle cx="181" cy="176" r="2.4" fill="#D9C08F"/><path d="M36 117H252L262 138H26Z" fill="#F3EBD9"/>${[0, 1, 2, 3, 4, 5].map((i) => `<path d="M${36 + i * 36} 117h18l${-1 + i * 0.6} 21h-20Z" fill="${v.teintes[0]}" opacity=".85"/>`).join('')}${[58, 90, 124, 160].map((x, i) => bucket(x, 203, 0.98, i)).join('')}${bucket(246, 203, 0.98, 1)}<path d="M0 224H360" stroke="#2F2D2A" stroke-width="2" opacity=".4"/>`)
    default: {
      const n = 9, W = 300 / n
      return wrap('Un étal de fleurs au marché', `<ellipse cx="180" cy="218" rx="165" ry="8" fill="#2F2D2A" opacity=".16"/><path d="M42 74V216M318 74V216" stroke="#6A5038" stroke-width="6"/><path d="M42 96H318" stroke="#8A6B4C" stroke-width="3"/>${[86, 134, 226, 274].map((x, i) => `<path d="M${x} 96v10" stroke="#6A5038" stroke-width="1.6"/>${place(x, 128, 180, `<path d="M0 26V-4M-5 24Q-2 8 -8 -2M5 24Q2 8 8 -2" stroke="#7F8F5E" stroke-width="1.6" fill="none"/>`)}${fl(x - 6, 134, 7, 170, i)}${fl(x + 6, 135, 7, 190, i + 1)}${fl(x, 141, 8, 180, i)}`).join('')}${Array.from({ length: n }, (_, i) => `<path d="M${f1(54 + i * (252 / n))} 30H${f1(54 + (i + 1) * (252 / n))}L${f1(30 + (i + 1) * W)} 76Q${f1(30 + (i + 0.5) * W)} 92 ${f1(30 + i * W)} 76Z" fill="${i % 2 ? '#F6F0E2' : id === 'paimpol' ? '#4F7285' : '#B0421C'}"/>`).join('')}<path d="M30 76H330" stroke="#2F2D2A" stroke-width="1" opacity=".25"/>${[72, 116, 160, 204, 248, 290].map((x, i) => bucket(x, 160, 0.95, i)).join('')}<path d="M46 178H314L322 216H38Z" fill="#B98F66"/><path d="M46 178H314V185H45Z" fill="#D9B48C"/><path d="M100 185L96 216M160 185V216M220 185L222 216M276 185L282 216" stroke="#96714D" stroke-width="1.6"/>${slate(94, 199, 'M-8 2q3 -6 5 0t5 0M5 2l4 -5')}${slate(190, 200, 'M-9 -1h7M-9 3h11M5 -3q5 3 0 6')}${slate(262, 199, 'M-8 3V-3l4 6V-3M2 0h7')}`)
    }
  }
}

/* ------------------------------------------------------------------ seaux, décor, petits êtres */

/** Seau de zinc garni : le banc du composeur et l'ardoise des arrivages. Les têtes ont la classe `.sx`. */
export function seauSVG(f: Flower, seed = 1, n = 5): string {
  const id = uid('q')
  const sprig = SPRIG.has(f.id), spike = f.kind === 'spike'
  const R = (sprig ? 27 : spike ? 21 : 25) * Math.min(1.12, naturalSize(f.id))
  const rnd = rng(seed * 41 + 3)
  const c = stemColor(f.id)
  const spots = [[-33, 74, -20], [31, 70, 19], [0, 48, 2], [-17, 88, -9], [19, 92, 10], [2, 78, 0], [-44, 98, -30]].slice(0, n)
  const zinc = uid('z')
  let st = '', hd = ''
  spots.forEach(([x, y, a], i) => {
    const yy = y + (sprig ? 12 : spike ? 4 : 0) + (rnd() - 0.5) * 8
    st += `<path d="M${f1(80 + x)} ${f1(yy + R * 0.4)}Q${f1(80 + x * 0.6)} ${f1(yy + 50)} ${f1(80 + x * 0.3)} 160" stroke="${shade(c, -0.1 + (i % 2) * 0.12)}" stroke-width="3" fill="none"/>`
    hd += `<g class="sx" style="--k:${i}"><use href="#${id}${i % 2}" transform="translate(${f1(80 + x)} ${f1(yy)})rotate(${f1(a + (rnd() - 0.5) * 12)})scale(${(R / 32 * (0.92 + rnd() * 0.16)).toFixed(2)})"/></g>`
  })
  const lf = sprig ? '' : [[-30, -44], [28, 42]].map(([x, a], i) => place(80 + x * 0.5, 146, a, leafFor(f.id, 34, seed + i))).join('')
  return `<svg viewBox="0 0 160 216" aria-hidden="true" focusable="false" class="seau"><defs><g id="${id}0">${drawFlower(f, 32, seed)}</g><g id="${id}1">${drawFlower(f, 32, seed + 7)}</g><linearGradient id="${zinc}"><stop offset="0" stop-color="#8E9998"/><stop offset=".22" stop-color="#D3DAD8"/><stop offset=".5" stop-color="#AEB8B6"/><stop offset=".82" stop-color="#8C9796"/><stop offset="1" stop-color="#6E7978"/></linearGradient></defs><ellipse cx="80" cy="143" rx="35" ry="7" fill="#4C5655"/>${st}${lf}${hd}<path d="M45 143Q80 157 115 143L107 205Q80 214 53 205Z" fill="url(#${zinc})"/><path d="M45 143Q80 157 115 143" stroke="#E6EBE9" stroke-width="3.4" fill="none" stroke-linecap="round"/><path d="M48 163Q80 175 112 163M51 186Q80 197 109 186" stroke="#77827F" stroke-width="1.4" fill="none"/><path d="M48 165Q80 177 112 165M51 188Q80 199 109 188" stroke="#E6EBE9" stroke-width="1" fill="none" opacity=".8"/><circle cx="46.5" cy="151" r="3" fill="#77827F"/><circle cx="113.5" cy="151" r="3" fill="#77827F"/><path d="M46 151C40 176 56 180 60 171" stroke="#77827F" stroke-width="2" fill="none"/></svg>`
}

/** Adresse d'une image SVG (pour <image> dans un autre SVG). */
export function svgUrl(svg: () => string, key: string): string {
  return /src="([^"]+)"/.exec(svgImg(svg, '', '', key))![1]
}

/** Un pétale seul, pour ceux qui tombent. */
export function petalSVG(f: Flower, seed: number): string {
  const rnd = rng(seed * 19 + 1)
  const c = shade(f.teintes[0], (rnd() - 0.4) * 0.3)
  const b = (rnd() - 0.5) * 8
  return `<svg viewBox="0 0 30 40"><path d="M15 39C6 33 1 20 5 8C8 1 ${f1(13 + b * 0.3)} 4 ${f1(15 + b * 0.4)} 5C19 1 25 3 26 10C29 21 23 33 15 39Z" fill="${c}"/><path d="M15 38C12 28 ${f1(12 + b)} 16 ${f1(14 + b * 0.4)} 7M15 38C18 28 ${f1(20 + b * 0.6)} 18 21 8" stroke="${shade(c, -0.3)}" stroke-width=".7" fill="none" opacity=".5"/><path d="M15 39C6 33 1 20 5 8C8 16 8 30 15 39Z" fill="${shade(c, -0.25)}" opacity=".35"/></svg>`
}

/** Bourdon terrestre, vu de profil. Les ailes ont la classe `.aile`. */
export function bourdonSVG(): string {
  return `<svg viewBox="0 0 64 48" aria-hidden="true" focusable="false"><g class="aile" style="transform-origin:32px 20px"><path d="M32 20C24 4 10 0 7 7C5 13 18 21 32 20Z" fill="#DDE6E6" opacity=".72" stroke="#6E7978" stroke-width=".7"/><path d="M30 19C22 12 14 8 9 8M30 19C22 15 16 14 11 12" stroke="#6E7978" stroke-width=".5" fill="none"/></g><path d="M12 30C10 19 24 13 36 16C50 17 56 25 54 32C51 41 36 44 25 41C17 39 13 36 12 30Z" fill="#2B2723"/><path d="M23 16.5C19 23 19 34 23 40.4C27 42 31 42.4 33 42.2C28 34 28 24 32 15.6C29 15.4 26 15.6 23 16.5Z" fill="#E2A52B"/><path d="M12 30C11 25 13 21.5 17 19C14 25 14 33 17 37C14 35.500 12.500 33 12 30Z" fill="#F3EFE4"/><path d="M41 16.400C39 23 39 34 42 41.400C44.500 40.600 47 39.500 49 38C45 32 45 24 48.500 19.300C46.500 17.800 44 16.900 41 16.400Z" fill="#E2A52B"/><circle cx="54" cy="28" r="6.200" fill="#2B2723"/><circle cx="56" cy="26.500" r="1.300" fill="#F3EFE4"/><path d="M57 23Q60 18 63 18M58 24Q62 21 64 22M26 41q-1 4 -4 5M34 42q0 4 -2 5M43 41q1 3 0 5" stroke="#2B2723" stroke-width="1.300" fill="none" stroke-linecap="round"/><path d="M14 24l-2 -2M18 20l-1 -3M27 15l0 -3M37 15.500l1 -3M46 17l2 -3M16 38l-2 2M30 43l0 2.500M39 43l1 2.500" stroke="#2B2723" stroke-width="1" stroke-linecap="round" opacity=".6"/><g class="aile" style="transform-origin:35px 19px"><path d="M35 19C30 2 18 -4 14 2C11 8 21 19 35 19Z" fill="#EAF0EF" opacity=".78" stroke="#6E7978" stroke-width=".7"/><path d="M33 18C27 10 21 4 16 3M33 18C26 13 21 11 17 8" stroke="#6E7978" stroke-width=".5" fill="none"/></g></svg>`
}

/** Le décor derrière « La route » : la côte, le port, la campagne, puis les toits de Rennes. */
export function landscapeSVG(plan: 'loin' | 'pres'): string {
  const rnd = rng(plan === 'loin' ? 12 : 31)
  const W = 4000, H = 360
  if (plan === 'loin') {
    let hills = `M760 ${H}Q880 214 1000 208`
    for (let x = 1000; x <= W; x += 200) hills += `Q${x + 100} ${f1(210 - rnd() * 70 * (x < 900 ? 0.4 : 1))} ${x + 200} ${f1(230 - rnd() * 26)}`
    const isles = [[120, 190, 90], [420, 200, 130], [760, 196, 70]].map(([x, y, w]) => `<path d="M${x} ${y}Q${x + w * 0.3} ${y - 26} ${x + w * 0.6} ${y - 12}T${x + w} ${y}Z" fill="#6F8790" opacity=".5"/>`).join('')
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none">${isles}<path d="M0 200H1500V${H}H0Z" fill="#A9C0C2"/><path d="M60 214h90M240 226h140M520 212h70M700 230h120M900 216h80M120 262h180M480 284h220" stroke="#fff" stroke-width="2" opacity=".6"/><path d="${hills}V${H}H760Z" fill="#B4BF9F"/></svg>`
  }
  const tree = (x: number, y: number, s: number) => `<path d="M${x} ${y}V${f1(y - s * 0.6)}" stroke="#4A4036" stroke-width="${f1(s * 0.09)}"/><path d="M${x} ${f1(y - s * 0.35)}C${f1(x - s * 0.6)} ${f1(y - s * 0.3)} ${f1(x - s * 0.55)} ${f1(y - s * 1.1)} ${f1(x - s * 0.05)} ${f1(y - s * 1.3)}C${f1(x + s * 0.5)} ${f1(y - s * 1.2)} ${f1(x + s * 0.62)} ${f1(y - s * 0.4)} ${x} ${f1(y - s * 0.35)}Z" fill="${['#56704A', '#647D52', '#4C6343'][Math.floor(rnd() * 3)]}"/><path d="M${x} ${f1(y - s * 0.4)}V${f1(y - s * 0.95)}M${x} ${f1(y - s * 0.6)}l${f1(s * 0.2)} ${f1(-s * 0.18)}M${x} ${f1(y - s * 0.7)}l${f1(-s * 0.2)} ${f1(-s * 0.16)}" stroke="#3F5236" stroke-width="${f1(s * 0.035)}" opacity=".6"/>`
  const boat = (x: number, y: number, c: string) => `<path d="M${x} ${y}H${x + 78}L${x + 66} ${y + 17}H${x + 12}Z" fill="${c}"/><path d="M${x} ${y}H${x + 78}" stroke="#F6F0E2" stroke-width="3"/><path d="M${x + 36} ${y}V${y - 74}" stroke="#4A4036" stroke-width="3"/><path d="M${x + 40} ${y - 70}L${x + 72} ${y - 8}H${x + 40}Z" fill="#F6F0E2"/><path d="M${x + 32} ${y - 62}L${x + 8} ${y - 8}H${x + 32}Z" fill="#B0421C" opacity=".85"/><path d="M${x + 6} ${y + 24}q14 5 30 0t34 0" stroke="#fff" stroke-width="2" fill="none" opacity=".6"/>`
  const house = (x: number, y: number, w: number, h: number, i: number) => {
    const wall = ['#E8DCC4', '#D9B9A0', '#CBD0BE', '#E3CFA6', '#D8C6C0'][i % 5], beam = ['#7B4438', '#4F5B46', '#6A4A34', '#42566B'][i % 4]
    let win = ''
    for (let r = 0; r < 3; r++) for (let q = 0; q < 2; q++) { const wx = x + w * (0.16 + q * 0.42), wy = y - h + 16 + r * (h / 3.3); win += `<rect x="${f1(wx)}" y="${f1(wy)}" width="${f1(w * 0.26)}" height="${f1(h * 0.17)}" fill="#4B5860" stroke="#F6F0E2" stroke-width="3"/><path d="M${f1(wx + w * 0.13)} ${f1(wy)}v${f1(h * 0.17)}" stroke="#F6F0E2" stroke-width="2"/>` }
    const roof = `<path d="M${x - 5} ${y - h}L${f1(x + w * 0.2)} ${f1(y - h - 40)}H${f1(x + w * 0.8)}L${x + w + 5} ${y - h}Z" fill="#545C66"/><path d="M${f1(x + w * 0.4)} ${f1(y - h - 10)}v-18l${f1(w * 0.1)} -9l${f1(w * 0.1)} 9v18Z" fill="#E8DCC4"/><rect x="${f1(x + w * 0.78)}" y="${f1(y - h - 52)}" width="11" height="22" fill="#9A5A48"/>`
    return `${roof}<rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="${wall}"/><path d="M${x} ${y - h}V${y}M${x + w} ${y - h}V${y}M${x} ${f1(y - h * 0.7)}H${x + w}M${x} ${f1(y - h * 0.4)}H${x + w}M${x} ${y - h}H${x + w}M${x} ${f1(y - h * 0.4)}L${f1(x + w * 0.14)} ${f1(y - h * 0.7)}M${x + w} ${f1(y - h * 0.4)}L${f1(x + w * 0.86)} ${f1(y - h * 0.7)}" stroke="${beam}" stroke-width="5" fill="none"/>${win}<rect x="${f1(x + w * 0.1)}" y="${f1(y - h * 0.26)}" width="${f1(w * 0.8)}" height="${f1(h * 0.26)}" fill="${beam}"/><rect x="${f1(x + w * 0.16)}" y="${f1(y - h * 0.21)}" width="${f1(w * 0.42)}" height="${f1(h * 0.15)}" fill="#F7E3B0" opacity=".75"/>`
  }
  const mill = `<g transform="translate(330 246)"><path d="M-26 6L-19 -92H19L26 6Z" fill="#DDD3C0"/><path d="M6 6L8 -92H19L26 6Z" fill="#BBB09B"/><path d="M-25 -90L0 -124L25 -90Z" fill="#4A4E52"/><rect x="-7" y="-26" width="14" height="32" fill="#5A4430"/><rect x="-5" y="-68" width="10" height="13" fill="#4B5860"/><path d="M0 -98L54 -146M0 -98L-54 -50M0 -98L48 -44M0 -98L-48 -152" stroke="#5A4430" stroke-width="4"/><path d="M8 -99L49 -136L58 -126L18 -91ZM-8 -97L-49 -60L-58 -70L-18 -105ZM5 -90L43 -48L53 -57L15 -98ZM-5 -106L-43 -148L-53 -139L-15 -98Z" fill="#F3EBD9"/></g>`
  let trees = ''
  for (let x = 1480; x < 2620; x += 46 + rnd() * 70) trees += tree(Math.round(x), 268 + rnd() * 12, 48 + rnd() * 46)
  let houses = '', hx = 2860, i = 0
  while (hx < 3960) { const w = 88 + Math.round(rnd() * 34); if (hx < 3500 || hx > 3640) houses += house(hx, 300, w, 150 + Math.round(rnd() * 48), i); i++; hx += w + 4 }
  const church = `<g transform="translate(3560 300)"><path d="M-6 -250L28 -338L62 -250Z" fill="#545C66"/><path d="M28 -338V-354M20 -347H36" stroke="#545C66" stroke-width="4"/><rect x="0" y="-252" width="56" height="252" fill="#BDB4A3"/><rect x="36" y="-252" width="20" height="252" fill="#A79E8D"/><path d="M16 -196q12 -22 24 0v36h-24Z" fill="#4A4E52"/><path d="M56 -150L128 -150L142 0H56Z" fill="#C8BFAE"/><path d="M50 -150L92 -196L136 -150Z" fill="#545C66"/><path d="M78 -106q14 -26 28 0v52h-28Z" fill="#5D6F86"/><path d="M92 -118v64M78 -82h28" stroke="#C8BFAE" stroke-width="3"/><path d="M0 -140H56M0 -70H56" stroke="#978F80" stroke-width="2"/></g>`
  const stalls = [[1130, '#4F7285'], [1260, '#B0421C'], [2690, '#B0421C'], [2800, '#5E6F4E']].map(([x, c]) => `<path d="M${+x} 216V288M${+x + 96} 216V288" stroke="#6A5038" stroke-width="4"/>${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${+x - 6 + k * 18} 194H${+x + 12 + k * 18}V218Q${+x + 3 + k * 18} 228 ${+x - 6 + k * 18} 218Z" fill="${k % 2 ? '#F6F0E2' : c}"/>`).join('')}<path d="M${+x - 2} 262H${+x + 98}V288H${+x - 2}Z" fill="#B98F66"/>${[12, 34, 56, 80].map((d, k) => `<circle cx="${+x + d}" cy="255" r="9" fill="${['#D88A9A', '#F1D54A', '#6C7FB0', '#E8703A'][k]}"/><circle cx="${+x + d}" cy="255" r="4" fill="#fff" opacity=".35"/>`).join('')}`).join('')
  let ground = `M0 252Q300 236 620 258L700 286H1060L1120 282`
  for (let x = 1120; x < W; x += 240) ground += `Q${x + 120} ${f1(276 + rnd() * 14)} ${x + 240} ${f1(x > 2600 ? 298 : 282 + rnd() * 8)}`
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMinYMax meet">${mill}${stalls}${trees}${houses}${church}<path d="${ground}V${H}H0Z" fill="#7D9468"/><path d="M560 256Q600 250 650 252H1070L1096 282V${H}H560Z" fill="#7C9AA2"/><path d="M1064 250H1130V${H}H1064Z" fill="#A39C8C"/><path d="M1064 262h66M1064 276h66M1086 250v12M1108 262v14" stroke="#857E70" stroke-width="2"/><path d="M600 268h60M700 296h70M800 262h60M1000 292h50" stroke="#fff" stroke-width="2" opacity=".5"/>${boat(640, 262, '#3E5F74')}${boat(790, 276, '#7A2E3A')}${boat(940, 264, '#5E6F4E')}</svg>`
}

export const heartSVG = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 20.300C5.500 15.800 3.200 12.200 3.200 8.900C3.200 6.300 5.200 4.400 7.600 4.400C9.500 4.400 11.200 5.500 12 7.200C12.800 5.500 14.500 4.400 16.400 4.400C18.800 4.400 20.800 6.300 20.800 8.900C20.800 12.200 18.500 15.800 12 20.300Z" stroke="currentColor" stroke-width="1.700" stroke-linejoin="round"/></svg>'
