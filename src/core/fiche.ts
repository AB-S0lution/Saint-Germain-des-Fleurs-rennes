// Fiche d'une fleur, façon planche d'herbier. S'ouvre depuis tout élément [data-fiche="id"].
import { flowers, flowerById } from '../data/flowers'
import { fiches, PARFUM } from '../data/fiches'
import { bouquets } from '../data/bouquets'
import { composerStems } from '../data/composerStems'
import { MOIS } from '../data/months'
import { plateImg, stemImg } from './art'
import { href, typo } from './dom'
import { currentMonth, saisonOf, SAISON_TOKENS } from './season'
import { openDialog, closeBtn } from './dialog'

let dlg: HTMLDialogElement | null = null

function html(id: string): string {
  const f = flowerById(id), x = fiches[id], m = currentMonth()
  const ici = f.mois.includes(m)
  const dansBouquets = bouquets.filter((b) => b.fleurs.includes(id)).slice(0, 3)
  const compose = ici && composerStems.some((s) => s.fleur === id)
  return typo(`${closeBtn}<div class="fiche">
  <div class="fiche-art" style="--saison:${SAISON_TOKENS[saisonOf(f.mois[0])][0]}">${plateImg(f, 3, '', `Planche dessinée : ${f.nom}`)}<p class="fiche-latin">${x.latin}</p></div>
  <div class="fiche-txt">
    <h2 class="h2" id="fiche-t" tabindex="-1">${f.nom}</h2>
    <p>${f.note}</p>
    <ol class="fiche-mois" aria-label="Mois de floraison">${MOIS.map((n, i) => `<li class="${f.mois.includes(i + 1) ? 'on' : ''}${i + 1 === m ? ' now' : ''}"><span aria-hidden="true">${n[0].toUpperCase()}</span><span class="sr">${n}${f.mois.includes(i + 1) ? ', de saison' : ''}</span></li>`).join('')}</ol>
    <dl class="fiche-dl">
      <div><dt>Hauteur</dt><dd>${x.hauteur}</dd></div>
      <div><dt>En vase</dt><dd>${f.vase}</dd></div>
      <div><dt>Parfum</dt><dd>${PARFUM[x.parfum]}</dd></div>
      <div><dt>Elle dit</dt><dd>${x.langage}</dd></div>
    </dl>
    <p class="fiche-geste"><strong>Le bon geste.</strong> ${x.geste}</p>
    <div class="fiche-amies"><h3>Va bien avec</h3><ul>${x.amies.map((a) => `<li><button type="button" data-fiche="${a}">${stemImg(flowerById(a), 2)}<span>${flowerById(a).nom}</span></button></li>`).join('')}</ul></div>
    ${dansBouquets.length ? `<p class="hint">Dans les bouquets d’exemple : ${dansBouquets.map((b) => `<a href="${href(`bouquets.html#${b.id}`)}">${b.nom}</a>`).join(', ')}.</p>` : ''}
    <div class="dlg-actions">${compose ? `<a class="btn" href="${href(`composer.html?b=${id}.3`)}">En mettre trois dans un bouquet</a>` : ''}<button class="btn btn--ghost" type="button" data-fiche-next="${id}">Fleur suivante</button></div>
    <p class="hint">Fiche d’exemple. ${f.citee ? 'Fleur citée par la presse comme cultivée à la ferme.' : 'Culture à la ferme à confirmer.'}</p>
  </div></div>`)
}

export function openFiche(id: string): void {
  if (!dlg) {
    dlg = document.createElement('dialog')
    dlg.className = 'dlg-fiche'
    dlg.setAttribute('aria-labelledby', 'fiche-t')
    document.body.append(dlg)
  }
  dlg.innerHTML = html(id)
  const was = dlg.open
  openDialog(dlg)
  if (was) dlg.querySelector<HTMLElement>('#fiche-t')?.focus({ preventScroll: true })
}

export function initFiches(): void {
  document.addEventListener('click', (e) => {
    const t = e.target as Element
    const b = t.closest<HTMLElement>('[data-fiche]')
    if (b) { openFiche(b.dataset.fiche!); return }
    const n = t.closest<HTMLElement>('[data-fiche-next]')
    if (n) { const i = flowers.findIndex((f) => f.id === n.dataset.ficheNext); openFiche(flowers[(i + 1) % flowers.length].id) }
  })
}
