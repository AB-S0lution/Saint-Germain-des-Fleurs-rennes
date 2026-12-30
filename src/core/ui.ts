// Fragments HTML réutilisés par plusieurs pages.
import { bouquetSVG, wreathSVG, svgImg, plateImg, heartSVG } from './art'
import { esc, euro, href } from './dom'
import { SITE } from '../data/site'
import { MOIS_COURTS } from '../data/months'
import type { Bouquet } from '../data/bouquets'
import type { Dried } from '../data/dried'
import { flowerById, type Couleur } from '../data/flowers'
import { fiches } from '../data/fiches'
import { flowerOfMonth, currentMonth } from './season'
import { photoImg, type Photo } from '../data/photos'

/** Bandeau de photos d'illustration (Unsplash), révélé au défilement.
 *  Sur téléphone, les bandeaux `--hero` et `--slim` deviennent un carrousel à balayer (scroll-snap). */
export function photoBand(list: Photo[], cls = ''): string {
  const swipe = /ph-band--(hero|slim)/.test(cls)
  return `<div class="ph-band ${cls}"${swipe ? ' tabindex="0" role="region" aria-label="Photos d’illustration, à faire défiler"' : ''}>${list.map((ph) => `<figure class="ph" data-reveal="clip">${photoImg(ph)}</figure>`).join('')}</div>
<p class="ph-note">Photos d’illustration (Unsplash), pas des photos de la boutique.${swipe ? '<span class="swipe-hint" aria-hidden="true"> Balayez pour voir la suite.</span>' : ''}</p>`
}

/** Une photo d'illustration encadrée, avec son étiquette « Photo d'illustration ». */
export function photoFrame(ph: Photo, cls = ''): string {
  return `<figure class="ph-frame ${cls}">${photoImg(ph)}<figcaption class="ph-label">Photo d’illustration</figcaption></figure>`
}

/** En-tête de page : le titre, et une planche d'herbier qui pousse à côté. Toucher la planche ouvre la fiche de la fleur. */
export function pageHead(o: { titre: string; lede: string; fleur?: string }): string {
  const f = flowerById(o.fleur ?? flowerOfMonth(currentMonth()))
  return `<section class="page-head wrap">
  <div class="page-head-txt">
    <h1 class="display" data-split>${o.titre}</h1>
    <p class="lede" data-reveal>${o.lede}</p>
  </div>
  <button class="planche" type="button" data-fiche="${f.id}" aria-label="Fiche de la fleur : ${f.nom}"><span class="planche-img" data-reveal="clip">${plateImg(f, 3)}</span><span class="planche-nom">${f.nom}<i>${fiches[f.id].latin}</i></span></button>
</section>`
}

export function etiquette(texte: string, cls = ''): string {
  return `<span class="etiq ${cls}">${texte}</span>`
}

export const COULEURS: Record<Couleur, string> = { blanc: '#F3F1E6', rose: '#D88A9A', rouge: '#B5362E', orange: '#E8703A', jaune: '#F1C21F', bleu: '#6C7FB0', violet: '#8A6AAE', vert: '#5E6F4E' }
/** Fond de carte : la couleur dominante du bouquet, très diluée. */
export const teinte = (b: Bouquet): string => COULEURS[b.couleur]

const TIGES = { S: [4, 2, 1, 1], M: [5, 3, 2, 2], L: [7, 4, 3, 2] }
const PAPIER = ['#C9A27E', '#C9A27E', '#E3D7C0', '#C9A27E', '#A9B39A', '#D0AFA6']
export function bouquetArt(b: Bouquet): string {
  const h = [...b.id].reduce((a, c) => a + c.charCodeAt(0), 0)
  return bouquetSVG({ seed: b.id.length * 7 + b.prix, tiges: b.fleurs.slice(0, 4).map((id, i) => [id, TIGES[b.taille][i]] as [string, number]), wrap: b.etat === 'sec' ? '#B89B7A' : PAPIER[(h * 5 + b.prix) % PAPIER.length] })
}
export const bouquetImg = (b: Bouquet): string => svgImg(() => bouquetArt(b), 'bq-svg', '', `b-${b.id}`)

