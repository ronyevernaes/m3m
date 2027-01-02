import type { DragEvent } from 'react';
import { cn } from '../../../lib/cn';
import { GripIcon } from '../../icons/GripIcon';
import { endBlockDrag, startBlockDrag } from '../extensions/BlockDragExtension';
import { NodeActionButton } from './NodeActionButton';
import type { ActionProps } from './NodeActionsPanel';

export function DragHandleAction({ editor, pos, className }: ActionProps) {
  const handleDragStart = (e: DragEvent) => {
    e.dataTransfer.effectAllowed = 'move';
    // Some webviews do not start a drag without data.
    e.dataTransfer.setData('text/plain', '');
    const dom = editor.view.nodeDOM(pos);
    if (dom instanceof HTMLElement) e.dataTransfer.setDragImage(dom, 0, 0);
    startBlockDrag(editor, pos, e.clientX);
  };

  return (
    <NodeActionButton
      label="Drag to move"
      draggable
      onDragStart={handleDragStart}
      onDragEnd={() => endBlockDrag(editor)}
      className={cn('cursor-grab active:cursor-grabbing', className)}
    >
      <GripIcon />
    </NodeActionButton>
  );
}
