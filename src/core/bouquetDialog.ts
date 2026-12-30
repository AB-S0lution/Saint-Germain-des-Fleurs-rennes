// Détail d'un bouquet du catalogue. S'ouvre depuis tout élément [data-bouquet="id"], sur toutes les pages.
import { bouquets } from '../data/bouquets'
import { flowerById } from '../data/flowers'
import { MOIS, prochainMois } from '../data/months'
import { SITE } from '../data/site'
import { stemImg } from './art'
import { $$, euro, href, prefersReducedMotion, typo } from './dom'
import { currentMonth } from './season'
import { bouquetArt, etiquette, monthBar, orderMailto, pinBtn, teinte } from './ui'
import { openDialog, closeBtn } from './dialog'
import { syncPins } from './carnet'
import { gsap } from './motion'

let dlg: HTMLDialogElement | null = null

export function openBouquet(id: string): void {
  const b = bouquets.find((x) => x.id === id)
  if (!b) return
  if (!dlg) {
    dlg = document.createElement('dialog')
    dlg.className = 'dlg-bq'
    dlg.setAttribute('aria-labelledby', 'dlg-t')
    document.body.append(dlg)
  }
  const m = currentMonth()
  const fl = b.fleurs.map(flowerById)
  const ici = b.mois.includes(m)
  dlg.innerHTML = typo(`${closeBtn}<div class="dlg-in"><div class="dlg-art" style="--t:${teinte(b)}">${bouquetArt(b)}</div><div class="dlg-body">
    <h2 class="h2" id="dlg-t">${b.nom}</h2>
    <p>${b.desc}</p>
    <p class="dlg-etiq">${etiquette(b.etat === 'sec' ? 'séché' : ici ? 'de saison' : `revient en ${MOIS[prochainMois(b.mois, m) - 1]}`)} ${etiquette(`taille ${b.taille}`)}</p>
    <ul class="dlg-fleurs">${fl.map((f) => `<li><button type="button" data-fiche="${f.id}">${stemImg(f, 2)}<span>${f.nom}</span>${monthBar(f.mois, m)}</button></li>`).join('')}</ul>
    <p class="price">dès ${euro(b.prix)} <small>prix d’exemple</small></p>
    <div class="dlg-actions">
      <a class="btn" href="${orderMailto(`Commande : ${b.nom}`, `Bonjour,\n\nJe souhaiterais commander le bouquet « ${b.nom} » (${fl.map((f) => f.nom.toLowerCase()).join(', ')}).\n\nRetrait souhaité le : \nMerci !`)}">Commander par mail</a>
      <a class="btn btn--ghost" href="${SITE.telHref}">Appeler</a>
      ${pinBtn(`b:${b.id}`, b.nom)}
    </div>
    <p class="hint">Envie d’en changer la recette ? <a href="${href('composer.html')}">Composez le vôtre à la tige.</a></p>
  </div></div>`)
  syncPins(dlg)
  openDialog(dlg)
  if (!prefersReducedMotion()) {
    gsap.from($$('.bq-in', dlg), { scale: 0.55, y: 26, opacity: 0, duration: 0.8, ease: 'back.out(1.6)', stagger: { amount: 0.35, from: 'center' }, transformOrigin: '50% 50%', delay: 0.08 })
  }
}

export function initBouquetDialog(): void {
  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-bouquet]')
    if (b) openBouquet(b.dataset.bouquet!)
  })
}
