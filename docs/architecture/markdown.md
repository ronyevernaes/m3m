# Markdown

## Serialization (`src/lib/markdown.ts`)

`markdownToTipTap` and `tipTapToMarkdown` convert through MDAST (remark + remark-gfm). Wikilinks are split out of text nodes on parse and unescaped on stringify.

A node type with no case in these converters is **dropped**, which currently includes images and raw HTML. Add both directions when adding a node type.

Tables: the first MDAST row becomes `tableHeader` cells, later rows `tableCell`, each wrapping a paragraph. Both map back to MDAST `tableCell`.

## Paste

If the clipboard has `text/html`, TipTap's default handler runs. Otherwise the plain text goes through `markdownToTipTap` and is inserted as a slice. A single paragraph pasted into a text block uses `openStart/openEnd = 1` (stays inline); anything else uses 0.

## Typography (`src/index.css`)

- All `.ProseMirror h1` to `h6` are styled explicitly, because the global `h1`/`h2` rules are for non-editor UI. Sizes run from `2em` to `0.9em`, in the heading font.
- Tailwind v4 preflight resets `strong`/`b` and `em`/`i`, so they need explicit weight or style and `color: inherit`.
- Fonts come from a Google Fonts `@import`, which needs the network. For fully offline builds, bundle them with `@font-face` and remove the import.
