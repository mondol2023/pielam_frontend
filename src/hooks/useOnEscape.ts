import { useEffect, useRef } from 'react';

/**
 * Calls `handler` when Escape is pressed, while `active`.
 *
 * Every dismissible surface in the templates re-implemented this listener, and
 * each one attached it unconditionally — the drawer's stayed bound whether it was
 * open or not. Binding only while active means the topmost open surface is the
 * one that responds, without any of them needing to know about the others.
 *
 * The listener is registered in the bubble phase deliberately: a control inside
 * the surface that handles Escape itself (a combobox closing its own popup) gets
 * to call `stopPropagation` and keep the surface open.
 */
export function useOnEscape(active: boolean, handler: () => void): void {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (!active) return;

    function onKeyDown(event: KeyboardEvent): void {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      handlerRef.current();
    }

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [active]);
}
