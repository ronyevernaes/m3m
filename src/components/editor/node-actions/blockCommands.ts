import type { Editor } from '@tiptap/core';
import type { Node as PmNode } from '@tiptap/pm/model';
import { TextSelection } from '@tiptap/pm/state';
import {
  dispatchKeepingFolds,
  insertSiblingHeading,
  isFoldedHeading,
} from '../extensions/CollapsibleHeadingExtension';

export interface BlockTarget {
  pos: number;
  node: PmNode;
}

export const isListItem = (node: PmNode) => node.type.name === 'listItem' || node.type.name === 'taskItem';

export const LIST_NODES = ['bulletList', 'orderedList', 'taskList'];

export const isList = (node: PmNode) => LIST_NODES.includes(node.type.name);

/** The innermost list item at a position, otherwise the top-level block. Lists are not targets. */
export function findActionTarget(doc: PmNode, pos: number, inside: number): BlockTarget | null {
  const $pos = doc.resolve(pos);
  for (let depth = $pos.depth; depth > 0; depth--) {
    if (isListItem($pos.node(depth))) return { pos: $pos.before(depth), node: $pos.node(depth) };
  }
  if ($pos.depth > 0) {
    const node = $pos.node(1);
    return LIST_NODES.includes(node.type.name) ? null : { pos: $pos.before(1), node };
  }

  // Blocks without text, such as rules, are only reported through `inside`.
  const node = inside >= 0 ? doc.nodeAt(inside) : null;
  if (node?.isBlock && !LIST_NODES.includes(node.type.name)) return { pos: inside, node };

  // A rule is a pixel high, so the pointer is usually in the margin next to it.
  const { nodeBefore, nodeAfter } = $pos;
  if (nodeAfter?.isBlock && nodeAfter.isLeaf) return { pos, node: nodeAfter };
  if (nodeBefore?.isBlock && nodeBefore.isLeaf) return { pos: pos - nodeBefore.nodeSize, node: nodeBefore };
  return null;
}

export function insertBelow(editor: Editor, pos: number): void {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return;

  if (isFoldedHeading(editor, pos)) {
    insertSiblingHeading(editor, pos);
  } else {
    const type = isListItem(node) ? node.type : editor.schema.nodes.paragraph;
    const line = type.createAndFill();
    if (!line) return;
    const after = pos + node.nodeSize;
    const tr = editor.state.tr.insert(after, line);
    tr.setSelection(TextSelection.near(tr.doc.resolve(after + 1)));
    dispatchKeepingFolds(editor, tr.scrollIntoView());
  }
  editor.view.focus();
}

export function deleteNode(editor: Editor, pos: number): void {
  const node = editor.state.doc.nodeAt(pos);
  if (!node || isFoldedHeading(editor, pos)) return;

  // `deleteRange` also removes a list this leaves empty.
  dispatchKeepingFolds(editor, editor.state.tr.deleteRange(pos, pos + node.nodeSize));
  editor.view.focus();
}
