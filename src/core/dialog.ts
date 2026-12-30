// Ouverture et fermeture des <dialog> : on bloque le défilement lissé et on rend le focus.
export function openDialog(d: HTMLDialogElement): void {
  d.setAttribute('data-lenis-prevent', '')
  if (!d.dataset.wired) {
    d.dataset.wired = '1'
    d.addEventListener('click', (e) => { if (e.target === d || (e.target as Element).closest('.dlg-close')) d.close() })
    d.addEventListener('close', () => window.dispatchEvent(new Event('sgf:unlock')))
  }
  if (!d.open) d.showModal()
  d.scrollTop = 0
  window.dispatchEvent(new Event('sgf:lock'))
}

export const closeBtn = '<button class="dlg-close" type="button" aria-label="Fermer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.500 5.500L18.500 18.500M18.500 5.500L5.500 18.500" stroke="currentColor" stroke-width="1.800" stroke-linecap="round"/></svg></button>'
