import { useEffect } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Keyboard behaviour for a modal panel (phone menu, filter sheet):
 * while `open`, focus moves to `initialRef` (or the first control), Tab / Shift+Tab stay inside `panelRef`,
 * Escape calls `onClose` and the page behind does not scroll; on close, focus returns to where it was.
 */
export function useDialogFocus(open, panelRef, onClose, initialRef) {
  useEffect(() => {
    if (!open) return undefined;
    const opener = document.activeElement;
    const items = () =>
      panelRef.current ? [...panelRef.current.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null || el === document.activeElement) : [];
    (initialRef?.current ?? items()[0])?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') {
        onClose();
        return;
      }
      if (e.key !== 'Tab') return;
      const list = items();
      if (!list.length) return;
      const first = list[0];
      const last = list[list.length - 1];
      if (!panelRef.current.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
      } else if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
    // onClose may be a new function on every render; re-running would steal focus while typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
}
