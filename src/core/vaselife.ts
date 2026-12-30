// « Huit jours dans un vase » : un bouquet qui s'ouvre puis se fatigue, avec ou sans soin.
import { flowerById, type Flower } from '../data/flowers'
import { joursVase } from '../data/vase'
import { drawFlower, naturalSize, stemColor, SPRIG } from './botany'
import { petalSVG, rng, shade } from './art'
import { $, $$, typo } from './dom'
import { gsap, ScrollTrigger } from './motion'

const N = joursVase.length
const TIPS: [number, number, number][] = [[-92, -150, 1], [88, -158, 1], [-46, -218, 1.06], [50, -226, 0.98], [0, -168, 1.12], [-2, -270, 0.92], [-120, -96, 0.86], [116, -100, 0.86]]

export function vaseLifeHTML([vedette, a, b]: Flower[]): string {
  const mixd = [vedette, a, b, vedette, vedette, a, b, vedette]
  const ids = [...new Set(mixd.map((f) => f.id))]
  const rnd = rng(8)
  const defs = ids.map((id) => `<g id="vl-${id}">${drawFlower(flowerById(id), 40, 6)}</g>`).join('')
  const stems = mixd.map((f, i) => `<g class="vl-stem" data-i="${i}" data-r="${((36 * naturalSize(f.id) * (SPRIG.has(f.id) ? 0.95 : 1) * TIPS[i][2]) / 40).toFixed(2)}" data-k="${SPRIG.has(f.id) ? 0.35 : 1}"><path stroke="${shade(stemColor(f.id), -0.06)}" stroke-width="5" fill="none" stroke-linecap="round"/><g class="vl-head"><use href="#vl-${f.id}"/></g></g>`)
  const petals = Array.from({ length: 16 }, (_, i) => `<g class="vl-petal" data-i="${i}" transform="translate(${Math.round(56 + rnd() * 380)} ${Math.round(484 + rnd() * 44)})rotate(${Math.round(rnd() * 360)})scale(.8)">${petalSVG(vedette, i).replace('<svg ', '<svg x="-15" y="-20" width="30" height="40" ')}</g>`).join('')
  return typo(`<div class="vl" id="vl">
  <div class="vl-scene" aria-hidden="true">
    <svg viewBox="0 0 500 560" focusable="false"><defs>${defs}<clipPath id="vl-clip"><path d="M188 346H312V362Q326 370 326 392V492Q326 508 308 508H192Q174 508 174 492V392Q174 370 188 362Z"/></clipPath></defs>
      <path d="M26 494H474L500 536H0Z" class="vl-table"/><path d="M0 536H500V552H0Z" class="vl-edge"/><ellipse cx="262" cy="510" rx="104" ry="11" fill="#2F2D2A" opacity=".18"/>
      <g class="vl-flowers">${stems[5]}${stems[6]}${stems[7]}${stems[2]}${stems[3]}${stems[0]}${stems[1]}${stems[4]}</g>
      <g clip-path="url(#vl-clip)"><rect id="vl-water" x="170" y="386" width="160" height="150" fill="#9FC0BE" opacity=".5"/><rect id="vl-mud" x="170" y="386" width="160" height="150" fill="#8F8A4E" opacity="0"/></g>
      <path d="M188 346H312V362Q326 370 326 392V492Q326 508 308 508H192Q174 508 174 492V392Q174 370 188 362Z" fill="#E3F0EE" fill-opacity=".28" stroke="#7F9A98" stroke-width="2.500"/><path d="M188 362H312" stroke="#7F9A98" stroke-width="1.500" opacity=".7"/><path d="M190 398V480" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".6"/>
      ${petals}
    </svg>
  </div>
  <div class="vl-ui">
    <h2 class="h2" data-split>Huit jours dans un vase</h2>
    <div class="seg" role="radiogroup" aria-label="Entretien du bouquet"><label><input type="radio" name="vl" value="1" checked><span>Avec un peu de soin</span></label><label><input type="radio" name="vl" value="0"><span>Oublié sur la table</span></label></div>
    <label class="vl-day" for="vl-r">Jour <output id="vl-o" for="vl-r">1</output></label>
    <input id="vl-r" class="vl-range" type="range" min="1" max="${N}" step="1" value="1">
    <p class="vl-txt" id="vl-t" aria-live="polite"></p>
  </div>
</div>`)
}

const ss = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

