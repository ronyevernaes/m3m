import { useEffect, type RefObject } from 'react';
import { useUiStore, type PanelSide } from '../store/ui';

const isModalOpen = () => document.querySelector('[aria-modal="true"]') !== null;

/** Closes an open floating panel on Escape or an outside click, unless something inside it owns the event. */
export function useDismissPanel(side: PanelSide, open: boolean, ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    if (!open) return;
    const close = () => useUiStore.getState().closePanel(side);

    const handleMouseDown = (e: MouseEvent) => {
      if (!isModalOpen() && !ref.current?.contains(e.target as Node)) close();
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || isModalOpen() || ref.current?.querySelector('[role="menu"]')) return;
      const target = e.target as HTMLElement;
      if (ref.current?.contains(target) && target.matches('input, textarea, select')) return;
      close();
    };

    // Capture: run before a dialog or menu handles the same event and unmounts itself.
    document.addEventListener('mousedown', handleMouseDown, true);
    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown, true);
      document.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [side, open, ref]);
}
