# Editor

A TipTap editor that reads and writes plain `.md`. The title is edited inline in the header.

## Supported syntax

| Kind | Syntax |
|---|---|
| Inline | bold, italic, strikethrough, inline code, `[label](url)`, `[[Note Title]]` |
| Headings | `#` to `######` |
| Blocks | `> ` blockquote, fenced code with highlighting, `---` rule |
| Lists | bullet, ordered, task (`- [ ]`) |
| Tables | GFM pipe tables |

Images and raw HTML are not supported: they are dropped when the note is saved from the editor.

## Behaviour

- **Toolbar:** formatting, headings H1 to H3, rule, lists, code block, blockquote, table (inserts 2×2 with a header row), link (inline URL field).
- **Markdown reference:** the `?` button opens a card with five sections (Inline Formatting, Headings, Blocks, Lists, Tables). Escape or a backdrop click closes it.
- **Links:** `[label](url)` converts on the closing `)`; pasted URLs become links. A bubble menu opens, edits or unlinks. Cmd/Ctrl+click opens the link.
- **Lists:** removing the blank line or block between two lists of the same type joins them into one.
- **Paste:** plain text is parsed as markdown. Rich text keeps its HTML formatting. A single line pasted inside a paragraph stays inline.
- **Tables:** Tab moves between cells.
- **Collapsible sections:** every heading has a chevron that folds the content up to the next heading of the same or higher level. The state is remembered per note; folding does not change the file. Enter at the end of a folded heading adds an empty heading of the same level after the section.
- **Quick actions:** hovering a block shows **Insert line below** on its left and **Delete** on its right. In lists they act on the hovered item and its sub-items.
  - The buttons follow the line under the pointer, including its indent and side margins.
  - Insert adds an empty line under the block, or an empty item (unchecked task) in a list. On a folded heading it adds a heading of the same level after the section.
  - Delete is one click, and undo restores it. A heading is removed without its content. Folded headings have no delete button.
- **Saving:** automatic after the autosave delay, or with Cmd/Ctrl+S or the Save button. The header shows "Unsaved changes" or "Saved". Changing the title renames the file.
- **Export PDF:** opens the system print dialog with the note title as the default file name. App chrome is hidden, colours are light and collapsed sections are expanded.

Implementation: [editor extensions](../architecture/editor-extensions.md), [markdown](../architecture/markdown.md).
