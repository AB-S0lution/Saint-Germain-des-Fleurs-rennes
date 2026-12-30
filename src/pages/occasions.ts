import { bootPage } from '../core/boot'
import { pageHead, ctaBand, etiquette, orderMailto, photoFrame, bouquetCard, COULEURS } from '../core/ui'
import { syncPins } from '../core/carnet'
import { gsap } from '../core/motion'
import { moisNom } from '../core/season'
import { photoBySlug } from '../data/photos'
import { occasions } from '../data/occasions'
import { bouquets, type Bouquet } from '../data/bouquets'
import { href, euro, $, typo } from '../core/dom'
import { SITE } from '../data/site'
import { MOIS } from '../data/months'

const conf = occasions.filter((o) => o.confirmed)
const demande = occasions.filter((o) => !o.confirmed)

// « Trouver mon bouquet » : trois questions, trois propositions, toujours de saison.
const POUR: [string, string][] = [['anniversaire', 'Un anniversaire'], ['merci', 'Dire merci'], ['naissance', 'Une naissance'], ['invite', 'Arriver chez des amis'], ['maison', 'Chez moi']]
const TONS: [string, string, Bouquet['couleur'][]][] = [['doux', 'Doux', ['rose', 'blanc']], ['franc', 'Franc', ['rouge', 'orange', 'jaune']], ['frais', 'Frais', ['bleu', 'violet', 'vert']], ['tous', 'Peu importe', []]]
const BUDGET: [string, string, number][] = [['25', 'Autour de 20 €', 20], ['35', 'Autour de 35 €', 35], ['60', 'Plus de 45 €', 55]]
const question = (n: string, titre: string, l: string) => `<fieldset class="q"><legend>${titre}</legend><div class="filters">${l}</div></fieldset>`.replace(/NAME/g, n)
const opt = (v: string, l: string, on: boolean, extra = '') => `<label class="chip chip--r"><input type="radio" name="NAME" value="${v}"${on ? ' checked' : ''}>${extra}<span>${l}</span></label>`

bootPage('occasions', ({ month }) => `
${pageHead({ fleur: 'rose-jardin', titre: 'Pour chaque occasion, ce qui est de saison.', lede: 'Fête des mères, anniversaires, naissances, ou juste pour faire du bien : on compose avec ce qui s’ouvre cette semaine.' })}
<section class="section section--tint" id="guide">
  <div class="wrap guide">
    <form class="guide-q" id="guide-q">
      <h2 class="h2" data-split>Trouver mon bouquet</h2>
      ${question('pour', 'C’est pour', POUR.map(([v, l], i) => opt(v, l, !i)).join(''))}
      ${question('ton', 'Dans quel ton', TONS.map(([v, l, c]) => opt(v, l, v === 'tous', c.length ? `<i class="pts">${c.map((k) => `<b style="background:${COULEURS[k]}"></b>`).join('')}</i>` : '')).join(''))}
      ${question('budget', 'Budget', BUDGET.map(([v, l], i) => opt(v, l, i === 1)).join(''))}
      <p class="hint" id="guide-t" aria-live="polite"></p>
    </form>
    <div><div class="guide-r" id="guide-r"></div><p class="hint">Propositions tirées du catalogue d’exemple de ${moisNom(month)}, prix indicatifs.</p></div>
  </div>
</section>
<section class="section wrap">
  <div class="occ-list">
    ${conf.map((o) => `<article class="occ" data-reveal>
      <div class="occ-main">
        <h2 class="h2">${o.titre}</h2>
        <p class="occ-acc">${o.accroche}</p>
        <p>${o.texte}</p>
        ${o.moisFort.length && o.moisFort.length < 12 ? `<p class="hint">Moment fort : ${o.moisFort.map((m) => MOIS[m - 1]).join(', ')}.</p>` : ''}
      </div>
      <div class="occ-side">${photoFrame(photoBySlug(o.photo), 'occ-photo')}
      <ul class="occ-sug" aria-label="Idées de bouquets">${o.suggestions.map((id) => bouquets.find((b) => b.id === id)).filter(Boolean).map((b) => `<li><button type="button" class="lnk" data-bouquet="${b!.id}">${b!.nom}</button><span class="price">dès ${euro(b!.prix)}</span></li>`).join('')}</ul></div>
    </article>`).join('')}
  </div>
</section>
<section class="section section--tint">
  <div class="wrap">
    <div class="section-head"><h2 class="h2" data-split>Sur demande</h2><p class="lede">Ces demandes ne sont pas confirmées comme prestations de la boutique. Le plus simple est de nous en parler.</p></div>
    <div class="grid g-3">
      ${demande.map((o) => `<article class="place" data-reveal>${photoFrame(photoBySlug(o.photo), 'place-photo')}${etiquette('sur demande')}<h3 class="h3">${o.titre}</h3><p>${o.texte}</p><a class="link" href="${orderMailto(`Demande : ${o.titre}`, `Bonjour,\n\nJe vous contacte au sujet de : ${o.titre}.\n\n`)}">Écrire à la boutique</a> <span class="hint">ou appeler le <a href="${SITE.telHref}">${SITE.tel}</a></span></article>`).join('')}
    </div>
  </div>
</section>
<section class="section wrap prose"><p data-reveal>Pour voir les bouquets de saison, rendez-vous dans le <a class="link" href="${href('bouquets.html')}">catalogue</a>, ou composez le vôtre.</p></section>
${ctaBand()}
`, ({ month, reduced }) => {
  const form = $<HTMLFormElement>('#guide-q')!, out = $('#guide-r')!
  const go = (anim = true) => {
    const d = new FormData(form)
    const pour = String(d.get('pour')), ton = TONS.find((t) => t[0] === d.get('ton'))![2], cible = BUDGET.find((b) => b[0] === d.get('budget'))![2]
    const note = (b: Bouquet) => (b.occasions.includes(pour as Bouquet['occasions'][number]) ? 4 : 0) + (!ton.length ? 0 : ton.includes(b.couleur) ? 4 : 0) - Math.abs(b.prix - cible) / 6
    const l = bouquets.filter((b) => b.mois.includes(month)).sort((a, b) => note(b) - note(a)).slice(0, 3)
    out.innerHTML = typo(l.map((b) => bouquetCard(b).replace(' data-reveal', '')).join(''))
    out.querySelectorAll('.card').forEach((c) => c.classList.add('is-in'))
    syncPins(out)
    const exact = l.filter((b) => b.occasions.includes(pour as Bouquet['occasions'][number]) && (!ton.length || ton.includes(b.couleur))).length
    $('#guide-t')!.textContent = exact === 3 ? 'Trois bouquets correspondent.' : exact ? 'Le premier correspond ; les autres s’en approchent.' : 'Rien d’exact ce mois-ci : voici ce qui s’en approche le plus.'
    if (anim && !reduced) gsap.from(out.children, { y: 40, rotation: (i: number) => (i - 1) * 3, opacity: 0, duration: 0.6, stagger: 0.07, ease: 'power3.out' })
  }
  form.addEventListener('change', () => go())
  form.addEventListener('submit', (e) => e.preventDefault())
  go(false)
})
