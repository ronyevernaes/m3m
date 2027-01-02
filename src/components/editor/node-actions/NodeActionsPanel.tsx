import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { Node as PmNode } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { isDraggingBlock } from '../extensions/BlockDragExtension';
import { pluginKey } from '../extensions/CollapsibleHeadingExtension';
import { blockAtPoint, contentEdges, isOverEditor, type HoveredBlock } from './blockAtPoint';

export interface ActionProps {
  editor: Editor;
  pos: number;
  node: PmNode;
  className?: string;
}

export type ActionComponent = React.ComponentType<ActionProps>;

interface NodeActionsPanelProps {
  editor: Editor | null;
  leftActions?: Partial<Record<string, ActionComponent[]>>;
  rightActions?: Partial<Record<string, ActionComponent[]>>;
}

const PANEL_HALF_HEIGHT = 12; // generous hit area around the vertically-centred button

export function NodeActionsPanel({ editor, leftActions = {}, rightActions = {} }: NodeActionsPanelProps) {
  const [hoveredBlock, setHoveredBlock] = useState<HoveredBlock | null>(null);
  const hoveredBlockRef = useRef<HoveredBlock | null>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelHide = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  };

  const scheduleHide = () => {
    cancelHide();
    hideTimerRef.current = setTimeout(() => {
      hoveredBlockRef.current = null;
      setHoveredBlock(null);
    }, 150);
  };

  const updateBlock = (block: HoveredBlock | null) => {
    hoveredBlockRef.current = block;
    setHoveredBlock(block);
  };

  useEffect(() => {
    if (!editor) return;

    const handleMouseMove = (e: MouseEvent) => {
      const view = editor.view;
      if (!isOverEditor(view, e)) {
        scheduleHide();
        return;
      }
      cancelHide();

      const { left: contentLeft, right: contentRight } = contentEdges(view);

      // Keep the block while the pointer travels along its line to a button.
      const block = hoveredBlockRef.current;
      if (block && (e.clientX < contentLeft || e.clientX > contentRight)) {
        const midY = block.rect.top + block.rect.height / 2;
        const halfHeight = Math.max(block.rect.height / 2, PANEL_HALF_HEIGHT);
        if (Math.abs(e.clientY - midY) <= halfHeight) return;
      }

      const hovered = blockAtPoint(view, e.clientY);
      if (hovered) updateBlock(hovered); // padding area — keep the last block visible
    };

    // Positions and rects go stale when the document changes, folds or scrolls.
    const clear = () => {
      cancelHide();
      updateBlock(null);
    };
    // The drag handle must stay mounted while the view scrolls under a drag.
    const handleScroll = () => {
      if (!isDraggingBlock(editor)) clear();
    };
    const handleTransaction = ({ transaction }: { transaction: Transaction }) => {
      if (transaction.docChanged || transaction.getMeta(pluginKey)) clear();
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('scroll', handleScroll, true);
    editor.on('transaction', handleTransaction);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('scroll', handleScroll, true);
      editor.off('transaction', handleTransaction);
      cancelHide();
    };
  }, [editor]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!editor || !hoveredBlock) return null;

  const nodeTypeName = hoveredBlock.node.type.name;
  const currentLeftActions = leftActions[nodeTypeName] ?? [];
  const currentRightActions = rightActions[nodeTypeName] ?? [];

  if (currentLeftActions.length === 0 && currentRightActions.length === 0) return null;

  const editorRect = editor.view.dom.getBoundingClientRect();

  // Cancelling mousedown keeps the editor focused, but would also stop a drag from starting.
  const keepFocus = (e: React.MouseEvent) => {
    if (!(e.target as Element).closest('[draggable="true"]')) e.preventDefault();
  };

  return (
    <>
      {currentLeftActions.length > 0 && (
        <div
          className="fixed z-10 flex justify-end w-12 -translate-y-1/2 print:hidden"
          style={{ top: hoveredBlock.rect.top + hoveredBlock.rect.height / 2, left: editorRect.left }}
          onMouseDown={keepFocus}
        >
          {currentLeftActions.map((ActionComp, i) => (
            <ActionComp
              key={i}
              editor={editor}
              pos={hoveredBlock.pos}
              node={hoveredBlock.node}
            />
          ))}
        </div>
      )}
      {currentRightActions.length > 0 && (
        <div
          className="fixed z-10 flex flex-col items-start w-6 -translate-x-full -translate-y-1/2 print:hidden"
          style={{ top: hoveredBlock.rect.top + hoveredBlock.rect.height / 2, left: editorRect.right }}
          onMouseDown={keepFocus}
        >
          {currentRightActions.map((ActionComp, i) => (
            <ActionComp
              key={i}
              editor={editor}
              pos={hoveredBlock.pos}
              node={hoveredBlock.node}
            />
          ))}
        </div>
      )}
    </>
  );
}
