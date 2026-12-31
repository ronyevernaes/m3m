import { useState, type DragEvent } from 'react';
import { canDrop, type DragItem } from '../lib/dragItem';

/** HTML5 drag and drop of tree items onto folders. `""` is the root. */
export function useDragAndDrop(onDrop: (item: DragItem, folder: string) => void) {
  const [dragged, setDragged] = useState<DragItem | null>(null);
  const [over, setOver] = useState<string | null>(null);

  const reset = () => {
    setDragged(null);
    setOver(null);
  };

  const source = (item: DragItem) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      e.stopPropagation();
      e.dataTransfer.effectAllowed = 'move';
      // Firefox and some webviews do not start a drag without data.
      e.dataTransfer.setData('text/plain', item.path);
      setDragged(item);
    },
    onDragEnd: reset,
  });

  const target = (folder: string) => ({
    onDragOver: (e: DragEvent) => {
      e.stopPropagation();
      if (!dragged || !canDrop(dragged, folder)) {
        setOver(null);
        return;
      }
      e.preventDefault();
      setOver(folder);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (dragged && canDrop(dragged, folder)) onDrop(dragged, folder);
      reset();
    },
  });

  return { source, target, over };
}

export type DragAndDrop = ReturnType<typeof useDragAndDrop>;
