import { useEffect, type RefObject } from 'react'

/**
 * Progressive enhancement for `<dialog closedby="any">`:
 * - Opens via `showModal()` once.
 * - On browsers without `HTMLDialogElement.prototype.closedBy` (e.g. Safari),
 *   closes the modal when clicking outside its bounding box.
 */
export function useModalDialog(dialogRef: RefObject<HTMLDialogElement | null>) {
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (!dialog.open && typeof dialog.showModal === 'function') {
      dialog.showModal()
    }
    if (typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype) {
      return
    }
    const onClick = (event: MouseEvent) => {
      if (event.target !== dialog) return
      const rect = dialog.getBoundingClientRect()
      const inside =
        rect.top <= event.clientY &&
        event.clientY <= rect.top + rect.height &&
        rect.left <= event.clientX &&
        event.clientX <= rect.left + rect.width
      if (!inside) dialog.close()
    }
    dialog.addEventListener('click', onClick)
    return () => dialog.removeEventListener('click', onClick)
  }, [dialogRef])
}
