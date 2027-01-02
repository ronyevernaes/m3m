# Editor extensions and overlays

Configured in `src/components/editor/Editor.tsx`. Extensions are in `components/editor/extensions/`. StarterKit's `codeBlock` and `heading` are disabled and replaced.

| Extension | Role |
|---|---|
| `CollapsibleHeadingExtension` | headings and folding, see [collapsible headings](collapsible-headings.md) |
| `WikilinkExtension` | inline atom node, chip view, `[[` autocomplete |
| `LinkExtension` | extends TipTap Link: input rule on `)`, URL paste rule |
| `MarkdownPasteExtension` | parses plain-text pastes, see [markdown](markdown.md) |
| `JoinListsExtension` | joins same-type lists that an edit makes adjacent; skips undo/redo and note loading (`setContent` with `emitUpdate: false`) |
| `BlockDragExtension` | Alt+Arrow moves and handle drags: drop line as a node decoration; capture listeners on `document` keep block drags from the drop cursor |
| `CodeBlockLowlight` | highlighted code blocks |
| `TaskList`, `TaskItem` | nested task lists |
| `Table`, `TableRow`, `TableHeader`, `TableCell` | named exports of `@tiptap/extension-table`; `resizable: false` |

Blockquotes use StarterKit's built-in input rule; styling is `.ProseMirror blockquote` in `src/index.css`.

## Overlays

- `LinkTooltip`: a `BubbleMenu` on links (open, edit, unlink).
- `MarkdownHelpDialog`: static content, opened from `EditorToolbar`.
- `NodeActionsPanel` (`node-actions/`): hover panel for per-block actions, via `leftActions` / `rightActions` maps keyed by node type. A global `mousemove` listener finds the innermost list item or top-level block (`blockAtPoint`, `findActionTarget`); `hoveredBlockRef` avoids a stale closure. The target is cleared on document changes, folding and scrolling. `Editor.tsx` registers `DragHandleAction`, `InsertBelowAction` and `DeleteNodeAction`; commands are in `blockCommands.ts` and `moveCommands.ts`. Mousedown is not cancelled over a draggable button, as that would block the drag. The panels sit in the editor padding (`pl-18`, `pr-6`), left of the fold chevron.
