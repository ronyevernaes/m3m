# Editor extensions and overlays

Configured in `src/components/editor/Editor.tsx`. Extensions are in `components/editor/extensions/`. StarterKit's `codeBlock` and `heading` are disabled and replaced.

| Extension | Role |
|---|---|
| `CollapsibleHeadingExtension` | headings and folding, see [collapsible headings](collapsible-headings.md) |
| `WikilinkExtension` | inline atom node, chip view, `[[` autocomplete |
| `LinkExtension` | extends TipTap Link: input rule on `)`, URL paste rule |
| `MarkdownPasteExtension` | parses plain-text pastes, see [markdown](markdown.md) |
| `CodeBlockLowlight` | highlighted code blocks |
| `TaskList`, `TaskItem` | nested task lists |
| `Table`, `TableRow`, `TableHeader`, `TableCell` | named exports of `@tiptap/extension-table`; `resizable: false` |

Blockquotes use StarterKit's built-in input rule; styling is `.ProseMirror blockquote` in `src/index.css`.

## Overlays

- `LinkTooltip`: a `BubbleMenu` on links (open, edit, unlink).
- `MarkdownHelpDialog`: static content, opened from `EditorToolbar`.
- `NodeActionsPanel` (`node-actions/`): hover panel for per-block actions, via `leftActions` / `rightActions` maps. A global `mousemove` listener finds the block with `view.posAtCoords`; `hoveredBlockRef` avoids a stale closure. No actions are registered yet. When the first heading action is added, widen editor padding to `pt-6 pr-6 pb-6 pl-12` so the panel and the fold chevron do not overlap.
