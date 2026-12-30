import { bootPage } from '../core/boot'
import { pageHead, ctaBand, etiquette, photoBand } from '../core/ui'
import { photoBySlug } from '../data/photos'
import { routeStops } from '../data/routeStops'
import { sceneSVG, vanSVG, landscapeSVG, svgUrl } from '../core/art'
import { flowerById } from '../data/flowers'
import { flowerOfMonth, moisNom } from '../core/season'
import { $, $$ } from '../core/dom'
import { gsap, ScrollTrigger } from '../core/motion'

const clamp = (n: number) => Math.max(0, Math.min(1, n))
const SKY = ['#f2c9a0', '#f6e3b8', '#d8e6ea', '#f1d49b', '#8b6a8f']

bootPage('route', ({ month }) => {
  const vedette = flowerById(flowerOfMonth(month))
  return `
${pageHead({ titre: 'Le voyage d’une tige.', lede: `Cinq étapes, de la côte du Goëlo à la place Saint-Germain. Faites défiler : la lumière passe de l’aube au soir. Fleur du voyage en ${moisNom(month)} : ${vedette.nom.toLowerCase()}.` })}
<section class="route" id="route" aria-label="Le trajet en cinq étapes">
  <div class="route-pin">
    <div class="route-sky" aria-hidden="true">${SKY.map((c, i) => `<i data-k="${i}" style="background:linear-gradient(180deg, ${c}, color-mix(in srgb, ${c} 40%, #f3eee4))"></i>`).join('')}<b class="sun"></b></div>
    <img class="land land--loin" src="${svgUrl(() => landscapeSVG('loin'), 'land-l')}" alt="" draggable="false">
    <img class="land land--pres" src="${svgUrl(() => landscapeSVG('pres'), 'land-p')}" alt="" draggable="false">
    <p class="route-hint" aria-hidden="true">Balayez pour suivre la camionnette.</p>
    <div class="route-track" id="track">
      <div class="route-road" aria-hidden="true"><svg id="road-svg" viewBox="0 0 5000 400" preserveAspectRatio="none"><path id="road-sol" d="" /><path id="road-bg" d="" /><path id="road" d="" /></svg><div class="cart" id="cart">${vanSVG(vedette)}</div></div>
      ${routeStops.map((s, i) => `<article class="rpanel" data-i="${i}">
        <div class="rcard">
          <div class="rscene">${sceneSVG(s.id, vedette)}</div>
          <div class="rtxt">
            <h2 class="h2">${s.titre}</h2>
            <p class="rmoment">${s.lieu}, ${s.moment.toLowerCase()} ${s.aConfirmer ? etiquette('à confirmer', 'etiq--warn') : ''}</p>
            <p>${s.texte}</p>
          </div>
        </div>
      </article>`).join('')}
    </div>
  </div>
</section>
<section class="section wrap">
  <div class="section-head"><h2 class="h2" data-split>Au bout de la route</h2><p class="lede" data-reveal>Le champ à l’aube, l’étal du samedi, puis les seaux de la place Saint-Germain.</p></div>
  ${photoBand(['champ-marguerites', 'panier-osier', 'seau-pivoines'].map(photoBySlug), 'ph-band--hero')}
</section>
<section class="section wrap prose">
  <p data-reveal>Nous n’affichons pas de distance : elle n’a pas été mesurée pour ce site. Les jours et horaires de marché sont à confirmer auprès de la boutique.</p>
</section>
${ctaBand()}
`
}, ({ reduced }) => {
  const route = $('#route')!
  if (reduced || window.innerWidth < 320) { route.classList.add('is-flat'); return }
  const pin = $('.route-pin')!
  const track = $('#track')!
  const road = $<SVGPathElement>('#road')!
  const roadBg = $<SVGPathElement>('#road-bg')!
  const svg = $('#road-svg')!
  const cart = $('#cart')!
  const skies = $$('.route-sky i')
  const sun = $('.sun')!
  const panels = $$('.rpanel')
  let total = 0
  let len = 0
  const pts = [[-200, 210], ...routeStops.map((_, i) => [(i + 0.5) * 1000, [196, 128, 186, 120, 190][i]]), [5200, 184]]
  const loin = $('.land--loin')!, pres = $('.land--pres')!
  const roues = $$<SVGGElement>('.wheel-r', cart)

  const build = () => {
    let d = `M${pts[0][0]} ${pts[0][1]}`
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]
      const [x1, y1] = pts[i]
      d += `C${x0 + (x1 - x0) / 2} ${y0} ${x1 - (x1 - x0) / 2} ${y1} ${x1} ${y1}`
    }
    roadBg.setAttribute('d', d)
    road.setAttribute('d', d)
    $('#road-sol')!.setAttribute('d', `${d}V400H-200Z`)
    len = roadBg.getTotalLength()
    total = track.scrollWidth
  }
  const fracAtX = (x: number) => {
    let lo = 0
    let hi = 1
    for (let i = 0; i < 26; i++) {
      const mid = (lo + hi) / 2
      if (roadBg.getPointAtLength(len * mid).x < x) lo = mid; else hi = mid
    }
    return lo
  }
  const update = (p: number) => {
    const vw = window.innerWidth
    const x = p * (total - vw) + vw * (0.16 + 0.34 * p)
    const f = fracAtX((x / total) * 5000)
    const pt = roadBg.getPointAtLength(len * f)
    const sx = total / 5000
    const sy = svg.getBoundingClientRect().height / 400
    // La camionnette suit la pente, ses roues tournent avec la distance parcourue, le paysage défile derrière.
    const q = roadBg.getPointAtLength(len * f + 14)
    const pente = (Math.atan2((q.y - pt.y) * sy, (q.x - pt.x) * sx) * 180) / Math.PI
    const L = cart.offsetWidth
    gsap.set(cart, { x: pt.x * sx - L / 2, y: pt.y * sy - cart.offsetHeight * 0.985, rotation: pente, transformOrigin: '50% 100%' })
    const tour = (x / (L * 0.0765)) * 57.3
    roues.forEach((r) => r.setAttribute('transform', `rotate(${tour.toFixed(1)})`))
    gsap.set(loin, { x: -p * Math.max(0, loin.offsetWidth - vw) })
    gsap.set(pres, { x: -p * Math.max(0, pres.offsetWidth - vw) })
    const k = p * 4
    skies.forEach((s, i) => gsap.set(s, { opacity: clamp(1 - Math.abs(k - i)) }))
    gsap.set(sun, { x: p * vw * 0.78, y: -Math.sin(p * Math.PI) * 70, scale: 1 + (p > 0.8 ? (p - 0.8) * 1.5 : 0), opacity: p > 0.92 ? 1 - (p - 0.92) * 8 : 1 })
    // Chaque carte arrive un peu plus vite que le paysage, puis se cale.
    panels.forEach((el, i) => gsap.set(el.firstElementChild, { x: (i - k) * 90 }))
  }
  // Ordinateur : défilement horizontal épinglé. Téléphone et tablette tactile : panneaux à balayer
  // (scroll-snap natif), le ciel et le soleil suivent le balayage, sans épinglage fragile.
  const mm = gsap.matchMedia()
  mm.add({ desk: '(min-width: 48rem) and (hover: hover) and (pointer: fine)', touch: 'not all and (min-width: 48rem) and (hover: hover) and (pointer: fine)' }, (c) => {
    if (c.conditions?.desk) {
      build()
      gsap.to(track, {
        x: () => -(track.scrollWidth - window.innerWidth),
        ease: 'none',
        scrollTrigger: { trigger: pin, start: 'top top', end: () => `+=${track.scrollWidth - window.innerWidth}`, pin: true, scrub: 0.6, anticipatePin: 1, invalidateOnRefresh: true, onRefresh: build, onUpdate: (self) => update(self.progress) },
      })
      update(0)
      return
    }
    route.classList.add('is-swipe')
    const vw = () => window.innerWidth
    let raf = 0
    const onSwipe = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const max = track.scrollWidth - track.clientWidth
        const p = max > 0 ? track.scrollLeft / max : 0
        const k = p * 4
        skies.forEach((s, i) => gsap.set(s, { opacity: clamp(1 - Math.abs(k - i)) }))
        gsap.set(sun, { x: p * vw() * 0.6, y: -Math.sin(p * Math.PI) * 24 })
        panels.forEach((el, i) => gsap.set(el, { opacity: 0.55 + 0.45 * (1 - Math.min(1, Math.abs(k - i) / 1.1)) }))
      })
    }
    track.addEventListener('scroll', onSwipe, { passive: true })
    onSwipe()
    gsap.from(panels, { opacity: 0, x: 40, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: track, start: 'top 85%', once: true } })
    return () => { track.removeEventListener('scroll', onSwipe); cancelAnimationFrame(raf); route.classList.remove('is-swipe') }
  })
  ScrollTrigger.refresh()
})
