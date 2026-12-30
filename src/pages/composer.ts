import { bootPage } from '../core/boot'
import { pageHead, ctaBand, orderMailto, photoBand } from '../core/ui'
import { photoBySlug } from '../data/photos'
import { composerStems } from '../data/composerStems'
import { recettes, petitsMots, PAPIERS, LIENS } from '../data/recettes'
import { flowerById } from '../data/flowers'
import { MOIS, prochainMois } from '../data/months'
import { bouquetSVG, stemImg } from '../core/art'
import { SPRIG } from '../core/botany'
import { $, $$, euro, typo, href } from '../core/dom'
import { SITE } from '../data/site'
import { gsap } from '../core/motion'
import { moisNom, deMois } from '../core/season'

const MAX_TOTAL = 40
const MAX_PER = 12
const MOT_MAX = 140

const prixDe = new Map(composerStems.map((s) => [s.fleur, s.prix]))
const conseilDe = new Map(composerStems.map((s) => [s.fleur, s.conseil]))

const stemBtn = (id: string, i: number, month: number): string => {
  const f = flowerById(id), ok = f.mois.includes(month)
  const retour = MOIS[prochainMois(f.mois, month) - 1]
  return `<li><button type="button" class="stem${ok ? '' : ' is-off'}" data-id="${id}" ${ok ? '' : 'aria-disabled="true"'} aria-label="${ok ? `Ajouter ${f.nom}, ${euro(prixDe.get(id)!)} la tige` : `${f.nom} : hors saison, revient en ${retour}`}">
    <span class="stem-art">${stemImg(f, (i % 3) + 1)}</span>
    <span class="stem-lab"><span class="stem-n">${f.nom}</span><span class="stem-p">${ok ? euro(prixDe.get(id)!) : `en ${retour}`}</span></span>
    <span class="stem-q" aria-hidden="true"></span>
  </button></li>`
}

const swatches = (name: string, l: readonly { id: string; nom: string; c: string }[]): string =>
  `<div class="swatches" role="radiogroup" aria-label="${name === 'papier' ? 'Papier' : 'Lien'}">${l.map((p, i) => `<label title="${p.nom}"><input type="radio" name="${name}" value="${p.id}"${i ? '' : ' checked'}><i style="--c:${p.c}"></i><span class="sr">${p.nom}</span></label>`).join('')}</div>`

