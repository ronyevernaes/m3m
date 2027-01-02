import { useEffect, useRef, useState } from 'react';
import type { Editor } from '@tiptap/react';
import type { Node as PmNode } from '@tiptap/pm/model';
import type { Transaction } from '@tiptap/pm/state';
import { pluginKey } from '../extensions/CollapsibleHeadingExtension';
import { findActionTarget } from './blockCommands';

export interface ActionProps {
  editor: Editor;
  pos: number;
  node: PmNode;
  className?: string;
}

export type ActionComponent = React.ComponentType<ActionProps>;

interface HoveredBlock {
  pos: number;
  node: PmNode;
  rect: DOMRect;
}

interface NodeActionsPanelProps {
  editor: Editor | null;
  leftActions?: Partial<Record<string, ActionComponent[]>>;
  rightActions?: Partial<Record<string, ActionComponent[]>>;
}

const PANEL_HALF_HEIGHT = 12; // generous hit area around the vertically-centred button

// List items are centred on their first line, not on their sub-items too.
function anchorRect(dom: HTMLElement, node: PmNode): DOMRect {
  const line = node.type.name === 'listItem' || node.type.name === 'taskItem' ? dom.querySelector('p') : null;
  return (line ?? dom).getBoundingClientRect();
}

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
      const editorRect = view.dom.getBoundingClientRect();
      // The editor box runs past its scroll container, under the toolbar.
      const visibleRect = view.dom.closest('[data-editor-print-content]')?.getBoundingClientRect() ?? editorRect;

      const inEditor =
        e.clientX >= editorRect.left &&
        e.clientX <= editorRect.right &&
        e.clientY >= Math.max(editorRect.top, visibleRect.top) &&
        e.clientY <= Math.min(editorRect.bottom, visibleRect.bottom);

      if (!inEditor) {
        scheduleHide();
        return;
      }
      cancelHide();

      // Measured, as the padding is in rem and the root font size depends on the window.
      const { paddingLeft, paddingRight } = getComputedStyle(view.dom);
      const contentLeft = editorRect.left + (parseFloat(paddingLeft) || 0);
      const contentRight = editorRect.right - (parseFloat(paddingRight) || 0);

      // Keep the block while the pointer travels along its line to a button.
      const block = hoveredBlockRef.current;
      if (block && (e.clientX < contentLeft || e.clientX > contentRight)) {
        const midY = block.rect.top + block.rect.height / 2;
        const halfHeight = Math.max(block.rect.height / 2, PANEL_HALF_HEIGHT);
        if (Math.abs(e.clientY - midY) <= halfHeight) return;
      }

      // Probe the end of the line: a list's indent belongs to the list, not to the item beside it.
      const result = view.posAtCoords({ left: contentRight - 1, top: e.clientY });
      if (!result) return; // padding area — keep the last block visible
      const target = findActionTarget(view.state.doc, result.pos, result.inside);
      if (!target) return;
      const dom = view.nodeDOM(target.pos);
      if (!(dom instanceof HTMLElement)) return;
      updateBlock({ ...target, rect: anchorRect(dom, target.node) });
    };

    // Positions and rects go stale when the document changes, folds or scrolls.
    const clear = () => {
      cancelHide();
      updateBlock(null);
    };
    const handleTransaction = ({ transaction }: { transaction: Transaction }) => {
      if (transaction.docChanged || transaction.getMeta(pluginKey)) clear();
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('scroll', clear, true);
    editor.on('transaction', handleTransaction);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('scroll', clear, true);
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

  return (
    <>
      {currentLeftActions.length > 0 && (
        <div
          className="fixed z-10 flex flex-col items-end w-6 -translate-y-1/2 print:hidden"
          style={{ top: hoveredBlock.rect.top + hoveredBlock.rect.height / 2, left: editorRect.left }}
          onMouseDown={(e) => e.preventDefault()}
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
          onMouseDown={(e) => e.preventDefault()}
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