export const pinBtn = (ref: string, nom: string): string =>
  `<button class="pin" type="button" data-pin="${ref}" aria-pressed="false" aria-label="Garder ${esc(nom)} dans le carnet">${heartSVG}</button>`

export function bouquetCard(b: Bouquet, enSaison = true, mois = ''): string {
  return `<article class="card bq-card${enSaison ? '' : ' is-off'}" data-reveal>
  <button class="card-hit" type="button" data-bouquet="${b.id}" aria-label="Voir le détail : ${esc(b.nom)}"></button>
  <div class="card-art" style="--t:${teinte(b)}">${bouquetImg(b)}</div>
  ${pinBtn(`b:${b.id}`, b.nom)}
  <div class="card-body">
    <h3 class="card-title">${b.nom}</h3>
    <p class="card-meta">${b.fleurs.slice(0, 3).map((f) => flowerById(f).nom.toLowerCase()).join(', ')}</p>
    <p class="card-foot"><span class="price">dès ${euro(b.prix)} <small>indicatif</small></span>${etiquette(enSaison ? (b.etat === 'sec' ? 'séché' : 'de saison') : `revient en ${mois}`)}</p>
  </div>
</article>`
}

export const driedImg = (d: Dried, i: number): string =>
  svgImg(() => (d.type === 'couronne' ? wreathSVG(d.fleurs, i + 2, d.teinte) : bouquetSVG({ seed: i + 40, tiges: d.fleurs.map((f) => [f, 4] as [string, number]), wrap: '#B89B7A' })), d.type === 'couronne' ? 'wreath-svg' : 'bq-svg', '', `d-${d.id}`)

export function driedCard(d: Dried, i: number): string {
  return `<article class="card" data-reveal>
  <div class="card-art ${d.type === 'couronne' ? 'is-round' : ''}" style="--t:${d.teinte}">${driedImg(d, i)}</div>
  ${pinBtn(`d:${d.id}`, d.nom)}
  <div class="card-body">
    <h3 class="card-title">${d.nom}</h3>
    <p class="card-meta">${d.desc}</p>
    <p class="card-foot"><span class="price">dès ${euro(d.prix)} <small>indicatif</small></span>${etiquette(d.diametre ?? d.type)}</p>
  </div>
</article>`
}

/** Barre de 12 cases : les mois où une fleur est de saison. */
export function monthBar(mois: number[], current: number): string {
  return `<ol class="mbar" aria-label="Mois de disponibilité">${MOIS_COURTS.map((m, i) => `<li class="${mois.includes(i + 1) ? 'on' : ''}${i + 1 === current ? ' now' : ''}"><span class="sr">${m}</span></li>`).join('')}</ol>`
}

export function orderMailto(subject: string, body: string): string {
  return `mailto:${SITE.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

export function ctaBand(titre = 'Un bouquet, ça se commande en deux minutes.'): string {
  return `<section class="cta-band"><div class="wrap cta-in">
  <h2 class="h2" data-split>${titre}</h2>
  <div class="cta-actions" data-reveal>
    <a class="btn magnetic" href="${href('composer.html')}">Composer votre bouquet</a>
    <a class="btn btn--ghost" href="${SITE.telHref}">Appeler ${SITE.tel}</a>
  </div>
</div></section>`
}

export function sampleNote(txt = 'Catalogue et prix d’exemple, à remplacer par ceux de la boutique.'): string {
  return `<p class="sample-note" role="note">${txt}</p>`
}

export function mapsLink(label = 'Voir le plan'): string {
  return `<a class="link" href="${SITE.mapsUrl}" target="_blank" rel="noopener">${label}</a>`
}
