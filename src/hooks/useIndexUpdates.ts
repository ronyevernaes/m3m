import { useEffect, useRef } from 'react';
import { listen } from '@tauri-apps/api/event';

/** Calls `onUpdate` whenever the backend has re-indexed the vault. */
export function useIndexUpdates(onUpdate: () => void) {
  const onUpdateRef = useRef(onUpdate);
  useEffect(() => { onUpdateRef.current = onUpdate; }, [onUpdate]);

  useEffect(() => {
    const unlisten = listen('vault:index-updated', () => onUpdateRef.current());
    return () => { unlisten.then((stop) => stop()).catch(() => {}); };
  }, []);
}
