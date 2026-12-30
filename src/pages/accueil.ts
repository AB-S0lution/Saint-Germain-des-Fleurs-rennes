import { bootPage } from '../core/boot'
import { ctaBand, bouquetCard, etiquette, photoBand } from '../core/ui'
import { bouquets, type Bouquet } from '../data/bouquets'
import { flowerById, type Flower } from '../data/flowers'
import { arrivages } from '../data/arrivages'
import { press, stats, hours, SITE, ratingBlooms } from '../data/site'
import { testimonials } from '../data/testimonials'
import { posts } from '../data/posts'
import { photoBySlug, photoImg } from '../data/photos'
import { routeStops } from '../data/routeStops'
import { flowerHead, bouquetSVG, seauSVG, petalSVG, bourdonSVG } from '../core/art'
import { SPRIG } from '../core/botany'
import { livingStem, growStem, lisiere, bloomer } from '../core/living'
import { vaseLifeHTML, initVaseLife } from '../core/vaselife'
import { flowerOfMonth, distribution, moisNom, deMois } from '../core/season'
import { href, $, $$, capitalise } from '../core/dom'
import { gsap, ScrollTrigger, SplitText } from '../core/motion'
import { MotionPathPlugin } from 'gsap/MotionPathPlugin'

gsap.registerPlugin(MotionPathPlugin)

const clamp = (n: number) => Math.max(0, Math.min(1, n))

/** Le hero : une brassée de six fleurs, la fleur du mois au centre, sur la lisière du champ. */
function heroScene(month: number): string {
  const [v, a, b, c, d] = distribution(month)
  // Les fleurs en épi ou en nuage prennent une tige plus haute et une tête un peu plus petite.
  const tall = (f: Flower) => f.kind === 'spike' || f.id === 'perce-neige'
  const tige = (f: Flower, n: number, x: number, hx: number, hy: number, r: number, seed: number) =>
    `<g class="sway sway--${n % 3 + 1}">${livingStem(f, { x, by: 846, hx, hy: hy + (tall(f) ? 22 : 0), r: tall(f) ? r * 0.8 : r, seed, leaf: 0.72, cls: 'ls--c' })}</g>`
  return `<svg viewBox="0 0 640 860" class="hero-svg" id="hero-svg" focusable="false">
    ${tige(c, 1, 270, 92, 318, 84, 4)}
    ${tige(d, 2, 380, 566, 300, 80, 8)}
    <g class="sway"><g id="lean">${livingStem(v, { x: 322, by: 846, hx: 330, hy: 218, r: v.kind === 'spike' ? 130 : 160, seed: 5, leaf: 0.62, cls: 'ls--v' })}</g></g>
    ${tige(a, 1, 292, 156, 512, 108, 6)}
    ${tige(b, 2, 356, 508, 488, 104, 9)}
    ${tige(v, 0, 330, 346, 624, 86, 12)}
    ${month >= 3 && month <= 10 ? `<g id="bee" opacity="0"><g transform="translate(-26 -20)scale(.82)">${bourdonSVG().replace('<svg ', '<svg width="64" height="48" overflow="visible" ')}</g></g>` : ''}
  </svg>`
}

/** Une grande carte et quatre petites : cinq bouquets, jamais plus. */
function semaineDe(month: number): Bouquet[] {
  // L'hiver, les bouquets séchés complètent les frais.
  const l = bouquets.filter((b) => b.mois.includes(month) && (b.etat === 'frais' || month >= 11 || month <= 2))
  const fleuri = (b: Bouquet) => b.fleurs.filter((x) => !SPRIG.has(x)).length / b.fleurs.length
  // Les bouquets les plus fleuris d'abord (les baies et feuillages ensuite), puis les plus resserrés sur le mois ; on évite deux couleurs voisines identiques.
  const note = (b: Bouquet) => fleuri(b) + (b.etat === 'frais' ? 0.6 : 0)
  l.sort((a, b) => note(b) - note(a) || a.mois.length - b.mois.length)
  const out: Bouquet[] = []
  for (const b of l) if (out.length < 5 && !out.some((x) => x.couleur === b.couleur && x.fleurs[0] === b.fleurs[0])) out.push(b)
  for (const b of l) if (out.length < 5 && !out.includes(b)) out.push(b)
  return out
}

