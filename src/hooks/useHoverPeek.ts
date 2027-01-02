import { useCallback, useEffect, useRef } from 'react';
import { useUiStore, type PanelSide } from '../store/ui';

export const PEEK_OPEN_DELAY = 100;
export const PEEK_CLOSE_DELAY = 250;

/** Pointer handlers that peek an unpinned panel, with delays so brushing past does nothing. */
export function useHoverPeek(side: PanelSide) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const schedule = useCallback((action: () => void, delay: number) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(action, delay);
  }, []);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return {
    onPointerEnter: () => schedule(() => useUiStore.getState().peekPanel(side), PEEK_OPEN_DELAY),
    onPointerLeave: () => schedule(() => useUiStore.getState().endPeek(side), PEEK_CLOSE_DELAY),
  };
}
