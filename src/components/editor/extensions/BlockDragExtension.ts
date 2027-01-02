import { Extension, type Editor } from '@tiptap/core';
import { Plugin, PluginKey, type EditorState } from '@tiptap/pm/state';
import { Decoration, DecorationSet, type EditorView } from '@tiptap/pm/view';
import { blockAtPoint, isOverEditor } from '../node-actions/blockAtPoint';
import {
  dropCandidates,
  listDepth,
  moveBlock,
  moveByStep,
  pickCandidate,
  type DropCandidate,
} from '../node-actions/moveCommands';

/** Horizontal pointer travel that changes the list level by one. */
const INDENT_PX = 24;
// The handle is at the editor's left edge, so outdenting carries the pointer past it.
const OUTDENT_SLACK_PX = INDENT_PX * 6;

interface DragState {
  source: number;
  startX: number;
  target: DropCandidate | null;
}

const key = new PluginKey<DragState | null>('blockDrag');

const setDrag = (view: EditorView, drag: DragState | null) => view.dispatch(view.state.tr.setMeta(key, { drag }));

export function startBlockDrag(editor: Editor, source: number, startX: number): void {
  setDrag(editor.view, { source, startX, target: null });
}

export function endBlockDrag(editor: Editor): void {
  if (isDraggingBlock(editor)) setDrag(editor.view, null);
}

export function isDraggingBlock(editor: Editor): boolean {
  return !!key.getState(editor.state);
}

function targetAt(editor: Editor, drag: DragState, event: DragEvent): DropCandidate | null {
  const { view } = editor;
  const hovered = blockAtPoint(view, event.clientY);
  // Between blocks, keep the last target.
  if (!hovered) return drag.target;
  const after = event.clientY > hovered.rect.top + hovered.rect.height / 2;
  const depth = listDepth(view.state.doc, drag.source) + Math.round((event.clientX - drag.startX) / INDENT_PX);
  return pickCandidate(dropCandidates(editor, drag.source, hovered, after), depth);
}

const sameTarget = (a: DropCandidate | null, b: DropCandidate | null) =>
  a?.pos === b?.pos && a?.anchor === b?.anchor && a?.placement === b?.placement;

function dropLine(state: EditorState): DecorationSet {
  const target = key.getState(state)?.target;
  const node = target && state.doc.nodeAt(target.anchor);
  if (!node) return DecorationSet.empty;
  return DecorationSet.create(state.doc, [
    Decoration.node(target.anchor, target.anchor + node.nodeSize, { class: `pm-drop-${target.placement}` }),
  ]);
}

/**
 * Capture listeners on the document run before the editor's own, so a block drag
 * never reaches the drop cursor or the default drop handling. Other drags do.
 */
function listen(editor: Editor, view: EditorView): () => void {
  const onDragOver = (event: DragEvent) => {
    const drag = key.getState(view.state);
    if (!drag) return;
    event.stopPropagation();
    const target = isOverEditor(view, event, OUTDENT_SLACK_PX) ? targetAt(editor, drag, event) : null;
    if (target) {
      // Accepts the drop.
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
    }
    if (!sameTarget(target, drag.target)) setDrag(view, { ...drag, target });
  };

  const onDrop = (event: DragEvent) => {
    const drag = key.getState(view.state);
    if (!drag) return;
    event.preventDefault();
    event.stopPropagation();
    setDrag(view, null);
    if (drag.target) moveBlock(editor, drag.source, drag.target.pos);
    view.focus();
  };

  const onDragEnd = () => endBlockDrag(editor);

  const listeners = { dragover: onDragOver, drop: onDrop, dragend: onDragEnd } as const;
  const entries = Object.entries(listeners) as [keyof typeof listeners, (event: DragEvent) => void][];
  entries.forEach(([type, handler]) => document.addEventListener(type, handler, true));
  return () => entries.forEach(([type, handler]) => document.removeEventListener(type, handler, true));
}

/** Moving blocks by dragging their handle, or with Alt+Up and Alt+Down. */
export const BlockDragExtension = Extension.create({
  name: 'blockDrag',
  // Above the default keymap, which binds these keys to joining blocks.
  priority: 110,

  addKeyboardShortcuts() {
    const move = (step: -1 | 1) => () => {
      moveByStep(this.editor, step);
      return true;
    };
    return { 'Alt-ArrowUp': move(-1), 'Alt-ArrowDown': move(1) };
  },

  addProseMirrorPlugins() {
    const { editor } = this;
    return [
      new Plugin<DragState | null>({
        key,
        state: {
          init: () => null,
          apply(tr, drag) {
            const meta = tr.getMeta(key) as { drag: DragState | null } | undefined;
            if (meta) return meta.drag;
            // A change to the document makes the positions stale.
            return tr.docChanged ? null : drag;
          },
        },
        props: { decorations: dropLine },
        view: (view) => ({ destroy: listen(editor, view) }),
      }),
    ];
  },
});
