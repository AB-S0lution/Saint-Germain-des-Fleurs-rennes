import { bootPage } from '../core/boot'
import { pageHead, ctaBand, bouquetCard, sampleNote, photoBand, COULEURS } from '../core/ui'
import { openBouquet } from '../core/bouquetDialog'
import { syncPins } from '../core/carnet'
import { photosByTheme } from '../data/photos'
import { bouquets, type Bouquet } from '../data/bouquets'
import { flowerById, type Couleur } from '../data/flowers'
import { MOIS, prochainMois } from '../data/months'
import { $, $$, typo } from '../core/dom'
import { gsap } from '../core/motion'
import { moisNom } from '../core/season'

const OCC: [string, string][] = [['tous', 'Toutes occasions'], ['anniversaire', 'Anniversaire'], ['fete-des-meres', 'Fête des mères'], ['naissance', 'Naissance'], ['merci', 'Merci'], ['maison', 'Pour la maison'], ['invite', 'Invitation']]
const PRIX: [string, string, number, number][] = [['tous', 'Tous les prix', 0, 999], ['p1', 'Moins de 20 €', 0, 19.99], ['p2', '20 à 30 €', 20, 30], ['p3', '30 à 45 €', 30.01, 45], ['p4', 'Plus de 45 €', 45.01, 999]]

bootPage('bouquets', ({ month }) => `
${pageHead({ titre: `Ce qui est de saison en ${moisNom(month)}.`, lede: 'Un catalogue d’exemple : les bouquets changent chaque semaine, selon ce qui s’ouvre. Filtrez par couleur, occasion ou budget.' })}
<section class="section wrap">
  ${sampleNote('Catalogue, noms et prix indicatifs : exemples. Les prix réels sont à demander à la boutique.')}
  ${photoBand(photosByTheme('bouquet').slice(0, 4), 'ph-band--quad')}
  <div class="cat-tools">
    <div class="field"><label for="q">Rechercher</label><input id="q" type="search" placeholder="Dahlia, pivoine, Port-Lazo…" autocomplete="off"></div>
    <div class="field"><label for="occ">Occasion</label><select id="occ">${OCC.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
    <div class="field"><label for="etat">Frais ou séché</label><select id="etat"><option value="tous">Frais et séchés</option><option value="frais">Frais</option><option value="sec">Séchés</option></select></div>
    <div class="field"><label for="prix">Prix indicatif</label><select id="prix">${PRIX.map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>
  </div>
  <div class="filters" role="group" aria-label="Filtres de couleur et de saison">
    <button class="chip" type="button" id="saison" aria-pressed="true">De saison en ${moisNom(month)}</button>
    ${(Object.keys(COULEURS) as Couleur[]).map((c) => `<button class="chip chip--c" type="button" data-c="${c}" aria-pressed="false"><i style="background:${COULEURS[c]}"></i>${c}</button>`).join('')}
  </div>
  <p class="count" id="count" aria-live="polite"></p>
  <div class="grid g-3" id="grid"></div>
  <p class="empty" id="vide" hidden>Rien ne correspond à ces filtres. Retirez une couleur, ou décochez « de saison » pour voir toute l’année.</p>
</section>
${ctaBand('Rien ne vous parle ? Composez votre propre bouquet.')}
`, ({ month, reduced }) => {
  const st = { q: '', occ: 'tous', etat: 'tous', prix: 'tous', saison: true, couleurs: new Set<Couleur>() }
  const grid = $('#grid')!
  const apply = () => {
    const [, , lo, hi] = PRIX.find((p) => p[0] === st.prix)!
    const list = bouquets.filter((b) => {
      if (st.saison && !b.mois.includes(month)) return false
      if (st.couleurs.size && !st.couleurs.has(b.couleur)) return false
      if (st.occ !== 'tous' && !b.occasions.includes(st.occ as Bouquet['occasions'][number])) return false
      if (st.etat !== 'tous' && b.etat !== st.etat) return false
      if (b.prix < lo || b.prix > hi) return false
      if (st.q) {
        const hay = `${b.nom} ${b.desc} ${b.fleurs.map((f) => flowerById(f).nom).join(' ')}`.toLowerCase()
        if (!hay.includes(st.q)) return false
      }
      return true
    })
    grid.innerHTML = typo(list.map((b) => bouquetCard(b, b.mois.includes(month), MOIS[prochainMois(b.mois, month) - 1])).join(''))
    $('#vide')!.hidden = list.length > 0
    $('#count')!.textContent = `${list.length} ${list.length > 1 ? 'créations' : 'création'}`
    syncPins(grid)
    // Les cartes filtrées s'animent ici : on retire data-reveal pour que la règle CSS
    // `.js-motion [data-reveal]` (opacité 0) ne les masque pas de nouveau après le clearProps.
    $$('[data-reveal]', grid).forEach((e) => { e.removeAttribute('data-reveal'); e.classList.add('is-in') })
    // Seules les cartes à l'écran s'animent : animer les seize dessins d'un coup sature les téléphones.
    const onScreen = Array.from(grid.children).filter((c) => c.getBoundingClientRect().top < window.innerHeight)
    if (!reduced && onScreen.length) gsap.fromTo(onScreen, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.7, stagger: 0.04, ease: 'power3.out', clearProps: 'opacity,transform' })
  }
  $<HTMLInputElement>('#q')!.addEventListener('input', (e) => { st.q = (e.target as HTMLInputElement).value.trim().toLowerCase(); apply() })
  $<HTMLSelectElement>('#occ')!.addEventListener('change', (e) => { st.occ = (e.target as HTMLSelectElement).value; apply() })
  $<HTMLSelectElement>('#etat')!.addEventListener('change', (e) => { st.etat = (e.target as HTMLSelectElement).value; apply() })
  $<HTMLSelectElement>('#prix')!.addEventListener('change', (e) => { st.prix = (e.target as HTMLSelectElement).value; apply() })
  const sb = $('#saison')!
  sb.addEventListener('click', () => { st.saison = !st.saison; sb.setAttribute('aria-pressed', String(st.saison)); apply() })
  $$('[data-c]').forEach((c) => c.addEventListener('click', () => {
    const k = c.dataset.c as Couleur
    if (st.couleurs.has(k)) st.couleurs.delete(k); else st.couleurs.add(k)
    c.setAttribute('aria-pressed', String(st.couleurs.has(k)))
    apply()
  }))

  apply()
  // Lien direct vers un bouquet (carnet, fiches) : bouquets.html#id
  const ouvrir = () => { const id = decodeURIComponent(location.hash.slice(1)); if (id) openBouquet(id) }
  ouvrir()
  window.addEventListener('hashchange', ouvrir)
})
