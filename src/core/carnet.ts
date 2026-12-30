// Le carnet : bouquets gardés sur cet appareil (localStorage), puis un seul mail pour tout demander.
import { bouquets } from '../data/bouquets'
import { dried } from '../data/dried'
import { SITE } from '../data/site'
import { heartSVG } from './art'
import { $, $$, euro, href, prefersReducedMotion, typo } from './dom'
import { bouquetImg, driedImg, orderMailto } from './ui'
import { openDialog, closeBtn } from './dialog'

const KEY = 'sgf-carnet'
let mem: string[] = []

function read(): string[] {
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? '[]'); if (Array.isArray(v)) mem = v.filter((x) => typeof x === 'string' && item(x)) } catch { /* stockage indisponible : le carnet vit le temps de la page */ }
  return mem
}
function write(l: string[]): void {
  mem = l
  try { localStorage.setItem(KEY, JSON.stringify(l)) } catch { /* ignoré */ }
}
interface Item { nom: string; prix: number; img: string; url: string }
function item(ref: string): Item | null {
  const [t, id] = ref.split(':')
  if (t === 'b') { const b = bouquets.find((x) => x.id === id); return b ? { nom: b.nom, prix: b.prix, img: bouquetImg(b), url: href(`bouquets.html#${id}`) } : null }
  const i = dried.findIndex((x) => x.id === id)
  return i < 0 ? null : { nom: dried[i].nom, prix: dried[i].prix, img: driedImg(dried[i], i), url: href('seches.html') }
}

export const carnetBtn = (): string => `<button class="carnet-btn" type="button" aria-haspopup="dialog">${heartSVG}<span class="sr">Mon carnet</span><b class="carnet-n" hidden></b></button>`

function paint(): void {
  const l = read()
  const n = $('.carnet-n')
  if (n) { n.hidden = !l.length; n.textContent = String(l.length) }
  $('.carnet-btn')?.setAttribute('aria-label', l.length ? `Mon carnet, ${l.length} ${l.length > 1 ? 'bouquets' : 'bouquet'}` : 'Mon carnet, vide')
  syncPins()
}
export function syncPins(root: ParentNode = document): void {
  $$('[data-pin]', root).forEach((b) => b.setAttribute('aria-pressed', String(mem.includes(b.dataset.pin!))))
}

function drawer(): string {
  const l = read()
  const its = l.map((r) => [r, item(r)!] as const)
  const tot = its.reduce((a, [, i]) => a + i.prix, 0)
  const corps = `Bonjour,\n\nCes créations vues sur le site me plaisent :\n${its.map(([, i]) => `- ${i.nom}`).join('\n')}\n\nEst-ce possible en ce moment, et à quel prix ?\nRetrait souhaité le : \nMon prénom : \n\nMerci !`
  return typo(`${closeBtn}<div class="carnet"><h2 class="h2" id="carnet-t">Mon carnet</h2>
  ${l.length ? `<ul class="carnet-list">${its.map(([r, i]) => `<li><a href="${i.url}"><span class="carnet-img">${i.img}</span><span><strong>${i.nom}</strong><small>dès ${euro(i.prix)}, prix d’exemple</small></span></a><button type="button" class="carnet-x" data-unpin="${r}" aria-label="Retirer ${i.nom} du carnet">Retirer</button></li>`).join('')}</ul>
  <p class="carnet-tot">Environ <strong>${euro(tot)}</strong> si vous preniez tout. Estimation d’exemple.</p>
  <div class="dlg-actions"><a class="btn" href="${orderMailto('Demande : ma sélection', corps)}">Tout demander par mail</a><a class="btn btn--ghost" href="${SITE.telHref}">Appeler</a></div>
  <p class="hint">Le carnet reste sur cet appareil. Rien n’est envoyé sans vous.</p>`
    : `<p class="lede">Rien ici pour l’instant. Touchez le cœur d’un bouquet pour le garder et le retrouver plus tard.</p><p><a class="btn" href="${href('bouquets.html')}">Voir les bouquets</a></p>`}</div>`)
}

/** Le bouquet gardé vole jusqu'au carnet : on voit où le retrouver. */
function fly(from: HTMLElement): void {
  const to = $('.carnet-btn')
  const art = from.closest('.card, .dlg-in')?.querySelector<HTMLImageElement>('img.svg-img')
  if (!to || !art || prefersReducedMotion() || from.closest('dialog')) { return }
  const a = art.getBoundingClientRect(), b = to.getBoundingClientRect()
  const g = art.cloneNode() as HTMLImageElement
  g.className = 'fly'
  g.style.cssText = `left:${a.left}px;top:${a.top}px;width:${a.width}px;height:${a.height}px`
  document.body.append(g)
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2)
  const an = g.animate([
    { transform: 'none', opacity: 1 },
    { transform: `translate(${dx * 0.4}px, ${dy * 0.4 - 60}px) scale(.55) rotate(-10deg)`, opacity: 1, offset: 0.45 },
    { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(14deg)`, opacity: 0.6 },
  ], { duration: 720, easing: 'cubic-bezier(0.77, 0, 0.175, 1)' })
  an.onfinish = () => { g.remove(); to.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' }) }
}

export function initCarnet(): void {
  const d = document.createElement('dialog')
  d.className = 'drawer'
  d.setAttribute('aria-labelledby', 'carnet-t')
  document.body.append(d)
  paint()
  document.addEventListener('click', (e) => {
    const t = e.target as Element
    if (t.closest('.carnet-btn')) { d.innerHTML = drawer(); openDialog(d); return }
    const pin = t.closest<HTMLElement>('[data-pin]')
    if (pin) {
      const r = pin.dataset.pin!, l = read(), had = l.includes(r)
      write(had ? l.filter((x) => x !== r) : [...l, r])
      paint()
      if (!had) fly(pin)
      return
    }
    const un = t.closest<HTMLElement>('[data-unpin]')
    if (un) {
      write(read().filter((x) => x !== un.dataset.unpin)); paint(); d.innerHTML = drawer()
      ;($('.carnet-x', d) ?? $('.dlg-close', d))?.focus()
    }
  })
  window.addEventListener('storage', (e) => { if (e.key === KEY) paint() })
}