bootPage('accueil', ({ month }) => {
  const vedette = flowerById(flowerOfMonth(month))
  const semaine = semaineDe(month)
  const arr = arrivages[month]
  const [f0, f1, f2] = distribution(month)
  return `
<section class="hero" id="hero">
  <div class="hero-in wrap">
    <div class="hero-copy">
      <h1 class="hero-title" aria-label="Saint Germain des Fleurs">Saint Germain<br>des Fleurs</h1>
      <p class="hero-sub">Fleurs locales de saison, cueillies à Plouézec, vendues place Saint-Germain, à Rennes.</p>
      <div class="hero-cta">
        <a class="btn magnetic" href="${href('composer.html')}">Composer votre bouquet</a>
        <a class="btn btn--ghost" href="${href('saisons.html')}">Les fleurs de ${moisNom(month)}</a>
      </div>
    </div>
    <div class="hero-art">
      <div aria-hidden="true" class="hero-scene">${heroScene(month)}</div>
    </div>
  </div>
  ${lisiere(distribution(month))}
  <div class="hero-tag" id="hero-tag"><button type="button" class="etiq" data-fiche="${vedette.id}">${vedette.nom}, la fleur ${deMois(month)}</button></div>
  <div class="petales" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="--x:${50 + ((i * 37) % 48)}%;--d:${i * 1.7}s;--t:${11 + (i % 4) * 2}s;--s:${0.6 + (i % 3) * 0.22};--w:${(i % 2 ? 1 : -1) * (6 + (i % 5) * 3)}vw">${petalSVG(vedette, i + 2)}</i>`).join('')}</div>
</section>

<section class="section ardoise">
  <div class="wrap">
    <div class="section-head"><h2 class="h2" data-split>Arrivé de Plouézec cette semaine</h2><p class="lede" data-reveal>Les seaux de ${moisNom(month)}. Touchez une fleur pour sa fiche : hauteur, tenue en vase, et le geste qui la fait durer.</p></div>
    <ul class="banc" data-reveal="css">${arr.map((x, i) => { const f = flowerById(x.fleur); return `<li style="--i:${i}"><button type="button" data-fiche="${f.id}">${seauSVG(f, i + 3, 2 + x.seaux)}<span class="ard"><strong>${f.nom}</strong><span>${x.etat}</span><span>arrivé ${x.jour}</span></span></button></li>` }).join('')}</ul>
    <p class="hint">Ardoise d’exemple, qui suit le calendrier. Les vrais arrivages se demandent au <a href="${SITE.telHref}">${SITE.tel}</a>.</p>
  </div>
</section>

<section class="section wrap week">
  <div class="section-head"><h2 class="h2" data-split>Cette semaine à la boutique</h2><p class="lede" data-reveal>Des bouquets d’exemple, qui suivent le calendrier de ${moisNom(month)}. Les prix sont indicatifs.</p></div>
  <div class="week-grid">${semaine.map((b) => bouquetCard(b)).join('')}</div>
  <p class="more" data-reveal><a class="btn btn--ghost" href="${href('bouquets.html')}">Voir tout le catalogue</a></p>
</section>

<section class="route-teaser" id="teaser">
  <div class="wrap teaser-in">
    <div class="teaser-copy">
      <h2 class="h2" data-split>De Plouézec à Saint-Germain.</h2>
      <p class="lede" data-reveal>Les fleurs sont cueillies à la ferme, passent par les marchés de Paimpol et des Lices, puis arrivent sur le comptoir de la place Saint-Germain.</p>
      <p data-reveal><a class="btn magnetic" href="${href('route.html')}">Suivre la route</a></p>
    </div>
    <div class="teaser-draw">
      <svg viewBox="0 0 320 640" class="teaser-svg" aria-hidden="true" focusable="false">
        <path id="troad-bg" d="M60 30C60 110 250 130 250 220S70 300 70 380 250 450 250 540 160 600 160 620" class="road-bg"/>
        <path id="troad" d="M60 30C60 110 250 130 250 220S70 300 70 380 250 450 250 540 160 600 160 620" pathLength="1" class="road"/>
        ${routeStops.map((s, i) => `<g class="tstop" data-t="${s.t}" data-i="${i}"><circle r="9" class="stop-dot"/></g>`).join('')}
        <g id="voyageuse"><g>${flowerHead(vedette, 34, 5)}</g></g>
      </svg>
      <ol class="teaser-list">${routeStops.map((s) => `<li class="tstop-l"><strong>${s.lieu}</strong><span>${s.moment}${s.aConfirmer ? ' (à confirmer)' : ''}</span></li>`).join('')}</ol>
    </div>
  </div>
