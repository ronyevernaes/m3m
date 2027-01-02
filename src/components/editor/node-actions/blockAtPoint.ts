import type { Node as PmNode } from '@tiptap/pm/model';
import type { EditorView } from '@tiptap/pm/view';
import { findActionTarget, isListItem, type BlockTarget } from './blockCommands';

export interface HoveredBlock extends BlockTarget {
  rect: DOMRect;
}

/** The content box, measured because the padding is in rem and the root font size varies. */
export function contentEdges(view: EditorView) {
  const rect = view.dom.getBoundingClientRect();
  const { paddingLeft, paddingRight } = getComputedStyle(view.dom);
  return {
    left: rect.left + (parseFloat(paddingLeft) || 0),
    right: rect.right - (parseFloat(paddingRight) || 0),
  };
}

// List items are centred on their first line, not on their sub-items too.
function anchorRect(dom: HTMLElement, node: PmNode): DOMRect {
  const line = isListItem(node) ? dom.querySelector('p') : null;
  return (line ?? dom).getBoundingClientRect();
}

export function blockAtPoint(view: EditorView, clientY: number): HoveredBlock | null {
  // Probe the end of the line: a list's indent belongs to the list, not to the item beside it.
  const result = view.posAtCoords({ left: contentEdges(view).right - 1, top: clientY });
  if (!result) return null;
  const target = findActionTarget(view.state.doc, result.pos, result.inside);
  if (!target) return null;
  const dom = view.nodeDOM(target.pos);
  return dom instanceof HTMLElement ? { ...target, rect: anchorRect(dom, target.node) } : null;
}

/** Whether the pointer is over the visible part of the editor, or within `leftSlack` of it. */
export function isOverEditor(view: EditorView, { clientX, clientY }: MouseEvent, leftSlack = 0): boolean {
  const editorRect = view.dom.getBoundingClientRect();
  // The editor box runs past its scroll container, under the toolbar.
  const visibleRect = view.dom.closest('[data-editor-print-content]')?.getBoundingClientRect() ?? editorRect;
  return (
    clientX >= editorRect.left - leftSlack &&
    clientX <= editorRect.right &&
    clientY >= Math.max(editorRect.top, visibleRect.top) &&
    clientY <= Math.min(editorRect.bottom, visibleRect.bottom)
  );
}