export function initVaseLife(reduced: boolean): void {
  const root = $('#vl')
  if (!root) return
  const stems = $$<SVGGElement>('.vl-stem', root).map((g) => ({ i: Number(g.dataset.i), r: Number(g.dataset.r), k: Number(g.dataset.k), p: g.querySelector('path')!, h: g.querySelector<SVGGElement>('.vl-head')! }))
  const petals = $$<SVGGElement>('.vl-petal', root)
  const water = $<SVGRectElement>('#vl-water')!, mud = $<SVGRectElement>('#vl-mud')!
  const flowers = $<SVGGElement>('.vl-flowers')!
  const s = { open: 0.62, wilt: 0, water: 0, mud: 0 }
  const draw = () => {
    for (const { i, r, k, p, h } of stems) {
      const [tx, ty] = TIPS[i]
      const w = Math.min(1, s.wilt * k * (0.8 + ((i * 37) % 10) / 22))
      const sd = tx < -1 ? -1 : 1
      const bx = 250 - tx * 0.16, x0 = 250 + tx * 0.3
      // La tige garde son départ ; la tête bascule vers l'extérieur et descend.
      const X = 250 + tx + sd * 62 * w, Y = 350 + ty * (1 - 0.62 * w)
      const cx = x0 + (X - x0) * 0.25, cy = 350 + ty * (0.62 + 0.34 * w)
      p.setAttribute('d', `M${bx.toFixed(1)} 494L${x0.toFixed(1)} 352Q${cx.toFixed(1)} ${cy.toFixed(1)} ${X.toFixed(1)} ${Y.toFixed(1)}`)
      const o = Math.min(1.04, s.open + i * 0.012) * (1 - 0.24 * w)
      h.setAttribute('transform', `translate(${X.toFixed(1)} ${Y.toFixed(1)})rotate(${((tx / 6) + sd * 108 * w).toFixed(1)})scale(${(r * o).toFixed(3)} ${(r * o * (1 - 0.22 * w)).toFixed(3)})`)
    }
    flowers.style.filter = s.wilt > 0.02 ? `sepia(${(s.wilt * 0.62).toFixed(2)}) saturate(${(1 - s.wilt * 0.35).toFixed(2)}) brightness(${(1 - s.wilt * 0.16).toFixed(2)})` : ''
    const y = (386 + s.water * 78).toFixed(1)
    water.setAttribute('y', y); mud.setAttribute('y', y)
    mud.setAttribute('opacity', (s.mud * 0.5).toFixed(2))
    const n = Math.round(ss(0.25, 0.95, s.wilt) * petals.length)
    petals.forEach((q, i) => q.classList.toggle('on', i < n))
  }
  const range = $<HTMLInputElement>('#vl-r')!, out = $('#vl-o')!, txt = $('#vl-t')!
  let care = true
  const go = () => {
    const d = Number(range.value)
    out.textContent = String(d)
    range.style.setProperty('--p', `${((d - 1) / (N - 1)) * 100}%`)
    txt.textContent = typo(care ? joursVase[d - 1].soin : joursVase[d - 1].oubli)
    const t = care
      ? { open: 0.62 + 0.4 * ss(1, 4, d), wilt: 0.42 * ss(5.5, 8.6, d), water: d % 2 ? 0 : 0.16, mud: 0 }
      : { open: 0.62 + 0.36 * ss(1, 3, d), wilt: ss(2.4, 6.8, d), water: 0.95 * ss(1, 7, d), mud: ss(1.5, 5, d) }
    if (reduced) { Object.assign(s, t); draw() } else gsap.to(s, { ...t, duration: 0.8, ease: 'power3.out', overwrite: true, onUpdate: draw })
  }
  range.addEventListener('input', () => { auto?.kill(); go() })
  $$<HTMLInputElement>('input[name="vl"]', root).forEach((r) => r.addEventListener('change', () => { auto?.kill(); care = r.value === '1'; go() }))
  let auto: gsap.core.Tween | null = null
  draw(); go()
  // À l'arrivée, le bouquet s'ouvre tout seul jusqu'au quatrième jour, une seule fois.
  if (!reduced) ScrollTrigger.create({ trigger: root, start: 'top 55%', once: true, onEnter: () => {
    const o = { d: 1 }
    auto = gsap.to(o, { d: 4, duration: 2.4, ease: 'none', snap: { d: 1 }, onUpdate: () => { if (range.value !== String(o.d)) { range.value = String(o.d); go() } } })
  } })
}