bootPage('composer', ({ month }) => {
  const ids = composerStems.map((s) => s.fleur)
  const dispo = ids.filter((id) => flowerById(id).mois.includes(month))
  const off = ids.filter((id) => !dispo.includes(id))
  const rec = recettes.filter((r) => r.tiges.every(([id]) => dispo.includes(id)))
  return `
${pageHead({ titre: `Votre bouquet ${deMois(month)}.`, lede: `${dispo.length} fleurs et feuillages de saison sur le banc. Posez-les une à une dans le papier, ajoutez un mot, et la commande part par mail.` })}
<section class="wrap composer-sec">
  <div class="composer">
    <div class="bench-wrap">
      <div class="recettes">
        <h2 class="h3">Partir d’une recette</h2>
        <div class="rec-list">${rec.map((r) => `<button type="button" class="rec" data-rec="${r.id}"><span class="rec-art" aria-hidden="true">${r.tiges.slice(0, 3).map(([id], i) => stemImg(flowerById(id), i + 1)).join('')}</span><span><strong>${r.nom}</strong><small>${r.idee}</small></span></button>`).join('')}<button type="button" class="rec rec--auto" id="auto"><span><strong>Surprenez-moi</strong><small>Un assortiment au hasard, jamais hors saison</small></span></button></div>
      </div>
      <h2 class="h3" id="banc-t">Le banc ${deMois(month)}</h2>
      <p class="bench-help" id="help">Touchez une tige pour l’ajouter.<span class="only-fine"> À la souris, vous pouvez aussi la glisser jusqu’au papier.</span></p>
      <ul class="bench" id="bench" aria-describedby="help">${dispo.map((id, i) => stemBtn(id, i, month)).join('')}</ul>
      <details class="bench-off"><summary>Hors saison : ${off.length} fleurs qui reviendront</summary><ul class="bench">${off.map((id, i) => stemBtn(id, i, month)).join('')}</ul></details>
    </div>
    <aside class="wrapzone" aria-label="Votre bouquet">
      <div class="drop" id="drop">
        <div id="preview" class="preview"></div>
        <p class="drop-empty" id="drop-empty">Le papier attend vos fleurs.</p>
        <p class="carte" id="carte" hidden></p>
        <div class="drop-tools"><button type="button" class="tool" id="reset" disabled>Vider</button><button type="button" class="tool" id="undo" disabled>Annuler</button></div>
      </div>
      <div class="sel">
        <p class="sel-total" id="sel-total" aria-live="polite"></p>
        <ul class="sel-list" id="sel-list"></ul>
        <div class="sel-opts">
          <div><span class="label">Papier</span>${swatches('papier', PAPIERS)}</div>
          <div><span class="label">Lien</span>${swatches('lien', LIENS)}</div>
        </div>
        <div class="field"><label for="mot">Un mot sur la carte</label><textarea id="mot" maxlength="${MOT_MAX}" rows="2" placeholder="Facultatif, ${MOT_MAX} caractères"></textarea>
          <div class="mots">${petitsMots.map((m, i) => `<button type="button" class="chip" data-mot="${i}">${m.split(/[.,]/)[0]}</button>`).join('')}</div></div>
        <div class="sel-actions">
          <a class="btn" id="send" href="#" aria-disabled="true">Envoyer par mail</a>
          <a class="btn btn--ghost" href="${SITE.telHref}">Appeler</a>
        </div>
        <div class="sel-more"><button type="button" class="link" id="copy">Copier le message</button><button type="button" class="link" id="share">Copier le lien du bouquet</button><button type="button" class="link" id="png">Télécharger l’image</button></div>
        <p class="hint" id="copied" role="status"></p>
        <p class="hint">Prix d’exemple, sans valeur de devis : la boutique vous donnera le vrai. Pour composer un autre mois, choisissez-le dans <a href="${href('saisons.html')}">Fleurs de saison</a>.</p>
      </div>
    </aside>
  </div>
</section>
<section class="section wrap">
  <div class="section-head"><h2 class="h2" data-split>Ce qui finit dans le papier kraft</h2><p class="lede" data-reveal>Des tiges de saison, montées en bouquet rond ou champêtre, liées au raphia.</p></div>
  ${photoBand(['boutique-pleine', 'etagere-bouquet', 'dahlias-vase'].map(photoBySlug), 'ph-band--hero')}
</section>
${ctaBand('Pas envie de composer ? On le fait pour vous.')}
`
}, ({ month, reduced }) => {
  // État : les tiges dans l'ordre où elles sont posées. L'ordre fixe leur place dans le bouquet.
  let tiges: string[] = []
  let papier: string = PAPIERS[0].id, lien: string = LIENS[0].id, mot = ''
  const passe: string[][] = []
  const preview = $('#preview')!
  const dispo = composerStems.map((s) => s.fleur).filter((id) => flowerById(id).mois.includes(month))

  const compte = () => { const m = new Map<string, number>(); tiges.forEach((t) => m.set(t, (m.get(t) ?? 0) + 1)); return m }
  const total = () => tiges.reduce((a, id) => a + prixDe.get(id)!, 0)
  const svg = () => bouquetSVG({ seed: 5, tiges: tiges.map((id) => [id, 1] as [string, number]), wrap: PAPIERS.find((p) => p.id === papier)!.c, lien: LIENS.find((p) => p.id === lien)!.c })

  const message = () => ['Bonjour,', '', 'Je souhaiterais un bouquet avec :', ...[...compte()].map(([id, n]) => `- ${n} × ${flowerById(id).nom.toLowerCase()}`), '',
    `Papier ${PAPIERS.find((p) => p.id === papier)!.nom.toLowerCase()}, lien ${LIENS.find((p) => p.id === lien)!.nom.toLowerCase()}.`,
    ...(mot ? ['', `Sur la carte : « ${mot} »`] : []), '', `(Composé avec les tiges de saison de ${moisNom(month)}.)`, 'Retrait souhaité le : ', 'Mon prénom : ', '', 'Merci !'].join('\n')

  /** Lien partageable : les tiges, le papier et le mois. Le mot n'y figure pas. */
  const url = () => {
    const runs: [string, number][] = []
    tiges.forEach((t) => { const l = runs[runs.length - 1]; if (l && l[0] === t) l[1]++; else runs.push([t, 1]) })
    const q = new URLSearchParams({ b: runs.map(([t, n]) => `${t}.${n}`).join('_'), p: papier, l: lien, mois: String(month) })
    return `${location.origin}${location.pathname}?${q}`
  }

  type Pos = Map<string, [number, number]>
  const places = (): Pos => new Map($$<SVGGElement>('.bq-head', preview).map((h) => [h.dataset.key!, [Number(h.dataset.x), Number(h.dataset.y)]]))

  const render = (anim = true) => {
    const n = tiges.length
    const avant = places()
    preview.innerHTML = n ? svg() : ''
    $('#drop-empty')!.hidden = n > 0
    if (anim && !reduced && n) {
      // Les têtes déjà posées glissent vers leur nouvelle place ; la nouvelle tombe dans le bouquet et le fait bouger.
      let neuves = 0
      $$<SVGGElement>('.bq-head', preview).forEach((h) => {
        const was = avant.get(h.dataset.key!), inner = h.firstElementChild!
        if (was) gsap.from(inner, { x: was[0] - Number(h.dataset.x), y: was[1] - Number(h.dataset.y), duration: 0.9, ease: 'elastic.out(1, 0.7)' })
        else gsap.from(inner, { y: -120, x: gsap.utils.random(-30, 30), rotation: gsap.utils.random(-50, 50), scale: 0.7, opacity: 0, duration: 0.75, delay: neuves++ * 0.05, ease: 'back.out(1.5)', transformOrigin: '50% 50%' })
      })
      if (neuves) gsap.fromTo('.bq-tie', { scaleX: 0.9, scaleY: 1.1 }, { scaleX: 1, scaleY: 1, duration: 0.8, ease: 'elastic.out(1, 0.45)', transformOrigin: '50% 30%' })
    }
    const c = compte()
    $$('.stem').forEach((b) => {
      const q = c.get(b.dataset.id!) ?? 0
      b.classList.toggle('is-picked', q > 0)
      $('.stem-q', b)!.textContent = q ? String(q) : ''
    })
    $('#sel-list')!.innerHTML = typo([...c].map(([id, q]) => {
      const f = flowerById(id)
      return `<li><span class="sel-ico" aria-hidden="true">${stemImg(f, 1)}</span><span>${f.nom}<small>${euro(Math.round(prixDe.get(id)! * q * 100) / 100)}</small></span><span class="qty"><button type="button" data-d="-1" data-id="${id}" aria-label="Retirer une tige de ${f.nom}">−</button><b>${q}</b><button type="button" data-d="1" data-id="${id}" aria-label="Ajouter une tige de ${f.nom}">+</button></span></li>`
    }).join(''))
    $('#sel-total')!.innerHTML = n ? typo(`${n} tige${n > 1 ? 's' : ''}, environ <strong>${euro(Math.round(total() * 100) / 100)}</strong>`) : 'Aucune tige pour l’instant.'
    const send = $<HTMLAnchorElement>('#send')!
    send.setAttribute('aria-disabled', String(!n))
    send.href = n ? orderMailto('Commande : bouquet à la tige', message()) : '#'
    $<HTMLButtonElement>('#undo')!.disabled = !passe.length
    $<HTMLButtonElement>('#reset')!.disabled = !n
    const carte = $('#carte')!
    carte.hidden = !mot
    carte.textContent = mot
  }
  const garder = () => { passe.push([...tiges]); if (passe.length > 40) passe.shift() }
  const peut = (id: string) => dispo.includes(id) && tiges.length < MAX_TOTAL && tiges.filter((t) => t === id).length < MAX_PER
  const dire = (t: string) => { $('#copied')!.textContent = typo(t) }

  const add = (id: string, d = 1) => {
    if (d > 0) { if (!peut(id)) { if (dispo.includes(id)) dire(`Le bouquet est plein : ${MAX_PER} tiges par fleur, ${MAX_TOTAL} en tout.`); return } garder(); tiges.push(id) }
    else { const i = tiges.lastIndexOf(id); if (i < 0) return; garder(); tiges.splice(i, 1) }
    dire('')
    render()
  }
  let timer = 0
  /** Pose une liste de tiges l'une après l'autre. */
  const poser = (l: string[]) => {
    window.clearInterval(timer)
    garder()
    tiges = []
    if (reduced) { tiges = l; render(false); return }
    let i = 0
    render()
    timer = window.setInterval(() => { tiges.push(l[i++]); render(); if (i >= l.length) window.clearInterval(timer) }, 110)
  }
  const meler = (l: [string, number][]): string[] => {
    // Alterne les fleurs au lieu de poser tout un lot : la spirale répartit mieux les couleurs.
    const reste = l.map(([id, n]) => ({ id, n, q: n })), out: string[] = []
    while (reste.some((r) => r.q > 0)) { reste.sort((a, b) => b.q / b.n - a.q / a.n); reste[0].q--; out.push(reste[0].id) }
    return out.sort((a, b) => Number(SPRIG.has(a)) - Number(SPRIG.has(b)))
  }

  document.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('.stem')
    if (b && !b.classList.contains('is-dragged')) add(b.dataset.id!)
  })
  $('#sel-list')!.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLElement>('[data-d]')
    if (!b) return
    const { id, d } = b.dataset
    add(id!, Number(d))
    $(`#sel-list [data-id="${id}"][data-d="${d}"]`)?.focus()
  })
  $$('[data-rec]').forEach((b) => b.addEventListener('click', () => poser(meler(recettes.find((r) => r.id === b.dataset.rec)!.tiges))))
  $('#auto')!.addEventListener('click', () => {
    const sh = gsap.utils.shuffle([...dispo])
    const fl = sh.filter((id) => !SPRIG.has(id)), vert = sh.filter((id) => SPRIG.has(id))
    const l: [string, number][] = [...fl.slice(0, 3).map((id, i) => [id, Math.min(6, conseilDe.get(id)! + (i ? 0 : 1))] as [string, number]), ...vert.slice(0, fl.length > 2 ? 1 : 3).map((id) => [id, 2] as [string, number])]
    poser(meler(l))
  })
  $('#undo')!.addEventListener('click', () => { window.clearInterval(timer); const p = passe.pop(); if (p) { tiges = p; render() } })
  $('#reset')!.addEventListener('click', () => { window.clearInterval(timer); garder(); tiges = []; render() })
  $$<HTMLInputElement>('input[name="papier"], input[name="lien"]').forEach((r) => r.addEventListener('change', () => { if (r.name === 'papier') papier = r.value; else lien = r.value; render(false) }))
  const zone = $<HTMLTextAreaElement>('#mot')!
  const ecrire = () => { mot = zone.value.trim().slice(0, MOT_MAX); render(false) }
  zone.addEventListener('input', ecrire)
  $$('[data-mot]').forEach((b) => b.addEventListener('click', () => { zone.value = petitsMots[Number(b.dataset.mot)]; ecrire() }))

  const copier = async (t: string, ok: string) => { try { await navigator.clipboard.writeText(t); dire(ok) } catch { dire('La copie n’est pas disponible ici. Utilisez « Envoyer par mail ».') } }
  const vide = () => { if (tiges.length) return false; dire('Ajoutez d’abord quelques tiges.'); return true }
  $('#copy')!.addEventListener('click', () => { if (!vide()) void copier(message(), 'Message copié. Collez-le dans un mail ou un SMS.') })
  $('#share')!.addEventListener('click', () => { if (!vide()) void copier(url(), 'Lien copié. Il rouvre ce bouquet, sans le mot de la carte.') })
  $('#send')!.addEventListener('click', (e) => { if (vide()) e.preventDefault() })
  $('#png')!.addEventListener('click', async () => {
    if (vide()) return
    const im = new Image()
    im.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1200" '))}`
    try { await im.decode() } catch { dire('L’image n’a pas pu être préparée.'); return }
    const c = document.createElement('canvas')
    c.width = 1200; c.height = 1500
    const x = c.getContext('2d')!
    x.fillStyle = '#F3EEE4'; x.fillRect(0, 0, 1200, 1500)
    x.drawImage(im, 120, 70, 960, 1200)
    x.fillStyle = '#2F2D2A'; x.textAlign = 'center'
    x.font = '400 46px "Fraunces Variable", Georgia, serif'
    x.fillText(`Bouquet ${deMois(month)}`, 600, 1370)
    x.font = '400 26px "Instrument Sans Variable", sans-serif'
    x.fillText('Saint Germain des Fleurs, Rennes. Composé sur la maquette du site.', 600, 1420)
    c.toBlob((b) => {
      if (!b) return
      const a = document.createElement('a')
      a.href = URL.createObjectURL(b); a.download = `bouquet-${moisNom(month)}.png`; a.click()
      window.setTimeout(() => URL.revokeObjectURL(a.href), 2000)
      dire('Image enregistrée.')
    }, 'image/png')
  })

  // Glisser-déposer à la souris
  if (!reduced) {
    const drop = $('#drop')!
    const dedans = (ev: PointerEvent) => { const r = drop.getBoundingClientRect(); return ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top && ev.clientY < r.bottom }
    $$<HTMLElement>('.stem:not(.is-off)').forEach((b) => {
      b.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button !== 0) return
        const sx = e.clientX, sy = e.clientY
        let ghost: HTMLElement | null = null, lx = sx
        const move = (ev: PointerEvent) => {
          if (!ghost && Math.hypot(ev.clientX - sx, ev.clientY - sy) > 8) {
            ghost = document.createElement('div')
            ghost.className = 'ghost'
            ghost.innerHTML = $('.stem-art', b)!.innerHTML
            document.body.append(ghost)
            b.classList.add('is-dragged')
          }
          if (ghost) {
            // La tige traîne un peu derrière la main.
            gsap.set(ghost, { x: ev.clientX - 45, y: ev.clientY - 60 })
            gsap.to(ghost, { rotation: gsap.utils.clamp(-28, 28, (ev.clientX - lx) * 2.2), duration: 0.4, ease: 'power3.out', overwrite: 'auto' })
            lx = ev.clientX
            drop.classList.toggle('is-over', dedans(ev))
          }
        }
        const up = (ev: PointerEvent) => {
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', up)
          window.removeEventListener('pointercancel', up)
          if (!ghost) return
          if (ev.type === 'pointerup' && dedans(ev)) add(b.dataset.id!)
          ghost.remove()
          drop.classList.remove('is-over')
          window.setTimeout(() => b.classList.remove('is-dragged'), 0)
        }
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', up)
        window.addEventListener('pointercancel', up)
      })
    })
  }

  // Bouquet reçu par lien
  const q = new URLSearchParams(location.search)
  const recu: string[] = []
  for (const part of (q.get('b') ?? '').split('_')) {
    const [id, n] = part.split('.')
    for (let i = 0; i < Math.min(MAX_PER, Number(n) || 0); i++) if (dispo.includes(id) && recu.length < MAX_TOTAL) recu.push(id)
  }
  const cocher = (name: string, v: string | null) => { const r = $$<HTMLInputElement>(`input[name="${name}"]`).find((x) => x.value === v); if (r) { r.checked = true; if (name === 'papier') papier = r.value; else lien = r.value } }
  cocher('papier', q.get('p')); cocher('lien', q.get('l'))
  if (recu.length) { if (reduced) { tiges = recu; render(false) } else { render(false); window.setTimeout(() => { poser(recu); passe.length = 0 }, 700) } }
  else render(false)
})