</section>

<section class="section composer-teaser">
  <div class="wrap ct-in">
    <div>
      <h2 class="h2" data-split>Composer à la tige.</h2>
      <p class="lede" data-reveal>Un banc de tiges qui ne montre que les fleurs du mois. Vous les posez dans le papier kraft, et le message de commande est prêt à partir par mail ou par téléphone.</p>
      <p data-reveal><a class="btn magnetic" href="${href('composer.html')}">Essayer le composeur</a></p>
    </div>
    <div class="ct-bq" aria-hidden="true">${bouquetSVG({ seed: 12, tiges: [[f0.id, 5], [f1.id, 3], [f2.id, 3]], wrap: '#C9A27E' })}</div>
  </div>
</section>

<section class="section section--tint"><div class="wrap">${vaseLifeHTML(distribution(month))}</div></section>

<section class="section press">
  <div class="wrap">
    <div class="section-head"><h2 class="h2" data-split>Ce qu’on en dit</h2></div>
    <div class="press-grid">${press.map((p, i) => `<figure class="quote ${i === 0 ? 'quote--lead' : ''}" data-reveal><blockquote>« ${p.texte} »</blockquote><figcaption>${p.source}${p.date ? `, ${p.date}` : ''}</figcaption></figure>`).join('')}</div>
    <p class="hint" data-reveal>Évaluation sur Blooms.fr : ${ratingBlooms.note}/${ratingBlooms.sur} (${ratingBlooms.avis} notes). Source tierce, non confirmée.</p>
  </div>
</section>

<section class="section wrap stats-row">
  <div class="grid g-4">${stats.map((s) => {
    const n = /^\d+/.exec(s.valeur)
    return `<div class="stat" data-reveal><p class="stat-v display"${n ? ` data-count="${n[0]}" data-suffix="${s.valeur.slice(n[0].length)}"` : ''}>${s.valeur}</p><p class="stat-l">${s.etiquette}</p><p class="stat-d">${s.detail}</p></div>`
  }).join('')}</div>
</section>

<section class="marquee-sec" aria-label="Témoignages génériques d’exemple">
  <div class="marquee" tabindex="0">
    <ul class="marquee-track">${[...testimonials, ...testimonials].map((t, i) => `<li${i >= testimonials.length ? ' aria-hidden="true"' : ''}><blockquote>${t.texte}</blockquote><p>${t.auteur}, ${t.contexte.toLowerCase()}</p></li>`).join('')}</ul>
  </div>
  <p class="wrap hint">Témoignages génériques d’exemple. Aucun avis réel n’est reproduit sur cette maquette.</p>
</section>

<section class="section ph-mosaic-sec">
  <div class="wrap">
    <div class="section-head"><h2 class="h2" data-split>Du champ au comptoir.</h2><p class="lede" data-reveal>Le plein champ de Plouézec, les dahlias de fin d’été, les bouquets séchés de l’hiver.</p></div>
    ${photoBand(['boutique-pleine', 'champ-rose', 'dahlias-vase', 'prairie-coteau', 'bouquet-sec-kraft', 'panier-osier', 'dahlia-ouvert', 'pavots-ambre'].map(photoBySlug), 'ph-mosaic')}
    <p data-reveal><a class="link" href="${href('galerie.html')}">Toutes les photos</a></p>
  </div>
</section>

<section class="section wrap jt">
  <div class="section-head"><h2 class="h2" data-split>Dans le journal</h2></div>
  <div class="grid g-3">${[...posts].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map((p) => `<article class="post" data-reveal><figure class="post-thumb">${photoImg(photoBySlug(p.photo))}<figcaption class="ph-label">Photo d’illustration</figcaption></figure><p class="post-meta">${etiquette(p.categorie)} <span>${capitalise(new Date(p.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))}</span></p><h3 class="h3">${p.titre}</h3><p>${p.resume}</p><a class="link" href="${href('journal.html')}">Lire dans le journal</a></article>`).join('')}</div>
</section>

<section class="section wrap visit">
  <div class="visit-grid">
    <div><h2 class="h2" data-split>Passez nous voir.</h2><p class="lede" data-reveal>${SITE.adresse.rue}, ${SITE.adresse.ville}. Derrière l’église Saint-Germain, sur la ligne B du métro.</p><p data-reveal><a class="link" href="${SITE.mapsUrl}" target="_blank" rel="noopener">Ouvrir le plan</a></p></div>
    <table class="hours" data-reveal><caption class="sr">Horaires</caption><tbody>${hours.map((r) => `<tr><th scope="row">${r.jour}</th><td>${r.ouvert ? `${r.debut!.replace(':00', ' h')} à ${r.fin!.replace(':00', ' h')}${r.note ? ' *' : ''}` : 'fermé'}</td></tr>`).join('')}</tbody></table>
  </div>
  <p class="hint" data-reveal>* Dimanche à confirmer. Horaires relevés sur Instagram et Blooms.fr.</p>
</section>
${ctaBand()}`
}, ({ reduced }) => {
  // --- Hero : six fleurs poussent au défilement, la corolle s'ouvre pétale par pétale ---
  const hero = $('#hero')!
  const tag = $('#hero-tag')!
  const title = $('.hero-title')!
  const gv = growStem($<SVGGElement>('.ls--v')!)
  const autour = $$<SVGGElement>('.ls--c').map(growStem)
  const render = (v: number) => {
    gv(v)
    // Les compagnes suivent l'une après l'autre et sont toutes ouvertes à la fin.
    autour.forEach((g, i) => { const d = 0.05 + i * 0.045; g(clamp((v - d) / (0.9 - d))) })
    const t = clamp((v - 0.8) / 0.1)
    tag.style.opacity = String(t)
    tag.style.visibility = t ? 'visible' : 'hidden'
    tag.style.transform = `translateY(${(10 * (1 - t)).toFixed(1)}px) rotate(-3deg)`
    if (v > 0.95) hero.classList.add('is-bloomed')
  }
  if (reduced) {
    render(1)
    gsap.set(title, { visibility: 'visible' })
    hero.classList.add('is-static')
  } else {
    const state = { intro: 0, scroll: 0 }
    const draw = () => render(Math.max(state.intro, state.scroll))
    render(0)
    gsap.to(state, { intro: 0.92, duration: 3.4, ease: 'power2.inOut', delay: 0.35, onUpdate: draw })
    gsap.set(title, { visibility: 'visible' })
    const split = SplitText.create(title, { type: 'chars,words', charsClass: 'hc' })
    // Ordinateur : épinglage long et lettres très dispersées. Tactile : épinglage court, dispersion réduite.
    const mm = gsap.matchMedia()
    mm.add({ desk: '(min-width: 48rem) and (pointer: fine)', touch: 'not all and (min-width: 48rem) and (pointer: fine)' }, (c) => {
      const desk = !!c.conditions?.desk
      const amp = desk ? 1 : 0.45
      gsap.to(state, { scroll: 1, ease: 'none', onUpdate: draw, scrollTrigger: { trigger: '#hero', start: 'top top', end: desk ? '+=60%' : '+=35%', scrub: desk ? 0.7 : 0.4, pin: true, anticipatePin: 1 } })
      gsap.from(split.chars, { y: () => gsap.utils.random(-70, 70) * amp, x: () => gsap.utils.random(-30, 30) * amp, rotation: () => gsap.utils.random(-28, 28) * amp, opacity: 0, duration: desk ? 1.6 : 1.2, ease: 'expo.out', stagger: { each: desk ? 0.03 : 0.022, from: 'random' }, delay: 0.1 })
    })
    gsap.from('.hero-sub, .hero-cta', { y: 24, opacity: 0, duration: 1, delay: 0.9, stagger: 0.12, ease: 'power3.out' })
    // Le vent suit le pointeur : la grande tige se penche un peu, comme quand on passe près d'elle.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      const lean = gsap.quickTo('#lean', 'rotation', { duration: 1.4, ease: 'power3.out' })
      gsap.set('#lean', { svgOrigin: '322 858' })
      let px = 0
      hero.addEventListener('pointermove', (e) => { const dx = e.clientX - px; px = e.clientX; lean(gsap.utils.clamp(-3.2, 3.2, dx * 0.14)) }, { passive: true })
      hero.addEventListener('pointerleave', () => lean(0))
    }
    // Un bourdon vient butiner, reste un instant, repart.
    const bee = $<SVGGElement>('#bee')
    if (bee) {
      const hy = Number($<SVGGElement>('.ls--v')!.dataset.hy)
      const fly = gsap.timeline({ paused: true, repeat: -1, repeatDelay: 7 })
        .set(bee, { x: 720, y: hy + 250, scaleX: -1, opacity: 1 })
        .to(bee, { motionPath: { path: [{ x: 720, y: hy + 250 }, { x: 560, y: hy + 60 }, { x: 610, y: hy - 90 }, { x: 470, y: hy - 40 }, { x: 352, y: hy + 6 }], curviness: 1.6 }, duration: 4.2, ease: 'power1.inOut' })
        .to(bee, { rotation: -10, y: `+=5`, duration: 0.5, ease: 'power2.out' })
        .to(bee, { x: '-=22', rotation: 8, duration: 1.1, ease: 'power1.inOut' }, '+=0.7')
        .to(bee, { rotation: 0, duration: 0.3 }, '+=0.9')
        .to(bee, { motionPath: { path: [{ x: 330, y: hy + 8 }, { x: 190, y: hy - 90 }, { x: 90, y: hy + 40 }, { x: -140, y: hy - 190 }], curviness: 1.5 }, duration: 3.6, ease: 'power1.in' })
      const watch = () => { if (hero.classList.contains('is-bloomed') && !hero.classList.contains('is-offscreen')) { if (fly.paused()) fly.play() } else fly.pause() }
      new MutationObserver(watch).observe(hero, { attributes: true, attributeFilter: ['class'] })
    }
  }

  // --- Teaser de la route : la route se dessine ---
  const road = $<SVGPathElement>('#troad')
  const voy = $<SVGGElement>('#voyageuse')!
  const openVoy = bloomer(voy)
  const stops = $$<SVGGElement>('.tstop')
  if (road) {
    const bgPath = document.querySelector('#troad-bg') as SVGPathElement
    const rl = bgPath.getTotalLength()
    // La fleur du mois fait le trajet : en bouton à Plouézec, ouverte à Rennes.
    const drive = (p: number) => { const q = bgPath.getPointAtLength(rl * p); voy.setAttribute('transform', `translate(${q.x.toFixed(1)} ${q.y.toFixed(1)})rotate(${(p * 220 - 220).toFixed(1)})scale(${(0.62 + p * 0.38).toFixed(3)})`); openVoy(0.12 + p * 0.88) }
    drive(reduced ? 1 : 0)
    stops.forEach((s) => { const p = (document.querySelector('#troad-bg') as SVGPathElement).getPointAtLength(rl * Number(s.dataset.t)); s.setAttribute('transform', `translate(${p.x} ${p.y})`) })
    if (!reduced) {
      road.style.strokeDasharray = '1'
      road.style.strokeDashoffset = '1'
      const items = $$('.tstop-l')
      gsap.set(stops, { scale: 0, transformOrigin: 'center' })
      gsap.set(items, { opacity: 0.25, x: -8 })
      const lit: boolean[] = stops.map(() => false)
      const trip = { p: 0 }
      gsap.to(trip, { p: 1, ease: 'none', onUpdate: () => drive(trip.p), scrollTrigger: { trigger: '.teaser-draw', start: 'top 70%', end: 'bottom 60%', scrub: 0.6 } })
      gsap.to(road, { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: '.teaser-draw', start: 'top 70%', end: 'bottom 60%', scrub: 0.6, onUpdate: (self) => {
        // On ne relance les tweens que lorsqu'une étape change d'état (pas à chaque image de défilement).
        stops.forEach((s, i) => { const on = self.progress >= Number(s.dataset.t) - 0.02; if (lit[i] === on) return; lit[i] = on; gsap.to(s, { scale: on ? 1 : 0, duration: 0.5, ease: 'back.out(2)', overwrite: true }); gsap.to(items[i], { opacity: on ? 1 : 0.25, x: on ? 0 : -8, duration: 0.5, overwrite: true }) })
      } } })
    } else {
      road.style.strokeDasharray = '1'
      road.style.strokeDashoffset = '0'
    }
  }
  // Le bouquet du composeur se remplit tige après tige.
  if (!reduced) gsap.from('.ct-bq .bq-in', { y: -110, rotation: (i: number) => (i % 2 ? 40 : -40), scale: 0.7, opacity: 0, duration: 0.8, stagger: 0.09, ease: 'back.out(1.5)', transformOrigin: '50% 50%', scrollTrigger: { trigger: '.ct-bq', start: 'top 62%', once: true } })
  initVaseLife(reduced)
  ScrollTrigger.refresh()
})
